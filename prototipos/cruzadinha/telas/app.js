const $ = (s, em = document) => em.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], H = document.documentElement
const M = (p) => p.toUpperCase(), plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`
const FLOR = ['#a81e57', '#1d6f4a', '#2457a8', '#a84a10', '#6b3fa0']
// ---- estado (só na memória: fechou, zerou)
const P = { tema: 'sistema', som: true, vibra: true, menos: matchMedia('(prefers-reduced-motion: reduce)').matches }
const S = { livre: null, dia: null, ativa: null, dias: {}, usadas: new Set(), ultimas: [], cirandas: 0, palavras: 0, extras: 0, viu: false }
const E = { letras: 6, palavras: 6 }
const TODAS = rodas(GRADE).filter((r) => RODAS.includes(r.letras))
const maximo = (n) => (n === 5 ? 8 : 12)
let hoje = new Date(), diaFixo = false, J = null, onde = 'abertura'
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const LANCOU = '2026-12-01', MESES = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' '), SEMANA = 'Domingo Segunda Terça Quarta Quinta Sexta Sábado'.split(' ')
const deISO = (t) => new Date(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8)), diaMes = (t) => `${+t.slice(8)} de ${MESES[+t.slice(5, 7) - 1]}`
const hash = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h }
const doDia = (t) => [[6, 6], [6, 8], [7, 8]][hash('m' + t) % 3]
// ---- fase
const cabeNa = (k, letras) => { let r = letras; return [...k].every((l) => r.includes(l) && ((r = r.replace(l, '')), true)) }
const tocada = (j) => j && !j.pronta && j.feitas.size + j.achadas.size + j.abertas.size > 0
function nova(tipo, letras, quantas, semente, data) {
  // Jogo livre: não repete roda até usar todas da medida, e foge das palavras das últimas 100 partidas.
  const vistas = new Map(); if (tipo === 'livre') for (const ps of S.ultimas) for (const p of ps) vistas.set(p, (vistas.get(p) ?? 0) + 1)
  for (let k = 0; k < 200; k++) {
    const s = (semente + k * 7919) >>> 0, serve = TODAS.filter((r) => r.letras.length === letras && r.palavras.length >= quantas + 1)
    if (tipo === 'livre' && serve.every((r) => S.usadas.has(r.letras))) serve.forEach((r) => S.usadas.delete(r.letras))
    const roda = tipo === 'livre' ? escolherRoda(sorteio(s).embaralha(serve.filter((r) => !S.usadas.has(r.letras))), quantas, vistas) : serve[s % serve.length], fase = gerar(roda, quantas, s, { vistas }); if (!fase) continue
    const extras = VALE.filter((v) => cabeNa(chave(v.replace('~', '').split(' ')[0]), roda.letras) && !fase.palavras.some((w) => chave(w.p) === chave(v.replace('~', '').split(' ')[0])))
    const ordem = dispor(roda.letras, [...roda.palavras, ...extras.map((v) => v.replace('~', '').split(' ')[0])].map(chave), s); if (!ordem) continue
    if (tipo === 'livre') { S.usadas.add(roda.letras); S.ultimas = [...S.ultimas.slice(-99), fase.palavras.map((w) => w.p)] }
    return { tipo, data, repetida: !!S.dias[data], letras, quantas, fase, extras, ordem: [...ordem], feitas: new Set(), abertas: new Set(), achadas: new Set(), dicas: 0, pronta: false }
  }
}
const casasDe = (w) => [...w.p].map((l, i) => ({ id: `${w.x + (w.v ? 0 : i)}-${w.y + (w.v ? i : 0)}`, x: w.x + (w.v ? 0 : i), y: w.y + (w.v ? i : 0), l }))
// ---- desenhos
const I = { voltar: '<path d="M15 5l-7 7 7 7"/>', pausa: '<path d="M9 6v12M15 6v12"/>', antes: '<path d="M15 5l-7 7 7 7"/>', depois: '<path d="M9 5l7 7-7 7"/>' }
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`
/** Os braços: de letra a letra, pendendo um pouco para dentro, com as mãos juntas no meio. */
const bracos = (n, R, m, g = 10, cor = 'var(--braco)') => { const cs = centros(n, R); return cs.map((a, i) => { const b = cs[(i + 1) % n], t = ((i + .5) / n) * Math.PI * 2 - Math.PI / 2, f = Math.cos(Math.PI / n) * .82, c = [Math.cos(t) * R * f, Math.sin(t) * R * f], meio = [(a[0] + b[0]) / 4 + c[0] / 2, (a[1] + b[1]) / 4 + c[1] / 2]; return `<path d="M${a[0] + m} ${a[1] + m}Q${c[0] + m} ${c[1] + m} ${b[0] + m} ${b[1] + m}" fill="none" stroke="${cor}" stroke-width="${g}"/><circle cx="${meio[0] + m}" cy="${meio[1] + m}" r="${g * .85}" fill="${cor}"/>` }).join('') }
const flor = (c, r) => Array.from({ length: 6 }, (_, i) => `<ellipse cx="0" cy="${-r * .58}" rx="${r * .3}" ry="${r * .42}" fill="${c}" transform="rotate(${i * 60})"/>`).join('') + `<circle r="${r * .24}" fill="var(--ouro)"/>`
function rodinha(letras, lado, traco = [], fala = '') {
  const m = 100, n = letras.length, R = 72, cs = centros(n, R)
  return `<svg viewBox="0 0 200 200" width="${lado}" height="${lado}" ${fala ? `role="img" aria-label="${fala}"` : 'aria-hidden="true"'}>${bracos(n, R, m, 9)}${traco.length > 1 ? `<polyline points="${traco.map((i) => `${cs[i][0] + m},${cs[i][1] + m}`).join(' ')}" fill="none" stroke="var(--fio)" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>` : ''}${cs.map(([x, y], i) => `<circle class="bolinha" cx="${x + m}" cy="${y + m}" r="22" ${traco.includes(i) ? 'style="fill:var(--toque);stroke:var(--fio);stroke-width:4"' : ''}/><text class="mini-letra" x="${x + m}" y="${y + m + 1}">${letras[i]}</text>`).join('')}</svg>`
}
const miuda = (f, cor = 'var(--ok-t)') => { const l = Math.max(f.colunas, f.linhas), v = new Set(f.palavras.flatMap((w) => casasDe(w).map((c) => c.id))); return `<svg viewBox="0 0 ${l} ${l}" aria-hidden="true">${[...v].map((id) => { const [x, y] = id.split('-').map(Number); return `<rect x="${x + (l - f.colunas) / 2 + .06}" y="${y + (l - f.linhas) / 2 + .06}" width=".88" height=".88" rx=".2" fill="${cor}"/>` }).join('')}</svg>` }
const barra = (t, volta = 'abertura') => `<header class="barra"><button class="ic" ${volta === 'pular' ? 'data-faz' : 'data-ir'}="${volta}" aria-label="Voltar">${ic('voltar')}</button><h1 tabindex="-1">${t}</h1><span></span></header>`
const medida = (l, q) => `${l} letras, ${q} palavras`, andou = (j) => `${j.feitas.size} de ${j.quantas} palavras`
// ---- telas
const TELAS = {
  abertura() {
    const h = iso(hoje), [l, q] = doDia(h), feito = S.dias[h], at = S.ativa && S[S.ativa]
    return `<div class="pagina"><header class="barra"><button class="ic" aria-label="Sair para o catálogo">${ic('voltar')}</button></header>
      <div class="marca">${rodinha('CIRANDA', Math.min(210, Math.max(118, innerHeight - (at ? 472 : 396))), [0, 1, 2, 3, 4, 5, 6])}<h1 tabindex="-1">Ciranda</h1></div>
      ${at ? `<button class="cartao cheio" data-faz="continuar"><span><strong>Continuar</strong><small>${at.tipo === 'dia' ? `Desafio de ${at.data === h ? 'hoje' : diaMes(at.data)}` : 'Jogo livre'} · ${andou(at)}</small></span></button>` : ''}
      <button class="cartao ${at || feito ? '' : 'cheio'}" data-faz="dia"><span><strong>Desafio do dia</strong><small>${SEMANA[hoje.getDay()]}, ${diaMes(h)}<br>${feito ? 'Pronto' : medida(l, q)}</small></span>${feito ? `<span style="width:44px">${miuda(feito, 'var(--acao)')}</span>` : ''}</button>
      <button class="cartao ${!at && feito ? 'cheio' : ''}" data-ir="livre"><span><strong>Jogo livre</strong><small>Escolha quantas letras e palavras</small></span></button>
      <div class="tres"><button data-ir="dias">Meus dias</button><button data-ir="config">Config</button><button data-ir="como">Como jogar</button></div></div>`
  },
  livre() {
    const q = Math.min(E.palavras, maximo(E.letras)), g = S.livre
    return `<div class="pagina">${barra('Jogo livre')}<h2 id="hl">Letras na roda</h2><div class="letras" role="group" aria-labelledby="hl">${[5, 6, 7].map((n) => `<button class="chip" data-letras="${n}" aria-pressed="${n === E.letras}" aria-label="${n} letras"><svg viewBox="0 0 60 60" width="58" height="58" aria-hidden="true">${bracos(n, 22, 30, 3.5)}${centros(n, 22).map(([x, y]) => `<circle cx="${x + 30}" cy="${y + 30}" r="6.5" fill="${n === E.letras ? 'var(--acao)' : 'var(--borda)'}"/>`).join('')}</svg>${n}</button>`).join('')}</div>
      <h2 id="hp">Palavras na grade</h2><div class="conta"><button data-soma="-1" aria-label="Menos uma palavra" ${q <= 3 ? 'disabled' : ''}>−</button><b role="status">${q} palavras</b><button data-soma="1" aria-label="Mais uma palavra" ${q >= maximo(E.letras) ? 'disabled' : ''}>+</button></div>
      <div class="atalhos" role="group" aria-labelledby="hp">${[4, 6, 8, 12].filter((n) => n <= maximo(E.letras)).map((n) => `<button class="chip" data-palavras="${n}" aria-pressed="${n === q}" aria-label="${n} palavras">${n}</button>`).join('')}</div>
      <div class="empurra" style="display:grid;gap:10px">${g ? `<button class="bt claro" data-faz="guardada">Continuar a guardada · ${g.feitas.size} de ${g.quantas}</button>` : ''}<button class="bt cheio" data-faz="jogar">Jogar</button></div></div>`
  },
  dias() {
    const [a, m] = verMes, um = new Date(a, m, 1), total = new Date(a, m + 1, 0).getDate(), h = iso(hoje)
    return `<div class="pagina">${barra('Meus dias')}<div class="somas">${[[S.cirandas, 'cirandas'], [S.palavras, 'palavras'], [S.extras, 'extras']].map(([n, t]) => `<div><b>${n}</b><small>${t}</small></div>`).join('')}</div>
      <div class="mes"><button class="ic" data-mes="-1" aria-label="Mês anterior" ${iso(um) <= LANCOU ? 'style="visibility:hidden"' : ''}>${ic('antes')}</button><h2>${MESES[m]} de ${a}</h2><button class="ic" data-mes="1" aria-label="Próximo mês" ${iso(new Date(a, m + 1, 1)) > h ? 'style="visibility:hidden"' : ''}>${ic('depois')}</button></div>
      <div class="dias">${[...'DSTQQSS'].map((d) => `<span aria-hidden="true">${d}</span>`).join('')}${'<i></i>'.repeat(um.getDay())}${Array.from({ length: total }, (_, i) => { const t = iso(new Date(a, m, i + 1)), f = S.dias[t]; return `<button class="dia ${f ? 'feito' : ''} ${t === h ? 'hoje' : ''}" data-dia="${t}" ${t > h || t < LANCOU ? 'disabled' : ''} aria-label="${i + 1}${f ? ', pronto' : ''}${t === h ? ', hoje' : ''}">${i + 1}${f ? miuda(f) : ''}</button>` }).join('')}</div><p style="text-align:center"><small>Toque num dia para jogar.</small></p></div>`
  },
  config() {
    const ch = (k, t, d) => `<button class="linha-c" role="switch" aria-checked="${P[k]}" data-chave="${k}"><span>${t}${d ? `<br><small>${d}</small>` : ''}</span><span class="chave"></span></button>`
    return `<div class="pagina">${barra('Config', volta)}<div><div class="linha-c"><span>Aparência</span><span class="tema" role="group" aria-label="Aparência">${[['claro', 'Claro'], ['escuro', 'Escuro'], ['sistema', 'Celular']].map(([v, t]) => `<button data-tema-e="${v}" aria-pressed="${P.tema === v}">${t}</button>`).join('')}</span></div>${ch('som', 'Som')}${ch('vibra', 'Vibração')}${ch('menos', 'Menos movimento', 'Sem voos nem giros.')}<button class="linha-c" data-ir="creditos">Créditos <span class="ic" style="justify-items:end">${ic('depois')}</span></button></div></div>`
  },
  creditos: () => `<div class="pagina leitura">${barra('Créditos', 'config')}<p><b>Palavras:</b> derivadas do VERO, o dicionário do LibreOffice, © Raimundo Santos Moura e colaboradores, licenças LGPL 3 e MPL 2.0, modificadas por nós. A escolha das palavras comuns usou o FrequencyWords, de Hermit Dave, CC BY-SA 4.0.</p><p><b>Letra:</b> Nunito (OFL).</p><button class="cartao"><strong>Ler as licenças</strong>${ic('depois').replace('<svg', '<svg width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"')}</button></div>`,
  como() {
    const casa = (l, sim) => `<span class="casa ${sim ? 'sim' : ''}" style="position:static;width:42px;height:42px;font-size:26px">${l}</span>`
    const [t, d, p] = [
      [rodinha('AOTG', Math.min(200, innerHeight * .3), [3, 0, 2, 1], 'Letras G, A, T e O ligadas'), 'Ligue as letras', 'Arraste o dedo de uma letra à outra. Ao soltar, a palavra vai para a grade.'],
      [`<div style="display:grid;justify-items:center;gap:10px">${`<div class="meio" style="--meio:46px;--palavra:22px;width:300px" aria-hidden="true"><span class="lado" style="display:grid;place-items:center">Apagar</span><span class="fala">GA</span><span class="lado forte" style="display:grid;place-items:center">Enviar</span></div>`}${rodinha('AOTG', Math.min(170, innerHeight * .24), [3, 0])}</div>`, 'Ou toque nelas', 'Toque uma letra por vez, na ordem, e depois em Enviar.'],
      [`<div style="display:grid;grid-template-columns:repeat(4,42px);gap:3px" aria-hidden="true">${casa('G', 1)}${casa('A', 1)}${casa('T', 1)}${casa('O', 1)}<i></i>${casa('')}<i></i><i></i><i></i>${casa('')}</div>`, 'Complete a grade', 'Uma palavra que não está na grade conta como extra. Travou? A Dica abre uma letra, quantas vezes você quiser.'],
    ][passo]
    return `<div class="pagina">${barra('Como jogar', 'pular')}<div class="passo">${t}<h2>${d}</h2><p>${p}</p></div><div class="pontos" aria-hidden="true">${[0, 1, 2].map((i) => `<i class="${i === passo ? 'on' : ''}"></i>`).join('')}</div><button class="bt cheio" data-faz="passo">${passo < 2 ? 'Próximo' : depoisDoComo ? 'Jogar' : 'Entendi'}</button>${passo < 2 ? '<button class="bt" data-faz="pular">Pular</button>' : ''}</div>`
  },
  partida() { return `<div class="jogo" id="jogo"><header class="topo"><button class="ic" data-faz="pausa" aria-label="Pausa">${ic('pausa')}</button><h1 tabindex="-1">${J.tipo === 'dia' ? diaMes(J.data) : 'Jogo livre'}</h1><span id="conta"></span></header><div class="grade" id="grade"></div><ul class="so-voz" id="falada" aria-label="Grade"></ul><div class="meio"><button class="lado" id="esq"></button><div class="fala miuda" id="fala"></div><button class="lado" id="dir"></button></div><div class="roda" id="roda"></div></div>` },
}
let volta = 'abertura', passo = 0, depoisDoComo = null, verMes = [hoje.getFullYear(), hoje.getMonth()]
function ir(t) { if (t === 'config' && onde !== 'creditos') volta = onde; if (t === 'como') { volta = onde; if (onde === 'config') volta = 'abertura' } onde = t; era = innerWidth + 'x' + innerHeight; fechar(); $$('.flor').forEach((e) => e.remove()); $('#voz').textContent = ''; $('#tela').innerHTML = TELAS[t](); if (t === 'partida') montarPartida(); $('#tela h1')?.focus({ preventScroll: true }) }
const refaz = (sel) => { $('#tela').innerHTML = TELAS[onde](); $(sel)?.focus({ preventScroll: true }) }
let deOnde = null
/** Folha fechada: o fundo volta a responder e o foco volta para onde estava. */
function fechar() { const tinha = $('.folha'); $$('.veu, .folha').forEach((e) => e.remove()); $('#tela').inert = false; if (tinha) (deOnde?.isConnected ? deOnde : $('#tela h1'))?.focus({ preventScroll: true }) }
function folha(html, cls = '', veu = true) { fechar(); deOnde = document.activeElement; $('#tela').inert = true; if (veu) document.body.insertAdjacentHTML('beforeend', '<div class="veu"></div>'); document.body.insertAdjacentHTML('beforeend', `<div class="folha ${cls}" role="dialog" aria-modal="true" aria-labelledby="ft">${html}</div>`); const f = $('.folha'); if (!P.menos) f.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1)' }); $('h2', f).tabIndex = -1; $('h2', f).focus({ preventScroll: true }) }
// ---- partida
let cs, cap, RODA, ORDEM, g = null, dedo = null, soltas = [], pedindo = false, caixa, comecoEm, moveu, fimDoGesto = -1e9
function jogar(j) { J = S[j.tipo] = j; S.ativa = j.tipo; soltas = []; pedindo = false; if (!S.viu) { S.viu = true; depoisDoComo = true; passo = 0; ir('como'); volta = 'abertura' } else ir('partida') }
const novaLivre = () => jogar(nova('livre', E.letras, Math.min(E.palavras, maximo(E.letras)), (Math.random() * 2 ** 32) >>> 0))
const abrirDia = (t, trocar) => { if (S.dia?.data === t) return jogar(S.dia); if (tocada(S.dia) && !trocar) return folha(`<h2 id="ft">O desafio de ${diaMes(S.dia.data)} está pela metade. Trocar por este?</h2><button class="bt cheio" data-troca="${t}">Trocar</button><button class="bt claro" data-dia="${S.dia.data}">Continuar o de ${diaMes(S.dia.data)}</button><button class="bt" data-faz="fechar">Cancelar</button>`); jogar(nova('dia', ...doDia(t), hash('d' + t), t)) }
function montarPartida() {
  RODA = innerHeight < 568 ? Math.max(188, 212 - (568 - innerHeight)) : Math.min(280, Math.max(212, Math.min(innerWidth - 96, Math.floor(innerHeight * .36)))); const alta = innerHeight >= 640, pe = alta ? 26 : 10, meio = alta ? 58 : 46; window.PALAVRA = alta ? 26 : 22; H.style.setProperty('--meio', meio + 'px'); H.style.setProperty('--palavra', PALAVRA + 'px'); H.style.setProperty('--recado', (alta ? 20 : 15) + 'px'); H.style.setProperty('--roda', RODA + 'px'); H.style.setProperty('--pe', pe + 'px')
  const F = J.fase, larg = Math.min(innerWidth, 460) - 24, alt = innerHeight - 44 - meio - RODA - pe - 14, vao = 2, lado = Math.min(44, Math.floor((larg + vao) / F.colunas) - vao, Math.floor((alt + vao) / F.linhas) - vao)
  window.LADO = lado; const G = $('#grade'); G.style.width = F.colunas * (lado + vao) - vao + 'px'; G.style.height = F.linhas * (lado + vao) - vao + 'px'
  const vistas = new Set(); for (const w of F.palavras) for (const c of casasDe(w)) if (!vistas.has(c.id)) { vistas.add(c.id); G.insertAdjacentHTML('beforeend', `<div class="casa" id="c${c.id}" aria-hidden="true" style="left:${c.x * (lado + vao)}px;top:${c.y * (lado + vao)}px;width:${lado}px;height:${lado}px;font-size:${Math.round(lado * .64)}px"></div>`) }
  for (const w of F.palavras) for (const c of casasDe(w)) if (J.feitas.has(w.p) || J.abertas.has(c.id)) por(c, J.feitas.has(w.p))
  montarRoda(); placar(); pintar(soltas); $('#roda').onpointerdown = desce; $('#roda').onpointermove = anda; $('#roda').onpointerup = sobe; $('#roda').onpointercancel = $('#roda').onlostpointercapture = larga
  $('#roda').onclick = (e) => { const b = e.target.closest('.letra'); if (b && performance.now() - fimDoGesto > 500) tocar(+b.dataset.i) }
  G.onclick = (e) => pedindo && abrirPerto(e); if (!soltas.length) dizer(J.feitas.size ? '' : 'Ligue as letras e forme palavras', { miuda: true })
}
function montarRoda() {
  const n = J.ordem.length, R = RODA / 2 - 20, m = RODA / 2; ORDEM = J.ordem; cs = centros(n, R); cap = areas(n, R)
  $('#roda').innerHTML = `<div id="giro"><svg viewBox="0 0 ${RODA} ${RODA}"><g id="bracos" style="transform-origin:50% 50%">${bracos(n, R, m)}</g><polyline id="fio" fill="none" stroke="var(--fio)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>${ORDEM.map((l, i) => `<button class="letra" data-i="${i}" aria-pressed="false" aria-label="${M(l)}, letra ${i + 1} de ${n}" style="left:${m + cs[i][0]}px;top:${m + cs[i][1]}px">${M(l)}</button>`).join('')}</div>`; pintar([])
}
const por = (c, sim) => { const e = $('#c' + c.id); if (!e.firstChild) e.innerHTML = `<i>${M(c.l)}</i>`; e.classList.add('tem'); if (sim) { e.classList.add('sim'); e.classList.remove('dica') } else if (!e.classList.contains('sim')) e.classList.add('dica'); return e }
function dizer(t, { miuda, sobra, voz } = {}) { const f = $('#fala'); if (!f) return; f.className = 'fala' + (miuda ? ' miuda' : ''); f.textContent = t; f.style.fontSize = ''; if (sobra) f.insertAdjacentHTML('beforeend', `<small>${sobra}</small>`); const larga = () => f.scrollWidth > f.parentElement.clientWidth - 180, p = $('small', f); if (p) for (let s = parseFloat(getComputedStyle(p).fontSize); s > 12 && larga(); ) p.style.fontSize = --s + 'px'; if (!miuda) for (let s = PALAVRA; s > 14 && larga(); ) f.style.fontSize = --s + 'px'; if (voz !== undefined || miuda || sobra) $('#voz').textContent = voz ?? `${t} ${sobra ?? ''}` }
function placar() {
  $('#conta').textContent = `${J.feitas.size} de ${J.quantas}` + (J.achadas.size ? ` · +${J.achadas.size}` : ''); $('#conta').setAttribute('aria-label', `${andou(J)}, ${plural(J.achadas.size, 'extra', 'extras')}`)
  $('#falada').innerHTML = J.fase.palavras.map((w) => `<li>${w.v ? 'Vertical' : 'Horizontal'}, ${w.p.length} letras: ${J.feitas.has(w.p) ? w.p : casasDe(w).map((c) => ($('#c' + c.id).firstChild ? c.l : 'vazia')).join(', ')}</li>`).join('')
}
function botoes() { const modo = pedindo ? ['Cancelar', 'Qualquer'] : soltas.length ? ['Apagar', 'Enviar'] : ['Misturar', 'Dica']; $('#esq').textContent = modo[0]; $('#dir').textContent = modo[1]; $('#dir').classList.toggle('forte', modo[1] !== 'Dica'); $('#jogo').classList.toggle('pedindo', pedindo) }
function pintar(traco, ponto, quase = -1) {
  $$('.letra').forEach((b, i) => { b.classList.toggle('on', traco.includes(i)); b.classList.toggle('quase', i === quase); b.setAttribute('aria-pressed', traco.includes(i)) })
  const m = RODA / 2; $('#fio').setAttribute('points', [...traco.map((i) => cs[i]), ...(ponto ? [ponto] : [])].map(([x, y]) => `${x + m},${y + m}`).join(' '))
  if (traco.length) { const t = M(traco.map((i) => ORDEM[i]).join('')); if ($('#fala').firstChild?.textContent !== t || $('#fala small')) dizer(t) } if (!ponto) botoes()
}
function enviar(traco) {
  soltas = []; pintar([]); const k = traco.map((i) => ORDEM[i]).join(''), F = J.fase
  if (k.length < 3) return dizer(k.length ? 'Pelo menos 3 letras' : '', { miuda: true })
  const w = F.palavras.find((x) => chave(x.p) === k)
  if (w && J.feitas.has(w.p)) { casasDe(w).forEach((c) => mexe($('#c' + c.id), [{ transform: 'none' }, { transform: 'scale(1.14)' }, { transform: 'none' }], 260)); toca('ja'); return dizer(M(w.p), { sobra: 'já está na grade' }) }
  if (w) { acertar(w, traco); return }
  const e = J.extras.find((x) => chave(x.replace('~', '').split(' ')[0]) === k)
  if (e?.[0] === '~') return dizer('')
  if (e) { const nova = !J.achadas.has(e); if (nova) { J.achadas.add(e); toca('extra'); vibra(8) } placar(); return dizer(M(e).replace(' ', ' / '), { sobra: nova ? 'palavra extra!' : 'extra, já achada' }) }
  toca('nao'); dizer(M(k), { sobra: 'não conheço esta' }); mexe($('#fala'), [{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 180)
}
const mexe = (e, quadros, duration, mais) => (P.menos ? null : e.animate(quadros, { duration, easing: 'ease-out', ...mais }))
function acertar(w, traco) {
  J.feitas.add(w.p); const casas = casasDe(w), r = $('#roda').getBoundingClientRect(), lado = window.LADO, passo = RODA > 230 ? 48 : 42
  casas.forEach((c, i) => {
    const tinha = $('#c' + c.id).firstChild, e = por(c, true), b = e.getBoundingClientRect(), de = cs[traco[i]]
    if (tinha) return mexe(e, [{ transform: 'none' }, { transform: 'scale(1.16)' }, { transform: 'none' }], 240, { delay: i * passo + 260 })
    const dx = r.left + RODA / 2 + de[0] - b.left - lado / 2, dy = r.top + RODA / 2 + de[1] - b.top - lado / 2, s = 27 / (lado * .64)
    e.classList.add('voa'); mexe(e, [{ background: 'var(--sup)', borderColor: 'var(--borda)' }, { background: 'var(--sup)', borderColor: 'var(--borda)', offset: .9 }, {}], 340, { delay: i * passo, fill: 'backwards' }); const a = mexe(e.firstChild, [{ transform: `translate(${dx}px,${dy}px) scale(${s})` }, { transform: `translate(${dx * .35}px,${dy * .55 - 26}px) scale(${s * 1.25})`, offset: .55 }, { transform: 'none' }], 380, { delay: i * passo, fill: 'backwards', easing: 'cubic-bezier(.3,.1,.3,1)' })
    if (a) a.onfinish = () => { e.classList.remove('voa'); mexe(e, [{ transform: 'scale(1.2)' }, { transform: 'none' }], 160) }; else e.classList.remove('voa')
  })
  mexe($('#bracos'), [{ transform: 'none' }, { transform: `rotate(${360 / ORDEM.length}deg)` }], 460, { easing: 'cubic-bezier(.3,1.4,.5,1)' })
  toca('acerto', casas.length); vibra(14); const junto = completar(500); dizer(M(w.p), { sobra: junto.length ? `e ${M(junto.join(', '))}` : '', voz: `${w.p}, achada.${junto.length ? ` Também: ${junto.join(', ')}.` : ''}${faltam()}` })
}
const faltam = () => { const n = J.quantas - J.feitas.size; return n ? (n > 1 ? ` Faltam ${n}.` : ' Falta 1.') : '' }
/** Palavra com todas as casas abertas, por cruzamento ou dica, também conta. Devolve as que se fecharam agora. */
function completar(espera = 200) {
  const junto = []; for (const w of J.fase.palavras) if (!J.feitas.has(w.p) && casasDe(w).every((c) => $('#c' + c.id).firstChild)) { J.feitas.add(w.p); junto.push(w.p); casasDe(w).forEach((c) => por(c, true)) }
  placar(); if (J.feitas.size < J.quantas || J.pronta) return junto
  // Os totais somam aqui, uma vez só; dia já feito não soma de novo.
  J.pronta = true; if (!J.repetida) { S.cirandas++; S.palavras += J.quantas; S.extras += J.achadas.size } if (J.tipo === 'dia') S.dias[J.data] = J.fase; S[J.tipo] = null; S.ativa = S.livre ? 'livre' : S.dia ? 'dia' : null
  const era = J; setTimeout(() => era === J && onde === 'partida' && festa(), espera); return junto
}
/** O grande momento: a roda dança uma volta inteira, a flor abre no meio, a grade pula em roda e o cartão sobe. */
function festa() {
  toca('festa'); vibra([20, 60, 40]); dizer(''); const j = $('#jogo'); j.classList.add('festa'); $$('.letra').forEach((b, i) => { b.disabled = true; b.style.background = FLOR[i % 5] });
  const m = RODA / 2; $('#giro svg').insertAdjacentHTML('beforeend', `<g transform="translate(${m} ${m})"><g id="flor">${flor('var(--acao)', RODA * .2)}</g></g>`)
  if (P.menos) return void setTimeout(() => cartao(), 500)
  const T = 1500, gira = { duration: T, easing: 'cubic-bezier(.45,.05,.3,1)' }; $('#giro').animate([{ rotate: '0deg' }, { rotate: '360deg' }], gira); $$('.letra').forEach((b) => b.animate([{ rotate: '0deg' }, { rotate: '-360deg' }], gira))
  $('#flor').animate([{ transform: 'scale(0) rotate(-120deg)' }, { transform: 'scale(1.15) rotate(10deg)', offset: .7 }, { transform: 'none' }], { duration: 900, easing: 'ease-out' })
  const F = J.fase, cx = (F.colunas - 1) / 2, cy = (F.linhas - 1) / 2
  $$('.casa').forEach((e) => { const [x, y] = e.id.slice(1).split('-').map(Number), a = (Math.atan2(y - cy, x - cx) + Math.PI * 2.5) % (Math.PI * 2); for (const v of [0, 1]) { const atraso = 120 + a / (Math.PI * 2) * 600 + v * 640; e.animate([{ transform: 'none' }, { transform: 'translateY(-9px) scale(1.12)' }, { transform: 'none' }], { duration: 300, delay: atraso, easing: 'ease-in-out' }); e.animate([{ background: 'var(--ouro)', color: '#2c1a33' }, { background: 'var(--ouro)', color: '#2c1a33' }], { duration: 220, delay: atraso + 40 }) } })
  const r = $('#roda').getBoundingClientRect(), rx = r.left + m, ry = r.top + m
  for (let i = 0; i < 16; i++) { const t = 16 + (i * 7) % 15, a = -Math.PI / 2 + (i / 15 - .5) * 2.5, d = innerHeight * (.42 + (i * 5 % 7) / 18); document.body.insertAdjacentHTML('beforeend', `<svg class="flor" width="${t * 2}" height="${t * 2}" viewBox="-20 -20 40 40" aria-hidden="true">${flor(FLOR[i % 5], 19)}</svg>`); const e = document.body.lastChild, x = rx - t, y = ry - t, X = Math.max(4, Math.min(innerWidth - t * 2 - 4, x + Math.cos(a) * d)); e.animate([{ transform: `translate(${x}px,${y}px) scale(0)`, opacity: 1 }, { transform: `translate(${(x + X) / 2}px,${y + Math.sin(a) * d}px) scale(1) rotate(140deg)`, opacity: 1, offset: .6 }, { transform: `translate(${X}px,${y + Math.sin(a) * d * .8 + 60}px) scale(.8) rotate(260deg)`, opacity: 0 }], { duration: 1500, delay: 150 + i * 28, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }).onfinish = () => e.remove() }
  const era = J, abre = () => { clearTimeout(tempo); removeEventListener('pointerdown', abre, true); if (era === J && onde === 'partida' && !$('.folha')) cartao() }, tempo = setTimeout(abre, 1750); setTimeout(() => $('.folha') || addEventListener('pointerdown', abre, true), 250)
}
function cartao() {
  const x = [...J.achadas].map((e) => M(e).replace(' ', ' / ')), livre = J.tipo === 'livre'
  folha(`<p class="flores" aria-hidden="true">${[[2, 30], [0, 44], [1, 30]].map(([c, t]) => `<svg width="${t}" height="${t}" viewBox="-20 -20 40 40">${flor(c ? FLOR[c] : 'var(--acao)', 19)}</svg>`).join('')}</p><h2 id="ft">Ciranda completa!</h2><p>${[plural(J.quantas, 'palavra', 'palavras'), x.length && plural(x.length, 'extra', 'extras'), J.dicas ? plural(J.dicas, 'dica', 'dicas') : 'sem dica'].filter(Boolean).join(' · ')}</p>${x.length ? `<p><small>Extras: ${x.slice(0, 6).join(', ')}${x.length > 6 ? ` e mais ${x.length - 6}` : ''}</small></p>` : ''}<div class="dois"><button class="bt claro" data-ir="abertura">Início</button><button class="bt cheio" data-faz="${livre ? 'proxima' : 'irlivre'}">${livre ? 'Próxima' : 'Jogo livre'}</button></div>`, 'fim', false)
}
// ---- dica: a pessoa toca perto da casa que quer, ou pede qualquer uma
const nomeDaCasa = (id) => { const w = J.fase.palavras.find((w) => !J.feitas.has(w.p) && casasDe(w).some((c) => c.id === id)); return `${w.v ? 'Vertical' : 'Horizontal'}, ${w.p.length} letras, casa ${casasDe(w).findIndex((c) => c.id === id) + 1}, vazia` }
/** No modo dica as casas vazias viram botões, para o teclado e o leitor de tela também escolherem. */
function casasBotoes(sim) { $$('.casa').forEach((e) => { if (sim && !e.firstChild) { e.tabIndex = -1; e.setAttribute('role', 'button'); e.setAttribute('aria-label', nomeDaCasa(e.id.slice(1))); e.removeAttribute('aria-hidden') } else { e.removeAttribute('tabindex'); e.removeAttribute('role'); e.removeAttribute('aria-label'); e.setAttribute('aria-hidden', 'true') } }); const p = sim && $('.casa[role]'); if (p) p.tabIndex = 0 }
function pedir(sim) { const naGrade = document.activeElement?.closest?.('.casa'); pedindo = sim; botoes(); casasBotoes(sim); if (!sim && naGrade) $('#dir').focus({ preventScroll: true }); dizer(sim ? 'Toque numa casa vazia' : '', { miuda: true }) }
function abrir(c) { const naGrade = document.activeElement?.closest?.('.casa'); J.dicas++; J.abertas.add(c.id); const e = por(c, false); mexe(e, [{ transform: 'scale(.2)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'none' }], 300); toca('dica'); pedindo = false; botoes(); casasBotoes(false); if (naGrade) $('#dir').focus({ preventScroll: true }); const junto = completar(600); if (junto.length) dizer(M(junto[0]), { sobra: junto[1] ? `e ${M(junto.slice(1).join(', '))}` : 'completa', voz: `Letra ${M(c.l)}. ${junto.join(', ')}, completa.${faltam()}` }); else dizer('Uma letra aberta', { miuda: true, voz: `Letra ${M(c.l)} aberta` }) }
const vazias = () => J.fase.palavras.filter((w) => !J.feitas.has(w.p)).flatMap(casasDe).filter((c) => !$('#c' + c.id).firstChild)
function abrirPerto(e) { const certa = !e.detail && e.target.closest('.casa[role]'); if (certa) return abrir(vazias().find((c) => 'c' + c.id === certa.id)); // leitor de tela: a casa exata
  const perto = vazias().map((c) => { const b = $('#c' + c.id).getBoundingClientRect(); return [Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY), c] }).sort((a, b) => a[0] - b[0])[0]; if (perto) abrir(perto[1]) }
function misturar() { const a = [...J.ordem], antes = a.join(''); do for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } while (a.join('') === antes); const de = [...cs], velha = [...J.ordem], usada = new Set(); J.ordem = a; montarRoda(); toca('mistura'); $$('.letra').forEach((b, i) => { const v = velha.findIndex((l, j) => l === a[i] && !usada.has(j)); usada.add(v); mexe(b, [{ translate: `${de[v][0] - cs[i][0]}px ${de[v][1] - cs[i][1]}px` }, { translate: '0 0' }], 220, { easing: 'cubic-bezier(.3,0,.2,1)' }) }); dizer('', { miuda: true, voz: 'Letras misturadas' }) }
// ---- dedo
const local = (e) => [e.clientX - caixa.left - RODA / 2, e.clientY - caixa.top - RODA / 2]
function desce(e) { if (dedo !== null || J.pronta) return; caixa = $('#roda').getBoundingClientRect(); const p = local(e), n = comecar(cs, cap, p); if (!n) return; if (pedindo) pedir(false); g = n; dedo = e.pointerId; moveu = false; comecoEm = n.traco[0]; $('#roda').setPointerCapture(dedo); if (!soltas.length) { pintar(g.traco, p); toca('letra', 0) } }
function anda(e) { if (e.pointerId !== dedo) return; const t0 = performance.now(), antes = g.traco.length; const l = e.getCoalescedEvents?.() ?? []; for (const x of l.length ? l : [e]) g = mover(g, local(x)); if (g.traco.length > 1) { moveu = true; soltas = [] } if (g.traco.length !== antes) toca(g.traco.length > antes ? 'letra' : 'volta', g.traco.length - 1); if (moveu || !soltas.length) pintar(g.traco, g.ultimo, candidata(g)); (window.MS ??= []).push(performance.now() - t0) }
function sobe(e) { if (e.pointerId !== dedo) return; dedo = null; fimDoGesto = performance.now(); const t = soltar(g); if (moveu || t.length > 1) return enviar(t); tocar(comecoEm, true) }
function larga(e) { if (e.pointerId !== dedo) return; dedo = null; pintar(soltas); if (!soltas.length) dizer('', { miuda: true }) }
function tocar(i, soou) { if (J.pronta) return; const j = soltas.indexOf(i); soltas = j < 0 ? [...soltas, i] : j === soltas.length - 1 ? soltas.slice(0, -1) : soltas; if (!soou || soltas.length > 1) toca('letra', soltas.length - 1); pintar(soltas); if (!soltas.length) dizer('', { miuda: true }) }
// ---- cliques
const FAZ = {
  continuar: () => jogar(S[S.ativa]), guardada: () => jogar(S.livre), dia: () => abrirDia(iso(hoje)), proxima: novaLivre, irlivre: () => ir('livre'), nova: novaLivre, fechar,
  jogar: () => (tocada(S.livre) ? folha('<h2 id="ft">Trocar a partida guardada por uma nova?</h2><button class="bt cheio" data-faz="nova">Começar uma nova</button><button class="bt claro" data-faz="guardada">Continuar a guardada</button><button class="bt" data-faz="fechar">Cancelar</button>') : novaLivre()),
  pausa: () => dedo === null && !J.pronta && (pedindo && pedir(false), 1) && folha('<h2 id="ft">Pausa</h2><button class="bt cheio" data-faz="fechar">Continuar</button><button class="bt claro" data-ir="config">Config</button><button class="bt claro" data-ir="como">Como jogar</button><button class="bt claro" data-ir="abertura">Sair e guardar</button>'),
  passo: () => (passo < 2 ? (passo++, refaz('.passo h2')) : FAZ.pular()), pular: () => { passo = 0; const j = depoisDoComo; depoisDoComo = null; ir(j ? 'partida' : volta) },
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (e.target.classList.contains('veu')) return fechar(); if (!b) return; const d = b.dataset; ligarSom()
  if (d.ir) { if (d.ir === 'como') passo = 0; if (d.ir === 'dias') verMes = [hoje.getFullYear(), hoje.getMonth()]; if (d.ir === 'abertura') depoisDoComo = null; ir(d.ir) } else if (d.faz) FAZ[d.faz]()
  else if (d.letras) { E.letras = +d.letras; refaz(`[data-letras="${d.letras}"]`) } else if (d.palavras) { E.palavras = +d.palavras; refaz(`[data-palavras="${d.palavras}"]`) }
  else if (d.soma) { E.palavras = Math.min(E.palavras, maximo(E.letras)) + +d.soma; refaz(`[data-soma="${d.soma}"]`) }
  else if (d.mes) { const x = new Date(verMes[0], verMes[1] + +d.mes, 1); verMes = [x.getFullYear(), x.getMonth()]; refaz(`[data-mes="${d.mes}"]`) }
  else if (d.troca) abrirDia(d.troca, true)
  else if (d.dia) abrirDia(d.dia)
  else if (d.chave) { P[d.chave] = !P[d.chave]; refaz(`[data-chave=${d.chave}]`); if (d.chave === 'som') toca('acerto', 4); if (d.chave === 'vibra') vibra(30) }
  else if (d.temaE) { tema(d.temaE); refaz(`[data-tema-e=${d.temaE}]`) }
  else if (dedo !== null || J?.pronta) return
  else if (b.classList.contains('lado')) lado(b)
})
/** Os dois botões trocam de função no mesmo lugar: logo depois da troca, um toque a mais não vale. */
let trocou = { esq: -1e9, dir: -1e9 }
function lado(b) {
  const agora = performance.now(), antes = b.textContent; if (agora - trocou[b.id] < 400) return void (trocou[b.id] = agora)
  if (b.id === 'esq') pedindo ? pedir(false) : soltas.length ? (soltas = soltas.slice(0, -1), pintar(soltas), soltas.length || dizer('', { miuda: true })) : misturar()
  else pedindo ? abrir(vazias()[Math.floor(Math.random() * vazias().length)]) : soltas.length ? enviar(soltas) : pedir(true)
  if (b.textContent !== antes) trocou[b.id] = agora
}
/** Setas: a casa vazia mais perto naquela direção. */
function andarNaGrade(e, casa) {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return false; e.preventDefault()
  const xy = (n) => n.id.slice(1).split('-').map(Number), [x, y] = xy(casa); let melhor = null, nota = Infinity
  for (const c of $$('.casa[role]')) { const [a, b] = xy(c), frente = (a - x) * d[0] + (b - y) * d[1], torto = Math.abs((a - x) * d[1]) + Math.abs((b - y) * d[0]); if (frente > 0 && frente + torto * 3 < nota) { nota = frente + torto * 3; melhor = c } }
  if (melhor) { casa.tabIndex = -1; melhor.tabIndex = 0; melhor.focus({ preventScroll: true }) } return true
}
addEventListener('keydown', (e) => {
  const f = $('.folha'); if (f) { if (e.key === 'Escape') f.classList.contains('fim') ? ir('abertura') : fechar(); return }
  const casa = pedindo && e.target.closest?.('.casa[role]'); if (casa) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return abrir(vazias().find((c) => 'c' + c.id === casa.id)) } if (andarNaGrade(e, casa)) return }
  if (onde !== 'partida' || $('.folha') || !J || J.pronta || dedo !== null || e.ctrlKey || e.metaKey) return; const k = chave(e.key.toLowerCase()); if (/^[a-z]$/.test(k)) { const i = ORDEM.findIndex((l, i) => l === k && !soltas.includes(i)); if (i >= 0) { document.activeElement?.blur(); if (pedindo) pedir(false); tocar(i) } } else if (e.key === 'Backspace') { soltas = soltas.slice(0, -1); pintar(soltas); if (!soltas.length) dizer('', { miuda: true }) } else if (e.key === 'Enter' && soltas.length && !e.target.closest('button')) enviar(soltas); else if (e.key === 'Escape') pedindo ? pedir(false) : FAZ.pausa() })
// Mudou o tamanho da tela: redesenha só se mudou mesmo, e nunca com o dedo na roda, na festa ou com uma folha aberta.
let tamanho, era = innerWidth + 'x' + innerHeight
function medirDeNovo() { clearTimeout(tamanho); tamanho = setTimeout(() => { const agora = innerWidth + 'x' + innerHeight; if (agora === era) return; if (onde !== 'partida') { era = agora; return } if (dedo !== null || J.pronta || $('.folha')) return medirDeNovo(); era = agora; const guarda = soltas, pede = pedindo; $('#tela').innerHTML = TELAS.partida(); montarPartida(); soltas = guarda; pintar(soltas); if (pede) pedir(true) }, 120) }
addEventListener('resize', medirDeNovo)
const tema = (t) => { P.tema = t; if (t === 'sistema') delete H.dataset.tema; else H.dataset.tema = t }
// ---- som: uma marimba pequena, feita na hora; escala de 5 notas, melodia nossa
let som; const ligarSom = () => { try { som ??= new AudioContext(); som.resume() } catch {} }, nota = (n) => 392 * 2 ** (([0, 2, 4, 7, 9][((n % 5) + 5) % 5] + 12 * Math.floor(n / 5)) / 12)
function bate(f, t = 0, v = .15, d = .3) { const q = som.currentTime + t; for (const [r, k, e] of [[1, 1, 1], [3.9, .22, .3]]) { const o = som.createOscillator(), a = som.createGain(); o.frequency.value = f * r; a.gain.setValueAtTime(0, q); a.gain.linearRampToValueAtTime(v * k, q + .003); a.gain.exponentialRampToValueAtTime(.0001, q + d * e); o.connect(a).connect(som.destination); o.start(q); o.stop(q + d * e + .02) } }
const SONS = { letra: (n) => bate(nota(n), 0, .13, .22), volta: (n) => bate(nota(n) / 2, 0, .08, .15), acerto: (n) => { for (let i = 0; i < n; i++) bate(nota(i + 1), .1 + i * .045, .11, .3); bate(nota(5), .16 + n * .045, .15, .5); bate(nota(2), .16 + n * .045, .1, .5) }, extra: () => { bate(nota(5), 0, .12); bate(nota(7), .09, .12, .4) }, nao: () => bate(146, 0, .12, .14), ja: () => bate(nota(2), 0, .1, .25), dica: () => bate(nota(6), 0, .12, .45), mistura: () => [2, 0, 3, 1].forEach((n, i) => bate(nota(n), i * .035, .07, .12)), festa: () => { [[0, 0], [2, .18], [3, .36], [5, .54], [4, .81], [3, .99], [5, 1.17], [7, 1.44]].forEach(([n, t]) => bate(nota(n), t, .16, .5)); [0, .36, .72, 1.08, 1.44].forEach((t) => bate(98, t, .2, .22)); [3, 5, 7].forEach((n) => bate(nota(n), 1.44, .1, 1.2)) } }
const toca = (n, x) => { if (P.som && som?.state === 'running') SONS[n](x) }, vibra = (x) => P.vibra && navigator.vibrate?.(x)
addEventListener('pointerdown', ligarSom, { capture: true })
// Virou o dia com o app aberto: abertura e Meus dias acompanham; a partida começada continua sendo do dia dela.
function conferirDia() { if (diaFixo || iso(new Date()) === iso(hoje)) return; hoje = new Date(); verMes = [hoje.getFullYear(), hoje.getMonth()]; if ((onde === 'abertura' || onde === 'dias') && !$('.folha')) ir(onde) }
setInterval(conferirDia, 30000); addEventListener('focus', conferirDia); document.addEventListener('visibilitychange', conferirDia)
const indices = (p) => { const u = []; for (const l of chave(p)) u.push(ORDEM.findIndex((o, i) => o === l && !u.includes(i))); return u }
window.CIRANDA = { S, P, E, ir, tema, jogar, nova, festa, cartao, pedir, hash, doDia, folha, FAZ, enviar: (p) => enviar(indices(p)), tracar: (p, ponto) => { const u = indices(p); if (ponto) pintar(u.slice(0, -1), [cs[u.at(-1)][0] * .55, cs[u.at(-1)][1] * .55], u.at(-1)); else pintar(u, cs[u.at(-1)]) }, conferirDia, dia: (t) => { diaFixo = true; hoje = deISO(t); verMes = [hoje.getFullYear(), hoje.getMonth()] }, areas, get J() { return J }, get onde() { return onde }, casasDe }
const q = new URLSearchParams(location.search); if (q.get('tema')) tema(q.get('tema')); if (q.get('letra')) H.style.fontSize = q.get('letra') + '%'
ir('abertura')
