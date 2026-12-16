# Fase 3 — Papelito em vários celulares (plano técnico)

> Status: 🟡 pronta e jogada de ponta a ponta com 4 abas no navegador (preparação, roleta,
> turnos, pausa para todos, ausente com alarme, 4 rodadas, vitória); passou por revisão de código
> com 4 lentes (5 problemas corrigidos). Falta a partida em celulares reais. Decisões na seção 9.
> Base: as regras da Fase 2 ([fase-2-papelito.md](fase-2-papelito.md)) sobre as salas da
> Fase 1 ([fase-1-salas.md](fase-1-salas.md)). Design do jogo: [jogos/papelito-design.md](jogos/papelito-design.md).

Cada pessoa joga no próprio celular. As regras são as mesmas e já seguem o contrato das salas
(`RegrasOnline`). O que muda é **onde** elas rodam (no servidor, dentro da sala) e **o que
cada celular vê**.

## 1. O que já existe e é reaproveitado

| Peça | Fase | Uso na Fase 3 |
|---|---|---|
| `regras.ts` (`regrasDoPapelito`) | 2 | Roda no servidor sem mudar a lógica; ganha a visão por jogador e a checagem de autor. |
| Telas, som, efeitos, CSS | 2 | As mesmas peças, escolhidas pelo papel de cada um (seção 5). |
| Salas: motor, Durable Object, cliente, reconexão, presença ●/○ | 1 | Sem mudança de desenho; ganham o relógio da sala (seção 4). |
| `kit.sala`, `useSala`, card "Voltar para a sala" | 1 | O Papelito usa como o Mural usa. |

## 2. O que muda na sala (motor e servidor)

Duas coisas que o Mural nunca precisou:

1. **Ações no tempo certo (relógio da sala).** O turno tem de acabar mesmo se o celular de quem
   joga travar ou perder a conexão. As regras ganham uma função opcional
   `prazo(estado): number | null` ("me acorde a tal hora"). O Durable Object tem um alarme só, então
   ele passa a ser armado no **menor** entre o prazo do jogo e a limpeza de 30 min. Quando o
   alarme toca no prazo, a sala aplica a ação `{ tipo: 'prazo' }` com o autor especial `sala`.
   No Papelito, isso vira o `tempoEsgotado`.
2. **Hora do servidor na mensagem.** A mensagem `estado` passa a levar `agora` (relógio do
   servidor). Cada celular calcula a diferença para o próprio relógio (a mensagem que chegou
   mais rápido entre as últimas, mais metade do tempo de ida e volta do ping; `src/net/relogio.ts`)
   e mostra o cronômetro pelo `fimEm` do servidor. Assim todos os celulares batem.

As duas mudam o formato das mensagens: **`PROTOCOLO` passa de 1 para 2**. Celulares com o app
antigo são avisados para atualizar (isso já existe), e salas abertas na versão 1 acabam.

## 3. Regras: autor e visão

### 3.1 Quem pode fazer o quê (checado no servidor com `ctx.autor`)

| Ação | Quem pode |
|---|---|
| `configurar`, `fecharPote`, `revanche` | o anfitrião (decisão A) |
| `escrever` | cada um, só as próprias palavras; o nome vem da sala (não se digita de novo) |
| `comecarTurno`, `acertou`, `pular`, `voltar` | só quem dá a dica |
| `desmarcar` | quem deu a dica daquele turno (decisão B) |
| `pausar` | qualquer um; a pausa vale para todos |
| `entendi`, `seguir`, `proximaRodada`, `empate` | qualquer um (o primeiro toque vale) |
| `passarVez` (ausente, nova) | qualquer um, com as condições da seção 6 ("Esperar" é só não fazer nada) |
| `prazo` (nova) | só a sala (`AUTOR_DA_SALA`), quando chega o `fimEm` do turno |
| `tempoEsgotado` | continua valendo, com a tolerância de 300 ms (encerra mais rápido; o `prazo` garante) |

No modo um celular, o autor é sempre `local` e pode tudo, como hoje.

