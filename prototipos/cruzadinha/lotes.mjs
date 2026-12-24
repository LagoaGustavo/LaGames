// Junta o que passou nos critérios com o que eles podem ter cortado errado, em 5 lotes para leitura palavra por palavra.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chave } from './gerador.mjs'
const p = (n) => new URL(`privado/${n}`, import.meta.url), ler = (n) => readFileSync(p(n), 'utf8')
const grade = ler('grade.txt').split('\n'), caiu = JSON.parse(ler('caiu.json')), uso = JSON.parse(ler('uso.json'))
const doLetras = new Set(readFileSync(new URL('../../ferramentas/palavra/criterios/excecoes.txt', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l.startsWith('- ')).flatMap((l) => l.slice(l.indexOf(':') + 2).split(/\s+/)).map(chave))
const volta = [...caiu.G2.filter((x) => uso[x] >= 4), ...caiu.G5.filter((x) => uso[x] >= 1), ...caiu.G8, ...caiu.G3.filter((x) => uso[x] >= 20)].filter((x) => !doLetras.has(chave(x)))
const todas = [...new Set([...grade, ...volta])].sort((a, b) => (chave(a) < chave(b) ? -1 : 1)), tam = Math.ceil(todas.length / 5)
mkdirSync(p('conferir'), { recursive: true })
for (let i = 0; i < 5; i++) writeFileSync(p(`conferir/${process.argv[2] ?? 'lote'}-${i + 1}.txt`), [3, 4, 5, 6, 7].map((t) => `# ${t} letras\n${todas.slice(i * tam, (i + 1) * tam).filter((x) => x.length === t).join(' ')}`).join('\n\n'))
console.log('Candidatas para leitura:', todas.length)
