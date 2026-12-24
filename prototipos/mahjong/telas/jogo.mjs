/**
 * As telas do Mahjong, jogáveis. É protótipo de design, não é o jogo: nada é salvo ao fechar a página.
 * criarCelular() devolve um celular inteiro. O jogo do alto e as telas paradas embaixo saem daqui, do mesmo código.
 */
import { embaralhar, livre, livres, mulberry32, pares } from '../base.mjs';
import { porId } from '../formacoes.mjs';
import { rearranjar, resolver } from '../motor.mjs';
import { sortear } from '../niveis.mjs';
import { encaixar, escolher, escolherPar, sob } from '../tela.mjs';
import { PAPEL, folhetoHTML, miniatura } from './folheto.mjs';
import { desenhos, temas } from 'desenhos';

/* ---------- Dados do jogo ---------- */

const FORMACOES = { curta: ['curta-janela', 'curta-laco', 'curta-pipa', 'curta-balaio'], media: ['media-ilha', 'media-sanfona', 'media-portao', 'media-quintal'] };
const TAMANHO = { curta: 'Curta', media: 'Média' };
const NIVEL = { facil: 'Fácil', medio: 'Médio', dificil: 'Difícil' };
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
// O protótipo mora sempre no mesmo dia, para as fotos se repetirem.
const HOJE = '2026-12-23', LANCAMENTO = '2026-11-26';

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const partes = (data) => data.split('-').map(Number);
const chave = (a, m, d) => `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const porExtenso = (data) => { const [, m, d] = partes(data); return `${d === 1 ? '1º' : d} de ${MESES[m - 1]}`; };
const relogio = (ms) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const duracao = (ms) => { const s = Math.floor(ms / 1000), m = Math.floor(s / 60); return m ? `${m} min ${s % 60} s` : `${s} s`; };
const falaDicas = (n) => (n ? plural(n, 'dica', 'dicas') : 'Sem dica');
// Um folheto guarda os ids dos desenhos: mudar a lista não muda folheto antigo.
const desenhoDe = (id) => desenhos.find((d) => d.id === id);

/** Tamanho e nível juntos: "36 pares · Médio". */
const medida = (forma, nivel) => `${porId(forma).n / 2} pares · ${NIVEL[nivel]}`;

/** O desafio sai da data: tamanho, nível, formação e semente. Aqui é só uma amostra da regra. */
function desafio(data) {
  const s = mulberry32(Number(data.replaceAll('-', '')) * 31 + 1);
  const tamanho = s() < 0.5 ? 'curta' : 'media', nivel = ['facil', 'medio', 'dificil'][Math.floor(s() * 3)];
  return { tamanho, nivel, forma: FORMACOES[tamanho][Math.floor(s() * 4)], semente: Math.floor(s() * 1e9) };
}

export function novaPartida({ modo = 'livre', data = null, tamanho, nivel, forma, semente }) {
  const s = mulberry32(semente), f = porId(forma), { faces } = sortear(f, nivel, s);
  // Quais dos 36 desenhos entram nesta mesa também é sorteado.
  const mapa = embaralhar(desenhos.map((_, i) => i), s);
  return {
    modo, data, tamanho, nivel, f, s, faces: Int16Array.from(faces, (d) => mapa[d % mapa.length]), resta: new Uint8Array(f.n).fill(1),
    pilha: [], carimbos: [], bom: 0, fechou: -1, insistiu: false, sel: -1, dica: null, foco: -1, tempo: 0, dicas: 0, rearranjos: 0, acabou: false,
  };
}
const guardar = (p) => p.pilha.push({ faces: p.faces, resta: Uint8Array.from(p.resta), carimbos: p.carimbos, bom: p.bom, fechou: p.fechou });
function tirar(p, a, b) {
  guardar(p);
  p.resta[a] = p.resta[b] = 0;
  p.carimbos = [...p.carimbos, p.faces[a]];
}
function voltarPilha(p, n) {
  const v = p.pilha[p.pilha.length - n];
  p.pilha.length -= n;
  p.faces = v.faces; p.resta = v.resta; p.carimbos = v.carimbos; p.bom = v.bom; p.fechou = v.fechou;
  // Desfazer um Recomeçar devolve também o tempo, as dicas e os rearranjos.
  if (v.recomeco) Object.assign(p, v.recomeco);
}
const faltam = (p) => p.resta.reduce((a, b) => a + b, 0) / 2;

/**
 * A saída ainda existe? p.bom é o maior número de jogadas com saída conferida; p.fechou, o ponto de onde ela sumiu.
 * "Não sei" (o resolvedor estourou o limite) nunca vira aviso.
 */
function verificar(p) {
  const n = p.pilha.length;
  if (p.bom > n) p.bom = n;
  if (p.fechou > n - 1) p.fechou = -1;
  if (p.fechou >= 0) return;
  if (resolver(p.f, p.faces, p.resta).tem !== false) { p.bom = n; p.insistiu = false; return; }
  let k = p.bom;
  while (k + 1 < n && resolver(p.f, p.pilha[k + 1].faces, p.pilha[k + 1].resta).tem) k++;
  p.fechou = k;
}

/* ---------- Partidas prontas para as telas paradas ---------- */

const lembradas = new Map();
function cenaPartida(nome) {
  if (!lembradas.has(nome)) lembradas.set(nome, fazCena(nome));
  const p = lembradas.get(nome);
  return { ...p, resta: Uint8Array.from(p.resta), pilha: [...p.pilha], s: mulberry32(9) };
}
function fazCena(nome) {
  const joga = (p, n) => { const { ordem } = resolver(p.f, p.faces, p.resta); for (const [a, b] of ordem.slice(0, n)) tirar(p, a, b); verificar(p); return p; };
  if (nome === 'curta') return { ...joga(novaPartida({ tamanho: 'curta', nivel: 'medio', forma: 'curta-pipa', semente: 4 }), 0), tempo: 9000 };
  if (nome === 'sem-saida' || nome === 'travou') {
    // Joga ao acaso até a saída fechar (ou até travar), e fica com a primeira mesa boa de ver.
    // As sementes 18 e 94 são as primeiras que servem; começar nelas poupa a procura.
    for (let semente = nome === 'travou' ? 94 : 18; ; semente++) {
      const p = novaPartida({ tamanho: 'media', nivel: 'dificil', forma: nome === 'travou' ? 'media-sanfona' : 'media-portao', semente }), s = mulberry32(semente + 70);
      for (;;) {
        const ps = pares(p.f, p.resta, p.faces);
        if (!ps.length) break;
        tirar(p, ...ps[Math.floor(s() * ps.length)]);
        verificar(p);
        if (nome === 'sem-saida' && p.fechou >= 0) break;
      }
      const n = p.pilha.length - p.fechou, q = faltam(p);
      if (p.fechou >= 0 && (nome === 'travou' ? n === 6 && q >= 5 : q >= 20 && q <= 28 && pares(p.f, p.resta, p.faces).length > 1)) return { ...p, tempo: 151000 };
    }
  }
  if (nome === 'volte') {
    // A mesma mesa de "sem saída", duas jogadas depois.
    const p = cenaPartida('sem-saida');
    for (let k = 0; k < 2; k++) { const ps = pares(p.f, p.resta, p.faces); tirar(p, ...ps.find(([a, b]) => { const r = Uint8Array.from(p.resta); r[a] = r[b] = 0; return pares(p.f, r, p.faces).length; })); verificar(p); }
    return p;
  }
  const p = joga(novaPartida({ tamanho: 'media', nivel: 'medio', forma: 'media-ilha', semente: 12 }), 7);
  p.tempo = 96000;
  p.foco = -1;
  if (nome === 'escolhida') p.sel = pares(p.f, p.resta, p.faces)[0][0];
  if (nome === 'dica') { p.dica = resolver(p.f, p.faces, p.resta).ordem[0]; p.dicas = 1; }
  return p;
}
/** Leva a partida até sobrarem n pares, pelo caminho que limpa a mesa. */
function adiantar(p, n) {
  const r = resolver(p.f, p.faces, p.resta);
  if (!r.tem) return false;
  for (const [a, b] of r.ordem.slice(0, Math.max(0, r.ordem.length - n))) tirar(p, a, b);
  p.bom = p.pilha.length; p.sel = -1; p.dica = null;
  return true;
}
/** Folhetos de exemplo dos dias passados e do jogo livre. */
function folhetoDeExemplo(data, livre) {
  const d = livre ?? desafio(data), s = mulberry32(Number(data.replaceAll('-', '')) * 7 + (livre ? 3 : 0)), n = porId(d.forma).n / 2;
  const q = d.nivel === 'facil' ? n : d.nivel === 'medio' ? n - Math.floor(n / 4) : Math.ceil(n / 2);
  const mapa = embaralhar(desenhos.map((_, i) => i), s);
  const lista = embaralhar(Array.from({ length: n }, (_, i) => mapa[(i % q) % mapa.length]), s);
  return { data: livre ? null : data, em: data, titulo: livre ? 'Jogo livre' : porExtenso(data), tamanho: d.tamanho, nivel: d.nivel, carimbos: lista.map((i) => desenhos[i].id), rearranjos: livre?.rearranjos ?? 0, tempo: (d.tamanho === 'curta' ? 95000 : 170000) + Math.floor(s() * 120000), dicas: Math.floor(s() * 1.6) };
}
function exemplos() {
  const m = new Map();
  for (const [a, me, ds] of [[2026, 11, [26, 27, 29, 30]], [2026, 12, [1, 2, 4, 5, 6, 8, 10, 11, 12, 13, 15, 17, 18, 19, 21, 22]]]) for (const d of ds) m.set(chave(a, me, d), folhetoDeExemplo(chave(a, me, d)));
  return m;
}

const exemplosLivres = () => [['2026-12-22', 'media-quintal', 'dificil', 1], ['2026-12-21', 'curta-laco', 'medio', 0], ['2026-12-19', 'media-ilha', 'facil', 0], ['2026-12-16', 'curta-pipa', 'dificil', 0], ['2026-12-12', 'curta-janela', 'facil', 0]]
  .map(([em, forma, nivel, rearranjos]) => folhetoDeExemplo(em, { forma, nivel, rearranjos, tamanho: forma.split('-')[0] }));

/* ---------- Desenho das peças e dos ícones ---------- */

// Bloco em unidades de 64 x 80, com a espessura para baixo e para a direita.
const LX = 6.6, LY = 8.3;
const BLOCO = `<rect class="b-sombra" x="12.500" y="15.700" width="64" height="80" rx="9"/>
  <path class="b-baixo" d="M0 70V72Q0 76 2.400 77.600L${LX + 2.4} ${77.6 + LY}Q${LX + 4} ${80 + LY} ${LX + 8} ${80 + LY}H${LX + 56}Q${LX + 60} ${80 + LY} ${LX + 61.6} ${77.6 + LY}L62 70Z"/>
  <path class="b-lado" d="M54 0H56Q60 0 61.600 2.400L${LX + 61.6} ${LY + 2.4}Q${LX + 64} ${LY + 4} ${LX + 64} ${LY + 8}V${LY + 72}Q${LX + 64} ${LY + 76} ${LX + 61.6} ${LY + 77.6}L56 72Z"/>
  <rect class="b-face" x=".7" y=".7" width="62.600" height="78.600" rx="8"/>`;
const desenhoPeca = (d) => `<svg class="bloco" viewBox="0 0 64 80" aria-hidden="true">${BLOCO}<g class="gravura">${desenhos[d].svg}</g></svg>`;
const miolo = (d) => `<span class="corpo">${desenhoPeca(d)}<i class="veu"></i><i class="anel"></i></span>`;
/** Uma peça fora da mesa, só de enfeite. */
const pecaSolta = (id, estilo = '', cl = '') => `<span class="peca solta ${cl}" style="${estilo}" aria-hidden="true">${miolo(Math.max(0, desenhos.findIndex((d) => d.id === id)))}</span>`;

const RAIOS = `<svg viewBox="-50 -50 100 100" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<path transform="rotate(${i * 22.5})" d="M-3.400-31L0-${i % 2 ? 42 : 49}L3.400-31Z"/>`).join('')}</svg>`;
const ic = (d, extra = '') => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/>${extra}</svg>`;
const IC = {
  voltar: ic('M14.500 4.500L7 12L14.500 19.500'),
  avancar: ic('M9.500 4.500L17 12L9.500 19.500'),
  pausa: ic('M8 5V19M16 5V19'),
  desfazer: ic('M9 4.500L4 9.500L9 14.500M4.500 9.500H14A5.500 5.500 0 0 1 14 20.500H9'),
  dica: ic('M9.500 17.500C9.500 14.500 5.500 13.500 5.500 9A6.500 6.500 0 0 1 18.500 9C18.500 13.500 14.500 14.500 14.500 17.500ZM10 21H14'),
  folheto: ic('M5.500 3.500H18.500V20.500H5.500Z', '<path class="cheio" d="M12 7.500L13.400 10.600L16.500 12L13.400 13.400L12 16.500L10.600 13.400L7.500 12L10.600 10.600Z"/>'),
  barras: ic('M5 20V12M12 20V4M19 20V9'),
  ajuste: ic('M4 7H11M17 7H20M4 17H7M13 17H20', '<circle cx="14" cy="7" r="2.700"/><circle cx="10" cy="17" r="2.700"/>'),
  ajuda: ic('M8 8.500C8 3 16.500 3 16.500 8.500C16.500 12 12.200 11.800 12.200 15.500', '<circle class="cheio" cx="12.200" cy="20" r="1.700"/>'),
  repetir: ic('M19 12A7 7 0 1 1 16.500 6.600M17 2.500V7H12.500'),
  tempo: ic('M12 7.500V12L15 14', '<circle cx="12" cy="12" r="8.500"/>'),
  aviso: ic('M12 5V13.500', '<circle class="cheio" cx="12" cy="19" r="1.800"/>'),
};

/* ---------- Som: madeira feita na hora ---------- */

function criarSom(ligado) {
  let ctx = null, geral = null, ruido = null, fila = null;
  const pronto = () => ctx && ligado();
  /** Uma batida: um corpo grave que cai rápido e um estalo de ruído. */
  function golpe({ em = 0, nota = 200, dura = 0.1, forca = 0.5, estalo = 0.4, brilho = 1800, para = geral, onda = 'sine' }) {
    if (!pronto()) return;
    const t = ctx.currentTime + em, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = onda;
    o.frequency.setValueAtTime(nota * 1.5, t); o.frequency.exponentialRampToValueAtTime(nota, t + 0.018);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(forca, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    o.connect(g).connect(para); o.start(t); o.stop(t + dura + 0.02);
    if (!estalo) return;
    const r = ctx.createBufferSource(), fi = ctx.createBiquadFilter(), gr = ctx.createGain();
    r.buffer = ruido; fi.type = 'bandpass'; fi.frequency.value = brilho; fi.Q.value = 1.2;
    gr.gain.setValueAtTime(estalo, t); gr.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    r.connect(fi).connect(gr).connect(para); r.start(t, Math.random() * 0.1, 0.05);
  }
  return {
    acordar() {
      const AC = window.AudioContext ?? window.webkitAudioContext;
      if (!ctx && AC) {
        ctx = new AC();
        geral = ctx.createGain(); geral.gain.value = 0.5; geral.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
        ruido = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
        const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx?.state === 'suspended') ctx.resume();
    },
    escolher: () => golpe({ nota: 620, dura: 0.045, forca: 0.22, estalo: 0.22, brilho: 2600 }),
    // Um semitom acima a cada par: a mesa inteira vai subindo.
    par: (n) => { golpe({ em: 0.14, nota: 130 * 2 ** (n / 12), dura: 0.15, forca: 0.6, estalo: 0.6, brilho: 1500 }); golpe({ em: 0.14, nota: 78, dura: 0.1, forca: 0.55, estalo: 0 }); },
    presa: () => golpe({ nota: 120, dura: 0.06, forca: 0.3, estalo: 0.12, brilho: 500 }),
    semSaida: () => { golpe({ em: 0.3, nota: 147, dura: 0.3, forca: 0.26, estalo: 0, onda: 'triangle' }); golpe({ em: 0.5, nota: 110, dura: 0.42, forca: 0.26, estalo: 0, onda: 'triangle' }); },
    baralhar: () => { for (let i = 0; i < 14; i++) golpe({ em: i * 0.036 + Math.random() * 0.02, nota: 300 + Math.random() * 420, dura: 0.04, forca: 0.16, estalo: 0.3, brilho: 1400 + Math.random() * 1600 }); },
    /** Um toque por carimbo e, no último, a batida grande com um acorde. */
    folheto(tempos, final) {
      if (!pronto()) return;
      fila = ctx.createGain(); fila.connect(geral);
      tempos.forEach((t, i) => golpe({ em: t / 1000, nota: 170 + i * 6, dura: 0.06, forca: 0.32, estalo: 0.4, brilho: 1300 + i * 25, para: fila }));
      this.acorde(final / 1000, fila);
    },
    acorde(em = 0, para = geral) {
      golpe({ em, nota: 62, dura: 0.34, forca: 1, estalo: 0.9, brilho: 700, para });
      [196, 246.9, 293.7, 392].forEach((nota, i) => golpe({ em: em + 0.03 + i * 0.045, nota, dura: 1.1, forca: 0.2, estalo: 0.08, onda: 'triangle', para }));
    },
    calar() { if (fila) { fila.gain.setTargetAtTime(0, ctx.currentTime, 0.01); fila = null; } },
  };
}

/* ---------- O celular ---------- */

export function criarCelular({ w, h, tema = 'claro', parado = false, cheia = false, aoMudarTema }) {
  const cel = document.createElement('div');
  cel.className = 'cel';
  cel.innerHTML = `<section class="partida" aria-label="Partida">
      <header class="topo"><button class="so-icone" data-a="pausa" aria-label="Pausa">${IC.pausa}</button><p class="conta"></p><span class="tempo"></span><p class="faixa" hidden></p></header>
      <div class="mesa" role="group" aria-label="Mesa. As setas andam entre as peças livres e Enter escolhe."></div>
      <footer class="pe"><button class="bt" data-a="desfazer">${IC.desfazer}<span></span></button><button class="bt" data-a="dica">${IC.dica}<span>Dica</span></button></footer>
    </section><section class="tela" tabindex="-1"></section><div class="fundo-folha" hidden></div><section class="folha" role="dialog" aria-modal="true" tabindex="-1" hidden></section>
    <p class="deitado">Vire o celular em pé para jogar.</p><p class="so-leitor" role="status" aria-live="polite"></p>`;
  if (parado) cel.inert = true;
  const $ = (s) => cel.querySelector(s);
  const elPartida = $('.partida'), elMesa = $('.mesa'), elTela = $('.tela'), elFolha = $('.folha'), elFundo = $('.fundo-folha'), elPe = $('.pe'), elConta = $('.conta'), elFaixa = $('.faixa'), elTempo = $('.tempo'), elVoz = $('.so-leitor');
  const btDesfazer = $('[data-a=desfazer]'), btDica = $('[data-a=dica]');

  const config = { aparencia: tema, avisar: true, destacar: true, som: true, vibrar: true, tempo: false, calmo: false };
  let P = null, tela = 'abertura', folha = null, vindaDe = 'abertura', mes = HOJE.slice(0, 7), aberto = null, cartao = 0, rolagem = 0, comemorando = null;
  let livreOp = { tamanho: 'curta', nivel: 'facil' }, ultimaForma = '', notas = '';
  // Cabem duas partidas guardadas: 'livre' e 'dia'. A última jogada é a que o Continuar abre.
  const salvas = new Map(); let ultimaSalva = null, troca = null;
  const feitos = exemplos(), feitosLivres = exemplosLivres();
  const marcas = { curta: { facil: [9, 82000], medio: [7, 104000], dificil: [2, 171000] }, media: { facil: [5, 148000], medio: [6, 193000], dificil: [1, 0] } };
  const som = criarSom(() => config.som && !parado);
  const vibra = (v) => { if (config.vibrar && !parado) try { navigator.vibrate?.(v); } catch { /* sem vibração */ } };
  const prefere = matchMedia('(prefers-reduced-motion: reduce)');
  const calmo = () => parado || config.calmo || prefere.matches;
  const temaReal = () => (config.aparencia === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro') : config.aparencia);
  const falar = (t) => { elVoz.textContent = ''; setTimeout(() => { elVoz.textContent = t; }, 30); };

  function vestir() {
    const t = temaReal();
    cel.dataset.tema = t;
    for (const [k, v] of Object.entries(temas[t])) cel.style.setProperty(`--${k}`, v);
  }

  /* ----- A mesa ----- */
  let E = null, els = [], area = null, vista = [], relogioT = 0, contando = 0, tVerifica = 0;

  function medir(nw, nh) {
    w = nw; h = nh;
    cel.style.width = `${w}px`; cel.style.height = `${h}px`;
    cel.classList.toggle('virada', cheia && w > h && h < 500);
    cel.classList.toggle('baixo', h < 640);
    // A partida já desconta o entalhe do aparelho (safe-area); fora da página, vale a medida inteira.
    area = { w: Math.min(elPartida.clientWidth || w, 540) - 12, h: (elPartida.clientHeight || h) - 56 - 72 };
    elMesa.style.width = `${area.w}px`; elMesa.style.height = `${area.h}px`;
    if (P && els.length) posicionar();
  }
  function posicionar() {
    E = encaixar(P.f, area);
    elMesa.style.setProperty('--w', `${E.w}px`); elMesa.style.setProperty('--h', `${E.h}px`);
    els.forEach((el, i) => { el.style.left = `${E.caixas[i].x}px`; el.style.top = `${E.caixas[i].y}px`; });
  }
  /** Só ao abrir uma partida. Depois disso, cada jogada mexe apenas nas peças que mudaram. */
  function armarMesa() {
    const { f } = P;
    naOnda.clear(); ondaAns.clear();
    els = f.pos.map(() => { const b = document.createElement('button'); b.className = 'peca'; b.type = 'button'; b.tabIndex = -1; return b; });
    vista = f.pos.map(() => ({}));
    const ordem = [...f.pos.keys()].sort((a, b) => f.pos[a].z - f.pos[b].z || f.pos[a].y - f.pos[b].y || f.pos[a].x - f.pos[b].x);
    ordem.forEach((i, k) => { els[i].dataset.i = i; els[i].style.zIndex = k + 1; });
    posicionar();
    atualizar();
    elMesa.replaceChildren(...ordem.map((i) => els[i]));
  }
  /** Compara com o que está na tela e só toca na peça que ficou diferente. */
  function atualizar() {
    const { f, resta } = P;
    if (P.foco < 0 || !livre(f, resta, P.foco)) P.foco = livrePerto(P.foco);
    for (let i = 0; i < f.n; i++) pintarPeca(i);
    const n = P.pilha.length;
    if (btDesfazer.disabled !== !n) { const tinhaFoco = document.activeElement === btDesfazer; btDesfazer.disabled = !n; if (tinhaFoco && !n) focarMesa(); }
    pintarAviso();
  }
  function pintarPeca(i) {
    const { f, resta } = P, v = vista[i], el = els[i], tem = !!resta[i];
    if (v.tem !== tem) {
      if (tem) { el.getAnimations({ subtree: true }).forEach((a) => a.cancel()); el.classList.remove('sai'); el.hidden = false; el.style.removeProperty('--z'); } else if (!el.classList.contains('sai')) el.hidden = true;
      v.tem = tem;
    }
    if (!tem) return;
    // Na onda do Rearranjar, o desenho antigo fica até a peça virar.
    const face = naOnda.has(i) ? v.face : P.faces[i], presa = !livre(f, resta, i), sel = P.sel === i, dica = !!P.dica?.includes(i), foco = P.foco === i;
    if (v.face !== face) el.innerHTML = miolo(face);
    if (v.presa !== presa) el.classList.toggle('presa', presa);
    if (v.sel !== sel) { el.classList.toggle('sel', sel); el.setAttribute('aria-pressed', sel); }
    if (v.dica !== dica) el.classList.toggle('dica', dica);
    if (v.foco !== foco) el.tabIndex = foco ? 0 : -1;
    if (v.face !== face || v.presa !== presa) el.setAttribute('aria-label', nomeDa(i, face, presa));
    Object.assign(v, { face, presa, sel, dica, foco });
  }
  /** A peça livre mais perto do lugar i. É para onde o foco vai quando a peça dele sai. */
  function livrePerto(i) {
    const l = livres(P.f, P.resta);
    if (i < 0) return l[0] ?? -1;
    const de = E.caixas[i], longe = (j) => Math.hypot(E.caixas[j].x - de.x, E.caixas[j].y - de.y);
    return l.reduce((m, j) => (m < 0 || longe(j) < longe(m) ? j : m), -1);
  }
  // Peça que fica a meio caminho não está em nenhuma das duas colunas: diz as duas.
  const lugar = (v, um, varios) => (v % 2 ? `entre as ${varios} ${(v + 1) / 2} e ${(v + 3) / 2}` : `${um} ${v / 2 + 1}`);
  const nomeDa = (i, face, presa) => { const p = P.f.pos[i]; return `${desenhos[face].nome}, ${presa ? 'presa' : 'livre'}, ${lugar(p.y, 'linha', 'linhas')}, ${lugar(p.x, 'coluna', 'colunas')}, camada ${p.z + 1}`; };

  let textoFaixa = null, textoConta = '';
  function pintarAviso() {
    const n = P.pilha.length - P.fechou, fechada = P.fechou >= 0 && (config.avisar || P.insistiu) && folha !== 'travou' && faltam(P) > 0;
    const t = !fechada ? '' : `Assim não dá para terminar. ${n === 1 ? 'Desfaça.' : `Volte ${n}.`}`;
    if (t !== textoFaixa) {
      // Quando o aviso aparece, o Desfazer dá um pulo só, para o olho ir até ele.
      if (t && !textoFaixa && textoFaixa !== null && !folha) chamarDesfazer();
      textoFaixa = t;
      elFaixa.hidden = !t; elFaixa.innerHTML = t ? `${IC.aviso}<span>${t.replace('. ', '. <br>')}</span>` : '';
      btDesfazer.classList.toggle('destaque', !!t);
      btDesfazer.lastElementChild.textContent = t && n > 1 ? `Voltar ${n} jogadas` : 'Desfazer';
      if (t) falar(t);
    }
    const recado = !P.dica && P.pilha.at(-1)?.recomeco;
    const c = P.dica ? `<b>Par de ${desenhos[P.faces[P.dica[0]]].nome}</b>` : recado ? 'Desfazer traz a partida de volta.' : `<b>${faltam(P)}</b> ${faltam(P) === 1 ? 'par' : 'pares'}`;
    if (c !== textoConta) { textoConta = c; elConta.innerHTML = c; elConta.classList.toggle('fala', !!P.dica); elConta.classList.toggle('recado', !!recado); }
  }
  const chamarDesfazer = () => { if (!calmo()) btDesfazer.animate([{ transform: 'none' }, { transform: 'scale(1.09)', offset: 0.35 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); };

  /** Confere a saída logo depois de a peça começar a andar, para a conta não atrasar o dedo. */
  function conferirDepois() {
    clearTimeout(tVerifica);
    const p = P;
    tVerifica = setTimeout(() => {
      if (P !== p) return;
      const antes = p.fechou;
      verificar(p);
      pintarAviso();
      if (antes < 0 && p.fechou >= 0 && config.avisar) som.semSaida();
    }, 24);
  }
  /** A folha de Travou é do estado, não da jogada: sempre que a partida está na tela sem par livre, ela aparece. */
  function conferirMesa() {
    if (!P || P.acabou || tela !== 'partida' || folha || !faltam(P) || pares(P.f, P.resta, P.faces).length) return false;
    verificar(P); abrirFolha('travou');
    return true;
  }

  function animarPar(a, b) {
    const A = E.caixas[a], B = E.caixas[b], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    [[a, A, 1], [b, B, 0]].forEach(([i, c, cima]) => {
      const el = els[i], corpo = el.firstElementChild;
      el.classList.add('sai'); el.classList.remove('sel', 'dica'); Object.assign(vista[i], { sel: false, dica: false });
      el.style.setProperty('--z', 900 + cima); el.tabIndex = -1;
      const dx = mx - c.x, dy = my - c.y, em = `translate(${dx}px,${dy}px)`;
      const an = calmo() ? corpo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' })
        : corpo.animate([
          { transform: 'translate(-2px,-6px) scale(1.05)', easing: 'cubic-bezier(.5,.05,.75,.5)' },
          { transform: `${em} scale(1.24)`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(.6,0,1,1)' },
          { transform: `${em} scale(.9)`, opacity: 1, offset: 0.5, easing: 'cubic-bezier(.2,.8,.4,1)' },
          { transform: `${em} scale(1)`, opacity: cima ? 1 : 0, offset: 0.68 },
          { transform: `${em} scale(1)`, opacity: 0 }], { duration: 320, fill: 'forwards' });
      an.onfinish = () => { an.cancel(); if (!P?.resta[i] || !els.includes(el)) { el.hidden = true; } el.classList.remove('sai'); if (!elMesa.querySelector('.sai')) conferirMesa(); };
    });
    if (calmo()) return;
    // O golpe: raios de entalhe saindo de trás das peças.
    const r = document.createElement('i');
    r.className = 'golpe'; r.innerHTML = RAIOS;
    r.style.left = `${mx + E.w / 2}px`; r.style.top = `${my + E.h / 2}px`;
    elMesa.append(r);
    r.animate([{ transform: 'scale(.6)', opacity: 0, offset: 0 }, { transform: 'scale(.6)', opacity: 0, offset: 0.45 }, { transform: 'scale(.86)', opacity: 1, offset: 0.52, easing: 'cubic-bezier(.1,.7,.3,1)' }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 320, fill: 'forwards' }).onfinish = () => r.remove();
  }

  function jogar(i) {
    if (P.acabou) return;
    // A dica fica enquanto a pessoa toca nas duas peças dela.
    if (P.dica && !P.dica.includes(i)) P.dica = null;
    if (P.sel >= 0 && P.sel !== i && P.faces[P.sel] === P.faces[i]) {
      const a = P.sel, b = i, nome = desenhos[P.faces[a]].nome;
      tirar(P, a, b);
      P.sel = -1; P.dica = null;
      animarPar(a, b);
      const tinhaFoco = els[a].contains(document.activeElement) || els[b].contains(document.activeElement);
      atualizar();
      if (tinhaFoco && P.foco >= 0) focarPeca(P.foco);
      som.par(P.carimbos.length - 1); vibra(12);
      falar(`Par de ${nome}. ${faltam(P) ? `${plural(faltam(P), 'par', 'pares')}.` : 'Mesa limpa.'}`);
      if (!faltam(P)) return terminar();
      return conferirDepois();
    }
    P.sel = P.sel === i ? -1 : i;
    if (P.sel >= 0) { P.foco = i; som.escolher(); }
    atualizar();
  }
  function tocarPresa(i) {
    const { f, resta } = P;
    som.presa();
    falar(`${desenhos[P.faces[i]].nome} está presa.`);
    if (!calmo()) els[i].firstElementChild.animate([0, -2.5, 2.5, -1.5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 200);
    const cima = f.acima[i].filter((j) => resta[j]);
    for (const j of cima.length ? cima : [...f.esq[i], ...f.dir[i]].filter((k) => resta[k])) els[j].querySelector('.anel').animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], 520);
  }
  function toque(x, y) {
    if (!P || P.acabou || folha || tela !== 'partida' || pularOnda()) return;
    const i = P.sel >= 0 ? escolherPar(P.f, E, P.resta, P.faces, P.sel, x, y, 14) : escolher(P.f, E, P.resta, x, y, 14);
    if (i >= 0) return jogar(i);
    const s = sob(P.f, E, P.resta, x, y);
    if (s >= 0) return tocarPresa(s);
    if (P.sel >= 0) { P.sel = -1; atualizar(); }
  }

  function desfazer() {
    if (!P.pilha.length) return;
    pularOnda();
    verificar(P);
    const n = textoFaixa && P.fechou >= 0 ? P.pilha.length - P.fechou : 1;
    voltarJogadas(n);
  }
  function voltarJogadas(n) {
    const antes = Uint8Array.from(P.resta);
    voltarPilha(P, n);
    P.sel = -1; P.dica = null; P.insistiu = false;
    verificar(P);
    atualizar();
    if (!calmo()) for (let i = 0; i < P.f.n; i++) if (P.resta[i] && !antes[i]) els[i].firstElementChild.animate([{ opacity: 0, transform: 'scale(1.16)' }, { opacity: 1, transform: 'none' }], { duration: 150, easing: 'ease-out' });
    som.escolher();
    falar(`${n === 1 ? 'Jogada desfeita' : `${n} jogadas desfeitas`}. ${plural(faltam(P), 'par', 'pares')}.`);
    pintarTempo();
    conferirMesa(); // desfazer um rearranjo volta para a mesa travada
  }
  function pedirDica() {
    pularOnda();
    // Com a dica ainda na tela, só mostra de novo: não conta outra.
    if (P.dica) return balancarDica();
    verificar(P);
    const r = P.fechou < 0 ? resolver(P.f, P.faces, P.resta) : null;
    if (!r?.tem) {
      if (P.fechou < 0) return;
      P.insistiu = true;
      pintarAviso();
      chamarDesfazer();
      return;
    }
    // Se a peça escolhida tem um par bom, a dica fica com ela.
    P.dica = r.ordem.find(([a, b]) => (a === P.sel || b === P.sel) && livre(P.f, P.resta, a) && livre(P.f, P.resta, b)) ?? r.ordem[0];
    P.sel = -1; P.dicas++;
    atualizar();
    balancarDica();
  }
  function balancarDica() {
    falar(`Par de ${desenhos[P.faces[P.dica[0]]].nome}`);
    if (!calmo()) for (const i of P.dica) els[i].firstElementChild.animate([0, -7, 6, -3, 0].map((g) => ({ transform: `translate(-2px,-6px) rotate(${g}deg)` })), { duration: 480, easing: 'ease-in-out' });
  }
  function recomecar() {
    pularOnda();
    // Mesa ainda intacta não tem o que trazer de volta; recomeçar duas vezes guarda só a partida de verdade.
    if (P.pilha.length && !P.pilha.at(-1).recomeco) { guardar(P); P.pilha.at(-1).recomeco = { tempo: P.tempo, dicas: P.dicas, rearranjos: P.rearranjos }; }
    P.tempo = P.dicas = P.rearranjos = 0;
    P.resta = new Uint8Array(P.f.n).fill(1); P.carimbos = [];
    // Volta às peças de antes de qualquer rearranjo.
    if (P.pilha.length) P.faces = P.pilha[0].faces;
    P.sel = -1; P.dica = null; P.fechou = -1; P.bom = P.pilha.length; P.insistiu = false;
    fecharFolha(); atualizar();
    falar(P.pilha.length ? 'Mesa recomeçada. Desfazer traz a partida de volta.' : 'Mesa recomeçada.');
  }

  // As peças que ainda vão virar no Rearranjar, e as animações da onda.
  const naOnda = new Set(), ondaAns = new Set();
  function fazerRearranjo() {
    guardar(P);
    const v = rearranjar(P.f, P.faces, P.resta, P.s);
    P.faces = v.faces; P.resta = Uint8Array.from(v.resta); P.rearranjos++; P.sel = -1; P.dica = null; P.fechou = -1; P.bom = P.pilha.length; P.insistiu = false;
    fecharFolha();
    som.baralhar();
    falar('Peças rearranjadas. Agora dá para terminar.');
    if (calmo()) return atualizar();
    // Uma onda só: cada peça afina, troca o desenho no próprio meio e abre em seguida. Só uma faixa da mesa vira por vez.
    els.forEach((el, i) => { if (P.resta[i] && vista[i].tem) naOnda.add(i); });
    const vez = (i) => P.f.pos[i].x * 38 + P.f.pos[i].y * 6, zero = Math.min(...[...naOnda].map(vez));
    const anda = (i, quadros, op, fim) => { const a = els[i].firstElementChild.animate(quadros, op); ondaAns.add(a); a.onfinish = () => { ondaAns.delete(a); fim?.(a); }; };
    atualizar();
    for (const i of [...naOnda]) anda(i, [{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: 65, delay: vez(i) - zero, fill: 'forwards', easing: 'ease-in' }, (a) => {
      naOnda.delete(i); pintarPeca(i); a.cancel();
      anda(i, [{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 90, easing: 'ease-out' });
    });
  }
  /** Um toque no meio da onda só a termina: ninguém escolhe uma peça sem ter visto o desenho. */
  function pularOnda() {
    if (!ondaAns.size) return false;
    ondaAns.forEach((a) => a.cancel()); ondaAns.clear(); naOnda.clear();
    atualizar();
    return true;
  }

  /* ----- Tempo ----- */
  function correr(sim) {
    clearInterval(relogioT);
    if (P && contando) { P.tempo += performance.now() - contando; contando = 0; }
    pintarTempo();
    if (!sim || parado) return;
    contando = performance.now();
    relogioT = setInterval(() => { const a = performance.now(); P.tempo += a - contando; contando = a; pintarTempo(); }, 1000);
  }
  // O tempo para quando o app sai da tela.
  if (!parado) document.addEventListener('visibilitychange', () => correr(!document.hidden && tela === 'partida' && !folha && !!P && !P.acabou));
  function pintarTempo() { const t = P && config.tempo ? relogio(P.tempo) : ''; if (elTempo.textContent !== t) elTempo.textContent = t; }

  /* ----- Entrar e sair da partida ----- */
  function abrirPartida(p) {
    P = p; textoFaixa = null; textoConta = '';
    if (salvas.get(vagaDa(p)) === p) ultimaSalva = vagaDa(p);
    elMesa.classList.toggle('sem-veu', !config.destacar);
    armarMesa();
    ir('partida');
  }
  function comecar(op) {
    // A tela troca primeiro: achar a mesa do nível pode levar uns décimos de segundo.
    correr(false);
    elMesa.replaceChildren(); els = []; P = null; elConta.textContent = ''; elFaixa.hidden = true;
    mostrarTela('partida');
    setTimeout(() => { abrirPartida(novaPartida(op)); guardarSalva(); if (!calmo()) elMesa.animate([{ opacity: 0 }, { opacity: 1 }], 180); }, 20);
  }
  function comecarLivre() {
    let forma; do forma = FORMACOES[livreOp.tamanho][Math.floor(Math.random() * 4)]; while (forma === ultimaForma);
    ultimaForma = forma;
    comecar({ ...livreOp, forma, semente: Math.floor(Math.random() * 1e9) });
  }
  /** Já há uma partida guardada nessa vaga? Pergunta antes de trocar. */
  function semPerder(vaga, comeca) {
    if (!salvas.get(vaga)?.pilha.length) return comeca(); // sem nenhuma jogada não há o que perder
    troca = { vaga, comeca };
    abrirFolha('trocar');
  }
  function abrirDia(data) {
    if (salvas.get('dia')?.data === data) return abrirPartida(salvas.get('dia'));
    semPerder('dia', () => comecar({ modo: 'dia', data, ...desafio(data) }));
  }
  const vagaDa = (p) => p.modo;
  function guardarSalva() { if (P.acabou || !faltam(P)) return; salvas.set(vagaDa(P), P); ultimaSalva = vagaDa(P); }
  const rotuloDa = (p) => (p.modo === 'dia' ? (p.data === HOJE ? 'Desafio do dia' : porExtenso(p.data)) : 'Jogo livre');

  function terminar() {
    correr(false);
    // Daqui até o folheto nada mais responde, e a partida deixa de estar guardada.
    const p = P, k = vagaDa(p);
    p.acabou = true; acertarFundo();
    salvas.delete(k); if (ultimaSalva === k) ultimaSalva = [...salvas.keys()].at(-1) ?? null;
    const m = marcas[p.tamanho][p.nivel];
    m[0]++; if (!p.dicas && !p.rearranjos && (!m[1] || p.tempo < m[1])) m[1] = p.tempo;
    aberto = { data: p.data, em: HOJE, titulo: p.modo === 'dia' ? porExtenso(p.data) : 'Jogo livre', tamanho: p.tamanho, nivel: p.nivel, carimbos: p.carimbos.map((d) => desenhos[d].id), tempo: p.tempo, dicas: p.dicas, rearranjos: p.rearranjos };
    if (p.modo === 'dia') feitos.set(p.data, aberto); else { feitosLivres.unshift(aberto); feitosLivres.length = Math.min(12, feitosLivres.length); }
    setTimeout(() => { if (P === p) { ir('folheto'); comemorar(); } }, calmo() ? 170 : 330);
  }

  /** O papel desce, os carimbos caem na ordem do jogo, acelerando, e o último bate grande. Um toque pula. */
  function comemorar() {
    vibra([20, 60, 40]);
    const papel = elTela.querySelector('.folheto'), resto = elTela.querySelectorAll('.depois');
    if (calmo()) { if (!parado) som.acorde(); return; }
    const cs = [...papel.querySelectorAll('.carimbo')], n = cs.length - 1, CAI = 130, INI = 430, DUR = 1270, FINAL = 2060;
    const bate = cs.slice(0, n).map((_, k) => { const u = n > 1 ? k / (n - 1) : 1; return INI + DUR * (0.3 * u + 0.7 * (1 - (1 - u) ** 2)); });
    const ans = [papel.animate([{ transform: 'translateY(-118%) rotate(-3deg)', easing: 'cubic-bezier(.2,.75,.3,1)' }, { transform: 'translateY(6px) rotate(.5deg)', offset: 0.8, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 420, fill: 'backwards' })];
    cs.forEach((c, k) => {
      const fim = k < n ? bate[k] : FINAL, dur = k < n ? CAI : 210, de = k < n ? 2 : 1.75;
      ans.push(c.animate([{ transform: `translateY(-10px) scale(${de})`, opacity: 0, easing: 'cubic-bezier(.55,0,.9,.5)' }, { transform: `translateY(-3px) scale(${1 + (de - 1) * 0.55})`, opacity: 1, offset: 0.45, easing: 'cubic-bezier(.6,.1,1,1)' }, { transform: 'scale(.93)', opacity: 1, offset: 0.8, easing: 'ease-out' }, { transform: 'none', opacity: 1 }], { duration: dur / 0.8, delay: fim - dur, fill: 'backwards' }));
    });
    // O tremor do papel e os raios, no instante da última batida.
    ans.push(papel.animate([{ transform: 'none' }, { transform: 'translateY(4px) rotate(.7deg) scale(.985)', offset: 0.18 }, { transform: 'translateY(-2px) rotate(-.55deg)', offset: 0.42 }, { transform: 'translateY(1px) rotate(.3deg)', offset: 0.68 }, { transform: 'none' }], { duration: 300, delay: FINAL }));
    const r = document.createElement('i'); r.className = 'golpe grande'; r.innerHTML = RAIOS; papel.insertBefore(r, cs[n]);
    ans.push(r.animate([{ transform: 'scale(.75)', opacity: 0.9, easing: 'cubic-bezier(.1,.7,.3,1)' }, { transform: 'scale(1.3)', opacity: 0 }], { duration: 340, delay: FINAL }));
    resto.forEach((el) => ans.push(el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: 2280, fill: 'backwards', easing: 'ease-out' })));
    som.folheto(bate, FINAL);
    comemorando = { pular() { comemorando = null; som.calar(); som.acorde(); ans.forEach((a) => a.finish()); r.remove(); } };
    const este = comemorando;
    Promise.all(ans.map((a) => a.finished)).then(() => { r.remove(); if (comemorando === este) comemorando = null; }).catch(() => {});
  }

  /* ----- As telas ----- */
  const barra = (titulo, extra = '') => `<header class="barra"><button class="so-icone" data-a="voltar" aria-label="Voltar">${IC.voltar}</button><h1>${titulo}</h1>${extra}</header>`;
  const grande = (a, titulo, sub, principal, extra = '') => `<button class="bt largo ${principal ? 'principal' : ''}" data-a="${a}"><span><b>${titulo}</b>${sub ? `<small>${sub}</small>` : ''}</span>${extra}</button>`;
  const resumo = (r) => `<p class="resumo"><span>${IC.tempo}${duracao(r.tempo)}</span><span>${IC.dica}${falaDicas(r.dicas)}</span>${r.rearranjos ? `<span>${IC.repetir}${plural(r.rearranjos, 'rearranjo', 'rearranjos')}</span>` : ''}</p>`;
  const papelDe = (r) => folhetoHTML({ desenhos: r.carimbos.map((id) => desenhoDe(id).svg), nivel: r.nivel, titulo: r.titulo, tema: temaReal(), rotulo: `Folheto de ${r.titulo === 'Jogo livre' ? 'jogo livre' : r.titulo}, nível ${NIVEL[r.nivel]}. No meio: ${desenhoDe(r.carimbos.at(-1)).nome}.` });

  const pilhaDaCapa = () => {
    // Uma formação pequena, com as peças do próprio jogo.
    const pos = [['folha', 0, 0, 0], ['peixe', 2, 0, 0], ['flor', 4, 0, 0], ['cobra', 6, 0, 0], ['viola', 0, 2, 0], ['caju', 2, 2, 0], ['jangada', 4, 2, 0], ['coruja', 6, 2, 0], ['sol', 1, 1, 1], ['mandacaru', 5, 1, 1], ['galo', 3, 1, 1]];
    return `<div class="capa" aria-hidden="true">${pos.map(([id, x, y, z]) => pecaSolta(id, `left:calc(var(--w)*${(x / 2 - z * 0.115 + 0.1).toFixed(3)});top:calc(var(--h)*${(y / 2 - z * 0.115 + 0.12).toFixed(3)})`)).join('')}</div>`;
  };
  const miniForma = (id) => {
    const f = porId(id), k = 0.8;
    return `<svg class="planta" viewBox="-1 -1 ${f.largura + 2} ${f.altura * 1.25 + 2}" aria-hidden="true">${[...f.pos].sort((a, b) => a.z - b.z).map((p) => `<rect x="${p.x - p.z * 0.25 + 0.1}" y="${(p.y - p.z * 0.25) * 1.25 + 0.1}" width="1.800" height="2.300" rx=".3" class="z${p.z}" stroke-width="${k * 0.22}"/>`).join('')}</svg>`;
  };
  const dizerNivel = { facil: 'Qualquer par serve. Nunca trava.', medio: 'Um par errado pode travar a mesa.', dificil: 'Trava fácil. Olhe antes de tirar.' };

  const TELAS = {
    abertura() {
      const c = ultimaSalva && salvas.get(ultimaSalva), d = desafio(HOJE), feito = feitos.has(HOJE), meio = salvas.get('dia')?.data === HOJE ? salvas.get('dia') : null;
      return `<div class="abertura"><button class="so-icone sair" data-a="catalogo" aria-label="Voltar aos jogos">${IC.voltar}</button>
        <h1 class="nome">Mahjong</h1>${pilhaDaCapa()}
        ${notas ? `<p class="nota">${notas}</p>` : ''}
        <div class="acoes">
        ${c ? grande('continuar', 'Continuar', `${rotuloDa(c)} · ${plural(faltam(c), 'par', 'pares')}`, true) : ''}
        ${c && c === meio ? '' : grande('dia', 'Desafio do dia', feito ? 'Feito. Ver o folheto' : meio ? `${porExtenso(HOJE)} · ${plural(faltam(meio), 'par', 'pares')}` : `${porExtenso(HOJE)} · ${medida(d.forma, d.nivel)}`, !c && !feito)}
        ${grande('livre', 'Jogo livre', '', !c && feito)}</div>
        <nav class="rodape">${[['folhetos', IC.folheto, 'Meus folhetos'], ['estatisticas', IC.barras, 'Estatísticas'], ['config', IC.ajuste, 'Config'], ['como-jogar', IC.ajuda, 'Como jogar']].map(([a, i, t]) => `<button data-a="${a}">${i}<span>${t}</span></button>`).join('')}</nav></div>`;
    },
    livre: () => `${barra('Jogo livre')}<div class="corpo-tela livre">
      <h2 id="l-tam">Tamanho</h2><div class="tamanhos" role="group" aria-labelledby="l-tam">${['curta', 'media'].map((t) => `<button data-a="tamanho" data-v="${t}" aria-pressed="${livreOp.tamanho === t}">${miniForma(t === 'curta' ? 'curta-pipa' : 'media-ilha')}<b>${TAMANHO[t]}</b><small>${t === 'curta' ? 'uns 24 pares' : 'uns 36 pares'}</small></button>`).join('')}</div>
      <h2 id="l-niv">Nível</h2><div class="niveis" role="group" aria-labelledby="l-niv">${['facil', 'medio', 'dificil'].map((n) => `<button data-a="nivel" data-v="${n}" aria-pressed="${livreOp.nivel === n}" style="--papel:${PAPEL[n][temaReal()]}"><b>${NIVEL[n]}</b></button>`).join('')}</div>
      <p class="explica">${dizerNivel[livreOp.nivel]}</p>
      <button class="bt principal largo jogar" data-a="jogar"><span><b>Jogar</b></span></button></div>`,
    preparando: () => `<div class="preparando" role="status"><p>Arrumando a mesa…</p><button class="bt" data-a="voltar">Cancelar</button></div>`,
    folheto: () => `<header class="barra"><button class="so-icone" data-a="voltar" aria-label="Voltar">${IC.voltar}</button><h1 class="so-leitor">Folheto pronto</h1></header><div class="pronto"><div class="lugar-papel">${papelDe(aberto)}</div><div class="depois">${resumo(aberto)}</div><div class="dupla depois">${aberto.data ? '<button class="bt principal" data-a="folhetos">Meus folhetos</button><button class="bt" data-a="livre">Jogo livre</button>' : '<button class="bt principal" data-a="outra">Outra mesa</button><button class="bt" data-a="folhetos">Meus folhetos</button>'}</div></div>`,
    folhetos() {
      const [a, m] = mes.split('-').map(Number), dias = new Date(a, m, 0).getDate(), vao = new Date(a, m - 1, 1).getDay();
      let celas = '', q = 0;
      for (let d = 1; d <= dias; d++) {
        const k = chave(a, m, d), r = feitos.get(k), dentro = k >= LANCAMENTO && k <= HOJE, col = d === 1 ? ` style="grid-column:${vao + 1}"` : '';
        if (r) q++;
        celas += r ? `<button${col} class="dia ${k === HOJE ? 'hoje' : ''}" data-a="abrir" data-v="${k}" aria-label="${porExtenso(k)}, ${NIVEL[r.nivel]}. Ver o folheto">${miniatura({ desenho: desenhoDe(r.carimbos.at(-1)).svg, nivel: r.nivel, tema: temaReal(), dia: d })}</button>`
          : dentro ? `<button${col} class="dia vazio ${k === HOJE ? 'hoje' : ''}" data-a="jogar-dia" data-v="${k}" aria-label="${porExtenso(k)}. Jogar"><b>${d}</b></button>`
            : `<span${col} class="dia fora"><b>${d}</b></span>`;
      }
      const temAntes = mes > LANCAMENTO.slice(0, 7), temDepois = mes < HOJE.slice(0, 7);
      return `${barra('Meus folhetos')}<div class="corpo-tela mes"><div class="troca-mes"><button class="so-icone" data-a="mes" data-v="-1" aria-label="Mês anterior" ${temAntes ? '' : 'disabled'}>${IC.voltar}</button><h2>${MESES[m - 1]} de ${a}</h2><button class="so-icone" data-a="mes" data-v="1" aria-label="Mês seguinte" ${temDepois ? '' : 'disabled'}>${IC.avancar}</button></div>
        <div class="semana" aria-hidden="true">${[...'DSTQQSS'].map((s) => `<span>${s}</span>`).join('')}</div><div class="grade">${celas}</div><p class="explica">${q ? plural(q, 'folheto', 'folhetos') : 'Nenhum folheto'} neste mês. Os dias tracejados ainda podem ser jogados.</p>
        ${feitosLivres.length ? `<section class="livres"><h2>Jogo livre</h2><div>${feitosLivres.map((r, i) => `<button class="dia" data-a="abrir-livre" data-v="${i}" aria-label="Jogo livre, ${porExtenso(r.em)}, ${NIVEL[r.nivel]}. Ver o folheto">${miniatura({ desenho: desenhoDe(r.carimbos.at(-1)).svg, nivel: r.nivel, tema: temaReal(), dia: r.em.slice(5).split('-').reverse().join('/') })}</button>`).join('')}</div></section>` : ''}</div>`;
    },
    'folheto-grande': () => `${barra(aberto.titulo)}<div class="pronto"><div class="lugar-papel">${papelDe(aberto)}</div>${resumo(aberto)}</div>`,
    config: () => `${barra('Config')}<div class="corpo-tela config"><h2 id="c-ap">Aparência</h2><div class="trio" role="group" aria-labelledby="c-ap">${[['auto', 'Automática'], ['claro', 'Clara'], ['escuro', 'Escura']].map(([v, t]) => `<button data-a="aparencia" data-v="${v}" aria-pressed="${config.aparencia === v}">${t}</button>`).join('')}</div>
      <div class="chaves">${[['avisar', 'Avisar quando não der para terminar'], ['destacar', 'Destacar as peças livres'], ['som', 'Som'], ['vibrar', 'Vibração'], ['tempo', 'Mostrar o tempo'], ['calmo', 'Menos movimento']].map(([k, t]) => `<button role="switch" aria-checked="${config[k]}" data-a="chave" data-v="${k}"><span>${t}</span><i></i></button>`).join('')}</div>
      ${cheia ? '<h2>Só neste protótipo</h2><div class="dupla"><button class="bt" data-a="ver-final">Ver o final</button><button class="bt" data-a="ver-sem-saida">Mesa sem saída</button></div>' : ''}</div>`,
    estatisticas: () => `${barra('Estatísticas')}<div class="corpo-tela conta-feita">${['curta', 'media'].map((t) => {
      const total = Object.values(marcas[t]).reduce((s, [n]) => s + n, 0);
      return `<section><header><h2>${TAMANHO[t]}</h2><p><b>${total}</b> ${total === 1 ? 'mesa limpa' : 'mesas limpas'}</p></header><div class="tempos">${['facil', 'medio', 'dificil'].map((n) => `<div style="--papel:${PAPEL[n][temaReal()]}"><small>${NIVEL[n]}</small><b>${marcas[t][n][1] ? relogio(marcas[t][n][1]) : '–'}</b><small>${marcas[t][n][0] === 1 ? '1 mesa' : `${marcas[t][n][0]} mesas`}</small></div>`).join('')}</div></section>`;
    }).join('')}<p class="explica">O melhor tempo vale sem dica e sem rearranjar.</p></div>`,
    'como-jogar'() {
      const [t, x, fig] = [
        ['Ache o par.', 'Toque em duas peças iguais e elas saem da mesa.', `<div class="fig f1"><i class="golpe parada">${RAIOS}</i>${pecaSolta('galo', '', 'sel')}${pecaSolta('galo', '', 'sel')}</div>`],
        ['Só as livres.', 'Uma peça está livre quando não tem nada em cima e um dos lados, esquerdo ou direito, está vazio.', `<div class="fig f2">${[['peixe', 0, 0, ''], ['caju', 1, 0, 'presa'], ['lua', 2, 0, 'presa'], ['viola', 3, 0, ''], ['sol', 1.5, 1, '']].map(([id, c, z, cl]) => pecaSolta(id, `left:calc(var(--w)*${c - z * 0.115});top:calc(var(--h)*${z ? -0.5 : 0})`, cl)).join('')}<p><span>livre</span><span>presa</span><span>presa</span><span>livre</span></p></div>`],
        ['Limpe a mesa', 'e ganhe o folheto da partida. Sempre dá para terminar. Se uma jogada estragar isso, o jogo avisa, e é só desfazer.', `<div class="fig f3">${papelDe(folhetoDeExemplo('2026-12-20'))}</div>`],
      ][cartao];
      return `<div class="como"><button class="pular" data-a="voltar">Pular</button>${fig}<div class="texto"><h1>${t}</h1><p>${x}</p></div><p class="pontos" role="img" aria-label="Cartão ${cartao + 1} de 3">${[0, 1, 2].map((k) => `<i class="${k === cartao ? 'aqui' : ''}"></i>`).join('')}</p><button class="bt principal largo" data-a="cartao"><span><b>${cartao < 2 ? 'Próximo' : 'Pronto'}</b></span></button></div>`;
    },
  };
  const FOLHAS = {
    pausa: () => `<h2>Pausa</h2><p>${rotuloDa(P)} · ${medida(P.f.id, P.nivel)}</p><button class="bt principal largo" data-a="fechar"><span><b>Continuar</b></span></button><div class="trinca">${[['recomecar', IC.repetir, 'Recomeçar'], ['config', IC.ajuste, 'Config'], ['como-jogar', IC.ajuda, 'Como jogar']].map(([a, i, t]) => `<button class="bt" data-a="${a}">${i}<span>${t}</span></button>`).join('')}</div><button class="bt largo" data-a="guardar"><span><b>Sair e guardar</b></span></button>`,
    travou: () => { const n = P.pilha.length - P.fechou; return `<h2>Nenhum par livre</h2><div class="acoes">${grande('voltar-n', `Voltar ${plural(n, 'jogada', 'jogadas')}`, '', true)}${grande('rearranjar', 'Rearranjar as peças', '', false)}</div>`; },
    trocar: () => `<h2>Trocar a partida guardada por uma nova?</h2><div class="acoes">${grande('trocar', 'Começar outra', '', false)}${grande('continuar-guardada', 'Continuar a guardada', '', true)}</div>`,
    dia: () => { const d = desafio(aberto.data); return `<h2>${porExtenso(aberto.data)}</h2><p>${medida(d.forma, d.nivel)}</p><div class="acoes">${grande('jogar-este', 'Jogar', '', true)}</div>`; },
  };

  /** Com a folha de Travou aberta, só a pausa continua respondendo atrás dela. */
  function acertarFundo() {
    elPartida.inert = tela !== 'partida' || !!P?.acabou || (!!folha && folha !== 'travou');
    elMesa.inert = elPe.inert = folha === 'travou';
    elTela.inert = !!folha;
    cel.dataset.folha = folha ?? '';
  }
  function mostrarTela(nome) {
    tela = nome;
    cel.dataset.tela = nome;
    const jogo = nome === 'partida';
    acertarFundo(); elTela.hidden = jogo;
    elTela.innerHTML = jogo ? '' : TELAS[nome]();
  }
  function ir(nome, semConferir) {
    correr(false);
    comemorando = null;
    esconderFolha();
    mostrarTela(nome);
    if (nome === 'partida') { correr(true); pintarAviso(); if (!semConferir && conferirMesa()) return; }
    if (parado) return;
    if (nome === 'partida') focarMesa();
    else { elTela.scrollTop = 0; elTela.focus({ preventScroll: true }); if (!calmo() && nome !== 'folheto') elTela.animate([{ opacity: 0 }, { opacity: 1 }], 130); }
  }
  /** Troca o miolo da tela sem perder o foco de quem usa teclado. */
  function repintar() {
    const f = document.activeElement?.closest?.('[data-a]'), s = f && cel.contains(f) ? `[data-a="${f.dataset.a}"]${f.dataset.v ? `[data-v="${f.dataset.v}"]` : ''}` : null, y = elTela.querySelector('.corpo-tela')?.scrollTop ?? 0;
    elTela.innerHTML = TELAS[tela]();
    const c = elTela.querySelector('.corpo-tela'); if (c) c.scrollTop = y;
    if (s) { elTela.querySelector(s)?.focus({ preventScroll: true }); if (!elTela.contains(document.activeElement)) elTela.focus({ preventScroll: true }); }
  }
  let quemAbriu = null;
  function abrirFolha(nome) {
    pularOnda();
    if (!folha) quemAbriu = document.activeElement;
    folha = nome;
    correr(false);
    elFolha.innerHTML = `<div>${FOLHAS[nome]()}</div>`;
    elFolha.hidden = elFundo.hidden = false;
    elFolha.dataset.f = nome;
    acertarFundo();
    elFolha.setAttribute('aria-modal', nome !== 'travou');
    elFolha.setAttribute('aria-label', elFolha.querySelector('h2').textContent);
    if (P && tela === 'partida') pintarAviso();
    if (parado) return;
    elFolha.focus({ preventScroll: true });
    if (!calmo()) { elFolha.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.3,1)' }); elFundo.animate([{ opacity: 0 }, { opacity: 1 }], 160); }
  }
  function esconderFolha() { folha = null; elFolha.hidden = elFundo.hidden = true; acertarFundo(); }
  function fecharFolha() {
    esconderFolha();
    if (tela !== 'partida') return (quemAbriu?.isConnected && cel.contains(quemAbriu) ? quemAbriu : elTela).focus({ preventScroll: true });
    correr(true);
    if (conferirMesa()) return;
    pintarAviso(); focarMesa();
  }

  /** O "voltar" do celular, como na tabela do design. */
  function voltar() {
    if (comemorando) return comemorando.pular();
    if (tela === 'partida' && P?.acabou) return;
    if (folha === 'pausa') return acao.guardar();
    if (folha === 'travou') return abrirFolha('pausa');
    if (folha) return fecharFolha();
    if (tela === 'partida') return P && acao.pausa();
    if (tela === 'config' || tela === 'como-jogar') { if (vindaDe === 'pausa') { ir('partida', true); return abrirFolha('pausa'); } return ir('abertura'); }
    if (tela === 'folheto-grande') { if (vindaDe === 'abertura-dia') return ir('abertura'); ir('folhetos'); elTela.querySelector('.corpo-tela').scrollTop = rolagem; return; }
    if (tela === 'abertura') return acao.catalogo();
    ir('abertura');
  }
  const acao = {
    voltar,
    catalogo() { notas = 'Aqui o jogo volta para a lista de jogos do LaGames.'; repintar(); falar(notas); notas = ''; },
    continuar: () => abrirPartida(salvas.get(ultimaSalva)),
    dia() { if (feitos.has(HOJE)) { aberto = feitos.get(HOJE); vindaDe = 'abertura-dia'; return ir('folheto-grande'); } abrirDia(HOJE); },
    livre: () => ir('livre'),
    tamanho(v) { livreOp = { ...livreOp, tamanho: v }; repintar(); },
    nivel(v) { livreOp = { ...livreOp, nivel: v }; repintar(); },
    jogar: () => semPerder('livre', comecarLivre),
    trocar: () => { esconderFolha(); troca.comeca(); },
    'continuar-guardada': () => { esconderFolha(); abrirPartida(salvas.get(troca.vaga)); },
    pausa: () => abrirFolha('pausa'),
    fechar: fecharFolha,
    recomecar,
    guardar() { guardarSalva(); ir('abertura'); },
    config() { vindaDe = folha === 'pausa' ? 'pausa' : 'abertura'; ir('config'); },
    'como-jogar'() { vindaDe = folha === 'pausa' ? 'pausa' : 'abertura'; cartao = 0; ir('como-jogar'); },
    cartao() { if (cartao < 2) { cartao++; repintar(); elTela.querySelector('.texto').parentElement.animate?.([{ opacity: 0 }, { opacity: 1 }], calmo() ? 0 : 140); } else voltar(); },
    estatisticas: () => ir('estatisticas'),
    // Vindo do folheto de um desafio, abre no mês dele.
    folhetos() { mes = (tela === 'folheto' && aberto.data ? aberto.data : HOJE).slice(0, 7); ir('folhetos'); },
    mes(v) { const [a, m] = mes.split('-').map(Number), d = new Date(a, m - 1 + Number(v), 1); mes = chave(d.getFullYear(), d.getMonth() + 1, 1).slice(0, 7); repintar(); },
    abrir(v) { aberto = feitos.get(v); vindaDe = 'folhetos'; rolagem = elTela.querySelector('.corpo-tela').scrollTop; ir('folheto-grande'); },
    'abrir-livre'(v) { aberto = feitosLivres[v]; vindaDe = 'folhetos'; rolagem = elTela.querySelector('.corpo-tela').scrollTop; ir('folheto-grande'); },
    'jogar-dia'(v) { aberto = { data: v }; abrirFolha('dia'); },
    'jogar-este'() { esconderFolha(); abrirDia(aberto.data); },
    outra() { livreOp = { tamanho: aberto.tamanho, nivel: aberto.nivel }; semPerder('livre', comecarLivre); },
    desfazer, dica: pedirDica,
    'voltar-n'() { const n = P.pilha.length - P.fechou; esconderFolha(); correr(true); voltarJogadas(n); if (!folha) focarMesa(); },
    rearranjar: fazerRearranjo,
    aparencia(v) { config.aparencia = v; vestir(); aoMudarTema?.(temaReal()); repintar(); },
    chave(v) { config[v] = !config[v]; if (v === 'destacar') elMesa.classList.toggle('sem-veu', !config.destacar); if (v === 'som') som.escolher(); if (v === 'vibrar') vibra(12); elTela.querySelector(`[data-v=${v}]`).setAttribute('aria-checked', config[v]); },
    'ver-final': verFinal, 'ver-sem-saida': verSemSaida,
  };

  /* ----- Entrada ----- */
  let atendido = false, pulou = 0; // o encostar já resolveu este toque: o clique do fim dele não vale de novo
  /** O foco nunca se perde ao fechar uma folha; o aro só aparece para quem usa teclado. */
  function focarMesa() { if (!parado && P?.foco >= 0) els[P.foco].focus({ preventScroll: true }); }
  function focarPeca(i) { P.foco = i; atualizar(); els[i].focus({ preventScroll: true }); }
  /** Para os lados, a ordem de leitura, faixa por faixa e dando a volta: assim toda peça livre se alcança. Para cima e para baixo, a mais perto. */
  function andar(tecla) {
    const lado = { ArrowLeft: -1, ArrowRight: 1 }[tecla], sobe = { ArrowUp: -1, ArrowDown: 1 }[tecla], de = E.caixas[P.foco], l = naOrdem();
    let melhor = -1, nota = 1e9;
    if (sobe) for (const i of l) {
      const frente = (E.caixas[i].y - de.y) * sobe, desvio = Math.abs(E.caixas[i].x - de.x);
      if (frente > 4 && frente + 2.2 * desvio < nota) { nota = frente + 2.2 * desvio; melhor = i; }
    }
    if (melhor < 0) melhor = l[(l.indexOf(P.foco) + (lado ?? sobe) + l.length) % l.length];
    if (melhor !== P.foco) focarPeca(melhor);
  }
  const naOrdem = () => { const { pos } = P.f; return livres(P.f, P.resta).sort((a, b) => (pos[a].y >> 1) - (pos[b].y >> 1) || pos[a].x - pos[b].x || pos[a].y - pos[b].y); };
  cel.addEventListener('pointerdown', (ev) => {
    cel.classList.remove('teclado');
    som.acordar();
    atendido = false;
    if (comemorando) { ev.preventDefault(); comemorando.pular(); atendido = true; pulou = performance.now(); return; }
    if (!ev.target.closest('.mesa') || ev.button) return;
    atendido = true;
    const r = elMesa.getBoundingClientRect(), k = r.width / elMesa.offsetWidth;
    toque((ev.clientX - r.left) / k, (ev.clientY - r.top) / k);
  });
  cel.addEventListener('pointercancel', () => { atendido = false; });
  elMesa.addEventListener('mousedown', (ev) => ev.preventDefault());
  cel.addEventListener('click', (ev) => {
    // Sem conta de tempo: quem segura o dedo não perde a escolha.
    if (atendido && ev.detail) { atendido = false; return; }
    const peca = ev.target.closest('.mesa .peca');
    if (peca) { // Teclado e leitor de tela chegam por aqui; o dedo já foi atendido ao encostar.
      const i = Number(peca.dataset.i);
      if (P.acabou || pularOnda()) return;
      return livre(P.f, P.resta, i) ? jogar(i) : tocarPresa(i);
    }
    const b = ev.target.closest('[data-a]');
    if (b && !b.disabled && (tela !== 'partida' || (P && !P.acabou))) {
      if (tela === 'folheto' && performance.now() - pulou < 350) return; // o segundo toque de quem pulou a festa não aperta botão
      acao[b.dataset.a](b.dataset.v);
    } else if (ev.target === elFundo && folha !== 'travou') fecharFolha();
  });
  if (!parado) document.addEventListener('keydown', (ev) => {
    if (!cel.contains(ev.target) && ev.target !== document.body) return;
    som.acordar();
    cel.classList.add('teclado');
    if (ev.key === 'Escape') { ev.preventDefault(); return voltar(); }
    if (comemorando && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); return comemorando.pular(); }
    if (ev.key === 'Tab' && folha) { // o foco dá a volta dentro da folha
      const bs = [...(folha === 'travou' ? [$('[data-a=pausa]')] : []), ...elFolha.querySelectorAll('button')], fim = ev.shiftKey ? bs[0] : bs.at(-1);
      if (document.activeElement === fim || document.activeElement === elFolha) { ev.preventDefault(); (ev.shiftKey ? bs.at(-1) : document.activeElement === elFolha ? elFolha.querySelector('button') : bs[0]).focus(); }
    }
    if (ev.repeat && ev.key === 'Enter' && ev.target.closest('.mesa')) return ev.preventDefault(); // Enter segurado escolhe uma vez só
    if (tela === 'partida' && !folha && P && !P.acabou && ev.key.startsWith('Arrow') && ev.target.closest('.mesa')) { ev.preventDefault(); andar(ev.key); }
  });

  /* ----- Atalhos do protótipo ----- */
  function verFinal() {
    let p = P && tela === 'partida' && faltam(P) > 2 ? P : null;
    if (p) { verificar(p); if (p.fechou >= 0) { const n = p.pilha.length - p.fechou; voltarPilha(p, n); p.fechou = -1; } }
    p ??= novaPartida({ modo: 'dia', data: HOJE, ...desafio(HOJE) });
    if (!p.tempo) p.tempo = 214000;
    adiantar(p, 2);
    abrirPartida(p); guardarSalva();
  }
  function verSemSaida() {
    const p = cenaPartida('sem-saida'), fim = p.pilha.at(-1), par = [...p.resta.keys()].filter((i) => fim.resta[i] && !p.resta[i]);
    voltarPilha(p, 1); p.fechou = -1; p.bom = p.pilha.length;
    abrirPartida(p); guardarSalva();
    // A jogada que fecha a saída acontece na frente de quem olha.
    setTimeout(() => { if (P === p && !folha && p.pilha.length === p.bom) { p.sel = -1; jogar(par[0]); setTimeout(() => { if (P === p && p.sel === par[0]) jogar(par[1]); }, 350); } }, 700);
  }

  /** Põe o celular numa das telas do design, já no ponto de fotografar. */
  function cena(nome) {
    const doDia = { ...folhetoDeExemplo(HOJE) };
    const abre = (qual) => { abrirPartida(cenaPartida(qual)); };
    ({
      'abertura-continuar'() { const p = cenaPartida('escolhida'); p.sel = -1; salvas.set('livre', p); ultimaSalva = 'livre'; ir('abertura'); },
      'abertura-feito'() { feitos.set(HOJE, doDia); ir('abertura'); },
      'abertura-descartada'() { notas = 'A partida guardada se perdeu.'; ir('abertura'); notas = ''; },
      livre() { livreOp = { tamanho: 'media', nivel: 'medio' }; ir('livre'); },
      partida: () => abre('escolhida'), 'partida-curta': () => abre('curta'), 'sem-saida': () => abre('sem-saida'), volte: () => abre('volte'), dica: () => abre('dica'),
      travou: () => abre('travou'),
      recomecou() { abre('escolhida'); recomecar(); },
      pausa() { abre('escolhida'); P.sel = -1; atualizar(); abrirFolha('pausa'); },
      folheto() { aberto = doDia; ir('folheto'); },
      'folheto-livre'() { aberto = feitosLivres[0]; ir('folheto'); },
      'folhetos-livres'() { ir('folhetos'); const c = elTela.querySelector('.corpo-tela'); c.scrollTop = c.scrollHeight; },
      'folheto-grande'() { aberto = feitos.get('2026-12-17'); vindaDe = 'folhetos'; ir('folheto-grande'); },
      'como-jogar-2'() { cartao = 1; ir('como-jogar'); }, 'como-jogar-3'() { cartao = 2; ir('como-jogar'); },
      trocar() { livreOp = { tamanho: 'curta', nivel: 'dificil' }; salvas.set('livre', cenaPartida('escolhida')); ir('livre'); acao.jogar(); },
    }[nome] ?? (() => ir(nome)))();
  }

  vestir(); medir(w, h); mostrarTela('abertura');
  cel.api = {
    cena, voltar, medir, verFinal, verSemSaida, toque, comemorar, acao, config,
    tema(t) { config.aparencia = t; vestir(); if (tela !== 'partida') repintar(); },
    /** O meio de uma peça, em px da janela: é onde o teste encosta o dedo. */
    centro(i) { const r = elMesa.getBoundingClientRect(), k = r.width / elMesa.offsetWidth; return { x: r.left + (E.caixas[i].x + E.w / 2) * k, y: r.top + (E.caixas[i].y + E.h / 2) * k }; },
    /** Um par que leva ao fim, sem contar como dica. */
    dica() { const r = resolver(P.f, P.faces, P.resta); return r.tem ? r.ordem[0] : null; },
    nova: (op) => comecar({ semente: Math.floor(Math.random() * 1e9), forma: FORMACOES[op.tamanho][Math.floor(Math.random() * 4)], ...op }),
    livres: () => livres(P.f, P.resta), pares: () => pares(P.f, P.resta, P.faces),
    estado: () => ({ tela, folha, comemorando: !!comemorando, ...(P && { forma: P.f.id, nivel: P.nivel, pares: faltam(P), sel: P.sel, dica: P.dica, jogadas: P.pilha.length, fechou: P.fechou, resta: [...P.resta], faces: [...P.faces], carimbos: P.carimbos.length, dicas: P.dicas, rearranjos: P.rearranjos, tempo: P.tempo, acabou: P.acabou, peca: E && [E.w, E.h] }) }),
  };
  return cel;
}

/* ---------- A página ---------- */

const CENAS = [
  ['abertura', '1. Abertura'], ['abertura-continuar', '1. Abertura, com partida guardada'], ['abertura-feito', '1. Abertura, com o desafio já feito'], ['livre', '2. Jogo livre'], ['partida', '3. Partida média, uma peça escolhida'], ['partida-curta', '3. Partida curta'],
  ['sem-saida', '4. Sem saída'], ['volte', '4. Sem saída, duas jogadas depois'], ['travou', '5. Travou'], ['dica', '6. Dica'], ['pausa', '7. Pausa'], ['folheto', '8. Folheto pronto, do desafio'], ['folheto-livre', '8. Folheto pronto, do jogo livre'], ['folhetos', '9. Meus folhetos'], ['folhetos-livres', '9. Meus folhetos, embaixo'], ['folheto-grande', '10. Um folheto'],
  ['config', '11. Config'], ['estatisticas', '12. Estatísticas'], ['como-jogar', '13. Como jogar, cartão 1'], ['como-jogar-2', '13. Como jogar, cartão 2'], ['como-jogar-3', '13. Como jogar, cartão 3'], ['trocar', 'Trocar a partida guardada'], ['recomecou', 'Depois de Recomeçar'], ['preparando', 'Preparando'], ['abertura-descartada', 'Partida guardada que não abriu'],
];
const q = new URLSearchParams(location.search), app = document.getElementById('app');

if (q.has('tela')) {
  // Uma tela só, para foto. Continua jogável, que é o que o teste automático usa.
  document.body.classList.add('foto');
  const c = criarCelular({ w: Number(q.get('w') ?? 360), h: Number(q.get('h') ?? 780), tema: q.get('tema') ?? 'claro' });
  app.append(c);
  if (q.has('calmo')) c.api.config.calmo = true;
  c.api.cena(q.get('tela'));
  window.jogo = c.api;
} else if (innerWidth < 500 || (innerHeight < 500 && matchMedia('(pointer: coarse)').matches)) {
  document.body.classList.add('cheia');
  const c = criarCelular({ w: innerWidth, h: innerHeight, tema: 'auto', cheia: true });
  app.append(c);
  c.api.medir(innerWidth, innerHeight); // agora com o entalhe do aparelho
  addEventListener('resize', () => c.api.medir(innerWidth, innerHeight));
  // O botão de voltar do aparelho anda dentro do jogo.
  history.pushState(null, '');
  addEventListener('popstate', () => { c.api.voltar(); history.pushState(null, ''); });
  window.jogo = c.api;
} else {
  app.innerHTML = `<header class="intro"><h1>Mahjong: as telas</h1><p>Protótipo do design. O jogo abaixo é de verdade: jogue com o dedo, o mouse ou o teclado.</p></header>
    <section class="banca"><div class="moldura"></div><div class="lado">
      <fieldset><legend>Celular</legend><div class="ops" data-g="tam"><button data-v="320x568">320 × 568</button><button data-v="360x780">360 × 780</button></div></fieldset>
      <fieldset><legend>Aparência</legend><div class="ops" data-g="tema"><button data-v="claro">Clara</button><button data-v="escuro">Escura</button></div></fieldset>
      <fieldset><legend>Ir direto ao momento</legend><button class="atalho" data-g="final">Ver o final</button><p>Deixa a mesa com 2 pares. Tire os dois para ver a mesa limpa virar folheto.</p><button class="atalho" data-g="fecha">Ver uma mesa sem saída</button><p>Uma jogada estraga a mesa na sua frente, e o jogo avisa.</p></fieldset>
      <p class="obs">Hoje, aqui, é sempre 23 de dezembro. Os folhetos dos outros dias e as estatísticas são de exemplo, e nada fica salvo ao fechar. Esc faz o papel do voltar do celular.</p></div></section>
    <section class="todas"><h2>Todas as telas</h2><div class="ops" data-g="paradas"><button data-v="320x568">320 × 568</button><button data-v="360x780">360 × 780</button></div><div class="lista"></div></section>`;
  const op = { tam: innerHeight < 960 ? '320x568' : '360x780', tema: 'claro', paradas: '320x568' };
  const medidas = (t) => t.split('x').map(Number);
  const vivo = criarCelular({ w: medidas(op.tam)[0], h: medidas(op.tam)[1], tema: op.tema, aoMudarTema: (t) => { op.tema = t; marcar(); } });
  app.querySelector('.moldura').append(vivo);
  window.jogo = vivo.api;
  const marcar = () => app.querySelectorAll('.ops button').forEach((b) => b.setAttribute('aria-pressed', op[b.parentElement.dataset.g] === b.dataset.v));
  // As telas paradas só são montadas quando chegam perto da vista.
  const vigia = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    vigia.unobserve(e.target);
    const [pw, ph] = medidas(op.paradas), c = criarCelular({ w: pw, h: ph, tema: e.target.dataset.tema, parado: true });
    e.target.append(c); c.api.cena(e.target.dataset.cena);
  }), { rootMargin: '500px' });
  const listar = () => {
    vigia.disconnect();
    const [pw, ph] = medidas(op.paradas);
    app.querySelector('.lista').innerHTML = CENAS.map(([c, t]) => `<figure><div class="duas">${['claro', 'escuro'].map((m) => `<div class="vaga" data-cena="${c}" data-tema="${m}" style="width:${pw}px;height:${ph}px"></div>`).join('')}</div><figcaption>${t}</figcaption></figure>`).join('');
    app.querySelectorAll('.vaga').forEach((v) => vigia.observe(v));
  };
  app.addEventListener('click', (ev) => {
    const b = ev.target.closest('.ops button, .atalho');
    if (!b) return;
    const g = b.dataset.g ?? b.parentElement.dataset.g;
    if (g === 'final') return vivo.api.verFinal();
    if (g === 'fecha') return vivo.api.verSemSaida();
    op[g] = b.dataset.v; marcar();
    if (g === 'tam') vivo.api.medir(...medidas(op.tam));
    if (g === 'tema') vivo.api.tema(op.tema);
    if (g === 'paradas') listar();
  });
  marcar(); listar();
}
