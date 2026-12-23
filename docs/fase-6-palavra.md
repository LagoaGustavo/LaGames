# Fase 6 — Letras (plano de construção)

> Complementa o estudo ([jogos/palavra-estudo.md](jogos/palavra-estudo.md)) e o design
> ([jogos/palavra-design.md](jogos/palavra-design.md)). Aqui fica o **como construir**, em etapas pequenas, cada
> uma com arquivos, testes e "pronto quando". Textos, medidas e regras estão no design e não se repetem.
> O jogo se chama **Letras**; a pasta, o id e as chaves dos saves são **`palavra`**.
> Referência: [telas nos dois temas](../prototipos/palavra/index.html), [movimento](../prototipos/palavra/acerto.html) e
> [capas](../prototipos/palavra/capas.html). O CSS de `../prototipos/palavra/telas/palavra.css` já usa `.pl` e `pl-`.
>
> Status: 🟡 **no ar desde 22/12/2026** (commit `19b1303`), com a corrida **por quantidade de palavras**. Testado no site publicado, em abas: mesma palavra do dia em 2 navegadores, corrida de 4 com atraso, queda, plateia e revanche, nenhuma resposta antes do fim. **Falta jogar em celular real.**
> **Etapa 1:** `motor/` com 100% de cobertura; duas contas iguais em 1.577.536 pares. O filtro grava as listas direto em
> `src/games/palavra/palavras/`: a pasta `saida/` acabou, para não haver duas cópias.
> **Etapa 2:** calendário sorteado uma vez, com o 1º dia em 22/12/2026: 500 palavras do dia e 756 livres; listas com 28,1 KB
> gzip. Trava testada numa cópia, com o `wrangler` trocado por um aviso: recusa sem o calendário e com outro no lugar. A impressão
> digital (`ferramentas/palavra/impressao.json`) nasce no 1º deploy depois de 22/12/2026, se renova a cada 30 dias e **vai no commit seguinte**.
> **Etapa 3:** `solo/` e `preferencias.ts`; a tela só precisa de `abrirSolo` (`solo/sessao.ts`). Conferido no Edge, no app montado:
> partida do dia retomada, a mesma palavra em dois aparelhos, livre inteira sem internet.
> **Verificação das etapas 1 a 3** (22/12/2026, por outro agente): trava atacada num clone (sem calendário, trocado, deploy falhando,
> cópia de trabalho) e os testes repetidos com 10 calendários. Corrigido: com o app instalado e uma aba abertos ao mesmo tempo, o
> dia podia ser jogado duas vezes e um apagava os números do outro (agora tudo se relê a cada pedido); numa cópia atrasada, o erro
> mandava trocar a palavra do calendário de todos; o `.gitignore` não pegava a cópia de conflito do OneDrive; 1º TENTAR a frio.
> **Etapas 4 e 5:** a partida vive em `solo/andamento.ts`, fora do React; os tempos, em `roteiro.ts`. Conferido no Edge, no app
> montado: medidas da 3.3 nos quatro tamanhos, telas iguais às do protótipo nos dois temas, festa em 0,9 s, digitação durante a
> revelação, reduzido parado, outra aba. Falta sentir som, vibração e resposta num celular de verdade.
> **Verificação das etapas 4 e 5** (22/12/2026, por outro agente): telas iguais às do protótipo, ponto a ponto e sem tolerância, em
> 320 × 568 e 360 × 780, nos dois temas. Corrigido: o dedo que ainda estava no TENTAR, ou um toque duplo, apertava o botão da folha que
> subia ali e o resultado sumia; a do dia aberta à noite sem palpite continuava sendo a de ontem na manhã seguinte; o 1º som atrasava a
> 1ª letra; dois testes do Letras estouravam 5 s num computador ocupado, e com eles o deploy.
> **Etapas 6 a 8, refeitas** (22/12/2026): o dono trocou a corrida por tempo pela corrida até N acertos (design, 7). A versão por tempo
> saiu inteira, com constantes, relógio, sons e testes. `corrida/` com 100% de cobertura; "nunca vaza" em 2.000 corridas, de 1 a 50
> palavras, com os três jeitos de acabar. O que a sala usa continua igual, e a tela vive em `corrida/andamento.ts`, fora do React.
> Conferido no Edge com `wrangler dev`, em 6 abas, em 4 abas com 4 robôs e com 16 pessoas: largada junta mesmo com o relógio do aparelho
> errado, letra logo após o acerto na palavra nova, queda e volta, atraso, plateia, dois acertos finais no mesmo instante, meta 1, 4 e 10,
> "Outra" no dedo e digitada, 10 minutos parados de verdade, revanches sem repetir, comando que passa sozinho (42 s), 8 pessoas em 320 × 568.
> Nas mensagens recebidas por cada aba, nenhuma resposta antes do fim. Telas comparadas com as do protótipo, refeitas, em três tamanhos e
> nos dois temas. Corrigido no caminho: a revanche derrubava a tela.
> **Verificação das etapas 6 a 8** (22/12/2026, por outro agente): 1.500 corridas simuladas entre a tela e as regras, com demora, mensagens
> perdidas e quedas; no `wrangler dev`, 12 chegadas com 8 pessoas acertando no mesmo instante, meta 50 inteira, 5 e 6 abas, 10 minutos
> parados. Corrigido: voltando a Preparar com um número de "Outra", o seletor sumia debaixo do dedo ao passar por 5, 10 ou 20 (e 50 não se
> digitava); no movimento reduzido, a grade ficava vazia entre o acerto que completa a meta e o placar; com a rede lenta, tocar duas vezes
> em Começar ou em "Outra corrida" respondia "A corrida já começou."
> **Fica da verificação anterior:** o toque duplo não aperta o botão que surgiu embaixo do dedo (`toqueDuplo.ts`, no jogo inteiro); duas
> escolhas seguidas não piscam a primeira; nome comprido sem espaço quebra. Falta sentir num celular de verdade.
> **Decidido na construção:** sem resposta em 8 s, as letras voltam e nada se reenvia sozinho; 1º lugar dividido tem som, sem a barra
> azul; o placar ignora toques por 0,7 s ao surgir; em tela larga, preparação e placar param em 480 px.
> **Etapa 9** (22/12/2026): Entrada, Como jogar, Créditos, Licenças, Estatísticas, Config e Compartilhar em `telas/`; o modo um celular
> saiu do `jogo.tsx` para `telas/Solo.tsx`. O que abre por cima não desmonta a partida, e o "voltar" (ou o Esc) desce uma tela por vez.
> Conferido no Edge: 15 telas em 320 × 568, 360 × 640 e 360 × 780, nos dois temas, sem estourar; com o servidor desligado, tudo abre,
> licenças inclusive, menos a corrida; a partida e o Config iguais aos do protótipo, ponto a ponto.
> **Etapa 10** (22/12/2026): `anuncios.ts` (100% de cobertura), foco, setas nas opções, letra a 130% e alto contraste. Uma palavra do dia
> inteira só pelo teclado, lida na árvore de acessibilidade; uma corrida de 3 pessoas ouvida em cada aba. **Falta ouvir no TalkBack
> e no VoiceOver, num celular de verdade.**
> **Verificação das etapas 9 e 10** (22/12/2026, por outro agente): as telas no Edge, a corrida em até 7 abas com letra a 130% e alto
> contraste, meia-noite no meio, duas abas, histórico e ouvintes. Corrigido: números de dois algarismos quebravam em pé nas barras das
> Estatísticas; o aviso de save estragado ficava em cima do "Continuar"; "Última tentativa" não era falada; sinais ">" soltos no aviso
> original do VERO; o compartilhar que responde tarde fechava outra tela; com mais contraste, a trilha vazia do placar parecia cheia; a
> 130%, "Outra" e "Completas" quebravam no meio, e o menu e as perguntas não cresciam; o link dos créditos era baixo para o dedo.
> **Fica sabendo:** dois "voltar" seguidos, sem nenhum toque no meio, saem do jogo mesmo com telas abertas: é regra do Chrome, tratada
> assim em `src/core/rotas.ts` para todos os jogos. Nada se perde, porque a partida é salva a cada palpite.
> **Etapa 11** (22/12/2026): duas revisões, uma das regras e do segredo, outra da tela e do projeto. Nenhum defeito grave; tudo o que
> acharam foi reproduzido e corrigido, com teste no que é lógica. **Regras:** à meia-noite com a tela acesa, a folha dizia "Amanhã tem
> outra."; um palpite aceito depois dos 8 s apagava o seguinte; save com data futura ficava guardado; a corrida que esgota as 756 repetia
> sempre as mesmas 20 (agora voltam as que saíram há mais tempo). **Tela:** "Encerrar agora" perdia o foco e a pergunta não era falada;
> a meta e o "Ver o placar" não falavam; com a folha aberta, uma letra tirava o foco do botão; o fundo das folhas pegava o Tab; o anel do
> "?" saía cortado; faltava o nome "Tema" no menu; os créditos tinham texto de rascunho; no desenho do compartilhar, o "não está" virou ◌.
> O `carregar` vale sempre. **Ponta a ponta no app montado:** dia, livre (também sem servidor), corrida em 4 abas do começo à revanche,
> com queda, recarga, atraso, plateia, dois finais no mesmo instante e comando que passa; nenhuma resposta nas mensagens antes do fim,
> nada no console; Papelito, Sudoku, Truco e Mural abrem. Motores e corrida com 100% de cobertura; 1.613 testes; jogo e listas com 53 KB gzip.
> **Ao publicar:** adicionar por caminho. O calendário e `.claude/worktrees/` estão no `.gitignore`, e nenhum dos dois pode entrar.

