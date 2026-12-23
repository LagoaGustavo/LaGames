# Protótipo do Connect (o jogo de ligar pontos)

Fora do app: não entra no build. Serve de base para o motor e guarda as medições citadas no
[estudo](../../docs/jogos/ligar-pontos-estudo.md). Código nosso, sem dependências. Medido em Node 26 no PC.

| Arquivo | O que é |
|---|---|
| `base.mjs` | Sorteio com semente (mulberry32) e geometria da grade |
| `fundir.mjs` | **O gerador escolhido:** funde casas vizinhas até sobrarem os caminhos |
| `logica.mjs` | **O cérebro:** resolve por dedução e mede quantos trechos é preciso imaginar |
| `contar.mjs` | Conta todas as soluções; serve só para conferir o cérebro (e uma força bruta para conferir o contador) |
| `testes.mjs` | As conferências cruzadas (`node testes.mjs`) |
| `medir-tempo.mjs` | Tempo por tamanho e nível (`node medir-tempo.mjs 8`), saída em `medicoes/tempo-*` |
| `medir-distribuicao.mjs` | Que níveis saem de cada combinação de tamanho e pares |
| `descartado/` | Os dois caminhos que perderam: cortar um caminho único em pedaços e consertar fases ambíguas |

## A prévia das telas

**[connect-telas.html](connect-telas.html)** abre com dois cliques: o jogo para experimentar, as telas, as cores e os
ícones do [design](../../docs/jogos/connect-design.md). É montada a partir de `telas/`:

| Arquivo | O que é |
|---|---|
| `gesto.mjs`, `testes-gesto.mjs` | O gesto do dedo, sem tela, e os testes dele |
| `piso.mjs` | O desenho dos cacos |
| `paleta.mjs`, `cor.mjs`, `conferir-cores.mjs`, `buscar-paleta.mjs` | As cores, a conferência e a busca |
| `gerar-fases.mjs`, `fases.json` | As fases de amostra |
| `logos.mjs` | Os três ícones, gravados em `docs/jogos/connect-logos/` |
| `telas-html.mjs`, `app.mjs`, `estilo.css`, `pagina.html` | A página |
| `montar.mjs` | Junta tudo: `node telas/montar.mjs` |