### 3.2 O que cada um vê (`visao`)

Hoje a visão devolve o estado inteiro. Na Fase 3 ela **tira o texto** de todo papelito que a
pessoa não pode ver:

- **Preparação:** só as próprias palavras; dos outros, só "Fulano já escreveu, N papelitos".
- **Turno:** quem dá a dica recebe a palavra da vez e a que pulou (para o Voltar). Os outros
  recebem só o tempo, a contagem do pote e o placar.
- **Resumo do turno e fim de rodada:** todos veem as palavras acertadas (elas foram ditas em voz
  alta). As que continuam no pote continuam escondidas.
- **Depois da rodada 1** ("Elas vão voltar"): todos veem todas, como no design.

Como o texto nem chega ao celular, não dá para espiar pelo navegador. A visão ganha também
`eu` (meu id, meu time, meu papel nesta tela).

**Cuidado com a ordem do pote:** depois da rodada 1 todos conhecem o texto de todos os papelitos.
Se a visão mostrasse `pote[0]` (o id da palavra na tela) a quem não dá a dica, bastaria ligar o
id ao texto para descobrir a palavra. Por isso, para quem não dá a dica durante o turno, o pote
vira só uma contagem (ids trocados por marcadores) e o `pulado` some.

### 3.4 A forma da visão (o contrato entre regras e telas)

Para as telas da Fase 2 continuarem servindo, a visão tem **a mesma forma do estado**, com
campos a mais e textos escondidos:

```ts
interface VisaoDoPapelito extends EstadoDoPapelito {
  /** Quem está olhando: id da sala ('j1'...), ou 'local' no modo um celular. */
  eu: string;
  /** Id do anfitrião (null no modo um celular). */
  anfitriao: string | null;
}
// Papelito ganha `oculto?: true`: texto '' e autores [] quando não pode ser visto.
// No pote, para quem não pode saber a ordem: ids trocados por '?1', '?2'... (mesmo tamanho).
```

No modo um celular, `visao(estado, 'local')` devolve tudo, como hoje. A partida é "online"
quando o autor não é `local` (os jogadores vêm da sala, em `ctx.jogadores`).

### 3.3 Ações que dizem a palavra

`acertou`, `pular` e `voltar` passam a levar o id do papelito na tela. Com o atraso da rede, um
segundo toque que chega depois da troca de palavra é recusado em vez de cair na palavra
seguinte. A tela reage na hora (som, partícula, próxima carta) e se corrige se o servidor recusar.

## 4. Tempo

- `comecarTurno` grava `fimEm` com o relógio do servidor. O prazo da sala (seção 2) é esse `fimEm`
  mais uma tolerância de 300 ms. O celular de quem joga ainda envia o `tempoEsgotado` no zero
  (fecha o turno na hora); se ele cair ou travar, o `prazo` da sala encerra o turno sozinho.
- O 3·2·1 continua na tela de quem dá a dica, antes de enviar o `comecarTurno`. Os outros veem
  "Fulano vai começar…".
- Celular que volta à tela no meio de um turno recebe o estado e o cronômetro certo na hora.
- **Pausa automática:** só o celular de quem dá a dica pausa sozinho ao sair da tela (ligação,
  bloqueio). Os outros podem sair e voltar à vontade.

## 5. As telas por papel

As mesmas telas da Fase 2, escolhidas pela fase **e** pelo papel:

| Fase | Quem dá a dica | Time da vez (adivinha) | Outros times (fiscalizam) |
|---|---|---|---|
| Preparação | Cada um: time → escrever → "esperando os outros (3 de 6)". O anfitrião vê também configurar e fechar o pote. ||||
| Chamada | "É a sua vez" + segure para começar | "Fulano vai dar a dica" | "Vez do ▲" |
| Turno | Tela do turno completa | Cronômetro grande + contador de acertos | Cronômetro + "fiscalizem: gritem falta!" |
| Resumo, rodada, vitória | Iguais para todos (o primeiro Seguir vale) ||||