## 1. O que entra

- **Um celular:** palavra do dia (igual para todos, sem internet) e jogo livre sem limite; modo exigente opcional.
- **Vários celulares:** modo corrida: ganha quem acertar primeiro 5, 10, 20 ou outra quantidade de palavras (1 a 50), de 2 a 16 pessoas, com atraso, plateia e revanche.
- Entrada, Como jogar, Estatísticas, Config (tema, som, vibração, exigente, animações), compartilhar.
- Tema claro e escuro, sons sintetizados, movimento reduzido, leitor de tela, capa própria.

**Os três modos saem juntos, na primeira publicação.**

**Fica para depois:** um escolhe a palavra, duas palavras, dica paga com tentativa, corrida solo, celular deitado.

## 2. Decisões técnicas

| # | Decisão |
|---|---|
| 1 | **Nenhuma dependência nova.** Nunito, motor de som, tela acesa, relógio e sala já existem |
| 2 | **As listas são módulos `.ts`:** o cache offline não guarda `.txt` nem `.json` (`vite.config.ts`) |
| 3 | **Mesmo motor nos dois lados:** `motor/` e `corrida/` são puros, sem DOM nem React; o servidor importa só `corrida/`, `palavras/aceitas` e `palavras/livre` |
| 4 | **A sala não muda:** nada em `src/core/sala/`, `worker/sala.ts` ou no `PROTOCOLO`. Só uma linha em `worker/jogos.ts`, e `presencaImporta: true` nas regras do jogo |
| 5 | **Um CSS só,** `palavra.css`, dentro de `.pl`; toda classe com `pl-` |
| 6 | **Escondido até ficar pronto:** até a etapa 11, o `manifest.ts` só dava `carregar` com `?bancada` no endereço, como o Sudoku fez. Desde ela, vale sempre: **o próximo deploy publica o Letras** |
| 7 | **Dia e livre são gerados**, nunca escritos à mão nem guardados no git (seção 2.2) |

