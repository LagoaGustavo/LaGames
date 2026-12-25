# LaGames — Plano Base

> Documento vivo. Antes de codar, decidimos aqui **o quê** e **por quê**.
> Cada decisão tem um status: ✅ decidida · 🟡 proposta (aguardando aval) · ❓ em aberto.

---

## 1. Visão

**LaGames é um PWA que reúne num só lugar jogos que eu gosto de jogar com amigos (ou sozinho).**

- Instala no celular como um app, abre rápido, funciona offline quando o jogo permite.
- Cada jogo é uma peça independente: entra e sai do catálogo sem mexer no resto.
- Começamos pela **plataforma** (LaGames), não por um jogo. O Papelito é o primeiro
  inquilino, não o dono da casa.

### Por que recomeçar do zero
O projeto anterior nasceu como "Papelitos" e virou LaGames no meio do caminho — a
estrutura carregava a cara de um jogo só. Desta vez a ordem é inversa: primeiro a casa,
depois os moradores. Não reaproveitamos código do repositório antigo; só as **regras do
Papelito** (que são conhecimento de jogo, não código).

---

## 2. O conceito central: modos de jogo

Todo jogo do LaGames se encaixa em um ou mais **modos**:

| Modo | O que é | Exemplos |
|---|---|---|
| 📱 **Um aparelho** | Tudo acontece num celular só: solo, ou passando de mão em mão (*pass-and-play*). | Sudoku (solo), Papelito (passa o celular) |
| 📲 **Vários aparelhos** | Cada jogador no próprio celular, conectados numa sala online. | Truco, Papelito (cada um no seu) |

✅ **Decisão: o modo é uma propriedade do jogo e é escolhido dentro do jogo.**

- **Por quê:** o Papelito existe nos dois modos. Se o app tivesse duas áreas com jogos
  separados, ele seria duplicado. Em vez disso, existe **um catálogo**, cada jogo declara
  quais modos suporta, e a escolha acontece ao abrir o jogo.
- **Por que escolher e não detectar:** um grupo pode ter vários celulares na mesa e mesmo
  assim preferir passar um só (bateria, internet, ou porque é mais divertido).

### Fluxo ao abrir um jogo

```
Abrir jogo
  ├─ suporta só um modo ──────────────→ vai direto para esse modo
  └─ suporta os dois → "Um celular ou vários?"
        ├─ Um celular ───────────────→ setup do jogo
        └─ Vários ───────────────────→ cria sala (código) → lobby → setup do jogo
```

- **Sudoku** (só um aparelho): abre direto no jogo.
- **Truco** (só vários): abre direto na criação de sala.
- **Papelito** (os dois): pergunta antes.

### A home ✅

- **Catálogo único com filtro:** Todos · 📱 Um celular · 📲 Vários. Cada jogo mostra selos
  com os modos que suporta, para ninguém abrir um jogo esperando outra coisa.
- **Botão "Entrar em sala":** para quem foi convidado. Digita o código e cai direto no
  lobby certo. O código já sabe de qual jogo é a sala, então o convidado não precisa
  procurar o jogo.

### Salas ✅

- **Código de 4 números** (ex.: `4821`). 10 mil combinações bastam para o nosso volume.
- O servidor só entrega códigos livres e libera o código quando a sala acaba ou fica
  abandonada.
- Quem cria a sala entra pelo jogo; quem é convidado entra pelo botão da home.

### Um jogo, duas apresentações

Um jogo com os dois modos **não é dois jogos**. Ele tem três camadas:

| Camada | Muda entre os modos? | Exemplo no Papelito |
|---|---|---|
| **Regras** | Não: escritas uma vez | Rodadas, pontos, pular, rotação de quem dá a dica |
| **Quem roda as regras** | Sim, mas é responsabilidade do LaGames, não do jogo | O próprio celular, ou o servidor da sala |
| **Telas** | Sim: uma versão por modo | Passar o celular e esconder a tela, ou cada um digitar no seu |

