// Abre ciranda-telas.html no Edge sem janela, joga com o dedo e tira as fotos. Uso: node capturar.mjs <pasta do perfil temporário> <telas | jogo | regras | fotos | momento | icones>
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert'
const parte = process.argv[3], porta = { fotos: 9336, telas: 9335, jogo: 9337, regras: 9340, momento: 9338, icones: 9339 }[parte]
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${process.argv[2]}-${parte}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' })
const espera = (ms) => new Promise((r) => setTimeout(r, ms))
let alvo; for (let i = 0; i < 50 && !alvo; i++) { await espera(200); try { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((t) => t.type === 'page') } catch {} }
const ws = new WebSocket(alvo.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const pend = new Map(), erros = []
ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { pend.get(m.id)(m.result ?? m); pend.delete(m.id) } if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description) }
const cdp = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
const js = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description + '\n' + e); return r.result.value }
await cdp('Page.enable'); await cdp('Runtime.enable'); mkdirSync(new URL('../capturas/ciranda/', import.meta.url), { recursive: true })
let vez = 0
async function abrir(w, h, q = '', escala = 1, fala = '') {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: escala, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true })
  const v = ++vez; await cdp('Page.navigate', { url: `${new URL('../ciranda-telas.html', import.meta.url).href}?v=${v}&${q}` }); for (let i = 0; i < 80 && !(await js(`location.search.startsWith('?v=${v}&') && !!window.CIRANDA`)); i++) await espera(40)
  await js(`document.fonts.ready.then(()=>{const C=CIRANDA;C.S.viu=true;C.P.som=false;C.dia('2026-12-23');C.ir('abertura');${fala}})`)
}
const clica = (s) => js(`(()=>{const b=document.querySelector(${JSON.stringify(s)});if(!b)throw new Error('sem '+${JSON.stringify(s)});b.click()})()`)
const toque = (type, p) => cdp('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1], id: 1 }] : [] })
const caminho = (p) => js(`(()=>{const u=[],bs=[...document.querySelectorAll('.letra')];for(const l of ${JSON.stringify(p)}.normalize('NFD').replace(/[\\u0300-\\u036f]/g,''))u.push(bs.findIndex((b,i)=>b.textContent.toLowerCase()===l&&!u.includes(i)));return u.map(i=>{const b=bs[i],r=document.querySelector('#roda').getBoundingClientRect();return[r.x+parseFloat(b.style.left),r.y+parseFloat(b.style.top)]})})()`)
async function arrastar(p, solta = true) { const c = await caminho(p); await toque('touchStart', c[0]); for (let i = 1; i < c.length; i++) for (let k = 1; k <= 3; k++) await toque('touchMove', [0, 1].map((e) => c[i - 1][e] + ((c[i][e] - c[i - 1][e]) * k) / 3)); if (solta) await toque('touchEnd') }
const partida = (l, q, s) => `C.jogar(C.nova('livre',${l},${q},${s}));`, palavras = () => js('CIRANDA.J.fase.palavras.map(w=>w.p)')
const foto = async (n) => writeFileSync(new URL(`../capturas/ciranda/${n}.png`, import.meta.url), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
const DIAS = `for(const d of [1,2,4,5,8,9,10,12,15,16,18,19,20,22]){const t='2026-12-'+String(d).padStart(2,'0');C.S.dias[t]=C.nova('dia',...C.doDia(t),C.hash('d'+t),t).fase}C.S.cirandas=31;C.S.palavras=214;C.S.extras=58;`
const JOGADA = (l, q, s, n, extra = 2) => partida(l, q, s) + `C.P.menos=true;for(const w of C.J.fase.palavras.slice(0,${n}))C.enviar(w.p);for(const e of C.J.extras.filter(e=>!/[~ ]/.test(e)).slice(-${extra}))C.enviar(e);C.P.menos=false;`
const CENAS = {
  abertura: DIAS + JOGADA(6, 6, 5, 3) + `C.ir('abertura')`, 'abertura-nova': '', livre: `C.ir('livre')`, 'livre-5': `C.E.letras=5;C.E.palavras=7;C.ir('livre')`,
  partida: JOGADA(6, 8, 21, 4), arrastando: JOGADA(6, 8, 21, 3) + `C.tracar(C.J.fase.palavras[4].p,true)`, cheia: JOGADA(7, 12, 3, 5), toque: JOGADA(6, 6, 9, 2) + `document.querySelectorAll('.letra')[1].click();document.querySelectorAll('.letra')[3].click();document.querySelectorAll('.letra')[0].click()`,
  'nao-conheco': JOGADA(6, 6, 9, 2, 1) + `C.enviar(C.J.ordem.slice(0,4).join(''))`, extra: JOGADA(6, 6, 9, 2, 3), dica: JOGADA(6, 6, 9, 2) + `C.pedir(true)`,
  pausa: JOGADA(6, 8, 21, 4) + `C.FAZ.pausa()`, fim: `C.P.menos=true;` + partida(6, 8, 21) + `for(const e of C.J.extras.filter(e=>!/[~ ]/.test(e)).slice(-3))C.enviar(e);C.J.dicas=1;for(const w of C.J.fase.palavras)C.enviar(w.p);`,
  dias: DIAS + `C.ir('dias')`, config: `C.ir('config')`, como1: `C.ir('como')`, como2: `C.ir('como');C.FAZ.passo()`, como3: `C.ir('como');C.FAZ.passo();C.FAZ.passo()`, creditos: `C.ir('creditos')`, trocar: JOGADA(6, 6, 5, 3) + `C.ir('livre');C.FAZ.jogar()`,
}
async function folha(saida, nomes, larg, alt) {
  await cdp('Page.navigate', { url: 'about:blank' }); await espera(200)
  const { frameTree } = await cdp('Page.getFrameTree'), imgs = nomes.map((n) => `<img width=${larg} height=${alt} src="data:image/png;base64,${readFileSync(new URL(`../capturas/ciranda/${n}.png`, import.meta.url)).toString('base64')}">`).join('')
  const col = Math.min(6, nomes.length); await cdp('Emulation.setDeviceMetricsOverride', { width: col * (larg + 14) + 14, height: Math.ceil(nomes.length / col) * (alt + 14) + 14, deviceScaleFactor: 1.4, mobile: false })
  await cdp('Page.setDocumentContent', { frameId: frameTree.frame.id, html: `<body style="margin:0;padding:14px;display:grid;grid-template-columns:repeat(${col},${larg}px);gap:14px;background:#8d8590">${imgs}` }); await espera(300); await foto(saida)
}
try {
  if (parte === 'telas') {
    // 1. Toda tela, em 4 tamanhos e com letra de 130%: nada corta de lado, nada se sobrepõe, botão com 44 px ou mais.
    let vistas = 0; const poucos = new Set()
    for (const [w, h, l] of [[320, 548, 100], [320, 568, 100], [360, 780, 100], [320, 568, 130], [360, 780, 130], [768, 1024, 100], [320, 568, 200], [360, 780, 200]]) for (const [n, f] of Object.entries(CENAS)) {
      await abrir(w, h, `letra=${l}`, 1, f); await espera(n === 'fim' ? 1150 : 20); vistas++; if (n === 'toque') assert.equal(await js(`document.querySelectorAll('.letra.on').length+document.querySelector('#dir').textContent`), '3Enviar')
      const m = await js(`(()=>{const v=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},topo=document.querySelector('.folha')??document.querySelector('#tela'),fora=[],miudo=[],corta=[];for(const b of topo.querySelectorAll('button')){const r=b.getBoundingClientRect();if(!r.width||getComputedStyle(b).visibility==='hidden'||b.disabled||!b.textContent&&!b.firstChild)continue;if(r.left<-1||r.right>innerWidth+1)fora.push(b.textContent);if(!b.classList.contains('letra')&&(r.height<44||r.width<44))miudo.push((b.className||b.textContent)+' '+Math.round(r.width)+'×'+Math.round(r.height));if(b.scrollWidth>b.clientWidth+2)corta.push(b.textContent)}const p=document.querySelector('.pagina'),g=document.querySelector('#grade');let sob='';if(g){const G=v(g),L=v(document.querySelector('.meio')),R=v(document.querySelector('#roda')),f=document.querySelector('#fala');if(G[1]<44||G[3]>L[1]+1||L[3]>R[1]+1||R[3]>innerHeight||G[0]<0||G[2]>innerWidth)sob='grade/roda';if(f.scrollHeight>f.clientHeight+3||f.scrollWidth>f.clientWidth+1)sob+=' fala '+f.scrollHeight+'>'+f.clientHeight+' '+f.textContent;const c=document.querySelector('.topo');if(c.scrollWidth>c.clientWidth+1)sob+=' topo'}return{fora,miudo,corta,sob,lado:g&&p,rola:p?p.scrollHeight-p.clientHeight:0,rolaX:p?p.scrollWidth-p.clientWidth:0,folha:document.querySelector('.folha')?.scrollHeight>innerHeight}})()`)
      const queixa = [m.fora.length && `fora: ${m.fora}`, m.corta.length && `corta: ${m.corta}`, m.sob, m.rolaX > 0 && `rola de lado ${m.rolaX}`, m.folha && 'folha alta', m.rola > 0 && `rola ${m.rola} px`, m.miudo.length && `menor que 44: ${m.miudo.slice(0, 3)}`].filter(Boolean)
      if (queixa.length) poucos.add(`${w}×${h} ${l}% ${n}: ${queixa.join('; ')}`)
    }
    console.log(`Telas conferidas: ${vistas}. Observações: ${poucos.size}`); for (const x of poucos) console.log('  ' + x)
  } else if (parte === 'jogo') {
    // 2. Partidas inteiras com o dedo, até a festa e o cartão.
    for (const [l, q, s] of [[5, 4, 11], [6, 6, 12], [7, 12, 13]]) {
      await abrir(320, 568, '', 1, partida(l, q, s)); for (const p of await palavras()) { await arrastar(p); await espera(20) }
      assert(await js('CIRANDA.J.pronta'), 'não completou: ' + (await js('JSON.stringify([[...CIRANDA.J.feitas],CIRANDA.J.fase.palavras.map(w=>w.p),[...CIRANDA.J.achadas],CIRANDA.J.ordem,document.querySelector("#fala").textContent])'))); await espera(3000); assert.equal(await js(`document.querySelector('.folha h2')?.textContent`), 'Ciranda completa!'); assert.equal(await js(`document.querySelectorAll('.flor').length`), 0)
    }
    const ms = (await js('MS')).sort((a, b) => a - b); console.log(`Dedo: 3 partidas completas (5 e 4, 6 e 6, 7 e 12). Conta por movimento: ${ms[ms.length >> 1].toFixed(2)} ms no meio, pior ${ms.at(-1).toFixed(2)} (PC)`)
    // 3. Toque na festa pula para o cartão; "Próxima" abre outra partida; a palavra seguinte pode começar durante o voo das letras.
    await abrir(320, 568, '', 1, partida(5, 4, 11)); for (const p of await palavras()) await arrastar(p); await espera(950); await toque('touchStart', [160, 200]); await toque('touchEnd'); await espera(60); assert(await js(`!!document.querySelector('.folha.fim')`), 'toque não pulou'); await espera(260)
    await clica('[data-faz=proxima]'); assert.equal(await js('CIRANDA.J.feitas.size'), 0); console.log('Festa: um toque pula; Próxima abre outra')
    let certas = 0; for (const pausa of [0, 80, 160, 300, 500]) { await abrir(320, 568, '', 1, partida(6, 8, 21)); const [a, b] = await palavras(); await arrastar(a); await espera(pausa); await arrastar(b); certas += (await js('CIRANDA.J.feitas.size')) === 2 }
    assert.equal(certas, 5); console.log('Palavra seguinte começada de 0 a 500 ms depois do acerto: 5 de 5')
    let firme = 0; for (const muda of [false, true]) for (const antes of [2, 3, 5]) { await abrir(320, 568, '', 1, partida(7, 12, 13)); const alvo = (await palavras()).sort((a, b) => b.length - a.length)[0], c = await caminho(alvo); await toque('touchStart', c[0]); for (let i = 1; i < c.length; i++) { if (i === antes) { if (muda) await cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 600, deviceScaleFactor: 1, mobile: true }); else await js("dispatchEvent(new Event('resize'))"); await espera(200) } await toque('touchMove', c[i]) } await toque('touchEnd'); firme += (await js('CIRANDA.J.feitas.size')) === 1; await espera(200); if (muda) { await arrastar((await palavras()).find((p) => p !== alvo)); assert.equal(await js('CIRANDA.J.feitas.size'), 2, 'depois de redesenhar') } }
    assert.equal(firme, 6); console.log('Tela muda de tamanho no meio do traço: 6 de 6 palavras lidas')
    // 4. Só toques; só dicas; dica na casa escolhida; interrupção; sair e continuar; dia pronto não se perde.
    await abrir(320, 568, '', 1, partida(6, 6, 9)); for (const p of await palavras()) { for (const c of await caminho(p)) { await toque('touchStart', c); await toque('touchEnd') } await espera(420); await clica('#dir') } assert(await js('CIRANDA.J.pronta')); console.log('Só com toques: completa')
    await abrir(320, 568, '', 1, partida(6, 6, 9)); for (let i = 0; i < 60 && !(await js('CIRANDA.J.pronta')); i++) { await js('CIRANDA.pedir(true)'); await clica('.casa[role]') } assert(await js('CIRANDA.J.pronta')); console.log(`Só com dicas: completa (${await js('CIRANDA.J.dicas')} dicas)`)
    let exata = 0; for (let i = 0; i < 12; i++) { await abrir(320, 568, '', 1, partida(7, 12, 40 + i)); const alvo = await js(`(()=>{const c=[...document.querySelectorAll('.casa')];const e=c[${i}*3%c.length],r=e.getBoundingClientRect();CIRANDA.pedir(true);return[e.id,r.x+r.width/2,r.y+r.height/2]})()`); await toque('touchStart', alvo.slice(1)); await toque('touchEnd'); await espera(60); exata += await js(`!!document.getElementById('${alvo[0]}').firstChild&&CIRANDA.J.dicas===1`) } assert.equal(exata, 12); console.log('Dica na casa tocada: 12 de 12')
    await abrir(320, 568, '', 1, partida(6, 6, 9)); const [p1] = await palavras(); await arrastar(p1, false); const antes = await js('CIRANDA.J.ordem.join("")'); await clica('#esq'); await clica('[data-faz=pausa]'); assert.equal(await js('CIRANDA.J.ordem.join("")'), antes); assert(!(await js(`!!document.querySelector('.folha')`))); await toque('touchCancel'); await espera(40); assert.equal(await js(`document.querySelectorAll('.letra.on').length+CIRANDA.J.feitas.size`), 0)
    await arrastar(p1); await clica('[data-faz=pausa]'); await clica('.folha [data-ir=abertura]'); await clica('[data-faz=continuar]'); assert.equal(await js(`CIRANDA.J.feitas.size+'/'+document.querySelectorAll('.casa.sim').length`), `1/${p1.length}`); console.log('Segundo dedo ignorado; interrupção descarta; sair e continuar mantém a grade')
    // Misturar durante o traço não; misturar depois deixa as posições certas.
    for (let i = 0; i < 5; i++) await clica('#esq'); await arrastar((await palavras())[1]); assert.equal(await js('CIRANDA.J.feitas.size'), 2); console.log('Misturar 5 vezes e jogar logo em seguida: certo')
    // Mesmo dia, mesma fase; dias seguidos diferentes.
    const dias = await js(`(()=>{const C=CIRANDA,a=[];for(let i=1;i<=28;i++){const t='2026-12-'+String(i).padStart(2,'0');const f=()=>JSON.stringify(C.nova('dia',...C.doDia(t),C.hash('d'+t),t).fase);const x=f();if(x!==f())return 'mudou';a.push(x)}return new Set(a).size})()`); assert.equal(dias, 28); console.log('Desafio do dia: 28 dias, 28 fases diferentes, sempre as mesmas')
  } else if (parte === 'regras') {
    // O que os revisores acharam, um teste para cada.
    const fala = () => js(`document.querySelector('#fala').innerText`), S = (k) => js(`CIRANDA.S.${k}`), tecla = async (key) => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: { Enter: 13, Escape: 27, Tab: 9, ArrowRight: 39, ArrowDown: 40 }[key] ?? key.toUpperCase().charCodeAt(0), ...(key.length === 1 ? { text: key } : key === 'Enter' ? { text: '\r' } : {}) }) }
    const tudo = `for(const w of CIRANDA.J.fase.palavras)CIRANDA.enviar(w.p)`
    // Totais: uma vez só, dia repetido não soma, palavra por dica conta.
    await abrir(360, 780, '', 1, `C.P.menos=true;C.ir('dias')`); const n5 = (await js(`CIRANDA.doDia('2026-12-05')`))[1]
    for (let i = 0; i < 2; i++) { await js(`CIRANDA.ir('dias')`); await clica('[data-dia="2026-12-05"]'); await js(tudo); assert(await js('CIRANDA.J.pronta')) } assert.equal(`${await S('cirandas')} ${await S('palavras')}`, `1 ${n5}`)
    await abrir(360, 780, '', 1, 'C.P.menos=true;' + partida(6, 6, 9)); for (let i = 0; i < 60 && !(await js('CIRANDA.J.pronta')); i++) { await js('CIRANDA.pedir(true)'); await clica('.casa[role]') } assert.equal(await S('palavras'), 6); console.log('Totais: dia repetido não soma; palavra por dica conta')
    // Trocar partida e dia: pergunta se houver qualquer avanço.
    await abrir(360, 780, '', 1, partida(6, 6, 9) + `C.pedir(true)`); await clica('.casa[role]'); await js(`CIRANDA.ir('livre');CIRANDA.FAZ.jogar()`); assert.match(await js(`document.querySelector('.folha').innerText`), /Trocar[^]*Cancelar/)
    await abrir(360, 780, '', 1, `C.ir('dias')`); await clica('[data-dia="2026-12-05"]'); await js(`CIRANDA.enviar(CIRANDA.J.fase.palavras[0].p);CIRANDA.ir('dias')`); await clica('[data-dia="2026-12-06"]'); assert.match(await js(`document.querySelector('.folha').innerText`), /O desafio de 5 de dezembro está pela metade/); await clica('.folha [data-dia]'); assert.equal(await js('CIRANDA.J.data+CIRANDA.J.feitas.size'), '2026-12-051'); console.log('Trocar a guardada, livre ou do dia: pergunta e continua')
    // Primeira partida: a seta do Como jogar vai para a partida.
    for (const passo of [0, 1]) { await abrir(360, 780, '', 1, `C.S.viu=false;` + partida(6, 6, 9)); assert.equal(await js('CIRANDA.onde'), 'como'); if (passo) await clica('[data-faz=passo]'); await clica('.barra .ic'); assert.equal(await js('CIRANDA.onde'), 'partida') }
    await abrir(360, 780, '', 1, partida(6, 6, 9)); await js(`[...document.querySelectorAll('.letra')].slice(0,3).forEach(b=>b.click())`); await clica('[data-faz=pausa]'); await clica('.folha [data-ir=config]'); await clica('.barra .ic'); assert.equal(await js(`document.querySelectorAll('.letra.on').length+document.querySelector('#dir').textContent+document.querySelector('#fala').textContent.length`), '3Enviar3'); console.log('Como jogar e Config voltam para a partida como estava')
    // Toque a mais nos botões que trocam de função.
    await abrir(360, 780, '', 1, partida(6, 6, 9)); await clica('#dir'); await espera(120); await clica('#dir'); assert.equal(await js('CIRANDA.J.dicas'), 0); await espera(450); await clica('#dir'); assert.equal(await js('CIRANDA.J.dicas'), 1); await espera(450)
    const ord = await js('CIRANDA.J.ordem.join("")'); await js(`[...document.querySelectorAll('.letra')].slice(0,3).forEach(b=>b.click())`); for (let i = 0; i < 6; i++) { await clica('#esq'); await espera(90) } assert.equal(await js('CIRANDA.J.ordem.join("")'), ord); console.log('Toque a mais em Dica, Enviar e Apagar: nada acontece')
    // Folha: fundo parado, Esc fecha, foco volta. Enter depois do mouse envia. Dica pelo teclado.
    await js(`document.querySelector('[data-faz=pausa]').focus()`); await clica('[data-faz=pausa]'); assert(await js(`document.querySelector('#tela').inert`)); await tecla('Escape'); assert.equal(await js(`document.querySelectorAll('.folha').length+document.activeElement.dataset.faz+document.querySelector('#tela').inert`), '0pausafalse')
    await espera(450); await js(`document.querySelector('#esq').focus()`); await clica('#esq'); const p0 = await js(`CIRANDA.J.fase.palavras[0].p.normalize('NFD').replace(/[\u0300-\u036f]/g,'')`); for (const l of p0) await tecla(l); await tecla('Enter'); assert(await js('CIRANDA.J.feitas.has(CIRANDA.J.fase.palavras[0].p)'))
    await espera(450); await js(`document.querySelector('#dir').focus()`); await clica('#dir'); await js(`document.querySelector('.casa[tabindex="0"]').focus()`); const c1 = await js('document.activeElement.id'); await tecla('ArrowDown'); await tecla('ArrowRight'); const c2 = await js('document.activeElement.id'); assert.notEqual(c1, c2); assert.match(await js(`document.activeElement.getAttribute('aria-label')`), /letras, casa \d, vazia/); await tecla('Enter'); assert(await js(`!!document.getElementById('${c2}').firstChild&&document.activeElement.id==='dir'`)); console.log('Teclado: folha, Esc, Enter e dica na casa escolhida')
    // Palavra que se fecha junto é mostrada e falada, com a conta certa.
    let juntas = 0; for (let s = 1; s < 60 && !juntas; s++) { await js(`CIRANDA.jogar(CIRANDA.nova('livre',7,8,${s}))`); juntas = await js(`(()=>{const J=CIRANDA.J,P=J.fase.palavras;for(const a of P)for(const b of P){if(a===b)continue;const ca=CIRANDA.casasDe(a),cb=CIRANDA.casasDe(b).map(c=>c.id),x=ca.find(c=>cb.includes(c.id));if(!x)continue;for(const c of CIRANDA.casasDe(b))if(c.id!==x.id){CIRANDA.pedir(true);const e=document.getElementById('c'+c.id);if(!e.firstChild)e.click()}if(J.feitas.size)return 0;CIRANDA.enviar(a.p);return document.querySelector('#voz').textContent}return 0})()`) }
    assert.match(juntas, /achada\. Também: .+\. Faltam? \d/); assert.match(await fala(), /\ne /i); console.log('Duas palavras de uma vez:', juntas)
    // Virou o dia com o app aberto.
    await cdp('Page.navigate', { url: `${new URL('../ciranda-telas.html', import.meta.url).href}?v=dia` }); await espera(400); await js(`(()=>{const D=Date;window.Date=class extends D{constructor(...a){a.length?super(...a):super(2027,0,1,0,1)}};CIRANDA.conferirDia()})()`); assert.match(await js(`document.querySelector('#tela').innerText`), /Sexta, 1 de janeiro/); console.log('Virou o dia: a abertura acompanha')
    // Uma ciranda não repete palavra demais no livre, e as flores não passam para a próxima.
    await abrir(360, 780, '', 1, partida(5, 4, 11)); await js(tudo); await espera(900); await js(`CIRANDA.cartao();CIRANDA.FAZ.proxima()`); assert.equal(await js(`document.querySelectorAll('.flor').length`), 0); console.log('Flores não passam para a próxima partida')
    // Contraste das letras na festa, de 20 em 20 ms, nos dois temas.
    for (const t of ['claro', 'escuro']) { await abrir(360, 780, `tema=${t}`, 1, JOGADA(6, 8, 21, 7) + 'C.enviar(C.J.fase.palavras[7].p);'); await espera(540); const min = await js(`(()=>{const L=c=>{const[r,g,b]=c.match(/[\\d.]+/g).map(Number).map(v=>v/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};let min=99;const as=document.getAnimations();as.forEach(a=>a.pause());for(let ms=0;ms<1600;ms+=20){as.forEach(a=>a.currentTime=ms);for(const e of document.querySelectorAll('.casa')){const s=getComputedStyle(e),[x,y]=[L(s.color),L(s.backgroundColor)].sort((a,b)=>b-a);min=Math.min(min,(x+.05)/(y+.05))}}return min})()`); assert(min >= 4.5, `contraste ${min}`); console.log(`Festa, tema ${t}: menor contraste letra e casa ${min.toFixed(1)}`) }
  } else if (parte === 'icones') {
    const { html } = await import('./icones.mjs'), { frameTree } = await cdp('Page.getFrameTree'); await cdp('Emulation.setDeviceMetricsOverride', { width: 1500, height: 450, deviceScaleFactor: 1, mobile: false }); await cdp('Page.setDocumentContent', { frameId: frameTree.frame.id, html }); await espera(400); await foto('icones')
  } else if (parte === 'momento') {
    // O acerto e a festa, quadro a quadro: o tempo das animações é posto à mão.
    const quadro = (ms) => js(`document.getAnimations().forEach(a=>{a.pause();a.currentTime=${ms}})`)
    for (const t of ['claro', 'escuro']) {
      await abrir(360, 780, `tema=${t}`, 2, JOGADA(6, 8, 21, 3) + 'C.enviar(C.J.fase.palavras[3].p)'); for (const ms of [120, 260]) { await quadro(ms); await foto(`acerto-${ms}-${t}`) }
      for (const ms of [350, 750, 1250]) { await abrir(360, 780, `tema=${t}`, 2, JOGADA(6, 8, 21, 7) + 'C.enviar(C.J.fase.palavras[7].p);'); await espera(540); await quadro(ms); await foto(`festa-${ms}-${t}`) }
    }
    for (const t of ['claro', 'escuro']) { await abrir(360, 780, `tema=${t}`, 2, CENAS.fim); await espera(1200); await foto(`fim-${t}`) }
    await folha('folha-3-momento', ['acerto-120', 'acerto-260', 'festa-350', 'festa-750', 'festa-1250', 'fim'].flatMap((n) => [`${n}-claro`]).concat(['acerto-120', 'acerto-260', 'festa-350', 'festa-750', 'festa-1250', 'fim'].map((n) => `${n}-escuro`)), 270, 585)
  } else {
    const parar = 'document.getAnimations().forEach(a=>{try{a.finish()}catch{}})'
    for (const t of ['claro', 'escuro']) for (const [n, f] of Object.entries(CENAS)) { await abrir(360, 780, `tema=${t}`, 2, f); await espera(n === 'fim' ? 1200 : 60); await js(parar); if (n === 'toque') assert.equal(await js(`document.querySelectorAll('.letra.on').length`), 3); await foto(`${n}-${t}`) }
    for (const t of ['claro', 'escuro']) for (const n of ['abertura', 'livre', 'cheia', 'dias', 'fim', 'como3']) { await abrir(320, 568, `tema=${t}`, 2, CENAS[n]); await espera(n === 'fim' ? 1200 : 60); await js(parar); await foto(`pequena-${n}-${t}`) }
    const pares = (l) => l.flatMap((n) => [`${n}-claro`, `${n}-escuro`])
    await folha('folha-1-telas', pares(['abertura', 'livre', 'arrastando', 'cheia', 'fim', 'dias']), 270, 585)
    await folha('folha-2-telas', pares(['abertura-nova', 'extra', 'nao-conheco', 'toque', 'dica', 'pausa', 'config', 'como1', 'como3']), 240, 520)
    await folha('folha-4-pequena', ['claro', 'escuro'].flatMap((t) => ['abertura', 'livre', 'cheia', 'dias', 'fim', 'como3'].map((n) => `pequena-${n}-${t}`)), 270, 479)
  }
  assert.deepEqual(erros, []); console.log('Sem erro no console')
} catch (e) { console.log('FALHOU', e.stack.slice(0, 900), erros); process.exitCode = 1 } finally { await Promise.race([cdp('Browser.close'), espera(1500)]); await espera(300); edge.kill() }
process.exit()
