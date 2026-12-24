/** Amostra jogável: tamanho da peça, camadas, toque, aviso de "sem saída" e as três identidades. Não é o jogo. */
import { livre, livres, mulberry32, pares } from '../base.mjs';
import { formacoes, porId } from '../formacoes.mjs';
import { ateOndeDava, rearranjar, resolver, restaEm } from '../motor.mjs';
import { sortear } from '../niveis.mjs';
import { encaixar, escolher, escolherPar } from '../tela.mjs';
import * as classico from '../identidades/classico.mjs';
import * as cordel from '../identidades/cordel.mjs';
import * as feira from '../identidades/feira.mjs';
const ids = { classico, cordel, feira };
const $ = (t, a = {}, ...f) => { const e = document.createElement(t); for (const k in a) k.startsWith('on') ? (e[k] = a[k]) : e.setAttribute(k, a[k]); e.append(...f); return e; };
const q = new URLSearchParams(location.search);

/** Um celular com a mesa dentro. */
export function celular(op) {
  const { w, h, identidade, tema, forma, nivel, semente, mostrarPresas = true, avisar = true, parado } = op;
  const I = ids[identidade], T = I.temas[tema], f = porId(forma);
  const raiz = $('div', { class: 'cel', style: `width:${w}px;height:${h}px;${Object.entries(T).map(([k, v]) => `--${k}:${v}`).join(';')}` });
  const s = mulberry32(semente);
  const area = { w: w - 16, h: h - 158 }, e = encaixar(f, area);
  let tab = sortear(f, nivel, s), faces = tab.faces, resta = new Uint8Array(f.n).fill(1), hist = [], sel = -1, dica = null, folha = false, tem = true, saindo = [];
  const base = { faces, resta: Uint8Array.from(resta) };
  // Só para a amostra: cordel e feira têm 20 desenhos. O que passar disso repete em NEGATIVO, que é outra peça.
  const des = (d) => ({ ...I.desenhos[d % I.desenhos.length], neg: d >= I.desenhos.length });
  let fechou = -1; // quantas jogadas havia quando a saída ainda existia
  const aviso = $('p', { class: 'aviso', role: 'status' });
  const conta = $('strong');
  const palco = $('div', { class: 'palco', style: `width:${area.w}px;height:${area.h}px` });
  const topo = $('div', { class: 'topo' }, $('span', { class: 'ic' }, '‹'), conta, $('span', { class: 'ic' }, '⋯'));
  const pe = $('div', { class: 'pe' },
    $('button', { onclick: () => desfazer() }, 'Desfazer'), $('button', { onclick: () => pedirDica() }, 'Dica'), $('button', { onclick: () => { op.mostrarPresas = !mostrarPresas; } , class: 'ver' }, 'Peças livres'));
  let ver = mostrarPresas, vivo = false;
  pe.lastChild.onclick = () => { ver = !ver; pinta(); };
  const cartao = $('div', { class: 'cartao', hidden: '' });
  raiz.append(topo, aviso, palco, pe, cartao);
  const ordemZ = [...f.pos.keys()].sort((a, b) => f.pos[a].z - f.pos[b].z || f.pos[a].y - f.pos[b].y || f.pos[a].x - f.pos[b].x);

  function peca(i, extra = '') {
    const c = e.caixas[i], { w: pw, h: ph, dx, dy } = e, r = Math.round(pw * 0.13);
    const presa = ver && !extra.includes('sai') && !livre(f, resta, i);
    const cl = `${presa ? 'presa ' : ''}${sel === i ? 'sel ' : ''}${dica?.includes(i) ? 'dica ' : ''}${extra}`;
    const d = des(faces[i]);
    return `<g class="p ${cl}" data-i="${i}" ${d.neg ? `style="--face:${T.tinta1};--tinta1:${T.face};--tinta2:${T.face};--tinta3:${T.face};--tinta4:${T.face}"` : ''} transform="translate(${c.x} ${c.y})"><title>${d.nome}${d.neg ? ' em negativo' : ''}</title><g class="m">
      <rect x="${dx * 1.7}" y="${dy * 1.7}" width="${pw}" height="${ph}" rx="${r}" fill="var(--sombra)" opacity=".42"/>
      <rect x="${dx * 0.9}" y="${dy * 0.9}" width="${pw}" height="${ph}" rx="${r}" fill="var(--lado)"/>
      <rect x=".5" y=".5" width="${pw - 1}" height="${ph - 1}" rx="${r}" fill="var(--face)" stroke="var(--borda)"/>
      <svg x="0" y="0" width="${pw}" height="${ph}" viewBox="0 0 64 80">${d.svg}</svg>
      <rect class="veu" width="${pw}" height="${ph}" rx="${r}"/><rect class="anel" x="1.5" y="1.5" width="${pw - 3}" height="${ph - 3}" rx="${r - 1}"/></g></g>`;
  }
  function pinta() {
    const sobra = resta.reduce((a, b) => a + b, 0);
    conta.textContent = `${sobra / 2} pares`;
    palco.innerHTML = `<svg width="${area.w}" height="${area.h}">${ordemZ.filter((i) => resta[i]).map((i) => peca(i)).join('')}${saindo.map((i) => peca(i, 'sai')).join('')}</svg>`;
    pintaAviso();
  }
  function depois() {
    const sobra = resta.includes(1);
    if (!sobra) return mostra('Mesa limpa!', 'Você tirou todas as peças.', [['Outra mesa', nova]]);
    const r = resolver(f, faces, resta); tem = r.tem !== false;
    if (!tem && fechou < 0) fechou = parado && !vivo ? ateOndeDava(f, faces, hist).jogada : hist.length - 1;
    pintaAviso();
    if (!pares(f, resta, faces).length) mostra('Não há mais pares livres', `Sobraram ${resta.reduce((a, b) => a + b, 0)} peças.`, [
      ['Voltar até onde dava', () => { const d = ateOndeDava(f, faces, hist); hist = hist.slice(0, d.jogada); refaz(); }],
      ['Rearranjar as que sobraram', () => { const v = rearranjar(f, faces, resta, s); faces = v.faces; base.faces = faces; base.resta = Uint8Array.from(v.resta); resta = v.resta; hist = []; tem = true; fecha(); }],
      ['Recomeçar esta mesa', () => { hist = []; refaz(); }]]);
  }
  function refaz() { resta = Uint8Array.from(base.resta); for (const [a, b] of hist) resta[a] = resta[b] = 0; tem = resolver(f, faces, resta).tem !== false; if (tem) fechou = -1; sel = -1; dica = null; fecha(); }
  function nova() { tab = sortear(f, nivel, s); faces = base.faces = tab.faces; base.resta = new Uint8Array(f.n).fill(1); hist = []; refaz(); }
  function fecha() { folha = false; cartao.hidden = true; pinta(); }
  function mostra(t, p, bs) { folha = true; pintaAviso(); cartao.hidden = false; cartao.replaceChildren($('h2', {}, t), $('p', {}, p), ...bs.map(([n, fn]) => $('button', { onclick: fn }, n))); }
  function desfazer() { if (hist.length) { hist.pop(); refaz(); } }
  function pedirDica() { const r = resolver(f, faces, resta); dica = r.tem ? r.ordem[0] : null; sel = -1; pinta(); }
  function toque(px, py) {
    if (folha) return;
    const i = sel >= 0 ? escolherPar(f, e, resta, faces, sel, px, py, 14) : escolher(f, e, resta, px, py, 14);
    dica = null;
    if (i < 0) { sel = -1; return pinta(); }
    if (sel >= 0 && sel !== i && faces[sel] === faces[i]) {
      const par = [sel, i]; hist.push(par); resta[sel] = resta[i] = 0; sel = -1; saindo = par; pinta();
      setTimeout(() => { if (saindo === par) { saindo = []; palco.querySelectorAll('.sai').forEach((g) => g.remove()); } }, 260);
      return depois();
    }
    sel = sel === i ? -1 : i; pinta();
  }
  function pintaAviso() {
    const n = hist.length - fechou;
    aviso.textContent = tem || !avisar || folha || !resta.includes(1) ? '' : n <= 1 ? 'Por aqui não sai mais. Desfaça uma jogada.' : `Por aqui não sai mais. Volte ${n} jogadas.`;
  }
  palco.onpointerdown = (ev) => { const r = palco.getBoundingClientRect(); toque(ev.clientX - r.left, ev.clientY - r.top); };
  // Para fotos: joga sozinho até um ponto, ou até travar.
  if (parado) {
    const joga = mulberry32(parado.semente ?? 5);
    for (let k = 0; k < parado.jogadas; k++) { const ps = pares(f, resta, faces); if (!ps.length) break; const p = ps[Math.floor(joga() * ps.length)]; hist.push(p); resta[p[0]] = resta[p[1]] = 0; }
    if (parado.sel) { const p = pares(f, resta, faces)[0]; if (p) sel = p[0]; }
  }
  pinta(); if (parado?.jogadas) depois();
  vivo = true;
  raiz.api = { toque, e, f, estado: () => ({ resta, faces, hist, sel, tem, folha }), pares: () => pares(f, resta, faces), livres: () => livres(f, resta) };
  return raiz;
}

