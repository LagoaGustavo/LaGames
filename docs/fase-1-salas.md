# Fase 1 — Salas online (desenho técnico)

> Complementa o [PLANO.md](PLANO.md) (seções 3.2, 3.3 e 6.1). Aqui fica o **como**;
> o **porquê** geral está no plano. Status: ✅ implementado e testado com várias abas
> (seção 10); falta o teste com 3 celulares reais.

## 1. O que a pessoa vê

**Criar uma sala** (quem convida):
```
Catálogo → 🧪 Mural → "Seu nome" → [Criar sala] → sala 4821 (o jogo já aparece, com o código)
```

**Entrar numa sala** (convidado):
```
Catálogo → [Entrar em sala] → código 4821 → "Seu nome" → sala 4821
```

**Voltar para uma sala** (fechou o app, acabou a bateria):
- Na mesma aba (recarregou a página): volta sozinho, sem perguntar nada.
- App fechado e reaberto: a home mostra **"Voltar para a sala 4821 como Ana"**. Um toque
  e retoma o mesmo lugar (ver 4.3).

Toda sala tem um endereço próprio: `#/sala/4821`. Abrir esse link leva direto para a sala
(pedindo o nome, se preciso), o que já deixa pronto o "convidar por link" no futuro.

**Sair:** o botão sair do jogo fecha a conexão e volta ao catálogo. Para os outros, a pessoa
aparece como desconectada (○). O "Voltar para a sala" continua no catálogo (com × para
dispensar): quem saiu sem querer volta com um toque, retomando o lugar pelo nome.

## 2. Peças

```
 celular A ─┐                     ┌──────────────────────────────┐
 celular B ─┼── WebSocket ──────→ │ Worker (/api/*)              │
 celular C ─┘                     │   └─ Durable Object "Sala"   │  1 por código
                                  │        • jogadores           │
                                  │        • estado do jogo      │
                                  │        • regras do jogo  ←───┼── src/games/<id>/regras.ts
                                  └──────────────────────────────┘    (mesmo arquivo roda no
                                                                        navegador na Fase 2)
```

| Peça | Onde | O que faz |
|---|---|---|
| Contrato online | `src/core/sala/contrato.ts` | Tipos das regras, do jogador e do protocolo. Sem DOM, sem React: roda nos dois lados. |
| Motor da sala | `src/core/sala/motor.ts` | Lógica pura da sala: entrar, retomar, aplicar ação, montar a visão de cada um. Testável sem servidor. |
| Durable Object | `worker/sala.ts` | Só I/O: WebSockets, armazenamento, alarme de limpeza. Chama o motor. |
| Regras dos jogos no servidor | `worker/jogos.ts` | Lista `id → regras`. Única lista do projeto, porque o Worker não enxerga pastas como o Vite (ver 7). |
| Cliente | `src/net/cliente.ts` | Conexão com reconexão automática; entrega ao jogo o estado e o `enviar`. |
| Telas | `src/shell/` | Criar sala, entrar (código + nome), tela da sala (conecta e monta o jogo). |
| Mural | `src/games/mural/` | `manifest.ts`, `regras.ts`, `jogo.tsx`. |

A rota da sala conta como "jogo na tela" para a atualização automática (PLANO 3.8): o app
nunca recarrega sozinho no meio de uma sala.

## 3. Servidor

### 3.1 Rotas do Worker
| Rota | Faz |
|---|---|
| `POST /api/salas` `{ jogo }` | Sorteia um código livre, reserva a sala, devolve `{ codigo }`. |
| `GET /api/salas/:codigo` | Existe? De qual jogo? `{ jogo }` ou 404. Usado pelo "Entrar em sala" antes de pedir o nome. |
| `GET /api/salas/:codigo/ws` | Abre o WebSocket da sala. **Sempre aceita a conexão**, mesmo se a sala não existe: a recusa vem depois, com um código de fechamento (4.4). Uma recusa HTTP chegaria ao navegador como uma queda de rede qualquer. |

Consultar uma sala que não existe nunca a cria nem grava nada.

### 3.2 Um Durable Object por código
Cada sala é um Durable Object com nome `sala:4821`. Isso resolve sozinho o problema de
códigos repetidos, **sem um registro central**:

