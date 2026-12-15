# Papelito — Design do jogo

> **Como o Papelito se apresenta:** identidade, todas as telas passo a passo, efeitos, sons,
> cronômetro e o que torna o jogo cativante. As **regras** estão em [papelito.md](papelito.md):
> este documento nunca muda uma regra sozinho; onde um ajuste toca uma regra, ele está na
> seção 11 como **decisão do dono**.
>
> Base: pesquisa sobre o que cativa jogadores em jogos de festa, game feel, "passa o
> celular" e o que a web consegue fazer em celulares reais (fontes na seção 12), e uma
> revisão por 4 críticos independentes (seção 13).
> Status: ✅ aprovado (decisões da seção 11 tomadas pelo dono). Plano técnico:
> [../fase-2-papelito.md](../fase-2-papelito.md).

---

## 1. Os 8 pilares

Tudo neste documento sai destes princípios. Se uma tela nova surgir, ela responde a eles.

1. **Jogando em minutos.** Nada de "preparar o jogo": padrões prontos, uma tarefa por tela,
   regra ensinada no momento em que passa a valer.
2. **Ninguém pode ter dúvida de quem é a vez.** A troca de mãos é uma cerimônia própria: a
   cor do time toma a tela e o **nome da pessoa** é o maior elemento.
3. **O segredo é sagrado.** A palavra nunca aparece antes de a pessoa certa estar com o
   celular, nem depois do tempo, nem na pausa, nem no "voltar".
4. **O cronômetro fala com os ouvidos.** O time olha para quem dá a dica, não para a tela. A
   tensão é sonora e cresce em degraus só no fim: dois terços do turno são respiráveis.
5. **Cada toque responde na hora; o espetáculo fica para os picos.** Acerto é rápido e
   gostoso (até 300 ms). Confete e fanfarra só nos poucos grandes momentos.
6. **Feito para a mão nervosa.** Botões enormes no alcance do polegar, sempre no mesmo lugar
   nas 4 rodadas, à prova de toque duplo e de esbarrão.
7. **A memória coletiva é o motor.** As palavras voltam com cerimônia, e quem as escreveu é
   celebrado ("essa foi minha!").
8. **Fechar no alto.** O fim do turno, da rodada e da partida é o que o grupo lembra: sempre
   uma nota positiva, um pódio e uma revanche rápida.

**Duas distâncias de leitura.** Cada tela é feita para UMA delas:

| Tipo | Quem lê | Distância | Regra |
|---|---|---|---|
| **SALA** | O grupo todo | 1 a 2 m | No máximo 3 elementos além do botão; o principal com ≥ 86 px |
| **MÃO** | Quem segura | 30 a 40 cm | Palavra de 40 a 64 px, ação no polegar |

---

## 2. Identidade visual — direção "Bilhete"

O papelzinho escrito à mão é o herói, sobre uma mesa escura e quente. O LaGames continua
neutro; o Papelito é um lugar próprio ao entrar.

### 2.1 Logo

**Proposta: "Tira dobrada"** (arquivos em [papelito-logos/](papelito-logos/), já ajustados).
Um papelzinho creme inclinado, com borda rasgada, ponta dobrada e duas linhas de "escrita"
sem letras (a palavra é secreta), sobre um quadrado magenta; em volta, confetes com os
símbolos e as cores dos 4 times, com contorno creme de adesivo. O nome "Papelito" é desenhado
à mão (sem fonte), com relevo de adesivo, letras que "pulam" e a ★ no pingo do i.

Falta antes de virar ícone do app: uma versão simplificada para 32 px ou menos (papel + ★,
sem confetes) e a versão monocromática para o ícone temático do Android.

Alternativas avaliadas: **"Letra viva"** (o P feito de 4 tiras: o ícone mais forte em
tamanho pequeno, mas usa as cores dos times como marca e encosta no roxo do LaGames) e
**"Pote"** (descartado: vira poeira em 48 px e é o clichê do gênero).

Onde o logo aparece: card do catálogo (ícone), abertura, configuração e vitória. **Nunca na
tela do turno**, onde a única cor importante é a do time.

### 2.2 Cores

| Papel | Cor | Uso |
|---|---|---|
| Mesa | `#1A1420` | Fundo do jogo (mesma luminância do LaGames: a troca não ofusca, só "esquenta") |
| Superfície | `#2A2133` | Cartões, painéis |
| Papel | `#FFF3D6` | O bilhete da palavra (16,3:1 contra a mesa: é o que o olho acha primeiro) |
| Dobra | `#EBD9B0` | Cantos dobrados, verso do papel |
| Tinta | `#1E1726` | Texto sobre papel e sobre as cores dos times |
| Texto | `#F5EFE6` / suave `#B9AEC4` | Texto sobre a mesa |
| Marca | `#E0307F` (texto: `#FF4FA3`) | Logo, abertura, configuração, vitória. **Nunca no turno** |

**Times** (testados para daltonismo: diferença mínima ΔE ≥ 22,7 em deutan, protan e tritan):

| Time | Cor (escuro) | Cor (texto no claro) | Tinta sobre a cor |
|---|---|---|---|
| ■ Azul | `#3E9BFF` | `#1F63D6` | 6,1:1 |
| ● Amarelo | `#FFD23F` | `#8C5B00` | 12,1:1 |
| ▲ Vermelho | `#FF5A4E` | `#C8321F` | 5,7:1 |
| ★ Verde | `#38D9A9` | `#0A7A5C` | 9,7:1 |

- Sobre a cor do time, o texto é **sempre tinta escura**. Branco reprova (1,4 a 3,1:1).
- O time aparece **sempre com cor + símbolo + nome**, nunca só pela cor.
- **A urgência do cronômetro não é "ficar vermelho"** (o ▲ é vermelho): ela vem de pulso,
  tamanho dos números, vinheta na cor do próprio time e som.