Componentes visuais (placar, cronômetro, roleta, cartão da palavra) são compartilhados
entre as telas dos dois modos.

---

## 3. Princípios de arquitetura

### 3.1 Regras separadas da tela 🟡
Cada jogo tem sua **lógica pura**: `estado + ação → novo estado`
(ex.: `acertou`, `pular`, `tempoEsgotado`). Essa lógica não sabe nada de tela, de rede ou
de quantos celulares existem.

- **Por quê:** é isso que permite o mesmo jogo rodar em um ou vários aparelhos. Também
  torna as regras testáveis sem abrir o navegador, e o save fica trivial (é só guardar o
  estado).

### 3.2 Quem roda a lógica muda; a lógica não 🟡
- **Um aparelho:** a lógica roda no próprio celular.
- **Vários aparelhos:** a lógica roda num **servidor (a sala)**. Os celulares só enviam
  ações e recebem o estado atualizado.

- **Por quê servidor e não "o celular de quem criou a sala":** se o host fecha o app ou
  perde sinal, a partida morre. E num jogo com cartas escondidas (Truco), se o estado
  completo estiver num celular, dá para espiar.

### 3.3 Cada jogador vê só o que pode ver 🟡
O servidor entrega a cada jogador a **sua visão** do estado:
- Truco: cada um vê as próprias cartas.
- Papelito: quem dá a dica vê a palavra, os outros veem o cronômetro e o placar.

- **Por quê:** a informação oculta fica protegida na origem, não "escondida na tela".

### 3.4 Jogos são plugins ✅
Cada jogo é uma pasta em `src/games/<id>/` com:
- `manifest.ts`: cartão de identidade leve (nome, emoji, jogadores, modos suportados). O
  catálogo encontra sozinho todo `manifest.ts`, então não há lista para atualizar;
- o **módulo** do jogo (regras + telas), que só é baixado quando alguém abre o jogo. O
  manifest aponta para ele com `carregar: () => import('./jogo')`. Sem `carregar`, o
  jogo aparece como "Em breve".

- **Por quê:** adicionar um jogo = criar uma pasta. O app não engorda a cada jogo novo e
  um jogo quebrado não derruba os outros. O passo a passo está no README.

### 3.5 O shell não sabe regra de jogo nenhuma ✅
O "shell" (home, catálogo, salas, saves, instalação do PWA) oferece serviços para os
jogos, mas nunca contém `if (jogo === 'papelito')`.

### 3.6 Cada jogo escolhe como se desenha ✅
O LaGames vai receber jogos muito diferentes entre si: listas e botões (Papelito), grades
(Sudoku), cartas animadas (Truco), e talvez jogos de ação em canvas. Nenhuma biblioteca de
interface é a melhor para todos eles.

Por isso o contrato entre o LaGames e um jogo **não depende de biblioteca**. O LaGames
entrega ao jogo um **espaço na tela** e um **kit de serviços** (salvar, sala online, sair);
o jogo desenha ali como quiser e devolve uma função para se desmontar:

```ts
montar(espaço, kit) → desmontar()
```

- **Padrão da casa: React.** O shell é feito em React, e os jogos usam React por padrão
  (com um atalho pronto para isso). É a biblioteca com o maior ecossistema, a mais
  documentada e a que mais tem componentes prontos.
- **Escape livre:** um jogo que precise de outra coisa (canvas puro, um motor de jogo como
  Phaser, Svelte...) usa o mesmo `montar`, sem pedir permissão ao shell.
- **Por quê:** é o que dá o maior controle possível. Trocar a interface de um jogo nunca
  obriga a mexer no LaGames nem nos outros jogos.
- **O espaço já desconta notch e barra de gestos:** o jogo pode desenhar até a borda sem
  se preocupar com o iPhone.
- **O kit hoje** tem `modo`, `sair()` e, no modo vários aparelhos, `sala` (já conectada;
  ver [fase-1-salas.md](fase-1-salas.md), seção 5). Ganha salvar partida na Fase 2.
