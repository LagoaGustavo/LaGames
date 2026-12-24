// Abre telas.html no Edge sem janela, joga uma fase com o dedo e outra só com toques, confere medidas e tira as capturas.
// Uso: node capturar.mjs <pasta do perfil temporário> <medir | fotos>
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert'
const parte = process.argv[3], perfil = `${process.argv[2]}-${parte}`, porta = parte === 'fotos' ? 9334 : 9333
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
let alvo
for (let i = 0; i < 50 && !alvo; i++) { await espera(200); try { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((t) => t.type === 'page') } catch {} }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map(), erros = []
ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { pend.get(m.id)(m.result ?? m); pend.delete(m.id) } if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description) }
const cdp = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
const js = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value }
await cdp('Page.enable'); await cdp('Runtime.enable')
mkdirSync(new URL('capturas/', import.meta.url), { recursive: true })
const base = new URL('telas.html', import.meta.url).href
async function abrir(w, h, q, escala = 2) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: escala, mobile: true })
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true })
  await cdp('Page.navigate', { url: `${base}?${q}` }); for (let i = 0; i < 60 && !(await js(`location.search === '?${q}'.replace(/[^ -~]+/g, encodeURIComponent) && !!window.LADO`)); i++) await espera(50); await js('document.fonts.ready.then(()=>1)'); await espera(parte === 'fotos' ? 800 : 60)
}
const foto = async (nome) => writeFileSync(new URL(`capturas/${nome}.png`, import.meta.url), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
const toque = (type, p) => cdp('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1], id: 1 }] : [] })
const caminho = (p) => js(`(()=>{const u=[];for(const l of ${JSON.stringify(p)}.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'')){const bs=[...document.querySelectorAll('.letra')];const i=bs.findIndex((b,i)=>b.textContent.toLowerCase()===l&&!u.includes(i));u.push(i)}return u.map(i=>{const r=document.querySelectorAll('.letra')[i].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})})()`)
async function arrastar(p) {
  const c = await caminho(p); await toque('touchStart', c[0])
  for (let i = 1; i < c.length; i++) for (let k = 1; k <= 3; k++) await toque('touchMove', [0, 1].map((e) => c[i - 1][e] + ((c[i][e] - c[i - 1][e]) * k) / 3))
  await toque('touchEnd')
}
try {
  if (parte === 'medir') {
  // Medidas nas 4 fases, nos tamanhos de tela combinados.
  for (const [w, h] of [[320, 568], [320, 548], [360, 780]]) for (const f of [0, 1, 2, 3]) {
    await abrir(w, h, `d=1&f=${f}`, 1)
    const m = await js(`(()=>{const b=(s)=>{const r=document.querySelector(s).getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]};const ls=[...document.querySelectorAll('.letra')].map(e=>e.getBoundingClientRect());return{lado:LADO,rola:document.documentElement.scrollHeight>innerHeight||document.documentElement.scrollWidth>innerWidth,grade:b('#grade'),fala:b('#fala'),roda:b('#roda'),letra:ls[0].width,margem:Math.min(...ls.map((r,i)=>r.left+r.width/2-JOGO.areas(ls.length,document.querySelector('#roda').offsetWidth/2-20).anel))}})()`)
    assert(!m.rola, 'rolou'); assert(m.lado >= 24, 'casa pequena'); assert(m.grade[3] <= m.fala[1] && m.fala[3] <= m.roda[1] + 1 && m.roda[3] <= h, 'sobrepôs'); assert(m.grade[0] >= 0 && m.grade[1] >= 44)
    console.log(`${w}×${h} fase ${f}: casa ${m.lado} px, letra ${m.letra} px, área de toque começa a ${m.margem.toFixed(0)} px da borda, sem rolar`)
  }
  // Uma fase inteira arrastando.
  await abrir(320, 568, 'd=1&f=0', 1)
  const ps = await js('JOGO.fase.palavras.map(w=>w.p)')
  for (const p of ps) { await arrastar(p); await espera(30) }
  await espera(1100)
  assert.equal(await js(`document.querySelector('.fim h1')?.textContent`), 'Completa!')
  const ms = await js('MS'); ms.sort((a, b) => a - b)
  console.log(`Arrastando: ${ps.length} de ${ps.length} palavras. Desenhar o traço: ${ms[ms.length >> 1].toFixed(2)} ms no meio, pior ${ms.at(-1).toFixed(2)} ms (${ms.length} avisos, PC)`)
  // Defeitos que os revisores acharam: palavra começada durante o efeito, dica até o fim, segundo dedo, interrupção.
  let certas = 0
  for (const pausa of [0, 60, 110, 160, 300]) for (const d of [1, 2]) {
    await abrir(320, 568, `d=${d}&f=0`, 1)
    const [p1, p2] = await js('JOGO.fase.palavras.map(w=>w.p)')
    await arrastar(p1); await espera(pausa); await arrastar(p2)
    if (await js(`document.getElementById('conta').textContent.startsWith('2 de')`)) certas++
  }
  assert.equal(certas, 10); console.log('Palavra começada 0 a 300 ms depois de um acerto: 10 de 10 lidas certas')
  await abrir(320, 568, 'd=1&f=2', 1)
  for (let i = 0; i < 40; i++) await js(`document.getElementById('dica').click()`)
  await espera(1100); assert.equal(await js(`document.querySelector('.fim h1')?.textContent`), 'Completa!'); console.log('Só com dicas: a fase termina')
  await abrir(320, 568, 'd=1&f=0', 1)
  const c = await caminho(await js('JOGO.fase.palavras[0].p')), ordem = () => js(`[...document.querySelectorAll('.letra')].map(b=>b.textContent).join('')`), antes = await ordem()
  await toque('touchStart', c[0]); await toque('touchMove', c[1]); await js(`document.getElementById('misturar').click()`)
  assert.equal(await ordem(), antes); await toque('touchCancel'); await espera(50)
  assert.equal(await js(`document.querySelectorAll('.letra.on').length + document.getElementById('fala').textContent`), '0'); console.log('Segundo dedo não mistura; interrupção descarta a palavra')
  // Outra só com toques.
  await abrir(320, 568, 'd=1&f=2', 1)
  for (const p of await js('JOGO.fase.palavras.map(w=>w.p)')) {
    for (const c of await caminho(p)) { await toque('touchStart', c); await toque('touchEnd') }
    await js(`document.getElementById('enviar').click()`)
  }
  await espera(1100)
  assert.equal(await js(`document.querySelector('.fim h1')?.textContent`), 'Completa!')
  console.log('Só com toques: fase completa')
  } else {
  // Capturas.
  const cena = { 0: 'f=1&feitas=coração,coroa,cão&traco=oracao' }[0]
  for (const d of [1, 2, 3]) for (const t of ['claro', 'escuro']) { await abrir(360, 780, `d=${d}&tema=${t}&${cena}`); await foto(`direcao-${d}-${t}`) }
  for (const f of [1, 3]) { await abrir(320, 568, `d=1&tema=claro&f=${f}&feitas=${f === 1 ? 'coração,coroa' : 'tesoura,urso'}`); await foto(`pequena-${f === 1 ? '9' : '12'}-palavras`) }
  // Folhas para comparar lado a lado.
  const { frameTree } = await cdp('Page.getFrameTree')
  for (const [saida, nomes, larg] of [['direcoes', [1, 2, 3].flatMap((d) => [`direcao-${d}-claro`, `direcao-${d}-escuro`]), 250], ['tela-pequena', ['pequena-9-palavras', 'pequena-12-palavras'], 320]]) {
    const imgs = nomes.map((n) => `<img width=${larg} src="data:image/png;base64,${readFileSync(new URL(`capturas/${n}.png`, import.meta.url)).toString('base64')}">`).join('')
    await cdp('Page.setDocumentContent', { frameId: frameTree.frame.id, html: `<body style="margin:0;padding:16px;display:flex;gap:16px;background:#888">${imgs}` }); await espera(300)
    await cdp('Emulation.setDeviceMetricsOverride', { width: nomes.length * (larg + 16) + 16, height: Math.round(larg * (larg === 320 ? 568 / 320 : 780 / 360)) + 32, deviceScaleFactor: 1.25, mobile: false }); await espera(300)
    await foto(saida)
  }
  }
  assert.deepEqual(erros, []); console.log('Sem erro no console')
} catch (e) { console.log('FALHOU', e.message); process.exitCode = 1 } finally { await Promise.race([cdp('Browser.close'), espera(1500)]); await espera(300); edge.kill() }
process.exit()
