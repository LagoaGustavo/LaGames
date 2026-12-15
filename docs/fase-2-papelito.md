# Fase 2 — Papelito em um celular (plano técnico)

> Complementa as regras ([jogos/papelito.md](jogos/papelito.md)) e o design
> ([jogos/papelito-design.md](jogos/papelito-design.md)). Aqui fica o **como construir**.
> Status: 🟡 pronta e jogada de ponta a ponta no navegador (tela de celular); falta a partida
> num celular real (som no iPhone, vibração, segurar com o dedo). O modo "vários celulares"
> aparece no catálogo como "em breve" até a Fase 3. Passou por 3 rodadas de revisão de código
> (26 problemas confirmados e corrigidos: histórico do "voltar", 3·2·1 na pausa, CSS dos
> botões e do anel do "segure", tela acesa, áudio ao sair, layout em telas de 320 px, roleta
> com 4 times, entre outros).

## 1. Peças

| Peça | Onde | O que faz |
|---|---|---|
| Regras puras | `src/games/papelito/regras.ts` | Toda a lógica do jogo, no formato `RegrasOnline` da Fase 1: o mesmo arquivo roda no servidor na Fase 3 |
| Consultas puras | `src/games/papelito/consultas.ts` | Rotação justa, placar, quem abre, prêmios: tudo calculado do histórico |
| Partida local | `src/core/partida-local.ts` | Motor genérico do modo um aparelho: aplica as regras no próprio celular, salva a cada ação, avisa a tela |
| Kit: save | `src/core/jogo.ts` + `src/shell/` | `kit.save`: ler, gravar (com linha de resumo), apagar. O catálogo mostra "Continuar partida" |
| Kit: voltar | `src/core/rotas.ts` | `kit.aoVoltar(fn)`: o "voltar" do celular chama o jogo em vez de sair |
| Som | `src/games/papelito/som.ts` | Sons sintetizados (Web Audio), destravados num toque |
| Telas | `src/games/papelito/telas/` | Uma por tela do design, mais componentes comuns (bilhete, botão de segurar, cronômetro, placar) |
| Estilo | `src/games/papelito/papelito.css` | Tokens da identidade "Bilhete" (cores, fontes), só no pedaço do jogo |

## 2. Estado e fases

Um único estado, salvo inteiro a cada ação. A tela é função do estado (a palavra nunca vive
só na tela).

```
preparando → roleta → abertura → chamada ⇄ turno → resumo → … → fimDeRodada → … → empate? → vitoria
```

| Fase | O que guarda |
|---|---|
| `preparando` | configuração (tempo, papelitos por pessoa, modo, temas), jogadores (nome, time, papel), papelitos escritos |
| `roleta` | a ordem dos times já sorteada (a tela só anima o resultado) |
| `abertura` | rodada atual e o time que a abre |
| `chamada` | quem é a vez (calculado), tempo restante se veio de uma pausa |
| `turno` | fila do pote (a palavra da tela é a primeira), fim do turno (relógio), último pulo (para o Voltar) |
| `resumo` | o turno que acabou (para mostrar e desmarcar) |
| `fimDeRodada`, `empate`, `vitoria` | placar e prêmios saem do histórico |

**Histórico:** `turnos: [{ rodada, time, jogador, lances: [{ papelito, acertou }] }]`. Dele
saem a rotação justa, o placar, o VIROU!, os prêmios. Um desmarcar muda o lance do turno.

## 3. Ações (todas validadas por `lerAcao`, recusadas com `AcaoInvalida`)

