# Jogo de adivinhar a palavra — Estudo antes do design

> **O que é este documento:** o que precisamos saber antes de desenhar e codar um jogo de
> adivinhar a palavra por dicas de letra, o gênero do Termo: regras, letras repetidas, acentos,
> de onde tirar as palavras, modos, interface, três direções de identidade e como encaixa no
> LaGames. Termina com as **decisões do dono** (seção 12).
>
> Base: 4 pesquisas (regras do gênero, listas de palavras, interface, encaixe no código) e
> protótipos pequenos do cálculo das dicas. Nada foi mudado em `src/`. Este
> estudo foi escrito antes de baixar qualquer lista ou dicionário.
>
> **Como ler:** link ao lado = a fonte afirma. **(visto)** = olhamos a tela do jogo em
> 22/12/2026. **(medido)** = rodamos uma conta ou script. **(dedução)** = conclusão nossa, sem
> fonte. A maioria das páginas foi lida por ferramenta que resume, e algumas só pelo resumo da
> busca: antes de publicar, reler na íntegra a licença do que for usado.
>
> **Revisado em 22/12/2026:** exemplos e contas refeitos, quase todos os
> links reabertos, código conferido.
>
> Status: ✅ **decidido pelo dono em 22/12/2026** (seção 12), sem nada pendente. O jogo se chama **Letras**; por dentro,
> `palavra`. O design está em [palavra-design.md](palavra-design.md) e o plano de construção em
> [fase-6-palavra.md](../fase-6-palavra.md). As fontes de palavras já foram baixadas, fora do repositório, e o filtro está
> em [ferramentas/palavra/](../../ferramentas/palavra/).
>
> **A seção 12 vale sobre o resto deste documento.** O que mudou e ainda aparece no texto antigo:
> as três identidades da seção 9 caíram, "Lua e Meia" inclusive (também em 1 e 8.4); ninguém
> revisa palavra à mão (6.1, 6.3, 11); a corrida em sala passa para a primeira versão e é **de
> várias palavras**, até uma quantidade combinada, não de uma só (1, 7.2, 11); há tema claro e escuro.

## 1. Resumo em 10 linhas

1. **O jogo:** descobrir uma palavra de **5 letras** em **6 tentativas**. A cada palpite, cada
   letra ganha uma de 3 dicas: no lugar, em outro lugar, não está.
2. **É um jogo nosso, do mesmo gênero do Termo, não uma cópia.** Nome, visual, cores, textos,
   sons e lista de palavras próprios (seção 2).
3. **O cálculo das dicas é pequeno e já foi prototipado.** A parte traiçoeira é a letra repetida:
   o jeito óbvio de calcular está errado (seção 4).
4. **O trabalho grande são as palavras:** uma lista grande do que se *aceita* e uma pequena,
   revisada por gente, do que pode ser *sorteado*. É o maior risco do projeto.
5. **Digita-se sem acento;** o jogo mostra a grafia certa depois do envio. Ç vale como C.
6. **Primeira versão:** palavra do dia (igual para todos, sem internet) e jogo livre.
7. **As dicas têm forma própria, além da cor,** sempre. Não há "modo daltônico" escondido.
8. **Identidade recomendada: "Lua e Meia".** Lua cheia = no lugar; meia-lua = em outro lugar; lua
   nova = não está. O nome já ensina a regra. Falta acertar a leitura da letra sobre a meia-lua.
9. **Sem punição,** como no Sudoku: sem anúncio, sem sequência de dias que "quebra".
10. **Sala online fica para a segunda entrega,** começando pela **corrida** (todos tentam a mesma
    palavra). A resposta fica só no servidor até a rodada acabar, padrão que o Truco já usa.

## 2. O que é e o que não é

### 2.1 Um gênero antigo

