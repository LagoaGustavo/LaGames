# Protótipo da cruzadinha

Prova o miolo do [estudo](../../docs/jogos/cruzadinha-estudo.md): palavras, gerador, gesto e tela. Não é código do jogo.

**Para jogar:** abra `telas.html` no navegador. No endereço, `?d=1`, `2` ou `3` troca a direção visual, `&tema=claro` ou `escuro` o tema e
`&f=0` a `3` a fase (6 letras e 7 palavras, 7 e 9, 5 e 4, 7 e 12).

| Arquivo | O que faz |
|---|---|
| `palavras.mjs` | Filtra as fontes do Letras para 3 a 7 letras. Recebe a pasta das fontes |
| `lotes.mjs` | Separa as 7.059 candidatas que os agentes leram |
| `criterios.txt`, `acrescentadas.txt` | Decisões nossas: o que sai, entra, vale calado ou é acrescentado |
| `fechar-lista.mjs` | Junta tudo, fecha as listas e a tabela de rodas |
| `gerador.mjs` | Rodas, encaixe, ordem no círculo e dificuldade. Funções puras, com semente |
| `conferir.mjs` | Conferente independente: lê a grade de volta |
| `medir.mjs`, `medir-frio.mjs`, `medir-repeticao.mjs` | Números das seções 4.2 a 4.4 do estudo |
| `conferir-reconhecidas.mjs` | Envia toda palavra reconhecida em cada roda e exige que seja aceita |
| `gesto.mjs`, `medir-gesto.mjs` | O arrasto e o dedo simulado (6.2) |
| `pagina.html`, `montar.mjs` | Montam `telas.html` |
| `capturar.mjs` | Joga no Edge, confere as medidas (`medir`) e tira as capturas (`fotos`) |
| `medicoes/` | A saída de cada medição |
| `privado/` | **Fora do git** (`.gitignore` desta pasta). Listas derivadas e o que os agentes aprovaram, mais a contagem da fonte. As listas finais vão para `ferramentas/cruzadinha/`. `uso.json` tem a contagem da fonte: nunca publicar |

`telas.html` leva dentro as palavras de 4 rodas, tiradas dessas listas, com o aviso de licença no topo. O dono autorizou publicar em 23/12/2026.

Ordem para refazer: `palavras` → `lotes` → leitura → `fechar-lista` → `medir` → `montar` → `capturar`.

## O design (pasta `telas/`)

`ciranda-telas.html` é o jogo em miniatura: abra com dois cliques. `?tema=claro` ou `escuro` fixa o tema; `letra=130` aumenta o texto.

| Arquivo | O que é |
|---|---|
| `telas/app.js`, `estilo.css` | As telas, o acerto e a festa |
| `telas/cores.mjs` | As cores; rodar confere o contraste |
| `telas/montar.mjs <node_modules>` | Junta tudo em `ciranda-telas.html`, com 90 rodas |
| `telas/capturar.mjs <perfil> <telas, jogo, regras, fotos, momento ou icones>` | Confere no Edge e tira as fotos de `capturas/ciranda/` |
| `telas/icones.mjs` | Os 3 ícones ao lado dos outros jogos |
