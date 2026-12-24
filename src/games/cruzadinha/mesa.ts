/**
 * A mesa: a grade, a palavra, os dois botões e a roda, direto no DOM (docs/fase-9-cruzadinha.md, decisão 6).
 * O dedo nunca espera: a palavra seguinte pode começar enquanto as letras da anterior ainda voam.
 */
import { COMO_COMECAR, ESCOLHA_A_CASA, SEM_RECADO, gradeFalada, nomeDaCasa, recadoDe, type Recado } from './anuncios';
import { bracos, flor } from './desenhos';
import { CARTAO, CARTAO_REDUZIDO, CORES_DAS_FLORES, DANCA, ESPERA, GUARDA, SEM_PULAR, VOO, flores, pulos } from './festa';
import { areas, candidata, centros, comecar, mover, outroDedo, soltar, toque, type Areas, type Gesto, type Ponto } from './gesto';
import { misturar } from './motor/gerador';
import { casasDe, todasAsCasas, type PalavraNaGrade } from './motor/grade';
import { acervoDoDia, acervo, procurar } from './palavras';
import { aplicar, casasCheias, type Acao, type Efeito, type Partida } from './regras';
import { som } from './som';
import { maiuscula } from './textos';

export interface OpcoesDaMesa {
  partida: Partida;
  /** Onde ficam as medidas (--roda, --meio…), para o cartão do fim cobrir a roda e deixar a grade à vista. */
  medidas: HTMLElement;
  reduzido: boolean;
  /** A cada ação. Com `pronta`, é aqui que a partida conta e sai do guardado: a festa vem depois. */
  aoMudar(p: Partida): void;
  /** Depois da festa: só mostra o cartão. */
  aoTerminar(): void;
}

export interface Mesa {
  /** Pausa ou outra tela por cima: o traço some e a dica é cancelada; as letras tocadas ficam. */
  cobrir(sim: boolean): void;
  reduzir(sim: boolean): void;
  /** O "voltar" do celular. Devolve true se já resolveu aqui (cancelou a dica, abriu o cartão). */
  voltar(): boolean;
  encerrar(): void;
}

const TOPO = 44;
const VAO = 2;
const BOLA = 27; // o tamanho da letra na roda, em px
/** Um clique logo depois de um gesto é eco dele. */
const ECO = 500;
/** O dedo pode escorregar isto para fora de um botão e ainda valer, em px. */
const FOLGA = 12;

const criar = (classe: string, tag = 'div'): HTMLElement => {
  const e = document.createElement(tag);
  e.className = classe;
  return e;
};
const botao = (classe: string): HTMLButtonElement => {
  const b = criar(classe, 'button') as HTMLButtonElement;
  b.type = 'button';
  return b;
};