**Papéis dos jogadores.** A regra dá a cada jogador uma cor. No Papelito ela vira o **papel**
da palavra: 12 tons pastel (`#FFF3D6`, `#FFE680`, `#FFC4DA`, `#BFE0FF`, `#C4F0C2`, `#E0CCFF`,
`#FFCFA3`, `#AEEEDF`, `#E6F59A`, `#FFD6CC`, `#CFF3FF`, `#F0D6FF`; tinta de 11,7 a 15,8:1)
combinados com 4 tipos de papel (liso, pautado, quadriculado, pontilhado), por ordem de
entrada, e o nome do autor quando a palavra é revelada. A cor é o papel, nunca a cor do
texto (contraste).

**Palavra de vários autores** (a mesma palavra escrita por mais de uma pessoa vira um
papelito só): o papel é dividido em faixas diagonais com as cores de todos os autores, e a
revelação diz "de Ana e Pedro". É um mini-"tchan" no resumo: "vocês dois escreveram isso?!".

### 2.3 Tipografia

| Fonte | Uso | Por quê |
|---|---|---|
| **Nunito** 800–900 (OFL) | Palavra do turno, cronômetro, placar, botões, interface | Arredondada e muito legível num relance; dígitos de largura igual |
| **Shantell Sans** (OFL) | Títulos de rodada, "TEMPO!", "ESVAZIOU!", celebrações | Cara de "mão escrevendo"; o eixo de *bounce* faz as letras pularem |

- Fontes hospedadas junto com o app (`@fontsource-variable`), **só o subset latin** (já tem
  todos os acentos do português), importadas pelo código do Papelito.
- Cronômetro e placar com `font-variant-numeric: tabular-nums` (o número não "treme").
- A palavra do turno nunca em manuscrito "informal" nem animada enquanto é lida.
- Conferir no pacote: o eixo de *bounce* da Shantell pode exigir o arquivo com todos os
  eixos; se pesar demais, as letras pulam por animação (transform) em vez do eixo.
- O logo é SVG: não depende de nenhuma fonte.

### 2.4 O bilhete

O elemento central de todas as telas de jogo: um retângulo creme liso, levemente inclinado
(−2° a −4°), com o canto dobrado **sólido** (sem linhas finas) e textura só nas bordas. A
área da palavra é sempre lisa e de alto contraste.

---

## 3. Mapa das telas

```
Catálogo LaGames ──(card "Continuar partida")──────────────────────┐
   └─ Papelito ──→ [1] Abertura                                    │
                       ▼                                           │
                 [2] Configuração ──(temático)──→ [3] Temas        │
                       ▼                                           │
       ┌──→ [4] Passe para quem vai escrever  (revanche: lista "Sou eu")
       │         ▼
       │    [5] Escolher time → [6] Nome → [7] Escrever papelitos → [8] Jogar no pote
       └─────────┘ (próximo)
                       ▼
                 [9] Fechar o pote (estimativa real)
                       ▼
                 [10] Roleta (só os times em jogo)
                       ▼
   ┌──→ [11] Abertura da rodada (regra, quem abre, quem fiscaliza)
   │          ▼
   │    ┌─→ [12] Chamada ("Passe para a Bia") + prontidão (segure + 3-2-1)
   │    │         ▼
   │    │   [13] Turno ──→ [14] TEMPO! ─────→ [16] Resumo do turno ──┘ (próxima chamada)
   │    │              └─→ [15] ESVAZIOU! ─→ [16] "Rodada completa!" ─┐ (pote ainda vazio)
   │    │                                                             ▼
   └────┴────────────────────────────────────────────── [18] Fim de rodada (4x)
                                                                   ▼
                                                   [19] Empate? ──(rodada extra)──┐
                                                                   ▼              │
                                                   [20] Vitória → Revanche / Nova │
                                                                   ◀──────────────┘
   Em qualquer tela de jogo (botão de menu ou "voltar" do celular): [21] Pausa / menu
```

---

## 4. Passo a passo, tela por tela

Para cada tela: **objetivo**, **distância** (SALA ou MÃO), **layout**, **interação** e
**efeitos** (movimento, som, vibração).

### [1] Abertura · SALA
- **Objetivo:** "entrei no Papelito". Dar o clima em 1 segundo.
- **Layout:** mesa `#1A1420`; o logo completo entra com um pequeno salto (o bilhete gira até
  −4° e assenta); confetes dos times caem devagar ao fundo. Botão **Nova partida**. Se há
  partida salva, o card **Continuar partida** aparece aqui também (o principal fica no
  catálogo, tela 17). **Nova partida** com partida salva pede confirmação: "A partida salva
  será apagada".
- **Efeitos:** som curto de papel desdobrando, **só se o áudio já estiver ativo** (os
  navegadores só liberam som depois de um toque; ver seção 7). Uma vez por sessão.

### [2] Configuração · MÃO
- **Objetivo:** começar a escrever em segundos, sem ler nada.
- **Layout:**
  - **Tempo por turno**: escolha rápida 30 · 45 · **60** s (fixo durante a partida).
  - **Papelitos por pessoa**: 3 · 4 · **5** · 6, com a estimativa ao lado: "≈ 6 min por
    jogador" (muda com a escolha: menos papelitos, partida mais curta).
  - **Modo**: **Normal** (padrão) / Temático. No Temático, o seletor de papelitos e a
    estimativa saem daqui e vão para [3] (a quantidade de temas define a de papelitos).
  - **Mais opções** (recolhido): Som, Tique do cronômetro, Vibração (só aparece se o
    aparelho vibra), Efeitos (completos / reduzidos), Som mesmo no silencioso (iPhone).
    Essas preferências são do aparelho e valem para as próximas partidas.
  - Botão grande **Começar a escrever**.

