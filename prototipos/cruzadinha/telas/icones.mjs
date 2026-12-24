// Mostra os 3 ícones em vários tamanhos, ao lado dos jogos que já existem. Quem fotografa é o capturar.mjs.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
const raiz = new URL('../../../', import.meta.url), ler = (p) => readFileSync(new URL(p, raiz), 'utf8'), uri = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`
const nossos = readdirSync(new URL('docs/jogos/cruzadinha-logos/', raiz)).map((n) => uri(ler(`docs/jogos/cruzadinha-logos/${n}`)))
const outros = readdirSync(new URL('src/games/', raiz)).filter((n) => existsSync(new URL(`src/games/${n}/logo-simbolo.svg`, raiz))).map((n) => uri(ler(`src/games/${n}/logo-simbolo.svg`)))
const linha = (u) => `<div style="display:flex;align-items:center;gap:22px;margin:14px">${[120, 48, 32, 24].map((t) => `<img width=${t} height=${t} src="${u}">`).join('')}<span style="width:1px;height:60px;background:#888"></span>${[u, ...outros].map((x) => `<img width=56 height=56 src="${x}">`).join('')}</div>`
export const html = `<body style="margin:0;display:grid;grid-template-columns:1fr 1fr"><div style="background:#fbf6f1">${nossos.map(linha).join('')}</div><div style="background:#14141c">${nossos.map(linha).join('')}</div>`