### 2.1 Módulos de `src/games/palavra/`

| Arquivo | O que faz |
|---|---|
| `manifest.ts`, `jogo.tsx` | id `palavra`, nome "Letras", os dois modos, `{ min: 1, max: 16 }`; a entrada escolhe solo ou corrida pelo `kit.modo` |
| `motor/` | `dicas`, `teclado`, `exigente`, `dia` (data → posição) |
| `palavras/` | `aceitas.ts`, `sorteaveis.ts`, `leitor.ts` (com `chave`), vindos do filtro e no git; `dia.ts`, `livre.ts`, fora do git; `dicionario.ts` (`existe` e `grafia`) e `secretas.ts` (a do dia e o sorteio da livre) |
| `solo/` | `regras` (com `criarPartidaLocal`), `save`, `estatisticas`; `sessao` junta os três e é o que a tela usa |
| `corrida/` | `tipos`, `meta`, `pessoas`, `regras`, `visao`, `placar`: o que o servidor usa. `andamento`, `envio` e `cronometro` (a contagem da largada), só no celular |
| `componentes/` | `Grade`, `Teclado`, `Recado`, `Fita`, `Folha`, `Topo`, `Progresso` (com a trilha do placar), `ListaDoPlacar`, `Controles` |
| `telas/` | `Entrada`, `Partida`, `ComoJogar`, `Estatisticas`, `Config`, `Compartilhar`, `Creditos`; `corrida/` com `Preparar`, `Correndo`, `Placar`, `Atrasado`, `Assistindo` |
| Apoio | `textos`, `anuncios`, `som`, `efeitos`, `preferencias`, `fontes`, `palavra.css`, `logo-simbolo.svg` |