### [3] Temas (modo Temático) · MÃO
- **Layout:** lista de temas como bilhetes; campo "Adicionar tema" (Enter adiciona);
  sugestões a um toque ("um animal", "um filme", "alguém famoso", "uma comida"); estimativa
  "≈ N min por jogador". **Começar a escrever** só com pelo menos 1 tema.
- **Regra:** os temas ficam secretos nas rodadas (nunca aparecem no turno).

### [4] Passe para quem vai escrever · SALA
- **Objetivo:** troca de mãos no setup, sem revelar nada.
- **Layout:** tela neutra (cor da marca, ainda não há time). "Passe o celular para quem vai
  escrever". Contador do pote: **"12 papelitos no pote · 3 pessoas já escreveram"**. Botão
  **Sou o próximo**. Quando já há 2 times com 2 pessoas, aparece também **Todos escreveram?
  Fechar o pote** (9).
- **Revanche:** em vez de "Sou o próximo", a lista dos jogadores da partida anterior por
  time. Quem pega o celular toca **Sou eu** no próprio nome e vai direto para [7] (mesmo
  time, mesmo papel). Quem já escreveu fica marcado. **Sou novo** segue para [5] e [6].
- **Efeitos:** o pote (ilustração simples, fora do logo) ganha um papelzinho a cada pessoa.

### [5] Escolher time · MÃO
- **Layout:** 4 botões gigantes ■ ● ▲ ★, cada um na cor do time, com a contagem atual:
  "■ tem 2 · ● tem 3". A contagem ajuda o grupo a equilibrar. Um time com 1 pessoa ganha o
  selo **"precisa de mais 1"**, para ninguém travar o início do jogo.
- **Interação:** um toque escolhe e avança. **O time escolhido é definitivo** (regra).

### [6] Nome · MÃO
- **Layout:** campo **"Seu nome"**, sempre **vazio** e já com o teclado aberto (num celular
  que passa de mão em mão, "lembrar o último nome" seria o nome de outra pessoa).
  **Continuar**. Texto: "Seu nome aparece gigante quando for sua vez."
- **Validação:** 1 a 20 caracteres (mesmas funções `limparNome`/`mesmoNome` das salas).
  **Nome igual a outro da partida é recusado**, com a dica em uma linha: "Já tem uma Bia ▲.
  Coloque a inicial do sobrenome."
- **Nome obrigatório** (regra): Continuar só com um nome válido.
- **Efeitos:** ao confirmar, o jogador "ganha" seu papel: o bilhete aparece na cor e
  textura dele ("Este é o seu papel").

### [7] Escrever papelitos · MÃO
- **Objetivo:** escrever rápido e com prazer, não preencher formulário. Meta: ≤ 60 s para 5.
- **Layout:** um papelito por vez, num bilhete grande no papel do jogador: **"Papelito 2 de
  5"**. No Temático, o tema aparece no bilhete ("uma profissão"). Embaixo, uma fileira de
  mini-bilhetes mostrando o progresso; o primeiro já aparece "meio dobrado".
- **Interação:**
  - Teclado aberto; o Enter vira **Próximo** e dobra o papel.
  - **Próximo não faz nada com o campo vazio** (só espaços conta como vazio).
  - Até **40 caracteres**, com contador que aparece só perto do limite.
  - Palavra repetida **na própria lista** (ignorando maiúsculas, acentos e espaços): "Você
    já escreveu essa". **Nunca** se compara com o pote dos outros (seria uma forma de
    espiar); repetidas entre pessoas são tratadas ao fechar o pote (decisão 12).
  - **Travou? 🎲** sugere uma *categoria* aleatória ("algo da cozinha"), nunca a palavra.
    Só no modo Normal (no Temático o tema já é a categoria).
  - Campos sem autocompletar, correção ou sugestões (o navegador não pode "lembrar" a
    palavra de outra pessoa).
  - Voltar ao papelito anterior é permitido antes de jogar no pote.
- **Efeitos:** a cada Próximo, o bilhete se dobra ao meio (250 ms) e voa para a fileira, com
  som de papel.

### [8] Jogar no pote · MÃO
- **Layout:** revisão dos N papelitos (ainda visíveis só para quem escreveu) e o botão
  **SEGURE PARA DOBRAR E JOGAR NO POTE** (1,2 s, anel enchendo).
- **Regra:** a confirmação é irreversível. Ao completar, tudo some e volta para [4]. O
  "voltar" do celular nunca mostra as palavras de novo.
- **Efeitos:** os papelitos se dobram e caem no pote, um por um, com "plop"; vibração curta
  (Android).

### [9] Fechar o pote · SALA
- **Objetivo:** conferir quem joga e começar.
- **Layout:**
  - Os times **em jogo** (com pelo menos 1 pessoa) com os nomes dos jogadores. Times vazios
    não aparecem.
  - O total e a estimativa real: **"32 papelitos de 8 jogadores · ≈ 45 min"** (já juntando
    as palavras repetidas entre pessoas; decisão 12).
  - Pode fechar com **2 ou mais times em jogo, cada um com pelo menos 2 pessoas**. Se falta
    alguém, o aviso diz o que fazer: "▲ tem só a Bia: falta alguém escrever no ▲". O time
    escolhido é definitivo, então quem resolve é a próxima pessoa a escrever ([5] já mostra
    "precisa de mais 1").
  - Botões: **Voltar** (pequeno, para [4], quando ainda falta alguém escrever) e **SEGURE
    PARA FECHAR O POTE** (1,5 s).
- **Efeitos:** a tampa fecha com um "toc" e o pote balança.