- **Rede de segurança:** um jogo em React que quebra mostra uma saída ("Tentar de novo" /
  "Sair do jogo"), nunca uma tela em branco. Um jogo quebrado não derruba o LaGames.

### 3.7 Voltar e sair ✅
- **"←" e o botão voltar do celular** voltam uma tela, sempre pelo histórico.
- **`kit.sair()`** desfaz todo o caminho até o catálogo, para o voltar do celular nunca
  reabrir o jogo de onde a pessoa acabou de sair.

### 3.8 Atualizações do app ✅
Quando uma versão nova é publicada, o app se atualiza sozinho: recarrega assim que a
versão nova chega, **mas nunca no meio de um jogo** (nem dentro de uma sala). Com um jogo
na tela, espera a pessoa sair. A exceção é a sala avisar que o app está velho demais para
as regras dela: aí ele se atualiza na hora.

- **Por quê:** a versão nova apaga os arquivos da antiga, inclusive o código dos jogos.
  Uma aba esquecida na versão velha não conseguiria abrir nenhum jogo.

---

## 4. Stack

| Peça | Escolha | Por quê | Status |
|---|---|---|---|
| Hospedagem | **Cloudflare** | Foi prática no projeto anterior; deploy simples; grátis no nosso volume. | ✅ |
| Servidor e salas | **Cloudflare Worker + Durable Objects** | Um único Worker serve o app e as salas. Cada sala é um Durable Object: um "mini-servidor" com estado próprio e WebSocket, ideal para partidas em tempo real. Sem servidor para manter. Desenho: [fase-1-salas.md](fase-1-salas.md). | ✅ |
| Testes | **Vitest** | Testa a lógica pura (motor das salas, regras dos jogos) sem navegador nem servidor. Roda em todo build. | ✅ |
| Linguagem | **TypeScript** | Os contratos entre shell, jogos e servidor ficam explícitos e checados. A mesma lógica de jogo roda no navegador e no Worker. | ✅ |
| Build | **Vite** | Rápido, padrão de mercado, plugin de PWA pronto. | ✅ |
| Interface | **React** no shell e como padrão dos jogos; cada jogo pode usar outra coisa | Maior liberdade: ver 3.6. | ✅ |
| Idioma | **Só português** | Foco. Textos não serão preparados para tradução por enquanto. | ✅ |
| PWA | **vite-plugin-pwa** | Gera manifest e service worker (offline e instalação). Ícones gerados a partir de `public/icone.svg`. | ✅ |
| Rotas | **Hash** (`#/jogo/papelito`) | Funcionam offline e em qualquer hospedagem, sem configuração. | ✅ |
| Saves locais | **localStorage** (`kit.save`, um save por jogo e modo) | "Continuar partida" sem conta e sem internet. O jogo valida o que lê (versão própria). | ✅ |

---

## 5. Estrutura de pastas

Já existem (Fases 0 e 1): `docs/`, `src/core` (com `sala/`), `src/net`, `src/shell`,
`src/games/` (o Mural completo; os outros só com manifest), `worker/` e `public/`. O resto
chega com as fases.

```
LaGames/
  docs/
    PLANO.md              ← este documento
    jogos/
      papelito.md         ← regras de cada jogo (visão do jogador) — Fase 2
  src/
    shell/                home, catálogo, telas comuns
    core/                 contrato de jogo, catálogo, rotas, atualização (e saves)
    core/sala/            contrato e motor das salas (rodam no celular e no servidor)
    net/                  conexão com as salas: WebSocket, identidade, API
    games/
      papelito/
        manifest.ts       cartão de identidade (leve)
        jogo.tsx          entrada do jogo (o que `carregar` importa)
        regras.ts         regras puras — valem para os dois modos
        telas/
          comuns/         placar, cronômetro, roleta, cartão da palavra
          um-aparelho/    fluxo "passa o celular"
          varios-aparelhos/  fluxo "cada um no seu"
      sudoku/ …
      truco/ …
  worker/                 Cloudflare Worker + Durable Object da sala
  public/                 ícones do PWA
```