### 2.2 As palavras no build

```
ferramentas/palavra/gerar.mjs  →  aceitas.ts + sorteaveis.ts + leitor.ts             no git, em ordem alfabética
ferramentas/palavra/privado/calendario.txt  →  palavra:dia  →  dia.ts + livre.ts     fora do git
                                               (livre = sorteáveis que não estão no calendário)
```

- **`npm run palavra:dia`** roda sozinho antes de `dev`, `dev:worker`, `test`, `cobertura` e `checar` (`predev`, `pretest`…).
  `build`, `previa` e `deploy` começam por `checar`: já ficam cobertos.
- Ele acha o `calendario.txt` na **pasta principal** do repositório, com `git rev-parse --git-common-dir`: numa cópia
  de `.claude/worktrees/`, usa o mesmo arquivo. Não achou: gera o calendário **de exemplo** e marca
  `CALENDARIO = 'exemplo'` no `dia.ts`.
- **`npm run deploy`** ganha uma conferência entre o build e o `wrangler deploy` (`palavra:trava`): recusa com calendário de
  exemplo, ou se a impressão digital dos dias já passados não bater com a guardada. Trocou de propósito uma palavra de um dia que
  já passou? `npm run palavra:trava -- --refazer`.
- `dia.ts` guarda **posições**, não palavras. A posição é contada na lista de sorteáveis do mesmo build; no
  `calendario.txt` ficam as palavras, para a lista poder crescer ou encolher sem trocar o dia de ninguém.

### 2.3 Mudanças fora da pasta do jogo

| Mudança | Arquivos | Etapa |
|---|---|---|
| `dataLocal` ganha uma cópia no core. **O Sudoku fica com a dele:** o `pureza.test.ts` exige que ela esteja no `diario.ts`, e tirá-la quebraria o teste. Mesmo caminho do `src/core/telaAcesa.ts` | `src/core/data.ts` | 1 |
| Cobertura de 100% também no motor e na corrida | `vitest.config.ts` | 1 e 6 |
| Passos do calendário e trava do deploy | `package.json`, `.gitignore` | 2 |
| O jogo no servidor | `worker/jogos.ts` | 6 |
| Roadmap, comandos e calendário | `docs/PLANO.md`, `README.md` | 11 |

