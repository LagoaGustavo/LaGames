# Protótipo de Mahjong (paciência de peças)

Sustenta o [estudo](../../docs/jogos/mahjong-estudo.md) e o [design](../../docs/jogos/mahjong-design.md). Node puro, sem pacote. **Tempos no PC; nada foi medido em celular.**

**Para ver as telas:** abra `mahjong-telas.html` com dois cliques. O jogo do alto é jogável; embaixo ficam todas as telas do design, nos dois
temas. Nada fica salvo ao fechar. Num celular, o jogo ocupa a tela inteira.

**A amostra do estudo** é `mahjong-amostra.html`: compara as três direções de peças. Não é o design.

| Arquivo | O que é |
|---|---|
| `base.mjs` | Sorteio com semente, geometria, regra de peça livre |
| `formacoes.mjs` | As 8 formações do jogo, de 7 colunas, em texto; `ver.mjs` confere. Ponte, Morro e Vila, de 8 colunas, ficaram só para comparar |
| `motor.mjs` | Gerador, resolvedor, rearranjo, "até onde dava", jogadores simulados |
| `niveis.mjs` | Sorteio por nível |
| `tela.mjs` | Tamanho da peça e qual peça o toque escolhe |
| `segunda-conta.mjs` | O primeiro resolvedor, hoje só para conferir o novo |
| `testes.mjs` | As provas (~15 s) |
| `identidades/` | As três direções de peças, desenhadas por nós. Os 36 desenhos do jogo estão em `cordel.mjs` (20), `cordel-a.mjs` (8) e `cordel-b.mjs` (8); `goivas.mjs` tem os traços |
| `telas/jogo.mjs`, `jogo.css` | As telas do design. `node telas/montar-telas.mjs <node_modules>` junta tudo em `mahjong-telas.html` |
| `telas/folheto.mjs` | O folheto da mesa limpa e a miniatura |
| `telas/app.mjs`, `estilo.css` | A amostra. `node telas/montar.mjs <node_modules>` |
| `medicoes/` | Saídas guardadas |
| `capturas/` | `identidades.png`: as três direções do estudo. `icones.png`: o ícone aprovado, em vários tamanhos. `folheto.png`: um folheto de cada nível. `telas-claro.png` e `telas-escuro.png`: as telas do design |

Medições: `medir.mjs` (travamento, tempos), `medir-niveis.mjs`, `medir-sorteio.mjs` (achar mesa do nível), `medir-aviso.mjs` (aviso na
hora), cada uma com o id da formação; `medir-toque.mjs`, `medir-visivel.mjs` e
`medir-escondidas.mjs` sem argumento (`toque.txt` guarda a mesma conta com as 8 formações do jogo na lista); `medir-desenhos.mjs <node_modules>`. Todas têm semente fixa: as contagens se
repetem, os tempos não.

**Jogadores simulados.** *Acaso* tira qualquer par. *Atento* tira primeiro os pares sem risco e depois o que solta mais peças, sem
imaginar as jogadas seguintes. Nenhum dos dois é uma pessoa.

**Toque simulado.** Desvio normal em x e y. O estudo de Parhi (2006) dá uma caixa com ~95% dos toques de 7,0 x 8,6 mm em alvos de
5,8 mm, o que equivale a um desvio perto de 1,8 a 2,2 mm (conta nossa); a linha de 2 mm é a mais realista.