- Para criar, o Worker sorteia um código e pede à sala `reservar(jogo)`. Se ela já está em
  uso, responde "ocupada" e o Worker sorteia outro (até 20 tentativas). Como cada Durable
  Object processa um pedido por vez, duas pessoas nunca reservam o mesmo código.
- **Limpeza por um alarme sempre armado.** `reservar` agenda o alarme para 30 minutos. Quando
  ele dispara, a sala confere duas coisas: se ainda há alguém conectado (3.3) e se houve
  atividade (entrada ou ação) nas **últimas 6 horas**. Se houver, reagenda para mais 30
  minutos. Se não, fecha o que restar com 4004 e apaga tudo; o código volta a ficar livre.
  Não depende de avisos de desconexão, que podem nunca chegar. O prazo é longo de propósito:
  celular bloqueado não manda sinal, e uma pausa para o jantar no meio do jogo não pode
  apagar a partida.
- **Sala de outra versão.** O registro guarda o `PROTOCOLO` que o gravou. Uma sala gravada por
  outra versão (as regras mudaram num deploy), ou de um jogo que saiu do servidor, é
  descartada ao ser lida: para os celulares, ela acabou (4004).

### 3.3 Conexões
- **WebSocket com hibernação** (`ctx.acceptWebSocket`): enquanto ninguém age, a sala
  "dorme" e não custa nada, mesmo com as conexões abertas.
- Cada conexão guarda no `serializeAttachment` qual jogador ela é e quando entrou
  (`desde`). Isso sobrevive à hibernação.
- Ping/pong automático (`setWebSocketAutoResponse`): o celular manda `ping` a cada 25 s, e a
  Cloudflare responde `pong` sem acordar a sala, anotando o horário do último sinal.
- **Quem está conectado** (●): o jogador tem uma conexão cujo último sinal
  (`max(getWebSocketAutoResponseTimestamp, desde)`) foi há menos de 60 s. Uma conexão
  "zumbi" (bateria acabou, modo avião: nada avisa o servidor) deixa de contar depois de dois
  pings perdidos. O ● de um zumbi pode durar até a próxima vez que a sala acordar, o que é
  aceitável.
- **Voltar a ficar ●.** O ping não acorda a sala. Por isso, quem desbloqueia o celular (e
  a conexão ainda estava viva) manda um `presenca`, que acorda a sala e avisa todos na
  hora. Sem isso, o ○ ficava preso até alguém agir (achado no teste com celular real).

### 3.4 Armazenamento
Um registro por sala no armazenamento do Durable Object (SQLite, API `kv` síncrona):
`{ protocolo, codigo, jogo, criadaEm, ultimaAtividade, jogadores: [{ id, nome, chave }],
proximoJogador, estado, versao }`. Os ids dos jogadores são `j1`, `j2`... na ordem de entrada.
Cada ação grava o registro inteiro antes de avisar os celulares. Os estados são pequenos,
e o próprio jogo limita o que guarda (o Mural mantém os últimos 100 recados).

**Bug numa regra não trava a sala.** Uma ação cujo `aplicar` lança um erro inesperado é
recusada; uma ação cujo resultado faria a `visao` de alguém lançar também é recusada, antes
de ser gravada. E se mesmo assim a visão falhar para um jogador, os outros continuam recebendo.

**Ninguém sai da lista de jogadores enquanto a sala existe.** Quem sai ou cai aparece como
○ e pode retomar o lugar. Assim, os ids guardados no estado do jogo (vez, times, rotação)
continuam válidos.

### 3.5 Limites
- Até 16 jogadores por sala; mensagem com até 8 KB.
- **Nome:** aparado, espaços repetidos viram um (`limparNome`), e então de 1 a 20
  caracteres. Dois nomes são o mesmo quando iguais ignorando maiúsculas (`mesmoNome`).
- Ações malformadas são recusadas com erro, nunca derrubam a sala.

## 4. Protocolo e identidade

### 4.1 Mensagens (JSON)
| Direção | Mensagem | Quando |
|---|---|---|
| celular → sala | `{ t: 'entrar', protocolo, nome, chave }` | Primeira mensagem de toda conexão. |
| celular → sala | `{ t: 'acao', acao }` | O jogador fez algo. |
| celular → sala | `{ t: 'presenca' }` | Voltou para o app com a conexão viva: "estou aqui" (3.3). |
| celular → sala | `ping` (texto) | A cada 25 s; resposta automática `pong`. |
| sala → celular | `{ t: 'bem-vindo', jogadorId }` | Entrou. |
| sala → celular | `{ t: 'estado', versao, sala, visao }` | A cada mudança, para cada um a **sua** visão. |
| sala → celular | `{ t: 'erro', codigo, mensagem }` | Ação recusada (a conexão continua: `mensagem-invalida`, `acao-invalida`, `precisa-entrar`) ou motivo de um fechamento (4.4). |