O `mulberry32` do Sudoku **não é preciso**: o livre sorteia com `ctx.aleatorio`, e o dia segue o calendário.

### 2.4 O que a corrida usa da sala

| Precisa de | Já existe no contrato |
|---|---|
| Guardar a sequência e conferir palpites | `aplicar` roda no servidor (`src/core/sala/contrato.ts`, `motor.ts`) |
| Mandar a cada pessoa só o que ela pode ver | `visao(estado, para, jogadores, agora)`; modelo em `src/games/truco/visao.ts` |
| Encerrar sozinha a corrida abandonada | `prazo` e `ACAO_DO_PRAZO`; modelo no turno de `src/games/papelito/regras.ts` |
| Largada junta em todos | `agora` em cada estado e `ajusteDoRelogio` (`src/net/relogio.ts`) |
| Sorteio que ninguém prevê | `ctx.aleatorio` (`worker/sala.ts`) |
| Quem comanda / entrar no servidor | Primeira pessoa conectada (`anfitriao`, do Papelito) / uma linha em `worker/jogos.ts` |
| Notar sozinha quem sumiu, para o comando mudar de mão | `presencaImporta: true` (`contrato.ts`), como em `src/games/truco/regras.ts` |

## 3. Formato do estado

**Solo** (`kit.save`, validado ao ler; estragado, recomeça):

```ts
interface SaveDoPalavra { v: 1; ativa: 'dia' | 'livre'; dia?: Partida; livre?: Partida }
interface Partida {
  id: string; data?: string;                 // 'AAAA-MM-DD' só no dia
  secreta: string; palpites: string[];       // chaves; as dicas são calculadas, nunca guardadas
  exigente: boolean; fim: null | 'acertou' | 'naoDeu';
}
```

O resultado do dia mora em `lagames:palavra:estatisticas`, com as palavras livres já jogadas: apagar o save não deixa
jogar o dia de novo. O número do dia é a diferença entre datas, sem horas, para o horário de verão não atrapalhar.

**Corrida** (na sala; a visão é outra coisa, design 7.6):

```ts
interface EstadoDaCorrida {
  v: 1; fase: 'preparar' | 'corrida' | 'fim'; meta: number;   // a da próxima, de 1 a 50
  soAssistem: string[];                                  // vale até a pessoa mudar
  corrida: null | {
    numero: number; meta: number; comecaEm: number;      // relógio do servidor
    ultimoPalpiteEm: number;                             // antes do primeiro, a largada
    acabou: null | { em: number; como: 'meta' | 'encerrada' | 'parada' };
    sequencia: string[];                                 // NUNCA sai na visão
    pessoas: Record<string, {
      entrouEm: number; palavra: number; palpites: string[];         // posição na sequência; palpites da atual
      anterior: null | { palavra: number; palpites: string[] };      // para mostrar o último lance da que fechou
      fechadas: { como: 'certa' | 'errada' | 'pulada'; em: number; palpites: number }[];
    }>;
  };
  usadas: string[];                                      // já reveladas nesta sala, da mais antiga à mais nova
}
type Acao =
  | { tipo: 'meta'; palavras: number } | { tipo: 'comecar' } | { tipo: 'preparar' } | { tipo: 'encerrar' }           // quem comanda
  | { tipo: 'assistir'; sim: boolean } | { tipo: 'correr' }                                                       // cada um por si
  | { tipo: 'palpite'; corrida: number; palavra: number; tentativa: number; letras: string }
  | { tipo: 'pular'; corrida: number; palavra: number }
  | { tipo: 'prazo' };                                                                                            // só a sala
```