export function criarMesa(raiz: HTMLElement, o: OpcoesDaMesa): Mesa {
  let p = o.partida;
  let reduzido = o.reduzido;
  let coberta = false;
  let encerrada = false;

  /* ---------------------------------------------------------------- O que existe na tela */

  const quadro = criar('cz-mesa');
  const grade = criar('cz-grade');
  const falada = criar('cz-so-voz', 'ul');
  falada.setAttribute('aria-label', 'Grade');
  const meio = criar('cz-meio');
  const [esq, dir] = [botao('cz-lado'), botao('cz-lado')];
  const fala = criar('cz-fala');
  const roda = criar('cz-roda');
  const giro = criar('cz-giro');
  const voz = criar('cz-so-voz');
  voz.setAttribute('role', 'status');
  const pula = criar('cz-pula');
  pula.hidden = true;
  meio.append(esq, fala, dir);
  roda.append(giro);
  quadro.append(grade, falada, meio, roda, voz, pula);
  raiz.append(quadro);

  const SVG = 'http://www.w3.org/2000/svg';
  const desenho = document.createElementNS(SVG, 'svg');
  desenho.setAttribute('aria-hidden', 'true');
  const gBracos = document.createElementNS(SVG, 'g');
  gBracos.setAttribute('class', 'cz-bracos');
  const fita = document.createElementNS(SVG, 'polyline');
  fita.setAttribute('class', 'cz-fita');
  desenho.append(gBracos, fita);
  giro.append(desenho);

  const n = p.ordem.length;
  const bolas = Array.from({ length: n }, (_, i) => {
    const b = botao('cz-bola');
    b.dataset.i = String(i);
    b.setAttribute('aria-pressed', 'false');
    giro.append(b);
    return b;
  });
  const lista = todasAsCasas(p.grade);
  const casas = new Map(
    lista.map((c) => {
      const e = criar('cz-casa');
      e.setAttribute('aria-hidden', 'true');
      e.dataset.casa = String(c.i);
      grade.append(e);
      return [c.i, e] as const;
    }),
  );

  /* ---------------------------------------------------------------- Tamanhos */

  let diametro = 0;
  let cs: Ponto[] = [];
  let area: Areas = areas(n, 100);
  let ladoDaCasa = 0;
  let letraDaPalavra = 26;
  let medida = '';
  let medirQuando = 0;

  function medir(): void {
    const L = raiz.clientWidth;
    const A = raiz.clientHeight;
    if (!L || !A || medida === `${L}x${A}`) return;
    medida = `${L}x${A}`;
    const tela = A + TOPO;
    const alta = tela >= 640;
    diametro = tela < 568 ? Math.max(188, 212 - (568 - tela)) : Math.min(280, Math.max(212, Math.min(L - 96, Math.floor(tela * 0.36))));
    const pe = alta ? 26 : 10;
    const altoDoMeio = alta ? 58 : 46;
    letraDaPalavra = alta ? 26 : 22;
    // Em px, e não em %: se a tela mudar no meio de um traço, a roda não anda debaixo do dedo.
    quadro.style.width = `${L}px`;
    quadro.style.height = `${A}px`;
    for (const [nome, valor] of Object.entries({ meio: altoDoMeio, palavra: letraDaPalavra, recado: alta ? 20 : 15, roda: diametro, pe })) o.medidas.style.setProperty(`--${nome}`, `${valor}px`);

    const { colunas, linhas } = p.grade;
    ladoDaCasa = Math.min(44, Math.floor((L - 24 + VAO) / colunas) - VAO, Math.floor((A - altoDoMeio - diametro - pe - 14 + VAO) / linhas) - VAO);
    const passo = ladoDaCasa + VAO;
    grade.style.width = `${colunas * passo - VAO}px`;
    grade.style.height = `${linhas * passo - VAO}px`;
    for (const c of lista) Object.assign(casas.get(c.i)!.style, { left: `${c.x * passo}px`, top: `${c.y * passo}px`, width: `${ladoDaCasa}px`, height: `${ladoDaCasa}px`, fontSize: `${Math.round(ladoDaCasa * 0.64)}px` });

    const raio = diametro / 2 - 20;
    cs = centros(n, raio);
    area = areas(n, raio);
    desenho.setAttribute('viewBox', `0 0 ${diametro} ${diametro}`);
    gBracos.innerHTML = bracos(n, raio, diametro / 2, 10);
    bolas.forEach((b, i) => Object.assign(b.style, { left: `${diametro / 2 + cs[i][0]}px`, top: `${diametro / 2 + cs[i][1]}px` }));
    pintar();
    escrever(recado, false);
  }
  /** Mudou o tamanho: redesenha, mas nunca com o dedo na roda nem durante a festa. */
  function medirDeNovo(): void {
    clearTimeout(medirQuando);
    if (encerrada) return;
    if (medida && (dedo !== null || p.pronta)) medirQuando = window.setTimeout(medirDeNovo, 120);
    else medir();
  }

  /* ---------------------------------------------------------------- Animação */

  const mexer = (e: Element, quadros: Keyframe[], duration: number, mais: KeyframeAnimationOptions = {}): Animation | null =>
    reduzido ? null : e.animate(quadros, { duration, easing: 'ease-out', ...mais });
  const PULAR = (alto: number): Keyframe[] => [{ transform: 'none' }, { transform: `scale(${alto})` }, { transform: 'none' }];

  /* ---------------------------------------------------------------- O recado do meio */

  let recado: Recado = SEM_RECADO;
  function escrever(r: Recado, comVoz = true): void {
    recado = r;
    fala.className = r.aviso ? 'cz-fala cz-miuda' : 'cz-fala';
    fala.style.fontSize = '';
    fala.textContent = r.palavra;
    if (r.nota) {
      const nota = criar('', 'small');
      nota.textContent = r.nota;
      fala.append(nota);
      encolher(nota, 12);
    }
    if (!r.aviso) encolher(fala, 14);
    if (comVoz) voz.textContent = r.voz;
  }
  /** Diminui a letra até caber entre os dois botões. */
  function encolher(e: HTMLElement, minimo: number): void {
    const cabe = quadro.clientWidth - 180;
    for (let t = parseFloat(getComputedStyle(e).fontSize); t > minimo && fala.scrollWidth > cabe; ) e.style.fontSize = `${--t}px`;
  }

  /* ---------------------------------------------------------------- Os dois botões ao lado */

  /** Letras tocadas uma a uma, à espera de Enviar. */
  let soltas: readonly number[] = [];
  let pedindo = false;
  const trocou = new Map<HTMLElement, number>();

  function botoes(): void {
    const [a, b] = pedindo ? ['Cancelar', 'Qualquer'] : soltas.length ? ['Apagar', 'Enviar'] : ['Misturar', 'Dica'];
    for (const [e, texto] of [[esq, a], [dir, b]] as const) {
      if (e.textContent === texto) continue;
      if (e.textContent) trocou.set(e, performance.now());
      e.textContent = texto;
    }
    dir.classList.toggle('cz-forte', b !== 'Dica');
    quadro.classList.toggle('cz-pedindo', pedindo);
  }
  /** Os botões trocam de função no mesmo lugar: logo depois da troca, um toque a mais não vale. */
  const servindo = (e: HTMLElement) => !coberta && !p.pronta && dedo === null && performance.now() - (trocou.get(e) ?? -Infinity) >= GUARDA;

  function acionar(e: HTMLElement): void {
    if (!servindo(e)) return;
    if (e === esq) {
      if (pedindo) return pedir(false);
      if (soltas.length) return apagar();
      const semAcento = [...p.ordem].sort((a, b) => (a < b ? -1 : 1)).join('');
      const daVez = (p.data ? acervoDoDia(p.data) : acervo()).roda(semAcento);
      return agir({ tipo: 'misturar', ordem: misturar(daVez, p.ordem, Math.floor(Math.random() * 2 ** 32)) });
    }
    if (pedindo) {
      const v = vazias();
      return agir({ tipo: 'dica', casa: v[Math.floor(Math.random() * v.length)] });
    }
    if (soltas.length) enviar(soltas);
    else pedir(true);
  }
  /** O botão apertado e ainda não solto, o que estava escrito nele, e se o dedo continua em cima. */
  let aperto: { e: HTMLElement; id: number; texto: string; dentro: boolean } | null = null;
  let soltouBotao = -Infinity;
  function concluir(): void {
    const a = aperto;
    aperto = null;
    if (a?.dentro && a.e.textContent === a.texto) acionar(a.e);
  }
  /**
   * Os botões não esperam o clique do navegador: com um polegar ainda na roda, ele não vem. Quem só tocava
   * numa letra tem a letra aceita antes; quem arrasta segue sozinho, e o botão é ignorado.
   */
  for (const e of [esq, dir]) {
    const seguir = (ev: PointerEvent) => {
      if (aperto?.id !== ev.pointerId) return;
      const r = e.getBoundingClientRect();
      aperto.dentro = ev.clientX >= r.left - FOLGA && ev.clientX <= r.right + FOLGA && ev.clientY >= r.top - FOLGA && ev.clientY <= r.bottom + FOLGA;
    };
    e.addEventListener('pointermove', seguir);
    e.addEventListener('pointerdown', (ev) => {
      if (ev.button > 0 || coberta) return;
      const texto = e.textContent!; // o que a pessoa viu: o outro botão, ou a letra que entra agora, pode trocar
      concluir();
      if (p.pronta || !assentar()) return;
      aperto = { e, id: ev.pointerId, texto, dentro: true };
      e.setPointerCapture(ev.pointerId);
    });
    e.addEventListener('pointerup', (ev) => {
      soltouBotao = performance.now();
      seguir(ev);
      if (aperto?.id === ev.pointerId) concluir();
    });
    e.addEventListener('pointercancel', (ev) => {
      if (aperto?.id === ev.pointerId) aperto = null;
    });
    // Teclado e leitor de tela. O clique que vem depois de soltar o dedo já foi atendido.
    e.addEventListener('click', (ev) => {
      if (ev.detail === 0 || performance.now() - soltouBotao > ECO) acionar(e);
    });
  }

  /* ---------------------------------------------------------------- A roda */

  let gesto: Gesto | null = null;
  let dedo: number | null = null;
  let origemDaRoda: Ponto = [0, 0];
  let fimDoGesto = -Infinity;

  function rotular(): void {
    bolas.forEach((b, i) => {
      const l = maiuscula(p.ordem[i]);
      b.textContent = l;
      b.setAttribute('aria-label', `${l}, letra ${i + 1} de ${n}`);
    });
  }
  /** O traço à vista: o do dedo, ou as letras tocadas mais a que o dedo está tocando agora. */
  function tracoVisivel(): readonly number[] {
    if (!gesto) return soltas;
    if (!soltas.length || gesto.arrastou) return gesto.traco;
    return [...soltas, ...gesto.traco.filter((i) => !soltas.includes(i))];
  }
  let escrito = '';
  function pintar(): void {
    const traco = tracoVisivel();
    const quase = gesto ? candidata(gesto) : -1;
    bolas.forEach((b, i) => {
      const on = traco.includes(i);
      b.classList.toggle('cz-on', on);
      b.classList.toggle('cz-quase', i === quase && !on);
      if (!gesto) b.setAttribute('aria-pressed', String(on));
    });
    const ponta = gesto && gesto.traco.length && (gesto.arrastou || !soltas.length) ? [gesto.ultimo] : [];
    fita.setAttribute('points', [...traco.map((i) => cs[i]), ...ponta].map(([x, y]) => `${(x + diametro / 2).toFixed(1)},${(y + diametro / 2).toFixed(1)}`).join(' '));
    const texto = maiuscula(traco.map((i) => p.ordem[i]).join(''));
    if (texto !== escrito) {
      escrito = texto;
      if (texto) escrever({ palavra: texto, nota: '', aviso: false, voz: '' }, false);
    }
    if (!gesto) botoes();
  }
  /** Some com o que estava escrito do traço, se nada tomou o lugar. */
  function limpar(): void {
    pintar();
    if (!tracoVisivel().length) escrever(SEM_RECADO);
  }

  const local = (e: PointerEvent): Ponto => [e.clientX - origemDaRoda[0], e.clientY - origemDaRoda[1]];

  /** Outro dedo chegou: a letra que o primeiro só tocava entra, e ele sai de cena. false: ele está arrastando. */
  function assentar(): boolean {
    if (!gesto) return true;
    if (gesto.arrastou || candidata(gesto) >= 0) return false;
    const i = toque(gesto);
    gesto = null;
    dedo = null;
    if (i >= 0) tocar(i, !soltas.length);
    return true;
  }
  function descer(e: PointerEvent): void {
    concluir(); // o outro polegar apertou um botão antes desta letra
    if (p.pronta || coberta || e.button > 0) return;
    // Dois polegares: o primeiro só tocou, então a letra dele vale e a vez passa para este.
    if (dedo !== null && (outroDedo(gesto!) === 'ignorar' || !assentar())) return;
    const caixa = roda.getBoundingClientRect();
    origemDaRoda = [caixa.left + diametro / 2, caixa.top + diametro / 2];
    gesto = comecar(cs, area, local(e));
    dedo = e.pointerId;
    roda.setPointerCapture(dedo);
    if (pedindo && gesto.traco.length) pedir(false);
    if (gesto.traco.length) {
      if (!soltas.length) som.letra(0);
      pintar();
    }
  }
  function andar(e: PointerEvent): void {
    if (e.pointerId !== dedo || !gesto) return;
    const antes = gesto.traco.length;
    const juntos = e.getCoalescedEvents?.() ?? [];
    for (const x of juntos.length ? juntos : [e]) gesto = mover(gesto, local(x));
    if (gesto.arrastou) soltas = [];
    if (!antes && gesto.traco.length && pedindo) pedir(false);
    const agora = gesto.traco.length;
    if (agora > antes) som.letra(agora - 1);
    else if (agora < antes) som.volta(agora);
    pintar();
  }
  function subir(e: PointerEvent): void {
    if (e.pointerId !== dedo || !gesto) return;
    const g = gesto;
    gesto = null;
    dedo = null;
    fimDoGesto = performance.now();
    const i = toque(g);
    if (i >= 0) return tocar(i, !soltas.length);
    const traco = soltar(g);
    // Voltou até a primeira letra, ou nem entrou em nenhuma: desistiu.
    if (traco.length > 1) enviar(traco);
    else limpar();
  }
  /** Ligação, notificação, outra tela: a palavra pela metade é descartada. */
  function largar(): void {
    if (dedo === null) return;
    const qual = dedo;
    gesto = null;
    dedo = null;
    if (roda.hasPointerCapture(qual)) roda.releasePointerCapture(qual);
    limpar();
  }
  const perder = (e: PointerEvent) => void (e.pointerId === dedo && largar());

  /** Letra por letra: entra no fim; tocar na última a tira. */
  function tocar(i: number, primeira: boolean): void {
    if (p.pronta || coberta) return;
    if (pedindo) pedir(false);
    const onde = soltas.indexOf(i);
    if (onde < 0) {
      // Outra letra depois da troca dos botões: quem vai a Enviar agora já o viu.
      if (soltas.length) trocou.clear();
      soltas = [...soltas, i];
    }
    else if (onde === soltas.length - 1) soltas = soltas.slice(0, -1);
    if (!primeira) som.letra(Math.max(0, soltas.length - 1));
    limpar();
  }
  function apagar(): void {
    soltas = soltas.slice(0, -1);
    som.volta(soltas.length);
    limpar();
  }
  function enviar(traco: readonly number[]): void {
    soltas = [];
    agir({ tipo: 'enviar', k: traco.map((i) => p.ordem[i]).join('') }, traco);
  }

  roda.addEventListener('pointerdown', descer);
  roda.addEventListener('pointermove', andar);
  roda.addEventListener('pointerup', subir);
  roda.addEventListener('pointercancel', perder);
  roda.addEventListener('lostpointercapture', perder);
  // Segura o gesto do navegador: sem isto, o primeiro toque num botão depois de um arrasto rápido se perde.
  roda.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  // Teclado e leitor de tela, que clicam sem encostar o dedo.
  roda.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('.cz-bola');
    if (b && dedo === null && performance.now() - fimDoGesto > ECO) tocar(Number(b.dataset.i), false);
  });

  /* ---------------------------------------------------------------- A grade */

  const porLetra = (e: HTMLElement, letra: string): void => {
    if (!e.firstChild) {
      const i = criar('', 'i');
      i.textContent = maiuscula(letra);
      e.append(i);
    }
    e.classList.add('cz-tem');
  };
  /** Mostra tudo o que está aberto, sem animar. */
  function preencher(): void {
    const cheias = casasCheias(p);
    for (const c of lista) if (cheias.has(c.i)) porLetra(casas.get(c.i)!, c.letra);
    const prontas = new Set(p.grade.palavras.filter((w) => p.achadas.includes(w.p)).flatMap((w) => casasDe(p.grade, w).map((c) => c.i)));
    for (const [i, e] of casas) {
      e.classList.toggle('cz-sim', prontas.has(i));
      e.classList.toggle('cz-dica', cheias.has(i) && !prontas.has(i));
    }
    falada.replaceChildren(
      ...gradeFalada(p).map((texto) => {
        const li = document.createElement('li');
        li.textContent = texto;
        return li;
      }),
    );
  }
  const vazias = (): number[] => {
    const cheias = casasCheias(p);
    return lista.filter((c) => !cheias.has(c.i)).map((c) => c.i);
  };

  /* ---------------------------------------------------------------- Dica: a pessoa escolhe a casa */

  function pedir(sim: boolean): void {
    const naGrade = grade.contains(document.activeElement);
    pedindo = sim;
    botoes();
    const abertas = new Set(sim ? vazias() : []);
    let primeira = true;
    for (const c of lista) {
      const e = casas.get(c.i)!;
      if (abertas.has(c.i)) {
        e.setAttribute('role', 'button');
        e.setAttribute('aria-label', nomeDaCasa(p, c.i));
        e.removeAttribute('aria-hidden');
        e.tabIndex = primeira ? 0 : -1;
        primeira = false;
      } else {
        for (const a of ['role', 'aria-label', 'tabindex']) e.removeAttribute(a);
        e.setAttribute('aria-hidden', 'true');
      }
    }
    if (!sim && naGrade) dir.focus({ preventScroll: true });
    escrever(sim ? ESCOLHA_A_CASA : SEM_RECADO);
  }
  /** Vale a casa vazia mais perto do dedo; o leitor de tela e o teclado acertam a casa exata. */
  grade.addEventListener('click', (e) => {
    if (!pedindo || coberta || p.pronta) return;
    const exata = e.detail === 0 && (e.target as Element).closest<HTMLElement>('.cz-casa[role]');
    if (exata) return agir({ tipo: 'dica', casa: Number(exata.dataset.casa) });
    let casa = -1;
    let menor = Infinity;
    for (const i of vazias()) {
      const c = casas.get(i)!.getBoundingClientRect();
      const d = Math.hypot(c.left + c.width / 2 - e.clientX, c.top + c.height / 2 - e.clientY);
      if (d < menor) [menor, casa] = [d, i];
    }
    agir({ tipo: 'dica', casa });
  });
  /** Setas: a casa vazia mais perto naquela direção. */
  function andarNaGrade(tecla: string, de: HTMLElement): boolean {
    const passo = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[tecla];
    if (!passo) return false;
    const aqui = lista.find((c) => casas.get(c.i) === de)!;
    let melhor: HTMLElement | null = null;
    let nota = Infinity;
    for (const c of lista) {
      const e = casas.get(c.i)!;
      if (!e.hasAttribute('role')) continue;
      const [dx, dy] = [c.x - aqui.x, c.y - aqui.y];
      const frente = dx * passo[0] + dy * passo[1];
      const torto = Math.abs(dx * passo[1]) + Math.abs(dy * passo[0]);
      if (frente > 0 && frente + torto * 3 < nota) {
        nota = frente + torto * 3;
        melhor = e;
      }
    }
    if (melhor) {
      de.tabIndex = -1;
      melhor.tabIndex = 0;
      melhor.focus({ preventScroll: true });
    }
    return true;
  }

  /* ---------------------------------------------------------------- Uma ação, do estado até a tela */

  function agir(a: Acao, traco: readonly number[] = []): void {
    const { partida, efeito } = aplicar(p, a, procurar);
    const mudou = partida !== p;
    const antes = casasCheias(p);
    const cadaBola = bolas.map((_, i) => p.ordem[i]);
    p = partida;
    escrito = '';
    if (mudou) preencher();
    if (efeito.tipo === 'misturou') deslizar(cadaBola);
    else if (efeito.tipo === 'dica' && pedindo) pedir(false);
    pintar();
    escrever(recadoDe(efeito, p));
    reagir(efeito, traco, antes);
    if (mudou) o.aoMudar(p);
    if ('fim' in efeito && efeito.fim) acabar(ESPERA[efeito.tipo]);
  }

  function reagir(e: Efeito, traco: readonly number[], antes: ReadonlySet<number>): void {
    switch (e.tipo) {
      case 'acerto':
        som.acerto(e.palavra.p.length);
        return voar(e.palavra, traco, antes);
      case 'extra':
        return som.extra();
      case 'repetida':
        som.repetida();
        for (const c of casasDe(p.grade, e.palavra)) mexer(casas.get(c.i)!, PULAR(1.14), 260);
        return;
      case 'extraRepetida':
        return som.repetida();
      case 'desconhecida':
        som.nao();
        mexer(fala, [{ translate: '0' }, { translate: '-6px' }, { translate: '6px' }, { translate: '0' }], 180);
        return;
      case 'dica':
        som.dica();
        mexer(casas.get(e.casa)!, [{ transform: 'scale(.2)' }, { transform: 'scale(1.25)', offset: 0.6 }, { transform: 'none' }], 300);
        return;
      case 'misturou':
        return som.mistura();
    }
  }

  /** As letras voam da roda até as casas; as que já estavam abertas só pulam. A roda dá um passo. */
  function voar(w: PalavraNaGrade, traco: readonly number[], antes: ReadonlySet<number>): void {
    if (reduzido) return;
    const r = roda.getBoundingClientRect();
    const entre = diametro > 230 ? VOO.entreNaGrande : VOO.entre;
    casasDe(p.grade, w).forEach((c, i) => {
      const e = casas.get(c.i)!;
      const delay = i * entre;
      if (antes.has(c.i)) return void mexer(e, PULAR(1.16), 240, { delay: delay + 260 });
      const b = e.getBoundingClientRect();
      const [x, y] = cs[traco[i]];
      const dx = r.left + diametro / 2 + x - b.left - ladoDaCasa / 2;
      const dy = r.top + diametro / 2 + y - b.top - ladoDaCasa / 2;
      const s = BOLA / (ladoDaCasa * 0.64);
      const vazia = { background: 'var(--sup)', borderColor: 'var(--borda)' };
      e.classList.add('cz-voa');
      mexer(e, [vazia, { ...vazia, offset: 0.9 }, {}], 340, { delay, fill: 'backwards' });
      const voo = mexer(
        e.firstElementChild!,
        [{ transform: `translate(${dx}px,${dy}px) scale(${s})` }, { transform: `translate(${dx * 0.35}px,${dy * 0.55 - 26}px) scale(${s * 1.25})`, offset: 0.55 }, { transform: 'none' }],
        VOO.dura,
        { delay, fill: 'backwards', easing: 'cubic-bezier(.3,.1,.3,1)' },
      )!;
      voo.onfinish = () => {
        e.classList.remove('cz-voa');
        mexer(e, [{ transform: 'scale(1.2)' }, { transform: 'none' }], 160);
      };
    });
    mexer(gBracos, [{ transform: 'none' }, { transform: `rotate(${360 / n}deg)` }], 460, { easing: 'cubic-bezier(.3,1.4,.5,1)' });
  }

  /** Misturar: cada letra desliza do lugar antigo para o novo. */
  function deslizar(antes: readonly string[]): void {
    rotular();
    const usadas = new Set<number>();
    bolas.forEach((b, i) => {
      const de = antes.findIndex((l, j) => l === p.ordem[i] && !usadas.has(j));
      usadas.add(de);
      mexer(b, [{ translate: `${cs[de][0] - cs[i][0]}px ${cs[de][1] - cs[i][1]}px` }, { translate: '0 0' }], 220, { easing: 'cubic-bezier(.3,0,.2,1)' });
    });
  }

  /* ---------------------------------------------------------------- Ciranda completa */

  let tempoDaFesta = 0;
  let podePular = Infinity;
  let terminou = false;

  function acabar(espera: number): void {
    // O véu transparente recebe os toques daqui em diante: o que pula a festa não aperta mais nada.
    pula.hidden = false;
    for (const b of [...bolas, esq, dir]) b.disabled = true;
    quadro.classList.add('cz-acabou');
    podePular = performance.now() + espera + SEM_PULAR;
    tempoDaFesta = window.setTimeout(festejar, espera);
  }
  function terminar(): void {
    if (terminou || encerrada) return;
    terminou = true;
    clearTimeout(tempoDaFesta);
    pula.hidden = true;
    vestir();
    o.aoTerminar();
  }
  /** A roda de festa, parada: letras coloridas e a flor no meio. */
  function vestir(): SVGGElement {
    quadro.classList.add('cz-festa');
    bolas.forEach((b, i) => (b.style.background = CORES_DAS_FLORES[i % 5]));
    const pronta = desenho.querySelector<SVGGElement>('.cz-flor-do-meio');
    if (pronta) return pronta;
    const lugar = document.createElementNS(SVG, 'g');
    lugar.setAttribute('transform', `translate(${diametro / 2} ${diametro / 2})`);
    const g = document.createElementNS(SVG, 'g');
    g.setAttribute('class', 'cz-flor-do-meio');
    g.innerHTML = flor('var(--acao)', diametro * 0.2);
    lugar.append(g);
    desenho.append(lugar);
    return g;
  }
  function festejar(): void {
    som.festa();
    escrever(SEM_RECADO, false);
    const meioDaRoda = vestir();
    tempoDaFesta = window.setTimeout(terminar, reduzido ? CARTAO_REDUZIDO : CARTAO);
    if (reduzido) return;
    const volta = { easing: 'cubic-bezier(.45,.05,.3,1)' };
    mexer(giro, [{ rotate: '0deg' }, { rotate: '360deg' }], DANCA, volta);
    for (const b of bolas) mexer(b, [{ rotate: '0deg' }, { rotate: '-360deg' }], DANCA, volta);
    mexer(meioDaRoda, [{ transform: 'scale(0) rotate(-120deg)' }, { transform: 'scale(1.15) rotate(10deg)', offset: 0.7 }, { transform: 'none' }], 900);
    const ouro = { background: 'var(--ouro)', color: '#2c1a33' };
    for (const { casa, atraso } of pulos(p.grade)) {
      const e = casas.get(casa)!;
      mexer(e, [{ transform: 'none' }, { transform: 'translateY(-9px) scale(1.12)' }, { transform: 'none' }], 300, { delay: atraso, easing: 'ease-in-out' });
      mexer(e, [ouro, ouro], 220, { delay: atraso + 40 });
    }
    const [q, r] = [quadro.getBoundingClientRect(), roda.getBoundingClientRect()];
    const [cx, cy] = [r.left - q.left + diametro / 2, r.top - q.top + diametro / 2];
    for (const f of flores(q.width, q.height + TOPO)) {
      const solta = criar('cz-flor-solta');
      solta.style.width = solta.style.height = `${f.raio * 2}px`;
      solta.innerHTML = `<svg viewBox="-20 -20 40 40" aria-hidden="true">${flor(f.cor, 19)}</svg>`;
      quadro.append(solta);
      const em = (x: number, y: number) => `translate(${cx + x - f.raio}px,${cy + y - f.raio}px)`;
      mexer(
        solta,
        [{ transform: `${em(0, 0)} scale(0)`, opacity: 1 }, { transform: `${em(...f.alto)} scale(1) rotate(140deg)`, opacity: 1, offset: 0.6 }, { transform: `${em(...f.fim)} scale(.8) rotate(260deg)`, opacity: 0 }],
        1500,
        { delay: f.atraso, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' },
      )!.onfinish = () => solta.remove();
    }
  }
  // Ao soltar o dedo; o clique fica para o leitor de tela, e porque o navegador às vezes o perde depois de arrastos rápidos.
  const pular = () => performance.now() >= podePular && terminar();
  pula.addEventListener('pointerup', pular);
  pula.addEventListener('click', pular);

  /* ---------------------------------------------------------------- Teclado, tela que some, tamanho */

  function teclar(e: KeyboardEvent): void {
    if (coberta || terminou || dedo !== null || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    if (p.pronta) {
      if (['Enter', ' ', 'Escape'].includes(e.key) && !e.repeat && performance.now() >= podePular) {
        e.preventDefault();
        terminar();
      }
      return;
    }
    if (e.key === 'Enter' && e.repeat) return e.preventDefault(); // segurar a tecla não aperta o botão que ficou com o foco
    const alvo = e.target as Element;
    const casa = alvo.closest?.<HTMLElement>('.cz-casa[role]');
    if (casa && pedindo) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        return agir({ tipo: 'dica', casa: Number(casa.dataset.casa) });
      }
      if (andarNaGrade(e.key, casa)) return e.preventDefault();
    }
    const l = e.key.length === 1 ? e.key.toLowerCase().normalize('NFD')[0] : '';
    if (/^[a-z]$/.test(l)) {
      const i = [...p.ordem].findIndex((x, j) => x === l && !soltas.includes(j));
      if (i >= 0) {
        tocar(i, false);
        digitando = true;
      }
    } else if (e.key === 'Backspace' && soltas.length) apagar();
    else if (e.key === 'Enter' && soltas.length && (digitando || !alvo.closest?.('button'))) {
      e.preventDefault();
      enviar(soltas);
    }
    else if (e.key === 'Escape' && pedindo) {
      e.preventDefault();
      pedir(false);
    }
  }
  /** Digitou depois de o foco parar num botão (Pausa, Misturar)? Então Enter é da palavra, não do botão. */
  let digitando = false;
  const focou = () => void (digitando = false);
  const sumiu = () => void (document.visibilityState === 'hidden' && largar());
  const observador = new ResizeObserver(medirDeNovo);

  rotular();
  preencher();
  medir();
  botoes();
  escrever(p.achadas.length ? SEM_RECADO : COMO_COMECAR, false);
  observador.observe(raiz);
  window.addEventListener('keydown', teclar);
  window.addEventListener('focusin', focou);
  document.addEventListener('visibilitychange', sumiu);

  return {
    cobrir(sim) {
      coberta = sim;
      if (!sim) return;
      aperto = null;
      largar();
      if (pedindo) pedir(false);
      voz.textContent = '';
    },
    reduzir(sim) {
      reduzido = sim;
    },
    voltar() {
      if (p.pronta) {
        terminar();
        return true;
      }
      if (!pedindo) return false;
      pedir(false);
      return true;
    },
    encerrar() {
      encerrada = true;
      clearTimeout(tempoDaFesta);
      clearTimeout(medirQuando);
      observador.disconnect();
      window.removeEventListener('keydown', teclar);
      window.removeEventListener('focusin', focou);
      document.removeEventListener('visibilitychange', sumiu);
      quadro.remove();
    },
  };
}