### [10] Roleta · SALA
- **Objetivo:** o "vamos começar". Sorteia o time que abre e a ordem completa.
- **Layout:** os símbolos **dos times em jogo** como bilhetes numa roda. Gira 3 a 4 s e
  desacelera (cada fatia que passa faz um tique, cada vez mais espaçado), para no time que
  abre com um estouro da cor dele; a ordem se monta símbolo a símbolo (300 a 400 ms cada).
- **Primeira linha da partida:** "4 rodadas, as mesmas palavras. Vence quem acertar mais."
- **Interação:** toque pula a animação a partir da segunda partida.

### [11] Abertura da rodada · título SALA, resto MÃO (lido em voz alta)
- **Objetivo:** ensinar a regra da rodada no instante em que ela passa a valer.
- **Layout:** um bilhete grande entra com impacto: **"Rodada 3 · Mímica"** (Shantell, letras
  pulando) e ícone grande. Depois, em letras de leitura:
  - **Pode:** gestos, expressões, apontar · **Proibido:** qualquer som.
  - **Abre a rodada: ■** · "cada rodada começa com um time diferente" (explica quando o
    mesmo time joga dois turnos seguidos na virada de rodada).
  - **Quem está de fora fiscaliza:** gritem "falta!".
  - Selo **Leia em voz alta** e botão **Entendi**.
- **Por rodada:**
  - **Rodada 1:** "Prestem atenção: essas palavras vão voltar."
  - **Rodada 2:** "Uma palavra só. Nada de gestos."
  - **Rodada 3:** "Dica: apoie o celular virado para você." (as mãos estão ocupadas)
  - **Rodada 4:** "Time da vez, de costas para quem dá a dica!" (a convenção da regra)
- **Efeitos:** crescendo de 1 s antes da entrada do bilhete; os ícones das rodadas anteriores
  aparecem riscados (falar → 1 palavra → gestos → som), mostrando a restrição crescendo.

### [12] Chamada + prontidão · SALA
- **Objetivo:** a "chamada ao palco". Impossível ter dúvida de quem é a vez.
- **Layout** (3 elementos + o botão):
  1. Tela inteira na cor do time. "Passe para a" pequeno e, abaixo, o **NOME** como **maior
     elemento da tela** (alvo 86 a 110 px, encolhendo até 56 px para nomes longos; o nome
     inteiro como foi escrito), com o símbolo do time ao lado, na mesma altura.
  2. Uma linha pequena: **"Depois: Carlos ■"**. Quando restam 3 papelitos ou menos, ela vira
     **"Últimos papelitos!"** / **"Último papelito!"** (o próximo pode mudar se o pote
     esvaziar).
  3. Botão **SEGURE PARA COMEÇAR** (0,7 s, anel enchendo; soltar antes cancela).
  - **Nenhuma palavra.**
- **Com um celular só não há "ausente":** quem segura o celular é quem joga (decisão 9). O
  "esperar ou passar a vez" existe só com cada um no seu celular (seção 10).
- **Prontidão:** depois do segurar, **3 · 2 · 1 · Já!** em tela cheia (~0,7 s por número, som
  subindo). É o "apito" que faz o time se ajeitar.
- **Efeitos:** assinatura sonora do time ao entrar a tela; vibração curta (Android).

### [13] Turno · MÃO (o coração do jogo)

**Layout, de cima para baixo:**

```
┌───────────────────────────────┐  ← moldura de 8 a 12 px na cor do time
│ ▲ BIA   ▲14   Rodada 3 · Mímica│  ← faixa do time: símbolo, nome, placar, rodada
│ ≡ menu       3 no pote  ⟲ Girafa│  ← menu pequeno · pote (≤ 3) · "voltar" (logo após Pular)
│                               │
│     ┌───────────────────┐     │
│     │                   │     │  ← ZONA SAGRADA (~40% da altura):
│     │   ASTRONAUTA      │     │     bilhete no papel do autor, palavra em Nunito
│     │                   │     │     900, 40 a 64 px; nada passa por cima
│     └───────────────────┘     │
│                               │
│  ▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬            │  ← cronômetro: a tira de papel que encolhe
│  ┌─────────┐   ┌───────────┐  │
│  │  Pular  │   │  ACERTOU  │  │  ← Acertou: o maior, embaixo à direita,
│  └─────────┘   └───────────┘  │     ≥ 96 px de altura; Pular menor, separado
└───────────────────────────────┘
```

- **Layout idêntico nas 4 rodadas** (memória muscular do polegar); só mudam o selo da rodada
  e a cor.
- **Acertou**: o maior alvo da tela, na zona do polegar. **Pular** menor, a ≥ 24 px.
  **Voltar** pequeno, no topo, com o nome do que desfaz: "⟲ Girafa".
- **Pote acabando:** com 3 papelitos ou menos, a faixa mostra **"3 no pote"** (fora da zona
  sagrada). Quando o último entra no bilhete, ela vira **"Último papelito!"** e toca o som
  próprio, uma vez (a não ser que o cronômetro esteja no Crítico, que tem prioridade).
- Sem confirmação ("tem certeza?") em nenhuma ação do turno: proteção por tamanho,
  distância, trava contra toque duplo e o Voltar.

**Interações e efeitos:**