| Quem / quando | O servidor aceita |
|---|---|
| `meta`, `comecar`, `preparar` | De quem comanda, fora da fase `corrida`. `meta` só aceita inteiro de 1 a 50. `comecar` pede 2 pessoas conectadas que não só assistem, e põe na corrida **todas** as que estão assim naquela hora |
| `encerrar` | De quem comanda, na fase `corrida` |
| `correr` | De quem está fora da corrida, a qualquer hora dela |
| `palpite` | De quem corre, de `comecaEm − 300 ms` (folga do relógio de cada celular) até a corrida acabar, com corrida, palavra e tentativa iguais às de agora. O que completa a meta acaba a corrida **no mesmo passo**; o que chega depois é recusado com o texto fixo que a tela ignora |
| `pular` | Igual, e só depois do 1º palpite da palavra |
| `prazo` | Só da sala, 10 minutos depois do último palpite que valeu. Recusa, pulo e entrada não adiam |

**O palpite à espera** (`corrida/envio.ts`), porque a sala não numera respostas: ao tocar em TENTAR, o celular guarda
`{ corrida, palavra, tentativa, letras }` e só então envia. Termina de um destes jeitos: a visão mostra o palpite
aceito; a visão mostra a palavra fechada (`anterior`); chega um `aviso` novo, e as letras voltam ao trilho; ou a **conexão
caiu e voltou** e a primeira visão não traz o palpite: ele se perdeu, e as letras voltam ao trilho. Uma visão sem o palpite,
**sem** queda no meio, não encerra a espera: é só a jogada de outra pessoa. Em 3 s sem nada, `conferirConexao()`. Nunca
reenvia sozinho.

## 4. Etapas

Cada etapa termina com `npm run build` verde e anotação no Status.

