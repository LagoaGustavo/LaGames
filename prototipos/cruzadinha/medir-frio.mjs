// Primeiro uso, com tudo frio: processo novo, uma vez. O jogo levaria pronta a tabela de rodas e só monta a escolhida.
import { readFileSync } from 'node:fs'
const t0 = performance.now(), g = await import('./gerador.mjs'), t1 = performance.now()
const ler = (n) => readFileSync(new URL(n, import.meta.url), 'utf8'), grade = ler('privado/grade-final.txt').split('\n'), tabela = JSON.parse(ler('privado/rodas.json')), vale = ler('privado/vale-final.txt'), t2 = performance.now()
const letras = Object.keys(tabela).filter((l) => l.length === 7 && tabela[l] >= 12)[process.pid % 400]
const palavras = grade.filter((p) => { let s = letras; return [...g.chave(p)].every((l) => s.includes(l) && ((s = s.replace(l, '')), true)) }), t3 = performance.now()
g.gerar({ letras, palavras, peso: palavras.map(() => 50) }, 12, 1); const t4 = performance.now()
const s = new Map(vale.split('\n').map((l) => [g.chave(l.split(' ')[0]), l])), t5 = performance.now()
console.log(`frio: código ${(t1 - t0).toFixed(1)} · ler arquivos ${(t2 - t1).toFixed(1)} · montar a roda ${(t3 - t2).toFixed(1)} · primeira fase (7 e 12) ${(t4 - t3).toFixed(1)} · lista de ${s.size} reconhecidas ${(t5 - t4).toFixed(1)} · total ${(t5 - t0).toFixed(1)} ms`)
