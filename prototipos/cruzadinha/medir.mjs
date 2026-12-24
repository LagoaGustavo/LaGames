// Mede o gerador nas rodas que o jogo usaria. Uso: node medir.mjs <5 | 6 | 7 | contas> [fases por linha]
import { readFileSync } from 'node:fs'
import { CAIXA, arranjos, chave, dificuldade, dispor, gerar, irmas, rodas, sorteio } from './gerador.mjs'
import { conferir } from './conferir.mjs'
const ler = (n) => readFileSync(new URL(n, import.meta.url), 'utf8')
const parte = process.argv[2], N = Number(process.argv[3] ?? 1500)
const grade = ler('privado/grade-final.txt').split('\n'), tabela = JSON.parse(ler('privado/rodas.json'))
const todas = rodas(grade).filter((r) => tabela[r.letras])
const pct = (a, q) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))], med = (a) => a.reduce((s, x) => s + x, 0) / a.length

if (parte !== 'contas') {
  const n = Number(parte)
  for (const q of { 5: [3, 4, 6, 8], 6: [3, 6, 8, 10, 12], 7: [3, 6, 8, 10, 12] }[n]) {
    const servem = todas.filter((r) => r.letras.length === n && tabela[r.letras] >= q), r = sorteio(n * 1000 + q)
    const ms = [], casa = [], cruz = [], soma = [], fila = []
    let ok = 0, defeitos = 0, irm = 0, curtas = 0, baixa = 0
    for (let i = 0; i < N; i++) {
      const roda = servem[r.ate(servem.length)], a = performance.now(), f = gerar(roda, q, i * 7919 + n)
      ms.push(performance.now() - a)
      if (!f) continue
      ok++
      if (conferir(f, CAIXA).length) defeitos++
      if (f.palavras.some((x, k) => f.palavras.some((y, l) => l > k && irmas(x.p, y.p)))) irm++
      if (f.palavras.filter((w) => w.p.length === 3).length > Math.max(1, q / 3)) curtas++
      casa.push(Math.min(44, Math.floor(298 / f.colunas) - 2, Math.floor(246 / f.linhas) - 2)); cruz.push(f.cruzes - q + 1)
      if (i < 300) { soma.push(dificuldade(f).soma); if (gerar(roda, q, i * 7919 + n, { caixa: { colunas: 11, linhas: 8 } })) baixa++ }
    }
    console.log(`${n} letras, ${q} palavras | rodas ${servem.length} | saiu ${((ok / N) * 100).toFixed(1)}% de ${N} | defeitos ${defeitos}, irmãs ${irm}, curtas demais ${curtas} | ms ${med(ms).toFixed(2)}, pior ${Math.max(...ms).toFixed(1)} | casa ${med(casa).toFixed(0)}, menor ${Math.min(...casa)} px | cruzamentos a mais ${med(cruz).toFixed(1)} | trabalho 10/50/90%: ${[0.1, 0.5, 0.9].map((k) => pct(soma, k).toFixed(0)).join(' ')} | na caixa de 8 linhas ${(baixa / 3).toFixed(1)}%`)
  }
} else {
  // A conta de combinações, feita de outro jeito: lista todas as sequências e filtra pelo padrão.
  const seqs = (l, k) => (k ? new Set([...l].flatMap((c, i) => [...seqs(l.slice(0, i) + l.slice(i + 1), k - 1)].map((s) => c + s))) : new Set(['']))
  const r = sorteio(99); let iguais = 0
  for (let i = 0; i < 400; i++) {
    const roda = todas[r.ate(todas.length)], p = chave(roda.palavras[r.ate(roda.palavras.length)]), padrao = [...p].map((l) => (r.ate(3) ? '_' : l)).join('')
    const re = new RegExp(`^${padrao.replace(/_/g, '.')}$`)
    if ([...seqs(roda.letras, p.length)].filter((s) => re.test(s)).length === arranjos(roda.letras, padrao)) iguais++
  }
  console.log(`Contagem de combinações: ${iguais} de 400 iguais nas duas contas`)
  const caladas = ler('privado/vale-final.txt').split('\n').filter((l) => l[0] === '~').map((l) => chave(l.slice(1)))
  const k = [...grade.map(chave), ...caladas].filter((x) => x.length >= 4)
  console.log(`Rodas sem ordem limpa no círculo (nem palavra da grade, nem calada): ${todas.filter((x) => !dispor(x.letras, k.filter((w) => w.length <= x.letras.length && [...w].every((l) => x.letras.includes(l))), 5)).length} de ${todas.length}`)
}