`sala` = `{ codigo, jogo, jogadores: [{ id, nome, conectado }] }`. A `chave` de cada
jogador nunca sai do servidor.

A cada mudança vai o estado completo (da visão de cada um), não só a diferença. É mais
simples e à prova de mensagens perdidas: o celular sempre fica igual ao servidor. O
cliente nunca reenvia ações: se uma ação se perdeu numa queda, a tela não muda e a pessoa
toca de novo.

### 4.2 Identidade por aba
O **celular** cria a própria `chave` secreta (128 bits de `crypto.getRandomValues`; não
`randomUUID`, que não existe fora de HTTPS, como num teste pela rede local) e a guarda no
**sessionStorage** antes da primeira conexão. O sessionStorage é por aba (decisão do
PLANO.md, 6.1: duas abas = dois jogadores, para testar sem três celulares).

No `entrar`, a sala decide, nesta ordem:
1. **Chave conhecida** → é esse jogador; retoma o lugar.
2. **Nome de um jogador desconectado** → retoma o lugar dele; a chave nova substitui a antiga.
3. **Nome de um jogador conectado** → recusa: nome em uso (4009).
4. Senão → jogador novo (se a sala não estiver cheia).

Para o "Voltar para a sala" da home, o aparelho guarda no **localStorage** só
`{ codigo, nome }` da última sala (o nome como está na sala). É apagado no × do cartão, ou
quando a sala não existe mais. **Só o toque nesse botão** reaproveita o nome lembrado: um
link da sala aberto em outra aba pergunta o nome, em vez de entrar sozinho como outra pessoa.

### 4.3 Reconexão
| Situação | O que acontece |
|---|---|
| Rede caiu / celular bloqueou | O cliente reconecta sozinho (0,5 s, 1 s, 2 s... até 8 s) com a mesma chave e retoma o mesmo lugar. Uma conexão que não abre em 10 s é refeita. |
| Voltou para o app ou para a internet | O cliente não confia no socket aberto: manda um `ping` na hora e, sem `pong` em 3 s, derruba e reconecta. Uma conexão presa abrindo é refeita na hora. Sem a tela parada esperando. |
| Conexão "zumbi" (sem nenhum sinal) | Sem `pong` em 10 s após um `ping`, o cliente derruba e reconecta. |
| O mesmo jogador abre uma conexão nova com a antiga ainda aberta | A nova vence; a antiga é fechada com 4001 e **não** reconecta sozinha (4.4). |
| App fechado (o sessionStorage se perdeu) | "Voltar para a sala 4821 como Ana" na home → entra pelo nome (4.2, passo 2). |

Retomar pelo nome é a escolha prática para um jogo de festa: não exige conta, e o pior
caso (alguém "pegar" o lugar de quem caiu, digitando o mesmo nome) é uma brincadeira de
mesa, não um problema de segurança.

### 4.4 Fechamentos definitivos
Um fechamento com código **4000–4999** quer dizer "não tente de novo". Qualquer outro
(queda de rede, 1006) faz o cliente reconectar.

| Código | Motivo | O cliente mostra |
|---|---|---|
| 4001 | Esta vaga foi aberta em outra aba ou aparelho | "Aberta em outro lugar" + botão **Usar aqui** (reconecta de propósito) |
| 4004 | A sala não existe ou acabou | "Essa sala acabou" → volta ao catálogo; esquece a sala |
| 4009 | Nome em uso ou inválido (o `erro` antes do fechamento diz qual) | Pede outro nome |
| 4013 | Sala cheia | "Sala cheia" |
| 4026 | Versão do app diferente da do servidor | "Atualizando o app…" e busca a versão nova (com botão Recarregar, se demorar) |

**Versão do protocolo:** `PROTOCOLO = 1` em `contrato.ts`, enviado no `entrar`. Aumenta à
mão quando mudar o formato das mensagens ou das ações/visões de um jogo. Assim, depois de
um deploy, um celular com o app antigo não conversa com regras novas sem perceber.