| # | Etapa | Arquivos | Testes | Pronto quando |
|---|---|---|---|---|
| 1 | **Motor** e as listas do filtro; `manifest.ts` escondido | `motor/`, `palavras/`, `manifest.ts`, `src/core/data.ts` | Tabela da seção 6 do design; duas contas em todos os pares da lista; caso impossível; exigente com repetidas; tecla nunca piora; dia com horário de verão e virada de ano | 100% de cobertura no motor; testes do Sudoku iguais |
| 2 | **Calendário:** sorteio único das 500 do dia, `palavra:dia`, trava do deploy, testes das listas | `ferramentas/palavra/`, `palavras/`, `package.json`, `.gitignore` | `palavras.test.ts`: toda sorteável é aceita; sem chave repetida; nenhuma em `evitar.txt`; dia e livre sem palavra em comum; família até 6 | 400 ou mais em cada conjunto; deploy recusado sem o calendário (testado sem publicar); numa cópia do projeto, o mesmo calendário é achado; listas até 30 KB gzip |
| 3 | **Solo sem tela:** partida, save, estatísticas, preferências | `solo/`, `preferencias.ts` | Recusas não gastam; retomar igual; dia não se joga duas vezes; ontem pela metade; livre sem repetir; contagem única por partida; save estragado | Uma partida inteira só por testes, nos dois modos |
| 4 | **Tela jogável:** grade, teclado, recado, dois temas, dia e livre | `componentes/`, `telas/Partida.tsx`, `palavra.css`, `fontes.ts`, `textos.ts` | `textos.test`; regra da cor (`--certo` só em dica, barra, contador e a sua linha no placar e nas estatísticas) | Partida num navegador de 320 × 568 e 360 × 640, sem rolar, fechada no meio e retomada; medidas iguais às da 3.3 |
| 5 | **O grande momento:** revelar, fundir, vencer, perder, sons, vibração, movimento reduzido | `efeitos.ts`, `som.ts`, `Grade`, `Folha` | Roteiro dos tempos em função pura; digitar no meio da animação não perde letra | Festa em 0,9 s; digitar rápido durante a revelação funciona; reduzido sem nada se mexendo |
| 6 | **Corrida no servidor:** regras, visão, placar | `corrida/`, `worker/jogos.ts`, `vitest.config.ts` | Todos os da seção 5 | "Nunca vaza" passa em 2.000 corridas; corrida inteira pelo motor da sala, com prazo |
| 7 | **Corrida jogável:** preparar, a meta, largada, correndo, envio, progresso, fita, acerto rápido | `telas/corrida/Preparar`, `Correndo`, `corrida/envio.ts`, `Fita`, `Progresso` | `envio.test`: aceito, recusado, palavra fechada, sem resposta, repetido, queda no meio, visão de outra pessoa no meio; ordem da fita em 1º, 2º, 3º e último | 4 abas com `npm run dev:worker`: mesma sequência, largada junta, qualquer meta de 1 a 50, letra digitada logo após o acerto cai na palavra nova |
| 8 | **Corrida completa:** meta completa, 10 minutos parados, placar, palavras, revanche, atraso, plateia, quedas, menu | `telas/corrida/Placar`, `Atrasado`, `Assistindo` | Textos de cada título; quem comanda muda de mão, inclusive quando o celular some sem avisar | Em abas: um cai e volta, um chega atrasado, um só assiste, quem comanda sai, duas revanches sem repetir palavra; placar com 8 pessoas em 320 × 568 sem esconder os botões |
| 9 | **As outras telas:** entrada, Como jogar, Créditos, Estatísticas, Config, compartilhar, capa. As licenças entram com `import('…/ferramentas/palavra/CREDITOS.md?raw')`, ao tocar | `telas/`, `logo-simbolo.svg` (cópia de `docs/jogos/palavra-logos/logo-1-l-de-pecas-simbolo.svg`) | Texto de compartilhar nunca contém a palavra; cada situação dos cartões | Tudo em modo avião, licenças inclusive, menos a corrida; textos sem estourar em 320 px |
| 10 | **Acessibilidade:** anúncios, foco, teclado físico, letra maior, alto contraste | `anuncios.ts`, `componentes/` | `anuncios.test`, com repetidas e corrida | Uma palavra do dia só pelo teclado e lida pela árvore de acessibilidade do navegador |
| 11 | **Revisão** do código por agentes e teste de ponta a ponta; `carregar` sempre ligado | todos | `npm run cobertura` | Critérios da seção 6; Papelito, Sudoku e Truco abrem e ficam iguais |
| 12 | **Publicar** (a "Permissão" já tem o sim do dono, seção 8) | `docs/PLANO.md`, `README.md` | — | No ar; palavra do dia igual em 2 aparelhos; corrida criada no site publicado. Avisar o outro chat que o deploy dele está liberado, depois de trazer o `main` |

**Se faltar fôlego, a ordem de corte é:** desenho do compartilhar, vibração, placar inteiro ao tocar na fita. A corrida
**não** se corta.

## 5. Testes que não podem faltar

- **"Nunca vaza":** 2.000 corridas sorteadas, com 2 a 16 pessoas. A cada passo, a visão de cada pessoa, em texto, não
  contém palavra da sequência que ela não acertou, nem palpite, dica ou posição de outra. Vale para quem assiste, para
  quem atrasa e para a palavra que a pessoa errou. Os palpites dela mesma são descontados.
- **A meta:** o acerto que a completa acaba a corrida no mesmo passo; dois acertos finais com 0, 1 e 40 ms de diferença dão um 1º lugar
  só, e o segundo é recusado em silêncio; errar e pular não contam; meta 1 e meta 50 até o fim; 0, 51 e 2,5 recusados.
- **Sem relógio:** nada vale antes de `comecaEm − 300 ms`; `prazo` só da sala e só 10 minutos depois do último palpite que valeu;
  um palpite adia, recusa, pulo e entrada não; com o alarme atrasado, quem joga continua; `correr` vale a qualquer hora.