O fundo de cada celular toma a cor do **próprio** time, para cada um saber de que lado está.
Os efeitos de acerto tocam em cada celular. O som do cronômetro segue a decisão C: o crescendo
só no celular de quem dá a dica, a buzina do TEMPO! em todos.

## 6. Ausentes

A presença ●/○ já existe. Quando é a vez de alguém que está ○:

- A chamada mostra "Fulano saiu" para todos, com **Esperar Fulano** e **Passar a vez**.
- **Passar a vez** só aparece se o time continuar com pelo menos 2 pessoas presentes. Com o mínimo
  de 4 jogadores, só dá para esperar. Passar escolhe o próximo do mesmo time pela rotação justa;
  quem foi pulado não perde a vez nas próximas.
- **O alarme no celular de quem saiu** ("Fulano, é sua vez!") toca quando o app dele está aberto
  ou volta para a tela. Com o app fechado ou a tela bloqueada, um site não consegue tocar nada
  sozinho; para isso seria preciso notificação push (decisão E).

## 7. Peças e ordem de construção

1. **Sala:** `prazo` nas regras, alarme duplo, ação da `sala`, `agora` na mensagem, `PROTOCOLO = 2`.
   Testes no motor (relógio controlado).
2. **Regras do Papelito:** autor em cada ação, visão por jogador, ids nas ações do turno,
   esperar/passar a vez, entrar com o nome da sala. Testes com vários autores, ausentes e
   ações atrasadas.
3. **Registro no servidor:** `worker/jogos.ts` passa a ter o Papelito; o modo "Vários celulares"
   sai do "em breve".
4. **Telas por papel:** o `jogo.tsx` escolhe entre a partida local (Fase 2) e a sala, e as telas
   passam a ler a visão (com o papel) em vez do estado cru. Relógio ajustado pelo `agora`.
5. **Ausentes:** chamada com Esperar/Passar, alarme ao voltar.
6. **Teste:** várias abas no computador, depois celulares reais (como na Fase 1).

## 8. Pronto quando

- Uma partida completa com 4 a 6 pessoas, cada uma no seu celular, numa mesma sala.
- Ninguém vê palavra que não deveria (conferido também pela rede).
- O turno acaba na hora certa em todos os celulares, mesmo se o de quem joga cair.
- Alguém sai e volta no meio da partida, e continua sendo a mesma pessoa, no mesmo time.
- Ausente: esperar e passar funcionam, e o mínimo de 4 obriga a esperar.
- O modo um celular continua igual.

## 9. Decisões do dono (todas decididas)

| # | Pergunta | Decisão |
|---|---|---|
| A | Quem configura a partida, fecha o pote e chama a revanche? | ✅ **O anfitrião** (quem criou a sala). Se ele sair, passa para o próximo presente. |
| B | Quem pode desmarcar um acerto no resumo? | ✅ **Quem deu a dica.** Foi ele quem tocou; os outros só reclamam em voz alta. |
| C | O tique do cronômetro toca em todos os celulares? | ✅ **Decidido pelo dono: só no de quem dá a dica.** O crescendo inteiro (aviso, tiques, coração) toca só nele. Nos outros: o visual igual (tira, número, bordas pulsando, vibração) e a buzina do TEMPO!, que toca em todos. Motivo: seis celulares nunca tiquetaqueiam exatamente juntos (alguns centésimos de diferença, até 0,3 s no Bluetooth) e soaria como eco. |
| D | Quem pode pausar? | ✅ **Qualquer um**, e a pausa vale para todos. |
| E | Alarme do ausente com o app fechado? | ✅ **Sem notificação push por enquanto:** o alarme toca quando a pessoa abre o app. Push dá bem mais trabalho e no iPhone só funciona com o app instalado. Fica para depois, se fizer falta. |
| F | Alguém pode entrar depois que o pote fechou? | ✅ **Não, só assiste.** Entra na próxima partida (revanche). Entrar no meio exigiria escrever palavras novas e mexer no pote. |