| Ação | O que acontece | Tempo |
|---|---|---|
| **Acertou** | Botão afunda; o bilhete voa para o monte do time deixando um rastro na cor do autor; o próximo entra com um leve exagero; "+1" estoura no placar; 8 a 14 partículas na cor do time saem do botão (nunca sobre a palavra); "ding" brilhante; vibração de 20 ms | ≤ 300 ms |
| **Sequência** | Acertos seguidos sem pular sobem o tom do "ding" meio tom por vez; em 3, 5 e 8 seguidos aparece um selo ("3 seguidas!") com camada sonora extra; a partir de 5, a moldura brilha. Pular zera em silêncio (só cosmético; decisão 3) | — |
| **Pular** | O bilhete desliza para o fundo; "whoosh" grave e curto; sem som de erro (pular é estratégia) | 150 ms |
| **Voltar** | Aparece logo depois de um Pular, com o nome da palavra pulada. Volta para a palavra anterior (a pulada), e a que estava na tela volta para a fila; som de "rebobinar". Some depois de um Acertou ou de usado | 150 ms |

- **Trava contra toque duplo:** depois de Acertou ou Pular, toques são ignorados por
  ~250 ms; a palavra nova só aceita Acertou ~150 ms depois de aparecer.
- **Pausa automática:** se o app sai da tela (ligação, notificação, bolso), o turno pausa
  sozinho e a palavra some (tela 21).

### O cronômetro

O tempo restante é calculado pelo relógio, não por contagem de tiques (pausa e retomada
exatas). **Alerta (10 s) e Crítico (5 s) são absolutos**, para qualquer duração de turno.

| Fase | Quando | Visual | Som | Vibração (Android) |
|---|---|---|---|---|
| **Calma** | Do início até o aviso | A tira de papel encolhe na cor do time; sem números | Nenhum | — |
| **Aviso** | Restando o menor entre 20 s e 1/3 do turno (30 s: não há; 45 s: 15 s; 60 s: 20 s) | A tira passa a mostrar os segundos | Um "sting" de 2 toques | — |
| **Alerta** | Últimos 10 s | Números grandes que pulsam a cada segundo; vinheta suave nas bordas na cor do time | Tique seco 1×/s | — |
| **Crítico** | Últimos 5 s | Vinheta pulsando (1 a 2 Hz, só nas bordas); números crescem; nos últimos 3 s, 2× maiores | Tique 2×/s, subindo meio tom por segundo, + batida de coração | Pulso de 30 ms por segundo |
| **TEMPO!** | Zero | Ver tela 14 | Buzina | Longa |

- **Nunca mais de 3 piscadas por segundo** (risco de fotossensibilidade); pulsos em 1 a 2 Hz.
- **Sem música durante o turno.** A tensão é o tique, que existe só no fim.
- Os sons ficam na faixa que alto-falante de celular reproduz (0,5 a 4 kHz).

### [14] TEMPO! · SALA
1. A tela congela por 200 ms (os botões param).
2. Buzina percussiva e áspera (0,7 a 0,9 s).
3. Um único tremor curto (se os efeitos estão completos).
4. Vibração longa (Android).
5. O bilhete perde a cor e cai; **a palavra some na hora** (ela volta ao pote, que é
   reembaralhado, como manda a regra).
6. **"TEMPO!"** em letras grandes com o símbolo do time.
- **Justiça:** um toque em Acertou feito antes do zero conta, mesmo que processado logo
  depois ("acertei no último segundo").
- Botões travados por ~1 s; depois, o resumo do turno [16].

### [15] ESVAZIOU! · SALA
- **Quando:** o último papelito do pote foi acertado. Pela regra, o cronômetro para e a
  rodada acaba ali.
- **O maior momento da rodada:** "ESVAZIOU!" com confete na cor do time e uma fanfarra
  curta. **É a única celebração grande da rodada.**
- Depois vem o resumo do turno [16], com o título "Rodada completa!" (e sem confete: a festa
  já foi). Se ninguém desmarcar um acerto, o Seguir leva ao fim de rodada [18]. Se a última
  palavra for desmarcada, ela volta ao pote e a rodada continua com a próxima chamada.

### [16] Resumo do turno · SALA
- **Objetivo:** comemorar, zoar e treinar a memória do grupo.
- **Layout:**
  - **"▲ +5"**, com o número subindo e um som por acerto.
  - As palavras **acertadas** aparecem uma a uma (80 a 120 ms cada), cada uma no papel do
    autor e com o nome dele ("essa foi do Pedro!"). As puladas não aparecem.
  - Uma frase que reage ao turno: "5 acertos: recorde da rodada!", "Zerou… o pote venceu
    essa".
  - Placar geral em barras com símbolo, que se reordenam (400 a 600 ms). Se a liderança
    mudou: selo **VIROU!** com som próprio. Uma frase de distância: "● está a 2 de ▲".
  - Uma linha: "Restam 12 papelitos na Rodada 2".
  - **Desmarcar** (decisão 2): cada palavra acertada tem um ✕ pequeno. Tocar tira o ponto e
    **devolve a palavra ao pote** (o placar e o VIROU! se recalculam na hora); tocar de novo
    remarca. Vale até tocar em Seguir.
- **Interação:** botão **Seguir** explícito (e não "toque em qualquer lugar", para não
  confundir com desmarcar), que só aceita toque depois que as palavras terminam de entrar
  (~1 s).

### [17] Continuar partida · card no catálogo
- **Onde:** no **catálogo do LaGames**, no mesmo lugar do "Voltar para a sala" (a regra diz
  "na home"), e também na abertura [1]. O card leva direto para o jogo, sem passar por "Um
  celular ou vários?".
- **Texto:** o jogo entrega a linha de resumo ao salvar, e o LaGames só a mostra, sem
  conhecer o Papelito: "Papelito · Rodada 3 · ▲ 14 × ■ 11" ou "Papelito · Preparando · 6
  escreveram". **Continuar** ou dispensar.
- **O que é salvo:** o estado das regras, a partir da primeira confirmação em [8]. Texto
  ainda não confirmado em [7] e [8] **nunca** é salvo (outra pessoa veria).