- **Repetido:** o mesmo palpite duas vezes conta uma; palpite de uma corrida anterior não entra na revanche.
- **Placar:** desempate por quem chegou antes; mesmo milissegundo divide; todos com zero dividem; quem atrasou e quem
  caiu ficam no placar.
- **Sequência:** igual para todo mundo; começa com a meta e mais 20, e cresce de 20 em 20 sem repetir; a revanche mantém a meta e não usa as reveladas; as não
  alcançadas continuam secretas; nenhuma é do calendário; com o conjunto esgotado, as mais antigas voltam.
- **Comando:** muda para a próxima pessoa conectada, também pelo alarme de presença, sem ninguém tocar em nada; quem comanda pode só assistir; `comecar` com uma pessoa é recusado.

## 6. Pronto quando

- Palavra do dia e livre, do começo ao fim, em modo avião; a mesma palavra do dia em 2 aparelhos.
- Corrida com 4 abas do começo à revanche, com queda, atraso e plateia; nenhuma resposta nas mensagens da rede antes do
  fim (conferido no navegador).
- Acertar na corrida e começar a digitar na hora: nenhuma letra perdida.
- Nada rola em 320 × 568 durante a partida; os dois temas conferidos em captura; ao sair, os outros jogos e a barra de
  status ficam como antes.
- Tabela 2.2 do design conferida item por item: nada lembra o Termo nem o Wordle.
- `npm test` verde; motor e corrida com 100% de cobertura; testes do jogo em menos de 10 s; código até 45 KB gzip e
  listas até 30 KB (hoje, 28). Toque → letra em até 50 ms; TENTAR → primeira dica em até 50 ms no solo.

**Só em celular real, com o dono, depois de publicado:** teclas de 31 e 35 px no dedo, sons de ouvido, vibração, música
de outro app tocando, TalkBack ou VoiceOver, e uma noite de corrida para ver se 5, 10 e 20 são os atalhos certos.

## 7. Riscos

| Risco | Plano |
|---|---|
| **Parecer cópia** | Seção 2.2 do design conferida na etapa 11. Já existe outro jogo chamado "Letras" (design 2.1): o id neutro deixa trocar o nome só em textos e capa |
| **Lista ruim**, sem revisão do dono | Canários, quatro leituras, "dúvida é Não"; palavra ruim sai no deploy seguinte |
| **Perder ou trocar o `calendario.txt`** | Cópia no OneDrive, procura na pasta principal, deploy recusado, impressão digital |
| **Resposta vazar na rede** | Visão campo a campo, teste "nunca vaza", conferência no navegador |
| **Rede lenta parecer travamento** | Trilho pulsa na hora; palavra repetida ou curta é recusada no próprio celular; 3 s chamam `conferirConexao()` |
| **Teclas estreitas em 320** | Sem vão no toque; corrigir uma letra só; ajustar a altura depois do teste no dedo |
| **Atalhos da corrida errados** | São três números numa constante (`corrida/meta.ts`), e "Outra" cobre o resto |
| **Outro chat mexendo no mesmo projeto** | Mudanças fora da pasta do jogo são poucas (2.3); conferir o `git status` antes de cada commit. **Quem publicar de um ramo sem o Letras tira o jogo do ar:** depois da etapa 12, o outro chat precisa trazer o `main` antes do deploy dele |

## 8. O que fica com o dono

Ele autorizou baixar as listas e publicar direto. **A "Permissão" do [CREDITOS.md](../ferramentas/palavra/CREDITOS.md) está
autorizada:** em 22/12/2026 ele respondeu que não se importa com o uso do código dele, só quer o jogo funcionando. A licença do
dicionário pede que qualquer pessoa possa trocar as listas e montar o app de novo, e o repositório, público, não tem licença: o parágrafo
dá essa permissão, só para isso, e o resto do código não muda de licença. Da parte dele, nada mais falta: é a etapa 12.

Depois de publicado, jogar no celular e contar o que incomodou, sobretudo as metas da corrida e alguma palavra estranha.