| Ação | Fase | Efeito |
|---|---|---|
| `configurar` | preparando | tempo (30/45/60), papelitos por pessoa (3–6), modo, temas |
| `escrever` | preparando | nome (obrigatório, único), time, palavras (quantidade exata, 1–40 caracteres, sem repetida na própria lista). Cria o jogador e os papelitos de uma vez (é o "jogar no pote") |
| `fecharPote` | preparando | ≥ 2 times em jogo, cada um com ≥ 2 pessoas. Junta palavras repetidas (autores somados), sorteia a ordem dos times |
| `comecar` | roleta | vai para a abertura da Rodada 1 |
| `entendi` | abertura | vai para a chamada |
| `comecarTurno` | chamada | embaralha (se preciso), marca o fim do turno = agora + tempo (ou o restante da pausa) |
| `acertou` / `pular` / `voltar` | turno | como nas regras; pote vazio → `resumo` com "esvaziou" |
| `tempoEsgotado` | turno | aceito só se o relógio passou do fim; pote reembaralhado → `resumo` |
| `pausar` | turno | volta para `chamada` do mesmo jogador, guardando o tempo restante |
| `desmarcar` | resumo | alterna um acerto do turno; desmarcado volta ao pote (posição sorteada) |
| `seguir` | resumo | pote vazio → `fimDeRodada`; senão, chamada do próximo time |
| `proximaRodada` | fimDeRodada | rodada < 4 → abertura da próxima (abre o time seguinte a quem abriu a anterior); senão empate ou vitória |
| `empate` | empate | rodada extra (formato sorteado ou escolhido, ordem sorteada entre os empatados) ou aceitar |
| `revanche` | vitoria | volta a `preparando` com os mesmos jogadores e times, sem papelitos |

Relógio e sorteios vêm do contexto (`ctx.agora`, `ctx.aleatorio`), como em toda regra.

## 4. Kit

- **`kit.save`**: `ler()`, `gravar(dados, resumo)`, `apagar()`, por id de jogo no
  `localStorage`. O shell lista os saves e mostra o card "Continuar partida" no catálogo,
  com o `resumo` que o jogo deu. O jogo valida o que leu (campo de versão) e descarta o
  inválido. O texto ainda não confirmado nunca é salvo (ele não está no estado).
- **`kit.aoVoltar(fn)`**: empilha uma entrada no histórico; o "voltar" do celular chama `fn`
  (o Papelito abre a pausa) e a entrada é recolocada **no próximo toque** (o Chrome pula
  entradas empilhadas sem gesto do usuário). Devolve a função de desligar. `kit.sair()`
  continua indo ao catálogo.
- **Save no meio de um turno** (bateria acabou, app morto): ao retomar, o turno volta
  pausado, com o tempo que restava na última ação (`salvoEm`).
- **Só vale salvar** depois que alguém escreveu; na vitória o save é apagado.
- **Preferências** (som, tique, vibração, efeitos, som no silencioso): `localStorage` próprio
  do Papelito, fora do save.

## 5. Ordem de construção

1. Regras e consultas puras, com testes (é a parte que precisa estar certa).
2. Partida local, `kit.save`, `kit.aoVoltar`, card no catálogo.
3. Telas de ponta a ponta, jogáveis, com o visual "Bilhete".
4. Som, cronômetro em fases, efeitos de acerto.
5. Grandes momentos: roleta, ESVAZIOU!, VIROU!, vitória com prêmios, confete.
6. Logo no catálogo, fontes, cache offline.

## 6. Pronto quando

- [ ] Uma partida completa de 4 rodadas com 4 jogadores, do zero à vitória, num celular real.
  (No navegador, em tela de celular: ✅ escrever, palavras repetidas juntas, fechar o pote,
  roleta, turnos, pular/voltar, desmarcar, ESVAZIOU!, VIROU!, 4 rodadas, vitória com prêmios,
  revanche.)
- [x] Fechar o app no meio de um turno e continuar do mesmo ponto (testado recarregando a
  página: volta pausado, com o tempo que faltava).
- [ ] Os critérios técnicos do design (seção 7): som no iPhone no silencioso, segurar com o dedo
  mexendo. Fontes e logo no cache offline: ✅.

## 7. Ficou para depois

- O ícone do Papelito no catálogo ainda é o emoji 📝 (o logo aparece na abertura do jogo).
- Ausentes, alarme "Fulano, é sua vez", esperar/passar: só com vários celulares (Fase 3).