- **Para onde volta:**
  - Durante a preparação: sempre [4] (quem estava escrevendo começa de novo).
  - No meio de um turno: a chamada [12] do mesmo jogador, com o tempo que restava.
  - Nos outros casos: a tela em que estava.
- **Save inválido** (formato antigo depois de uma atualização, dados corrompidos): descartado
  com o aviso "Não deu para continuar a partida anterior". Nunca trava o app.

### [18] Fim de rodada · SALA
- **Uma única revelação:** o placar acumulado com **"+X nesta rodada"** para cada time,
  revelado do último para o primeiro. Sem confete próprio: o ESVAZIOU! já foi a festa.
- **Depois da Rodada 1:** **"Elas vão voltar"**, uma tela parada e rolável com todas as
  palavras nos papéis dos autores. O grupo olha o quanto quiser e toca **Continuar**. Ao
  continuar, os papelitos voltam ao pote numa só animação e o pote é chacoalhado.
- Em seguida, a abertura da próxima rodada [11].

### [19] Empate · SALA
- Empate no topo depois da Rodada 4: "▲ e ■ empataram!". Duas opções:
  - **Rodada extra** (só os times empatados, pool completo). O **formato** é sorteado na
    roleta ou escolhido pelo grupo; **quem abre e a ordem saem sempre da roleta** [10],
    girada só com os times empatados. Novo empate: volta para cá.
  - **Aceitar o empate:** vitória dividida em [20].

### [20] Vitória · SALA
- **Cerimônia** (8 a 12 s, pode pular com um toque):
  1. Placar revelado do último para o primeiro (1 a 1,5 s por time).
  2. Rufar (1,5 a 2 s), 300 ms de silêncio.
  3. Explosão de confete na cor e no símbolo do time campeão (ou dos campeões, lado a lado:
     "▲ e ■ dividem o título"); logo do Papelito; som de vitória.
- **Prêmios** tirados de dados reais da partida (3 ou 4, os mais interessantes; decisão 7):
  - **Turno relâmpago** — mais acertos num turno.
  - **Palavra-pesadelo** — a mais pulada, e quem a escreveu.
  - **Mestre da mímica** — mais acertos na Rodada 3.
  - **Maior sequência** — mais acertos seguidos.
- **Revanche** (mesmos times e jogadores, só palavras novas; [4] em modo lista) · **Nova
  partida** · **Sair**.
- O save é apagado ao terminar.

### [21] Pausa e menu da partida · MÃO
- **Abre:** pelo botão de menu (pequeno, no topo do turno e das outras telas de jogo), pelo
  **"voltar" do celular** em qualquer tela do jogo, ou sozinho quando o app sai da tela.
- **A palavra nunca aparece aqui.**
- **Opções:**
  - **Continuar** (um toque). Se a pausa aconteceu durante um turno, volta para a chamada [12]
    do mesmo jogador com o tempo que restava: o segurar da chamada e o 3·2·1 recolocam todo
    mundo no lugar e reativam o som e a tela acesa.
  - Som, Tique, Vibração, Efeitos; Regras da rodada atual.
  - **Sair (a partida fica salva)**: volta ao catálogo; o card "Continuar partida" aparece lá.
  - **Encerrar partida** (diálogo: "Encerrar partida? O placar será apagado.").
  - Nas telas [5] a [8]: **Desistir de escrever** (volta para [4] sem gravar nada de quem
    estava escrevendo; o que já foi para o pote continua lá).
- O "voltar" com a pausa aberta sai do jogo (a partida fica salva). O Chrome não deixa o site
  recolocar o "voltar" sem um toque, então o segundo "voltar" seguido é sempre uma saída.

---

## 5. Sistema de efeitos

**Quatro níveis de celebração.** Cada efeito pertence a um nível; não se mistura.

| Nível | Quando | Frequência | Duração | Pode |
|---|---|---|---|---|
| **N1** | Acertou, Pular, Voltar | Dezenas por partida | ≤ 300 ms | Um som, um movimento, partículas pequenas fora da palavra |
| **N2** | Chamada, resumo do turno, VIROU! | ~20 por partida | 1,5 a 2,5 s | Contagem, barras, selos |
| **N3** | ESVAZIOU! (um por rodada) | 4 a 5 por partida | 3 a 4 s | Confete, fanfarra |
| **N4** | Vitória | 1 por partida | 8 a 12 s | Cerimônia completa |

- **Zona sagrada:** nada passa sobre a palavra enquanto ela está sendo lida. Tremor só no
  TEMPO!.
- **Tudo acima de ~3 s pode ser pulado com um toque** (a partir da segunda vez).
- **Movimento reduzido** (configuração do sistema ou "Efeitos: reduzidos"): sem tremor,
  partículas, escala ou confete; trocas por esmaecimento (150 a 200 ms); a vinheta pulsante
  vira borda fixa. **Ficam:** sons, cores das fases e números grandes.

### 5.1 Catálogo de sons

Todos **originais**, sintetizados no próprio celular (0 KB de download, funcionam offline).

| Som | Caráter |
|---|---|
| Papel (desdobrar, dobrar, cair no pote) | Ruído curto e seco |
| Assinatura de cada time | Mesmo motivo de 3 notas, uma altura/timbre por time |
| Acertou | 3 notas subindo, brilhante; sobe com a sequência |
| Pular / Voltar | Glissando descendo / subindo, curto |
| Sting de aviso | 2 toques |
| Tique | Clique seco agudo |
| Coração | "Tum-tum" com harmônicos médios (o grave puro some no celular) |
| Buzina (TEMPO!) | Áspera e percussiva |
| Último papelito | Sinal curto e ascendente |
| ESVAZIOU! | Fanfarra curta |
| VIROU! | Assinatura própria, ascendente |
| Rufar + vitória | Rufar de 1,5 a 2 s, explosão |