## 5. O contrato online (o que um jogo implementa)

```ts
interface Jogador { id: string; nome: string; conectado: boolean }

interface Contexto {
  autor: string;                 // quem fez a ação
  jogadores: readonly Jogador[];
  agora: number;                 // relógio do servidor
  aleatorio: () => number;       // sorteios (Papelito embaralha palavras)
}

interface RegrasOnline<Estado, Acao, Visao> {
  inicial(): Estado;
  lerAcao(entrada: unknown): Acao;                      // valida o que veio da rede
  aplicar(estado: Estado, acao: Acao, ctx: Contexto): Estado;  // lança AcaoInvalida
  visao(estado: Estado, para: string, jogadores: readonly Jogador[]): Visao;
}
```

- **Regras puras:** sem rede, sem tela, sem `Math.random` nem `Date.now` direto (vêm do
  `ctx`). Na Fase 2, o mesmo `aplicar` roda no celular, no modo de um aparelho.
- **`lerAcao` é obrigatório:** tudo o que chega da rede é suspeito.
- **`visao`** decide o que cada um vê (o recado secreto, a palavra do Papelito).
- **Tempo (nota para a Fase 3):** o cronômetro do Papelito não precisa de nada novo. O
  estado guarda quando o turno acaba; `tempoEsgotado` é uma ação comum que qualquer celular
  conectado pode enviar, e o `aplicar` só aceita quando `ctx.agora` (relógio do servidor)
  já passou do fim. Funciona mesmo se o celular de quem dá a dica bloquear.

O **kit** ganha `sala` quando o modo é vários aparelhos (tipos em `src/core/jogo.ts`):

```ts
kit.sala = {
  codigo,
  atual,                         // imutável: um objeto novo a cada mudança
  enviar(acao),
  assinar(aoMudar) → cancelar,   // e useSala(kit.sala) para jogos em React
}

kit.sala.atual = {
  status,     // 'conectando' | 'conectado' | 'reconectando' | 'encerrada'
  eu,         // meu jogadorId
  jogo, jogadores, visao,
  fim,        // por que a sala acabou para este aparelho (status 'encerrada')
  aviso,      // última ação recusada, ou enviada sem conexão: { mensagem, em }
}
```

- `kit.sair()` numa sala também fecha a conexão (o "Voltar para a sala" continua no catálogo).
- Quando a sala termina (`fim`), o shell tira o jogo da tela e mostra o motivo; o jogo não
  precisa tratar isso.
- Enquanto reconecta, o shell mostra a faixa "Reconectando…" por cima do jogo.

## 6. O Mural

| | |
|---|---|
| Estado | `{ recados: [{ id, autor, texto, para? }], vez: jogadorId \| null, proximoRecado }` (últimos 100 recados) |
| Ações | `postar { texto (1–280), para? }` · `vez` |
| Visão | Recados públicos + secretos em que eu sou autor ou destinatário (com `secreto: true`) · de quem é a vez |
| Vez | Ação única `vez`. Se ninguém tem a vez, ou quem tem está ○, o autor pega a vez. Se o autor tem a vez, ela vai para o próximo jogador ● na ordem de entrada (ou fica com ele, se não houver outro). Senão, recusada. |

Tela: código da sala em destaque, quem está na sala (● conectado / ○ caiu), recados, campo
para escrever, escolha "para todos / só para Fulano", e o botão **Pegar a vez** /
**Passar a vez**. A tela ocupa a altura do celular e só a lista rola, como num app de
conversa: fica colada no fim (inclusive quando o teclado abre), e quem rolou para cima para
ler não é puxado de volta por recados dos outros.

## 7. Decisões e porquês

- **Uma lista de regras no Worker (`worker/jogos.ts`).** O "adicionar um jogo = criar uma
  pasta" vale para o app. O Worker é empacotado por outra ferramenta, que não descobre
  pastas sozinha. Um jogo online acrescenta uma linha a essa lista.
- **Lógica da sala separada do Durable Object.** O Durable Object só lida com conexões e
  disco; o motor é puro e ganha testes automáticos (Vitest) sem precisar de servidor.
- **Estado completo a cada mudança.** Mais simples que mandar diferenças, e corrige sozinho
  qualquer mensagem perdida.
- **Sem lobby genérico no shell, por enquanto.** O jogo recebe a sala já conectada e mostra
  quem está nela. O lobby do Papelito (escolher times) é específico dele. Se dois jogos
  repetirem o mesmo lobby, ele vira peça do shell.
