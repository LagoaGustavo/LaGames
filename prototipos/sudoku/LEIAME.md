# Protótipo do Sudoku (estudo)

Código do estudo [docs/jogos/sudoku-estudo.md](../../docs/jogos/sudoku-estudo.md): gerador com
semente, prova de solução única, avaliador de dificuldade por técnicas humanas e benchmarks.
JavaScript puro, sem dependências, **fora do app** (não entra no build). Serve de base para o
motor do jogo.

- `node index.mjs`: gera e avalia um puzzle.
- `node tests.mjs`: testes do protótipo.
- `node bench.mjs`: benchmarks (as saídas medidas estão em `bench-output*.txt` e `results-*.json`).