### 5.2 Vibração (só Android; no iPhone a web não vibra)

Acertou 20 ms · Pular 10 ms · crítico: 30 ms por segundo · TEMPO! `[300, 100, 300, 100, 600]`
· vitória `[80, 60, 80, 60, 200]`. Todo evento com vibração também tem som e imagem.

---

## 6. Legibilidade e acessibilidade

| Elemento | Tamanho |
|---|---|
| Nome de quem joga (chamada) | 86 a 110 px, mínimo 56 — **o maior elemento** |
| Símbolo do time (chamada) | Do tamanho do nome, ao lado dele |
| Palavra do turno | 40 a 64 px, auto-ajuste; quebra entre palavras e só dentro de uma palavra longa em último caso; mínimo 32 px |
| Cronômetro no alerta | ≥ 96 px |
| Acertou | Largura de ~metade da tela, ≥ 96 px de altura |

- Contraste: texto ≥ 4,5:1; texto grande e ícones ≥ 3:1. Paletas acima já testadas.
- Cor nunca sozinha: símbolo + cor + nome. Daltonismo testado na paleta dos times.
- Nada de pulsos acima de 2 Hz; nada de alternar a tela inteira com vermelho saturado.
- Só toque: sem inclinar nem sacudir o celular (a mímica precisa das mãos).

---

## 7. Como fica bom no celular de verdade (técnico)

| Tema | Decisão |
|---|---|
| **Som** | Web Audio com **um único contexto**, criado e destravado no **primeiro toque simples** do Papelito (o click de Nova partida ou Continuar). `resume()` no `pointerup`/`click` de qualquer botão do jogo, inclusive ao **soltar** um "segure", **nunca** no fim do timer do segurar (os navegadores só aceitam o gesto real). Chamado de novo ao voltar para o app. Compressor no fim da cadeia; tiques agendados no relógio do áudio |
| **iPhone no silencioso** | Opção "Som mesmo no silencioso", ligada por padrão no Papelito; avisa em uma linha que pausa música tocando no mesmo celular |
| **Tela acesa** | Screen Wake Lock pedido nos toques de início e de novo ao voltar |
| **Cronômetro** | Calculado por relógio; pausa ao sair da tela; o save guarda o tempo restante |
| **Animações** | Só transform e opacity; CSS e Web Animations nativos (0 KB); View Transitions do React nas trocas de tela grandes |
| **Confete** | `canvas-confetti` (4 kB), carregado só no ESVAZIOU! e na vitória, com limite de partículas |
| **Botões SEGURE** (telas 8, 9, 12, 21) | Um só componente: `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none`, menu de contexto bloqueado e `setPointerCapture` no toque. Só cancela ao soltar ou em `pointercancel` |
| **Toques** | `touch-action: manipulation` nos botões; palavra não selecionável |
| **Segredo** | Campos sem autocompletar; a palavra some no TEMPO!, na pausa e no "voltar" |
| **"Voltar" do celular** | Serviço novo do kit: `kit.aoVoltar(fn)`, que devolve a função de desligar. O jogo nunca mexe no histórico do navegador; o LaGames cuida disso e o `kit.sair()` continua levando ao catálogo. Ligado do "Começar a escrever" até a vitória ou "Encerrar partida" |
| **Save** | Serviço novo do kit: `kit.save` = `ler()`, `gravar(dados, resumo)`, `apagar()`. O LaGames guarda por jogo e mostra o card com o `resumo`. O jogo valida o que leu (campo de versão, como o `lerAcao` das salas) e descarta o inválido. Preferências do aparelho (som, tique, efeitos, "já viu a roleta") ficam em outra chave e não são apagadas no fim da partida |
| **Histórico da partida** | O estado das regras guarda os turnos em ordem: `turnos: [{ rodada, time, jogador, lances: [{ palavra, acertou }] }]`. Dele saem, como funções puras testadas, a rotação justa, o placar por rodada, o resumo, o VIROU! e os prêmios. Assim tudo sobrevive ao save e serve à Fase 3 |
| **Offline** | `globPatterns` do service worker incluindo `woff2` e `svg` (o padrão só pega js, css e html). Fontes e logo entram no cache na instalação, para todo usuário do LaGames; o custo (≈ 120 KB) é aceito |

**Critérios de pronto técnicos:**
- Num iPhone real, no silencioso e depois de uma ligação no meio do turno: a roleta, o 3-2-1
  e o tique tocam.
- Segurar 1,5 s com o dedo mexendo um pouco na tela [9], com 10 jogadores, funciona no
  Android e no iPhone.
- Os `.woff2` e o logo aparecem na lista do cache offline depois do build.

---

## 8. Ritmo da partida

```
Configurar → Escrever (≤ 1 min/pessoa) → Roleta (≈ 5 s)
   → [ Rodada: abertura → (chamada → turno → resumo) × N → ESVAZIOU! → fim de rodada ] × 4
   → Vitória
```

- **Turno = crescendo.** Chamada e resumo = vale (respirar, rir, zoar).
- **≈ 6 min por jogador** com os padrões (4 a 6 jogadores: 25 a 40 min). A estimativa por
  jogador aparece na configuração e a real, ao fechar o pote.
- A partida salva permite parar e continuar outro dia.

---

## 9. Quem não está com o celular

O maior risco de um jogo de festa é a espera. No Papelito, todo mundo tem um papel:

- **O time da vez** adivinha.
- **Os outros times fiscalizam** a regra da rodada (a abertura da rodada diz: "gritem
  'falta!'").
- **Todos decoram:** a Rodada 1 avisa que as palavras voltam; o resumo do turno e a tela
  "Elas vão voltar" mostram as palavras para a sala inteira.

---

## 10. Modo com vários celulares (Fase 3)

Este design vale também para a Fase 3. Muda o palco: quem dá a dica vê o bilhete no próprio
celular, e os outros veem a chamada, o cronômetro e o placar nos deles. Os mesmos sons e
efeitos, cada celular tocando o seu.

**Quem não aparece na vez** (decisão 9, só com vários celulares): o celular da pessoa toca
um alarme ("Fulano, é sua vez!"), e o grupo vê **Esperar Fulano** e **Passar a vez** (para
o próximo do mesmo time). Passar só aparece se o time continuar com pelo menos 2 pessoas
presentes; no mínimo de jogadores, só dá para esperar. Quem pode desmarcar um acerto em
vários celulares fica para o documento da Fase 3.

---

## 11. Decisões do dono

Decididas pelo dono. As que mexem nas regras já estão em [papelito.md](papelito.md).

| # | Decisão |
|---|---|
| 1 | Logo: **"Tira dobrada"** (ajustada) |
| 2 | **Desmarcar acerto** no resumo do turno: o ponto sai e a palavra **volta ao pote**. Se era a última da rodada, a rodada continua com a próxima chamada |
| 3 | Selo de **sequência** (3, 5, 8 seguidas) e tom subindo: sim (só cosmético) |
| 4 | "Som mesmo no silencioso" ligado por padrão, com aviso |
| 5 | Tempo do turno: **30, 45 ou 60 s**, padrão 60 |
| 6 | Papelitos por pessoa: padrão 5 |
| 7 | Prêmios na vitória: sim; o cartão em imagem pode vir depois |
| 8 | **Nome obrigatório** e único na partida |
| 9 | **Ausentes só com vários celulares** (Fase 3): alarme no celular da pessoa, "Esperar" ou "Passar a vez"; passar só se o time continuar com 2 presentes. Com um celular só, não existe |
| 10 | **Time escolhido é definitivo.** [5] avisa quando um time "precisa de mais 1" |
| 11 | **Voltar** volta para a palavra anterior (a que acabou de ser pulada); a da tela volta para a fila |
| 12 | **Palavras repetidas** entre pessoas viram um papelito só, com as **cores de todos os autores** no papel |

---

## 12. Fontes da pesquisa (seleção)

- Jackbox e o design de jogos de festa: builtin.com/articles/jackbox-games-design-party-pack
- Modo "passa o controle": kotaku.com/every-game-needs-a-dedicated-pass-and-play-mode-1845274017
- Quanto efeito é bom (Kao, 2020): ar5iv.arxiv.org/html/2011.09201
- Tempo de resposta e duração de animações: nngroup.com/articles/response-times-3-important-limits ·
  nngroup.com/articles/animation-duration
- Regra do pico-fim: nngroup.com/articles/peak-end-rule
- Tensão e música acelerando (estudos): DFKI 2024, Saarland 2024 (Tetris)
- Por que um jogo de bomba tirou a música: pgad.itch.io/one-room-one-boom
- Acessibilidade em jogos: gameaccessibilityguidelines.com · Xbox Accessibility Guidelines ·
  WCAG 2.2 (contraste, flashes, alvo de toque)
- Confirmações x desfazer: nngroup.com/articles/confirmation-dialog ·
  baymard.com/blog/handling-accidental-taps-on-touch-devices
- Pegada do celular: uxmatters.com (Hoober, 2013)
- Web no celular: MDN (Web Audio, Vibration, Wake Lock, Audio Session), caniuse,
  web.dev (animações, movimento reduzido), WebKit bug 237322 (iPhone no silencioso)
- Ícones e logos: developer.apple.com (app icons), smashingmagazine.com (better app icons),
  web.dev/articles/maskable-icon
- Fontes: shantellsans.com, fontsource.org (Nunito, Shantell Sans)

---

## 13. Revisão do design

A primeira versão foi criticada por 4 críticos independentes (diversão, clareza e casos de
borda, fidelidade às regras, viabilidade técnica), e cada crítica passou por um verificador
cético: 48 críticas, 33 válidas. Entraram:

- **Chamada mais limpa:** 3 elementos, o nome como maior elemento, o nome inteiro (e não só o
  primeiro), "Depois:" que vira "Últimos papelitos!".
- **Nome:** campo sempre vazio (não herda o de quem escreveu antes), nome repetido recusado.
- **Elenco:** revanche em modo lista; aviso "precisa de mais 1" na escolha de time (o dono
  decidiu que o time é definitivo e que ausentes só existem com vários celulares).
- **Fechar o pote sem beco sem saída:** times vazios não contam; roleta só com os times em
  jogo.
- **O fim do pote aparece no turno** ("3 no pote", "Último papelito!").
- **Fim de rodada com um só pico:** ESVAZIOU! vai direto ao fim de rodada; "Elas vão voltar"
  numa tela parada em vez de um desfile rápido demais para ler.
- **Estimativa honesta:** por jogador na configuração, real ao fechar o pote.
- **Cronômetro:** Aviso no menor entre 20 s e 1/3 do turno.
- **Papelitos válidos:** sem vazio, até 40 caracteres, sem repetidos.
- **Saídas:** "voltar" abre a pausa; "Sair (a partida fica salva)"; "Desistir de escrever".
- **Save** pelo kit, com card no catálogo e validação.
- **Técnica:** áudio destravado no gesto certo, botões SEGURE robustos, histórico da partida
  no estado, cache offline das fontes.

Ficaram de fora, de propósito: placar de pulos no resumo (vai contra o "pular é estratégia"),
diminuir o som na Rodada 4 (o time está de costas e precisa ouvir o tempo), confirmar quem
pegou o celular ("não sou eu"), e cortar o escopo em várias versões (a ordem de construção
fica para o plano da Fase 2).