---

## 6. Roadmap

Cada fase termina com algo **usável e publicado**.

| Fase | Entrega | O que ela prova |
|---|---|---|
| **0 — Fundação** ✅ (no ar em lagames.lagames.workers.dev) | Shell do PWA no ar na Cloudflare: home, catálogo com filtro e selos de modo, jogos "Em breve", instalável. | O pipeline funciona de ponta a ponta. |
| **1 — Salas online** ✅ (no ar; testada com celulares reais) | Motor de salas genérico + o **Mural** (app de teste) usando ele. | A parte mais difícil e arriscada funciona antes de qualquer jogo depender dela. |
| **2 — Papelito em um aparelho** ✅ (no ar; jogado em celulares reais) | Papelito completo passando o celular, com save. | O contrato de jogo e a separação entre regras e tela funcionam. |
| **3 — Papelito em vários aparelhos** ✅ (no ar; jogado em celulares reais — [fase-3-papelito.md](fase-3-papelito.md)) | Papelito cada um no seu, sobre as salas da Fase 1. | As mesmas regras da Fase 2 rodando no servidor; visão por jogador. |
| **4 — Sudoku** 🟡 (no ar desde a v0.1.12; falta medir na Bancada e jogar em celular real — [fase-4-sudoku.md](fase-4-sudoku.md)) | Sudoku 9×9 num celular, offline: 5 níveis pela técnica exigida, puzzle do dia, dicas que ensinam. | Um jogo solo com motor próprio (gerador e avaliador) cabe no contrato e roda bem no celular. |
| **5 — Truco** 🟡 (no ar; falta o teste de mesa com 5 celulares e a mão com TalkBack — [fase-5-truco.md](fase-5-truco.md)) | Truco Paulista em 4 celulares na mesma roda, 2 duplas, com espectadores, arremessos e revanche. | Um jogo de cartas escondidas, com gritos ao vivo e quedas, roda justo sobre as salas. |
| **6 — Letras** 🟡 (no ar desde 22/12/2026; falta jogar em celular real — [fase-6-palavra.md](fase-6-palavra.md)) | A palavra de 5 letras: palavra do dia e jogo livre num celular, sem internet, e corrida até N acertos em até 16 celulares. | Um jogo com lista de palavras própria e segredo fora do repositório público cabe no contrato, nos dois modos. |
| **7 — Connect** 🟡 (no ar desde 22/12/2026; falta jogar em celular real — [fase-7-connect.md](fase-7-connect.md)) | Ligar pares da mesma cor cobrindo o tabuleiro, num celular, offline: 5 tamanhos, 4 níveis, desafio do dia, dicas que explicam. | Um jogo de gesto contínuo (arrastar) responde na hora no celular. |
| **8 — Mahjong** 🟡 (no ar desde 24/12/2026; falta jogar em celular real — [fase-8-mahjong.md](fase-8-mahjong.md)) | Paciência de peças num celular, offline: 24 formações em 2 tamanhos, espaço de 4 lugares, sempre dá para terminar, próxima mesa na hora, desafio do dia, folhetos de cordel (a versão 2, com isso, está construída e ainda não publicada). | Um gerador que garante mesa com saída roda fora da tela, e o desafio sai igual em qualquer celular. |
| **9 — Ciranda** 🟡 (no ar desde 24/12/2026; falta jogar em celular real — [fase-9-cruzadinha.md](fase-9-cruzadinha.md)) | Letras em círculo que formam palavras e enchem uma cruzadinha, num celular, offline: 5 a 7 letras, 3 a 12 palavras, jogo livre e desafio do dia. | Uma cruzadinha feita na hora, com lista de palavras própria, sai boa e rápida no celular. |
| **Depois** | Novos jogos, um de cada vez (Truco Mineiro, ...). A lista cresce sempre. | Adicionar um jogo é barato e não toca no shell. |