const app = document.getElementById('app');
if (q.get('modo') === 'comparar') {
  document.body.classList.add('foto');
  for (const tema of ['claro', 'escuro']) for (const [identidade, forma] of [['classico', 'media-ilha'], ['cordel', 'media-ilha'], ['feira', 'media-ilha']])
    app.append($('figure', {}, celular({ w: 320, h: 568, identidade, tema, forma, nivel: 'dificil', semente: 11, parado: { jogadas: 4, sel: true } }), $('figcaption', {}, `${ids[identidade].nome}, ${tema}`)));
} else if (q.get('modo') === 'formacoes') {
  document.body.classList.add('foto');
  for (const f of formacoes) app.append($('figure', {}, celular({ w: 320, h: 568, identidade: q.get('id') ?? 'cordel', tema: 'claro', forma: f.id, nivel: 'dificil', semente: 3 }), $('figcaption', {}, `${f.nome}: ${f.n} peças, ${encaixar(f, { w: 304, h: 410 }).w} px`)));
} else {
  const o = { w: Number(q.get('w') ?? 320), h: Number(q.get('h') ?? 568), identidade: q.get('id') ?? 'cordel', tema: q.get('tema') ?? 'claro', forma: q.get('f') ?? 'media-ilha', nivel: q.get('nivel') ?? 'dificil', semente: Number(q.get('s') ?? 1) };
  if (q.has('jogadas')) o.parado = { jogadas: Number(q.get('jogadas')), semente: Number(q.get('js') ?? 5) };
  const esc = (nome, chave, ops) => $('label', {}, nome, (() => { const s = $('select', { onchange: (e) => { o[chave] = e.target.value; if (chave === 'tam') [o.w, o.h] = o.tam.split('x').map(Number); monta(); } }); for (const [v, t] of ops) s.append(new Option(t, v, false, String(o[chave]) === v)); return s; })());
  const lugar = $('div');
  const monta = () => { if (o.forma.startsWith('longa') && o.nivel === 'facil') o.nivel = 'medio'; lugar.replaceChildren(window.mesa = celular({ ...o })); };
  if (!q.has('so')) app.append($('div', { class: 'opcoes' },
    esc('Peças', 'identidade', [['classico', 'Clássico'], ['cordel', 'Cordel'], ['feira', 'Feira']]),
    esc('Tema', 'tema', [['claro', 'Claro'], ['escuro', 'Escuro']]),
    esc('Formação', 'forma', formacoes.map((f) => [f.id, `${f.nome} (${f.n})`])),
    esc('Nível', 'nivel', [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil']]),
    esc('Celular', 'tam', [['320x568', '320 x 568'], ['360x640', '360 x 640'], ['360x780', '360 x 780'], ['390x844', '390 x 844']])));
  app.append(lugar); monta();
}