- **Durable Objects com SQLite, declarados em `exports`** (`storage: "sqlite"`), a forma
  atual do wrangler. Excludente com `migrations`: nunca misturar as duas.

## 8. Desenvolvimento e testes

- `npm run dev`: o Vite repassa `/api` (inclusive WebSocket) para o Worker local
  (`npm run dev:worker`, porta 8787).
- `npm test`: testes do motor da sala e das regras do Mural.
- **Teste com duas abas** no navegador (`npm run previa`): criar, entrar pelo código,
  recados, recado secreto, vez, recarregar uma aba, fechar e voltar pelo nome.
- **Pronto quando** (PLANO.md 6.1): 3 ou mais celulares reais numa sala, recados normais e
  secretos chegando certo, e um celular que fecha o app e volta encontra tudo como deixou.

## 9. Revisão do desenho

Antes de codar, 4 revisores independentes criticaram a primeira versão deste desenho
(Durable Objects, celulares e reconexão, generalidade do contrato, simplicidade e abuso),
e cada crítica passou por um verificador cético. **Entraram** (já incorporadas acima):
conexões zumbi detectadas no servidor (3.3), fechamentos definitivos com código (4.4),
alarme de limpeza sempre armado (3.2), versão do protocolo (4.4), `exports` no lugar de
`migrations` (7), chave criada pelo celular (4.2), "Voltar para a sala" no localStorage
(4.2), ping ao voltar para o app (4.3), sala conta como jogo na tela (2), ninguém sai da
lista de jogadores (3.4), nomes normalizados (3.5), ação única de vez no Mural (6).

**Ficaram de fora, de propósito:**
- *Eventos por tempo no contrato:* o `ctx.agora` já resolve o cronômetro (nota na seção 5).
- *Número de sequência nas ações:* o cliente nunca reenvia, e o estado completo corrige a tela.
- *Limite de ritmo por IP e CSP:* exagero para um site ainda sem público; dá para acrescentar
  depois sem retrabalho (o Worker tem `ratelimits`).

## 10. Implementação e testes

**Testado com várias abas** (cada aba é um jogador) contra o Worker local:
criar sala, entrar pelo código e por link direto, recados públicos e secretos (cada um vê o
certo), vez (pegar, passar dando a volta, recusar), recarregar a aba volta sozinho, a sala
sobrevive a um reinício do servidor, fechar a aba marca ○ na hora, reabrir e entrar com o
mesmo nome retoma o lugar (com o histórico), "Voltar para a sala", Sair, "aberta em outro
lugar" + Usar aqui, sala de outra versão descartada (4004), e, por WebSocket cru: mensagem
inválida, ação antes de entrar, versão errada (4026), nome em uso e nome inválido (4009),
sala inexistente (4004), ações recusadas sem derrubar a conexão, rotas HTTP 400/404/405/426.
O layout do Mural foi conferido com 30 recados no tamanho de celular.

**Bugs encontrados nesses testes e corrigidos:**
- Um `useEffect` escrito como expressão devolvia a Promise do `scrollIntoView` ao React, que
  quebrava no segundo recado. Daí veio a rede de segurança do `comReact`: um jogo que quebra
  mostra uma saída, em vez de uma tela em branco.
- Um link da sala aberto em outra aba entrava sozinho com o nome lembrado (de outra pessoa).
- O nome inválido mandava duas mensagens de erro, e a segunda (errada) prevalecia.

**Revisão de código** (4 lentes, cada achado verificado): entraram a sala de 6 horas (3.2),
o descarte de salas de outra versão (3.2), a proteção contra bugs na visão (3.4), o prazo
para abrir a conexão (4.3), a lista de recados de app de conversa (6) e ajustes menores.

**Teste com celular real (Android + PC):** recados, recado secreto entre 3, fechar o app e
voltar, e instalar na tela de início funcionaram. O teste achou duas coisas, já corrigidas:
o ○ ficava preso depois de desbloquear o celular (agora o `presenca`, 3.3), e o Sair
apagava o "Voltar para a sala" (agora ele fica).

**Falta testar com celulares reais** (critério de pronto, seção 8): conexão perdida em modo
avião, voltar do segundo plano, troca de Wi-Fi para 4G e um deploy com uma sala aberta.