✅ **Foco atual: jogar o Letras em celular real** (o Papelito está pronto nos dois modos; o Sudoku está no ar; o Truco está no ar e espera o teste de mesa).

✅ **Por que as salas vêm antes do primeiro jogo:** a parte online é a mais difícil e a
mais desconhecida (servidor, conexão, gente entrando no meio, celular sem sinal). O
Papelito em um aparelho é só regras e telas. Atacamos o risco primeiro, com algo
descartável, em vez de descobrir problemas de rede no meio de um jogo de verdade. Com as
salas prontas, cada jogo novo vira "só" escrever regras e telas. Custo aceito: o primeiro
jogo de verdade chega uma fase mais tarde.

### 6.1 O Mural — app de teste das salas (Fase 1)

Um app simples, feito para exercitar **tudo** o que o Papelito em vários aparelhos vai
precisar.

✅ **O Mural é um jogo como os outros:** uma pasta em `src/games/mural/`, com manifest e o
mesmo contrato, e só o modo 📲 Vários celulares. Se ele precisar de algo que um jogo comum
não tem, o contrato está errado, e é melhor descobrir agora do que no Papelito.

✅ **Visível no site publicado como "🧪 Mural (teste)".** O site ainda não tem público, e o
objetivo do Mural é ser testado em celulares de verdade. Ele sai do catálogo quando o
Papelito em vários aparelhos estiver pronto (Fase 3).

✅ **Identidade do jogador por aba, não por navegador.** Duas abas do mesmo navegador
precisam ser dois jogadores diferentes; é assim que a sala é testada sem três celulares.
No celular isso não muda nada: cada aparelho já é uma pessoa.

| No Mural | O que isso testa | Onde o Papelito vai usar |
|---|---|---|
| Criar sala → código de 4 números; outro entra pelo "Entrar em sala" | Criação de sala, código, botão da home | Igual |
| Lista de quem está na sala | Lobby, entrada e saída de jogadores | Escolher times |
| Cada um posta um recado; aparece em todos os celulares | Ação → servidor → todos atualizados | "Acertei", "pular" |
| **Recado secreto:** um recado que só uma pessoa vê | Cada jogador vê só o que pode ver | Só quem dá a dica vê a palavra |
| Fechar o app e voltar | Reconexão sem perder nada | Celular bloqueado no meio do turno |
| Um "toque" que passa a vez entre os jogadores | Turnos | Quem dá a dica agora |

**Por que um mural e não um editor de texto compartilhado:** num editor, duas pessoas
digitam no mesmo texto ao mesmo tempo, um problema (edição colaborativa) que nenhum jogo
tem. Jogos funcionam por **ações** (`celular envia ação → servidor aplica a regra → todos
recebem o estado novo`), e o Mural funciona exatamente assim. O que construirmos para ele
é o motor real dos jogos.

**Cuidado de design:** o Mural é um *cliente* das salas, não o *dono* delas. O motor de
salas nasce genérico, no formato "regras + ações" (seção 3), e o Mural é só o primeiro
"jogo" a usá-lo. Nada no motor pode saber o que é um recado.

**Pronto quando:** 3 ou mais celulares numa sala, recados e recados secretos chegando
certo, e um celular que fecha o app e volta encontra tudo como deixou.

---

## 7. Fora de escopo (por enquanto)

- Contas, login e perfis: o jogador se identifica só por um nome na sala.
- Ranking e histórico entre partidas.
- Jogar contra o computador (bots).
- Lojas de app (o PWA basta).
- Outros idiomas além do português.

---

## 8. Perguntas em aberto ❓

1. **Visual:** identidade (cores, estilo) fica para depois do core. A Fase 0 usa um visual
   neutro e provisório.
2. **Papelito em vários aparelhos:** as regras do modo "cada um no seu" ainda precisam ser
   escritas (quem vê o quê, como funciona o turno). Precisa estar pronto antes da Fase 3.