| Jogo | Quando | O que trouxe |
|---|---|---|
| Mastermind | 1970 | "Certo no lugar" × "certo fora do lugar" ([Wikipedia](https://en.wikipedia.org/wiki/Mastermind_(board_game))) |
| Lingo (TV, EUA) | 1987 | Palavra de 5 letras, 5 tentativas, dica por letra ([Wikipedia](https://en.wikipedia.org/wiki/Lingo_(American_game_show))) |
| Wordle | Público em 2021 | Uma palavra por dia, igual para todos ([Wikipedia](https://en.wikipedia.org/wiki/Wordle)) |
| Termo | Janeiro de 2022 | O gênero em português, de Fernando Serboncini, inspirado no Wordle ([term.ooo/sobre](https://term.ooo/sobre/)) |

O Termo também tem **Dueto** (2 palavras, 7 tentativas) e **Quarteto** (4 palavras, 9
tentativas) (visto). O mesmo palpite vale para todas as grades abertas.

### 2.2 O que usamos e o que não usamos

| Usamos (regra do gênero) | Não usamos (é deles) |
|---|---|
| Palavra secreta, tentativas, três dicas por letra | Os nomes Termo, Dueto, Quarteto, Wordle, nem nomes em "-dle" |
| Uma palavra por dia | O calendário e a lista de respostas deles |
| Teclado que mostra o que já se sabe | A paleta: verde/amarelo/cinza (Wordle) ou verde-água, mostarda e quase preto sobre malva (Termo) |
| Modo que obriga a usar as dicas | Textos, ícones, quadrados que viram, quadradinhos coloridos ao compartilhar |

### 2.3 A situação legal em geral (não é parecer jurídico)

- No Brasil, ideias, métodos e **regras de jogos** não têm direito autoral
  ([Lei 9.610, art. 8º](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm)).
- **Podem ter proteção:** código, textos, arte e a *seleção* de uma lista (art. 7º, XIII, da mesma
  lei; os dados em si, não). O nome pode ser marca
  ([Lei 9.279](https://www.planalto.gov.br/ccivil_03/leis/l9279.htm)).
- O New York Times, dono do Wordle, pediu em 2024 a remoção de centenas de cópias no GitHub e
  alegou direitos até sobre a grade e as peças verdes
  ([404 Media](https://404media.co/nytimes-files-copyright-takedowns-against-hundreds-of-wordle-clones)).
  Um professor da área achou a tese frágil
  ([Fortune](https://fortune.com/2024/03/13/new-york-times-wordle-clones-copyright-knock-offs/)).
- **Na prática (dedução):** o perigo está em juntar nome parecido, cores iguais e a mesma cara.
  Identidade própria reduz isso e deixa o jogo melhor. **A grade de 5 × 6 continua igual,** porque
  sai da regra (5 letras, 6 tentativas); é o argumento do professor acima, não uma garantia. Não
  achamos decisão brasileira sobre clones deste tipo.

## 3. Regras e vocabulário

1. O jogo escolhe uma palavra de 5 letras e a esconde.
2. O jogador escreve uma palavra de 5 letras e toca em TENTAR.
3. Se o jogo não conhece a palavra, avisa, **não gasta a tentativa** e deixa as letras ali.
4. Cada letra do palpite ganha a sua dica.
5. Acertou as 5 no lugar: ganhou. Gastou as 6 tentativas: o jogo mostra a palavra.

| Termo | O que é |
|---|---|
| **Secreta** | A palavra a descobrir |
| **Palpite** (tentativa) | Uma palavra enviada. São 6 |
| **Casa** | O lugar de uma letra na grade (5 colunas × 6 linhas) |
| **No lugar** | A letra está na palavra, nessa casa |
| **Em outro lugar** | A letra está na palavra, mas não nessa casa |
| **Não está** | A letra não está na palavra, *ou* todas as cópias dela já foram contadas (seção 4) |
| **Chave** | A palavra sem acento e com ç = c, usada só para comparar |
| **Modo exigente** | Opcional: obriga a usar as dicas já reveladas |

**O teclado** guarda, em cada tecla, a **melhor** dica já vista (no lugar > em outro lugar > não
está) e nunca piora. Uma cópia "a mais" não apaga a tecla de uma letra que existe.

**Seis tentativas bastam?** Com a melhor estratégia possível, um computador resolve o Wordle em
3,42 palpites em média ([MIT](https://mitsloan.mit.edu/ideas-made-to-matter/how-algorithm-solves-wordle)).
Na página de estatísticas do Termo, 16% perderam o jogo nº 109; ao lado há um segundo valor, 10%,
que a página não explica ([Termostato](https://term.ooo/stato/), sem data; pelo número, seria de
2022). É um dia só, de outra lista: a dificuldade da **nossa** só se mede quando ela existir.

## 4. Letras repetidas

**A regra:** uma letra só acende tantas vezes quantas aparece na secreta. As que estão no lugar
são contadas **primeiro**; as outras acendem da esquerda para a direita, enquanto houver sobra.

É onde muitas cópias do gênero erram
([explicação de referência](https://dev.to/denvercoder1/why-most-wordle-clones-are-wrong-390c)).
O jeito certo percorre o palpite duas vezes: uma para as letras no lugar, outra para as demais,
"gastando" as letras da secreta que sobraram.

**Exemplos** (medido) — ● no lugar · ◐ em outro lugar · ○ não está

| Palpite | Secreta | Certo | Jeito errado | Por quê |
|---|---|---|---|---|
| ARARA | BARCO | ◐◐○○○ | ◐◐◐◐◐ | Só há um A e um R para acender |
| NUNCA | CANTO | ○○●◐◐ | ◐○●◐◐ | O único N já foi usado no lugar certo |
| NINHO | VINHO | ○●●●● | ◐●●●● | "No lugar" tem prioridade, mesmo vindo depois |
| MASSA | SABOR | ○●◐○○ | ○●◐◐◐ | Um S e um A na secreta |
| TERRA | CERTO | ◐●●○○ | ◐●●◐○ | O segundo R sobra |
| CACAU | CARTA | ●●○◐○ | ●●◐◐○ | Um C só, mas dois A |
| ERRAR | TERRA | ◐◐●◐○ | ◐◐●◐◐ | Dois R na secreta, três no palpite |

- **Conferência (medido):** duas versões do cálculo, escritas de formas diferentes, concordaram em
  1.048.576 pares artificiais e em 418.609 pares de palavras reais.
- **Vai aparecer o tempo todo:** 37% das palavras de uma amostra de 647 em português têm letra
  repetida (medido; amostra tirada dos documentos do projeto, só um indício). Merece um exemplo no
  "Como jogar".
- **Os exemplos acima viram testes automáticos,** mais este: quatro "no lugar" e uma "em outro lugar" é impossível.

## 5. Acentos e cedilha

No Termo, os acentos entram sozinhos e não contam nas dicas ([term.ooo](https://term.ooo/)). É a
regra mais prática no celular. Proposta:

- **O teclado tem só as 26 letras.** Quem digita LAPIS e envia vê LÁPIS.
- **Para comparar, usa-se a chave:** Á, Â, Ã e À valem A; Ç vale C.
- **Duas palavras com a mesma chave** (CAQUI/CÁQUI, SÁBIA/SABIÁ, FORÇA/FORCA): como palpite, mostra-se a grafia
  mais comum. **Chaves com duas palavras comuns não são sorteadas**, para ninguém ganhar e ver uma
  palavra que não era a que pensou.
  Se escapar uma, o acerto vale para qualquer grafia.
- **Teclado físico:** "Á", "Ç" e a tecla de acento viram a letra simples.

## 6. As palavras: fontes, licenças e funil

### 6.1 Duas listas

| | Aceitas | Sorteáveis |
|---|---|---|
| Para quê | Dizer se o palpite existe | Ser a secreta |
| Tamanho | Grande (10 a 20 mil, estimativa) | 800 para lançar, meta de 1.500 |
| Plurais e verbos conjugados | **Sim:** recusar CASAS irrita | **Não** |
| Quem faz | Script | Script sugere, **gente aprova** |

O Wordle original funciona assim: 2.315 respostas dentro de uma lista bem maior, de 10.657
palavras no estudo do [MIT](https://mitsloan.mit.edu/ideas-made-to-matter/how-algorithm-solves-wordle). Ele também evita como resposta o plural e o
passado que só acrescentam terminação ([ajuda do NYT](https://thenewyorktimeshelpcenter.helpjuice.com/360011158491-New-York-Times-Games/24611727334932-Wordle)).

**O Papelito não ajuda:** lá quem escreve as palavras são os jogadores. Não temos lista nenhuma.

### 6.2 Fontes e licenças

| Fonte | Licença | Serve para | Avaliação |
|---|---|---|---|
| **VERO**, o corretor do LibreOffice em pt-BR | LGPL 3 **e** Mozilla (MPL) ([README](https://raw.githubusercontent.com/LibreOffice/dictionaries/master/pt_BR/README_pt_BR.txt)) | Aceitas | **Primeira opção**, com a ressalva abaixo |
| **Wikidata**, palavras em português | CC0, sem exigências ([documentação](https://www.wikidata.org/wiki/Wikidata:Lexicographical_data/Documentation)) | Conferir sorteáveis | **Ótima.** 3.794 palavras-base de 5 letras (medido por consulta). Pequena demais para aceitas |
| **FrequencyWords pt_br**, contagem em legendas | CC BY-SA 4.0 no conteúdo ([GitHub](https://github.com/hermitdave/FrequencyWords)) | Saber o que é comum | **Só apoio à revisão:** dar crédito e não copiar números nem ordem para o app |
| **MorphoBr** | Apache 2.0 ([GitHub](https://github.com/LR-POR/MorphoBr)) | Marcar plural e verbo; plano B para aceitas | Boa, mas junta dados de outros projetos (Unitex-PB, FreeLing) e a página não diz a licença deles |
| **fserb/pt-br** | MIT ([GitHub](https://github.com/fserb/pt-br)) | — | **Evitar:** a licença deixa, mas é a base do próprio Termo ([sobre](https://term.ooo/sobre/)) |
| **br.ispell / IME-USP** | Fontes em conflito: [CC BY](https://users.ime.usp.br/~pf/dicios/) × [GPL](https://metadata.ftp-master.debian.org/changelogs/main/b/br.ispell/stable_copyright) | — | Evitar |
| **LexPorBR, SUBTLEX-PT-BR, CorPop, Linguateca** | As duas primeiras, só uso não comercial ([1](http://www.lexicodoportugues.com/), [2](https://www.kevintang.org/code/)); as outras não declaram ([3](https://www.ufrgs.br/textecc/porlexbras/corpop/), [4](https://www.linguateca.pt/acesso/ordenador.php)) | — | Evitar |

⚠️ **Ressalva do VERO.** O README liga as duas licenças com "e", sem dizer que se pode escolher
uma, e não informa a versão da MPL. Quem o redistribui também diverge: MacPorts anota
[LGPL 3 e MPL 2](https://ports.macports.org/port/hunspell-dict-pt_BR/details); Alpine,
[LGPL 3 e MPL 1.1](https://pkgs.alpinelinux.org/package/edge/main/x86/hunspell-pt-br); o pacote
`dictionary-pt` do npm, [LGPL 3 **ou** MPL 2](https://cdn.jsdelivr.net/npm/dictionary-pt@4.0.0/package.json),
embora o texto de licença que o acompanha também diga "e". O caminho cauteloso (dedução) é cumprir as duas:
lista em **arquivo separado**, com aviso de licença; crédito na tela "Sobre"; e **publicar a lista
derivada e o script** que a gerou.

Pela MPL, arquivos nossos sem conteúdo dela não precisam ser abertos
([perguntas da Mozilla](https://www.mozilla.org/en-US/MPL/2.0/FAQ/), sobre a versão 2). **Antes de
publicar**, ler o cabeçalho dos arquivos originais. Se sobrar dúvida, há o plano B (MorphoBr), que
também tem um ponto em aberto, e o **plano C, sem dúvida de licença:** Wikidata mais palavras
escritas por nós. O preço do C é recusar mais palavras que existem.

### 6.3 O funil

```
ACEITAS     VERO expandido → 5 letras, sem hífen → sem nomes próprios → sem grafia antiga
            → + todas as sorteáveis

SORTEÁVEIS  rascunho nosso + Wikidata → existe no VERO? → ordena por uso comum
            → só forma-base → tira ofensivas e obscuras → GENTE APROVA → testes
```

- **"Expandir" o VERO é obrigatório** (dedução): o arquivo guarda raízes e regras. Filtrar só as
  linhas de 5 letras perderia palavras básicas.
- **Só forma-base:** substantivo no singular, adjetivo no masculino, verbo no infinitivo. LÁPIS,
  TÊNIS e VÍRUS ficam: não são plurais. BEIJO e CANTO ficam: valem como substantivo.
- **Sai do sorteio:** nome próprio, palavrão, ofensa, doença grave, violência, jargão,
  regionalismo restrito, chave ambígua e quase todo estrangeirismo.
- **Pergunta da revisão:** *"minha família conhece e não reclamaria?"* Sim, Não ou Dúvida. Só entra
  o Sim.
- **Tempo do revisor (estimativa):** 2.500 candidatas a 4 segundos dão cerca de 3 horas, em
  sessões. **Em ordem alfabética**, para quem revisa não descobrir as datas.
- **É viável?** Um rascunho de memória já deu 765 palavras de 5 letras, ainda não aprovadas
  (medido).

**Por que cortar os verbos conjugados:** DENTE, GENTE, LENTE, MENTE, PENTE, RENTE, SENTE, TENTE e
VENTE só mudam a primeira letra. Quem descobre _ENTE cedo passa a depender da sorte. Sem as três
conjugadas, a família cai de 9 para 6.

### 6.4 Quantidade e peso

| | Dia | Livre | Total | Quanto dura |
|---|---|---|---|---|
| Mínimo para lançar | 400 | 400 | **800** | 1 ano e 1 mês de palavras do dia |
| **Meta** | 730 | 770 | **1.500** | 2 anos |

- **Dia e livre separados:** o jogo livre nunca entrega a palavra do dia. As do dia que já
  passaram podem entrar no livre.
- **Peso:** de 10 a 15 KB baixados para 10 a 20 mil palavras (simulação com palavras inventadas,
  não a lista real). O JavaScript atual do app dá cerca de 236 KB.

### 6.5 A palavra do dia

**Não copiar o sorteio pela data do Sudoku.** Lá os puzzles são infinitos; aqui a lista é curta.
Com 1.500 palavras e um sorteio independente por dia, há 50% de chance de repetir alguma em **46
dias** (medido).

**Proposta:** embaralhar a lista do dia **uma vez**, congelar a ordem e andar uma casa por dia.

- **Nunca** reordenar nem inserir no meio. Acrescentar **só no fim**.
- Uma palavra ruim **futura** pode ser trocada no lugar, com uns 7 dias de folga para os celulares
  atualizarem. Palavra ofensiva: troca imediata.
- Um teste automático guarda a "impressão digital" dos dias já passados e avisa se mudarem.
- A partida guarda a própria secreta: trocar a lista não estraga jogo em andamento.
- **O estoque acaba:** acrescentar um lote antes do fim. É tarefa para a agenda. Se ninguém
  acrescentar, a lista recomeça do início; o jogo nunca fica sem palavra.
- **Vira à meia-noite do celular,** como no Sudoku. Partida aberta à meia-noite continua valendo
  para o dia em que começou.

**Limite honesto:** funcionando sem internet, a resposta está no celular. Um curioso técnico acha,
e adiantar o relógio mostra a de amanhã. Embaralhar o arquivo evita spoiler sem querer, não
trapaça. Sem ranking, a pessoa só estraga o próprio jogo: não vale bloquear.

## 7. Modos

### 7.1 Um celular (primeira entrega)

| Modo | O que é | Quando |
|---|---|---|
| **Palavra do dia** | Uma por dia, igual para todos | v1 |
| **Livre** | Quantas quiser; só repete depois de usar todas | v1 |
| **Exigente** (opção) | Obriga a usar as dicas | v1, desligado |
| **Um escolhe** | Alguém digita a palavra escondido e passa o celular | Bônus barato da v1 |
| **Dica** | Revela uma letra e custa uma tentativa | Depois |
| **Duas palavras** | Um palpite vale para duas grades | Depois; a segunda grade em miniatura |
| **Quatro palavras** | Quatro grades ao mesmo tempo | **Não fazer:** ilegível em 320 a 360 px |

**Modo exigente, sem ambiguidade:**

1. Letra no lugar fica na casa.
2. Letra em outro lugar tem de aparecer, contando repetições (dois R acesos pedem dois R).
3. Letra que não está continua permitida, e a "em outro lugar" pode repetir a casa.
4. A recusa diz o motivo ("Use o N na 1ª casa") e não gasta tentativa.
5. Liga só antes do primeiro palpite; pode desligar a qualquer momento.

O NYT só diz que as dicas reveladas precisam ser usadas; os detalhes acima são decisão nossa. O
item 3 também vale no Wordle, segundo uma fonte secundária
([Bustle](https://www.bustle.com/life/wordle-viral-game-green-gray-square-emoji-meme)).

O modo pode prender o jogador: se a 1ª tentativa for uma das nove palavras em _ENTE e errar, sobram
8 para 5 tentativas, ou 63% de chance (medido). Com só as 6 sorteáveis da família, as 6 tentativas
bastam para testar todas. É mais um motivo para cortar os verbos conjugados.

### 7.2 Vários celulares (segunda entrega)

| Modo | Como é | Avaliação |
|---|---|---|
| **A. Corrida** | Todos tentam a mesma palavra, com tempo e placar | **Fazer primeiro.** Ninguém espera; de 2 a 16 pessoas. Vale quem usou menos palpites; o tempo só desempata |
| **B. Um escolhe** | O papel roda; quem escolheu assiste aos palpites | O mais social. A palavra precisa estar nas aceitas |
| **C. Duplas** | Parceiros alternam palpites na mesma grade | O mais caro: turnos, tempo por vez, quedas |

**Como a resposta não vaza:**

- O celular manda letras e recebe dicas. **A conta é feita só no servidor.**
- A secreta é sorteada no servidor e **nunca é a palavra do dia**, que está no app.
- Durante a rodada, cada um vê dos outros só *quantos* palpites fizeram. Até as dicas sem letras
  entregam algo: 4 linhas de um rival derrubaram as possíveis de 647 para cerca de 127 (medido, na
  mediana, só nas partidas que chegaram a 4 linhas). As grades aparecem no fim.
- Quem termina **espera** os outros para ver a palavra, para não soprar.
- **Cuidado conhecido:** quem está desconectado pode ter o lugar retomado por quem digitar o nome
  dele. No modo B isso revelaria a palavra. Mesmo limite já discutido no Truco.

## 8. Interface e acessibilidade

### 8.1 A tela

```
┌─────────────────────────────┐
│ ≡      Palavra do dia     ? │  topo, 44 px
│      ( T )( E )( M )( P )( O )
│      ( P )( O )( N )( T )( O )
│      ( _ )( _ )( _ )( _ )( _ )   linha atual
│      (   )(   )(   )(   )(   )
│      (   )(   )(   )(   )(   )
│      (   )(   )(   )(   )(   )
│   recado: "Faltam 2 letras" │  28 px
│  Q W E R T Y U I O P        │
│   A S D F G H J K L         │
│   Z X C V B N M  [APAGAR]   │
│  [         TENTAR         ] │  48 px, longe do APAGAR
└─────────────────────────────┘
```

| Tela | Toque de cada letra | Casa da grade |
|---|---|---|
| 320 × 568 | 31 × 52 px | 41 px |
| 360 × 640 | 35 × 58 px | 50 px |
| 390 × 760 | 38 × 60 px | 62 px |

Medidas **calculadas, não testadas no dedo**. Dez colunas passam o mínimo de 24 px da
[WCAG](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), mas não chegam aos
48 dp que o [Android recomenda](https://support.google.com/accessibility/android/answer/7101858).
Compensamos na altura e com **teclas coladas no toque**: só o desenho tem vão
([a ideia](https://dev.to/isaacdlyman/a-keyboard-is-not-a-list-of-buttons-nl)). Isso contraria a
mesma página do Android, que pede 8 dp entre os alvos; num teclado, o vão vira toque perdido.

### 8.2 Comportamento

- **TENTAR em barra própria,** apagado até completar as 5 letras. No Termo, o ENTER fica logo
  abaixo do APAGAR (visto); separar evita envio sem querer (dedução: não achamos dado sobre isso).
- **Corrigir:** tocar numa casa da linha atual a seleciona, e a próxima letra troca só ela.
- **Palavra recusada:** tremida curta, letras ficam, e "Não conheço essa palavra. Não gastou
  tentativa." O jogo não afirma que a palavra não existe.
- **Revelar:** cerca de 0,8 s no total. **Não trava:** já se digita o próximo palpite.
- **Sem o giro da casa,** marca visual do gênero. Cada identidade tem a sua revelação.
- **Retomar:** salva a cada palpite. Dia e livre têm espaços separados.
- **Estatísticas:** jogos, acertos e barras por número de tentativas, com dia e livre separados.
- **Ao perder:** mostra a palavra com calma e oferece "Jogar outra".

### 8.3 Acessibilidade

- **Nunca só cor** ([WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)):
  cada dica tem forma própria, na grade e na tecla, legível em tons de cinza. Quem não distingue
  cores já pediu isso em jogos do gênero
  ([relato](https://itch.io/t/1928284/color-blind-mode-could-use-some-improvements)).
- **Contraste:** texto a 4,5:1; marca da dica a 3:1.
- **Leitor de tela:** um anúncio por palpite, não casa por casa. *"Tentativa 1 de 6, TEMPO. O no
  lugar. T está na palavra, em outro lugar. E, M, P não estão."* As teclas também dizem o estado.
- **Movimento reduzido:** as cinco dicas aparecem juntas, sem tremida. **Teclado físico** também
  joga: letras, Enter, Backspace, setas.
- **Meta:** terminar uma partida só ouvindo, em TalkBack e VoiceOver. Nada foi testado ainda.

### 8.4 Compartilhar sem estragar

Desenhos coloridos são um tormento no leitor de tela: há relato de mais de um minuto para ouvir um
([Slate](https://slate.com/culture/2022/02/wordle-word-game-results-accessibility-twitter.html)).
Por isso **a frase vem primeiro e o desenho é opcional, desligado de início.** Há outro motivo: um
desenho linha a linha, mesmo com luas, lembra o compartilhar do Wordle. A frase é só nossa. Exemplo
com o desenho ligado, a secreta CANTO e os palpites TEMPO, PONTO, CANTO:

```
Lua e Meia, 22 de dezembro: achei em 3 de 6.

🌗🌑🌑🌑🌕
🌑🌑🌕🌕🌕
🌕🌕🌕🌕🌕
```

Usa o [compartilhar do celular](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share);
se faltar (nem todo navegador tem), copia o texto; em último caso, mostra o texto selecionado. Risco: 🌑 some em conversa de
fundo escuro.

## 9. Três direções de identidade

Já ocupado no LaGames: bilhete e magenta (Papelito), caderno e caneta (Sudoku), boteco, feltro e
azulejo (Truco). Fizemos um esboço das três em cor e em cinza: nas três, as dicas continuam
distintas nos dois casos, inclusive a 28 px.

| | **A. Lua e Meia** ⭐ | **B. Casario** | **C. Bandeirola** |
|---|---|---|---|
| Ideia | Noite calma; cada palpite é um céu com 5 luas | Rua ao sol; cada letra é uma porta | Varal de festa junina ao anoitecer |
| No lugar | Lua cheia, clara | Porta aberta | Bandeira cheia, com corte em V |
| Em outro lugar | Meia-lua | Porta entreaberta | Flâmula de ponta para baixo |
| Não está | Lua nova: só contorno pontilhado | Porta fechada, com ripas | Retângulo tracejado |
| Fundo | Azul-noite `#0B1230` | Pêssego `#FBE6D8` | Azul-petróleo `#0B2E42` |
| Destaque | Creme `#F3ECD6`, azul-claro `#A9BCF0` | Roxo `#6A2460` | Coral `#FF9B85`, azul-gelo `#CFE8F5` |
| Menor contraste de letra (medido) | 6,9:1 | 4,9:1 | 6,3:1 |
| Revelar | A luz atravessa o disco e para na fase certa | A porta abre | A bandeira se desenrola |
| Som | Notas de vidro ou kalimba | Trinco e dobradiça | Sanfona curta e triângulo |
| A favor | O nome ensina a regra; emoji pronto; combina com o fundo do app | A mais brasileira e diurna | A mais alegre |
| Contra | Céu noturno é tema comum; calma vizinha à do Sudoku | Ofusca ao vir do app escuro; no esboço a porta fechada **parece lápide** | O corte precisa ser aprendido; encosta no clima do Papelito |
| Nome | Não achamos jogo com ele; há um [livro de poemas](https://www.touchelivros.com.br/lua-e-meia/) de 1999 | Não achamos jogo com ele | Quase igual ao de um jogo de plataforma, [Bandeirolas](https://leandro-de-azevedo.itch.io/bandeirolas), também de festa junina |

✅ **Recomendação: A, "Lua e Meia".** "Meia" é justamente a dica do meio, e o nome brinca com "uma
e meia".

⚠️ **A resolver no design, antes de fechar a identidade:** o esboço desenhou uma lua **crescente**,
não uma meia-lua. Mesmo assim, letras largas (o A) encostam na parte clara e perdem leitura ali
(1,65:1). Numa meia-lua de verdade, a divisão passa no meio de **toda** letra. Saídas: letra em duas
cores, escura sobre a parte clara (9,0:1, medido) e clara sobre a escura (13,0:1); ou manter a
crescente, mais fina. Nenhuma foi testada em tamanho pequeno.

**Descartado:** "Cobogó", que já é um [jogo de cartas](https://boardgamematcher.com/game/cobogo).

**Nomes conferidos** na web e na busca das lojas em 22/12/2026. Na App Store do Brasil, nenhum app
com os três nomes. Na Google Play, nada igual a nenhum dos três nos primeiros resultados (a lista
vem cortada). **Falta o INPI**, que registra as marcas.
"Palavra do dia" é só o nome do modo, nunca do jogo: já existe um
[Palavra do Dia](https://gameoverdrive.com.br/jogar/palavra-do-dia/) do mesmo gênero.

## 10. Como encaixa no LaGames

**A primeira entrega cabe sem mudar o shell** (as telas em volta dos jogos) (dedução, a partir da
leitura do código). **A sala** pede uma linha em `worker/jogos.ts`, a lista de jogos do servidor; o
motor das salas não muda.

| Precisamos de | Já existe |
|---|---|
| Entrar no catálogo | `definirJogo` (`src/core/jogo.ts`): basta criar a pasta e o `manifest.ts` |
| Regras no celular e aviso de palpite inválido | `criarPartidaLocal` (`src/core/partida-local.ts`) |
| Continuar dia e livre | `kit.save`, no formato de dois espaços do Sudoku (`sudoku/regras.ts`) |
| Data do celular e sorteio com semente | `dataLocal` e `mulberry32` (`sudoku/motor/`) |
| Estatísticas e preferências | Os modelos de `sudoku/estatisticas.ts` e `sudoku/preferencias.ts` |
| Tirar acentos | `normalizar` (`papelito/regras.ts`) |
| Som, tela acesa, botão voltar | `src/core/som/`, `src/core/telaAcesa.ts`, `kit.aoVoltar` |
| Sala com segredo | `visao` e `prazo` do contrato (`src/core/sala/contrato.ts`), como em `truco/visao.ts` |
| Provar que nada vaza | O teste `visao.test.ts` do Truco como modelo |

**O que é novo:** cálculo das dicas, listas, tela, identidade, sons e compartilhar.

**Atenções técnicas:**

- **A lista precisa ser módulo `.ts`/`.js`.** O cache offline (`vite.config.ts`) não guarda `.txt`
  nem `.json`: a lista faltaria sem internet.
- **Mais uma cópia do sorteio:** `mulberry32` já existe no Sudoku e no Truco, e de novo em
  `truco/cartas/tinta.ts`, com outro nome. Melhor levá-lo, com `dataLocal`, para `src/core/`, sem
  mudar os resultados do Sudoku.
- **A lista de aceitas vai também para o servidor** quando houver sala, porque é ele que confere o
  palpite.
- **Um toque a mais:** quando o jogo ganhar sala, o catálogo passa a perguntar "Um celular ou
  vários?" toda vez, mesmo para a palavra do dia. Resolver na segunda entrega.
- **O nome define a pasta e as chaves dos saves.** Decidir antes de começar.

## 11. Etapas e riscos

### 11.1 Etapas

Tamanhos **estimados** em linhas, com testes. Para comparar, também com testes e estilos: Sudoku
14.071, Truco 28.224 (medido). A primeira entrega soma cerca de 4.500, um terço do Sudoku: trate
como piso, não como promessa.

| # | Etapa | Tamanho | Pronta quando |
|---|---|---|---|
| 0 | Decisões do dono e documento de design | — | Seção 12 respondida |
| 1 | Motor: dicas, exigente, teclado, dia | ~400 | 100% testado, sem depender de relógio ou tela |
| 2 | Listas: script, **revisão humana**, ordem fixa | Pequeno em código, **grande em revisão** | Toda sorteável é aceita; nenhuma se repete |
| 3 | Regras, save e estatísticas | ~800 | Fechar no meio e voltar igual |
| 4 | Tela jogável | ~900 | Partida inteira num celular de 360 px |
| 5 | Abertura, como jogar, opções, compartilhar | ~900 | Funciona em modo avião |
| 6 | Identidade, animação, som, acessibilidade | ~1.200 | Joga-se sem ver cor e com leitor de tela |
| 7 | *Bônus:* um escolhe, passando o celular | ~250 | A palavra não aparece na passagem |
| | **Fim da primeira entrega** | | |
| 8 | Sala: corrida | ~1.500 | Teste "nunca vaza" e 3 celulares reais |
| 9 | Sala: um escolhe | ~500 | Quem escolheu cai e a rodada segue |
| 10 | Sala: duplas | ~900 | A vez passa sozinha no tempo |

A etapa 2 pode andar em paralelo com as outras: o motor e a tela funcionam com uma lista provisória
curta.

### 11.2 Riscos

| Risco | Como evitar |
|---|---|
| **Lista ruim** (obscura, ofensiva, injusta) | Revisão humana; só entra o "Sim" |
| **Licença do VERO mal resolvida** | Ler os arquivos originais antes; cumprir as duas licenças; planos B e C |
| **Parecer cópia** | Nome, cores, formas, textos e lista próprios (seção 2.2) |
| **Mexer na ordem da lista** muda o dia de todos | Só acrescentar no fim; teste automático |
| **Estoque do dia acaba** | Lote novo antes do fim; começar com 400 ou mais |
| **Teclas estreitas; bordas brigam com o "voltar" do Android** | Testar cedo com o dedo, em 320 e 360 px; atenção a Q, A e P |
| **Spoiler no repositório,** se for público | Não publicar o calendário aberto nem a semente |
| **Histórico some no iPhone:** o Safari apaga dados após 7 dias de uso sem visita | O app instalado na tela inicial tem contagem própria ([WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)) |

### 11.3 O que não conseguimos confirmar

- **Palavras:** a versão da MPL do VERO e quantas palavras de 5 letras ele gera.
- **Outros jogos:** o tamanho da lista de respostas do Termo (a
  [Wikipedia](https://en.wikipedia.org/wiki/Termo_(video_game)) fala em cerca de 18 mil palavras
  válidas, não em respostas), a hora em que o dia vira lá e as regras finas do modo difícil dos dois.
- **Nomes:** se algum dos três é marca registrada no INPI.
- **LaGames:** desempenho, toque e leitor de tela em celular real; se o repositório é público.

## 12. Decisões do dono

✅ **Respondidas em 22/12/2026.** Onde o dono não respondeu, vale a recomendação do estudo.

| # | Pergunta | Decisão |
|---|---|---|
| 1 | **Identidade e nome** | ✅ **Letras**, decidido por último ("Então vamo chamar de Letras"). Antes caíram "Terno" e "Alinhado", e com eles o paletó da capa: **não há roupa nem alfaiataria em lugar nenhum**. A capa nasce das peças do jogo: um L de letras que se juntam numa barra. Visual **bem limpo**, com **tema claro e tema escuro**, "responsivo para o jogador, chamativo acertar as palavras", e **nada de surpresa escondida**. "Lua e Meia", Casario e Bandeirola também caíram |
| 2 | **Primeira versão** | ✅ **Palavra do dia** (igual para todos), **jogo livre**, quantas vezes quiser, e a **corrida em sala** (item 8), que **entra na primeira publicação**. "Um escolhe", duas palavras e dica ficam para depois |
| 3 | **Baixar as fontes de palavras?** | ✅ **Sim:** o dono autorizou baixar o que for necessário, e publicar direto quando ficar pronto. VERO, frequência pt_br e Wikidata baixados em 22/12/2026, só no PC; o MorphoBr não foi preciso. Fonte **de letra**: nada a baixar, a Nunito já está no projeto |
| 4 | **Repositório e dinheiro** | ✅ O repositório **é público** e o app **nunca dará dinheiro**: são jogos de que o dono gosta, com um toque próprio. Seguindo a recomendação: a lista de aceitas é publicada com crédito e **o calendário fica fora do repositório** |
| 5 | **Que palavras podem ser sorteadas?** | ✅ Recomendação: só forma-base e conhecidas no Brasil. Plural, conjugação e palavrão comum valem como palpite, nunca como resposta; insulto contra grupos não é aceito |
| 6 | **Quem revisa?** | ✅ **O dono não revisa palavra nenhuma.** Um script aplica critérios de filtro na lista inteira, e o Claude confere só o que passou |
| 7 | **Sequência de dias e modo exigente** | ✅ Recomendação (sem resposta do dono): **sem sequência**; exigente opcional, desligado |
| 8 | **Sala online** | ✅ **Modo corrida**, o que o dono acha mais interessante: todos recebem **a mesma sequência de palavras, na mesma ordem**, cada um no seu ritmo. **Mudou em 22/12/2026, depois de ver a primeira versão:** não é mais por tempo ("15 minutos é muito tempo"), e sim **por quantidade de palavras**. Ganha quem acertar primeiro a quantidade que a pessoa escolher, com atalhos prontos (10, 20…) e liberdade para qualquer número |

**Continua valendo da lista "se você não disser nada":** 5 letras e 6 tentativas; TENTAR em barra
própria; digitar sem acento; virada à meia-noite do celular; compartilhar só a frase, com o desenho
opcional; sem anúncio. **Caiu:** "um só tema de cor".

⚠️ **Já existe um jogo chamado só "Letras"**, em português e do mesmo gênero, no itch.io:
[Letras, de DECO190](https://deco190.itch.io/letras) (visto em 22/12/2026). Na App Store do Brasil, nenhum app com esse
nome exato entre 170 resultados; o Letras.mus.br, de letras de música, é o app famoso parecido. **O nome fica:** é escolha
do dono, palavra comum, e o projeto é pessoal, sem lojas e sem dinheiro. O que não se pode copiar de ninguém está em 2.2
e virou regra no design (2.2). **O INPI não foi consultado.**

## 13. Fontes

As principais estão ao lado de cada afirmação. Reunidas por assunto:

- **Gênero e regras:** [Termo](https://term.ooo/) ([sobre](https://term.ooo/sobre/), [estatísticas](https://term.ooo/stato/)), [Termo na Wikipedia](https://en.wikipedia.org/wiki/Termo_(video_game)), [Wordle](https://en.wikipedia.org/wiki/Wordle), [ajuda do NYT](https://thenewyorktimeshelpcenter.helpjuice.com/360011158491-New-York-Times-Games/24611727334932-Wordle), modo difícil ([1](https://beebom.com/puzzle/wordle-hard-mode/), [2](https://www.bustle.com/life/wordle-viral-game-green-gray-square-emoji-meme)), [letras repetidas](https://dev.to/denvercoder1/why-most-wordle-clones-are-wrong-390c), [estratégia](https://arxiv.org/html/2408.11730v2)
- **Lei:** [Lei 9.610](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm), [Lei 9.279](https://www.planalto.gov.br/ccivil_03/leis/l9279.htm), [jogos no Copyright Office dos EUA](https://www.copyright.gov/register/tx-games.html)
- **Palavras:** [VERO](https://raw.githubusercontent.com/LibreOffice/dictionaries/master/pt_BR/README_pt_BR.txt), [MPL](https://www.mozilla.org/en-US/MPL/2.0/FAQ/), [Wikidata](https://www.wikidata.org/wiki/Wikidata:Lexicographical_data/Documentation), [FrequencyWords](https://github.com/hermitdave/FrequencyWords), [Creative Commons](https://creativecommons.org/faq/), [MorphoBr](https://github.com/LR-POR/MorphoBr)
- **Interface:** [cor](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) e [tamanho do alvo](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) na WCAG, [Slate](https://slate.com/culture/2022/02/wordle-word-game-results-accessibility-twitter.html), [compartilhar](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share), [WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)

**Medições próprias:** feitas num notebook (Node 26), nunca em celular. Scripts, esboços e o rascunho
de 765 palavras estão numa pasta temporária do computador, fora do projeto; o que for útil deve ir
para `prototipos/` quando a construção começar.
