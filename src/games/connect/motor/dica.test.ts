import { describe, expect, it } from 'vitest';
import { mulberry32, type Sorteio } from './aleatorio';
import { Cerebro } from './cerebro';
import { darDica, type Dica } from './dica';
import { TAMANHOS, continuo, decodificar, faseDe, saoVizinhas, vizinhasDe, type Caminho, type Tamanho } from './geometria';
import { criarBusca, terminarBusca } from './gerador';
import { niveisDe, type Nivel } from './niveis';

/** Rodadas longas só à mão: CONNECT_LONGO=1 npx vitest run src/games/connect/motor. */
const LONGO = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.CONNECT_LONGO === '1';
/** Com a cobertura ligada fica várias vezes mais lento. */
const PESADO = { timeout: LONGO ? 1_800_000 : 60_000 };

const COMBINACOES = TAMANHOS.flatMap((n) => niveisDe(n).map((nivel) => [n, nivel] as const));
const fase = (n: Tamanho, nivel: Nivel, semente: number) => terminarBusca(criarBusca(n, nivel, semente)).solucao;
const vazios = (solucao: readonly Caminho[]): Caminho[] => solucao.map(() => []);
const aceitar = (caminhos: readonly Caminho[], dica: Dica) => caminhos.map((c, k) => (k === dica.cor ? dica.caminho : c));

/** As linhas de um 5×5, uma cor em cada. */
const LINHAS = decodificar('5:0LLLL;5LLLL;10LLLL;15LLLL;20LLLL')!.solucao;

/** Tem mais de uma solução com as mesmas peças. */
const AMBIGUA = '5:0SSLLN;6NLLSSS;16LSLLNNNN;15SL';

/* ------------------------------------------------------------------ O que é um texto certo */

const NOMES = [
  'a Telha (bola)', 'o Anil (quadrado)', 'a Mostarda (triângulo)', 'a Mata (cruz)', 'o Céu (losango)',
  'a Rosa (coração)', 'a Uva (estrela)', 'o Café (lua)', 'o Capim (ampulheta)', 'a Pedra (raio)',
];
const maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Todas as frases que a dica pode dizer. {cor} é a cor da dica; {outra}, qualquer uma. */
const TROPECO = '({outra} não alcança mais o seu par|sobra um pedaço de chão que nenhuma cor alcança|uma casa fica sem saída|os caminhos se atropelam)';
const FRASES = {
  passo: {
    onde: '(Olhe para a (peça|ponta) d{cor}|Olhe para este canto|Olhe para esta casa|Olhe para perto d{cor})\\.',
    porque:
      '({Cor} só tem uma saída aqui' +
      '|O caminho que chega aqui só pode continuar por um lado' +
      '|Ele só tem dois vizinhos, então o caminho passa pelos dois' +
      '|Ela só tem duas saídas, então o caminho passa pelas duas' +
      `|Se {cor} não for por aqui, ${TROPECO})\\.` +
      '( O trecho pontilhado só pode ser assim\\.| Os trechos pontilhados só podem ser assim\\.)?' +
      `( Pela passagem com ×, ${TROPECO}\\.| As passagens com × não dão certo\\.)?`,
    conclusao: '{Cor} (chega ao seu par|segue por aqui)\\.',
  },
  erro: {
    onde: 'Olhe para o caminho d{cor}\\.',
    porque: `Este pedaço d{cor} não tem saída\\. Indo por aqui, (${TROPECO}|não dá para fechar o piso inteiro)\\.`,
    conclusao: 'Dá para tirar só este pedaço e continuar dali\\.',
  },
};

function confereTextos(dica: Dica, cores: number) {
  const protegido = (s: string) => s.replace(/[()]/g, '\\$&');
  const cor = protegido(NOMES[dica.cor]);
  const outra = `(${NOMES.slice(0, cores).map(protegido).join('|')})`;
  for (const parte of ['onde', 'porque', 'conclusao'] as const) {
    const molde = FRASES[dica.tipo][parte].replaceAll('{cor}', cor).replaceAll('{Cor}', maiuscula(cor)).replaceAll('{outra}', outra);
    expect(dica[parte]).toMatch(new RegExp(`^${molde}$`));
  }
}

/* ------------------------------------------------------------------ O que é uma dica certa */

const ligacoes = (solucao: readonly Caminho[]) =>
  new Set(solucao.flatMap((c) => c.slice(1).map((b, j) => `${Math.min(c[j], b)}-${Math.max(c[j], b)}`)));
const tem = (certas: ReadonlySet<string>, a: number, b: number) => certas.has(`${Math.min(a, b)}-${Math.max(a, b)}`);
const comecaIgual = (c: Caminho, inteiro: Caminho) => c.every((casa, j) => inteiro[j] === casa);

/** Um passo: sai de uma peça ou ponta, anda pelo menos uma casa e só diz verdades. */
function conferePasso(n: number, solucao: readonly Caminho[], caminhos: readonly Caminho[], dica: Dica) {
  const s = solucao[dica.cor];
  const antes = caminhos[dica.cor];
  const certas = ligacoes(solucao);
  expect(dica.tipo).toBe('passo');
  expect(dica.trecho.length).toBeGreaterThan(1);
  if (antes.length) expect(dica.caminho).toEqual([...antes, ...dica.trecho.slice(1)]);
  else {
    expect(dica.caminho).toEqual(dica.trecho);
    expect([s[0], s[s.length - 1]]).toContain(dica.trecho[0]);
  }
  expect(dica.trecho[0]).toBe(antes.length ? antes[antes.length - 1] : dica.caminho[0]);
  expect(comecaIgual(dica.caminho, s) || comecaIgual(dica.caminho, [...s].reverse())).toBe(true);
  for (const [a, b] of dica.apoio) expect(tem(certas, a, b)).toBe(true);
  for (const [a, b] of dica.bloqueios) expect(saoVizinhas(n, a, b) && !tem(certas, a, b)).toBe(true);
  expect(dica.conclusao.includes('chega ao seu par')).toBe(dica.caminho.length === s.length);
  expect(dica.porque.includes('pontilhado')).toBe(dica.apoio.length > 0);
  expect(dica.porque.includes('×')).toBe(dica.bloqueios.length > 0);
  // A moldura cerca a ligação da dica ou a casa que a obriga; nunca sai do tabuleiro.
  expect(dica.olhar.length).toBeGreaterThan(1);
  for (const casa of dica.olhar) expect(casa >= 0 && casa < n * n).toBe(true);
  // O que a frase diz da casa apontada tem de ser verdade.
  const [casa] = dica.olhar;
  const ehPeca = solucao.some((c) => c[0] === casa || c[c.length - 1] === casa);
  const ehPonta = caminhos.some((c) => c.length > 1 && c[c.length - 1] === casa);
  if (dica.onde.startsWith('Olhe para a peça')) expect([s[0], s[s.length - 1]]).toContain(casa);
  else if (dica.onde.startsWith('Olhe para a ponta')) expect(casa).toBe(antes[antes.length - 1]);
  else if (dica.onde.startsWith('Olhe para est')) expect(ehPeca || ehPonta).toBe(false);
  if (dica.onde.includes('canto')) expect(vizinhasDe(n)[casa]).toHaveLength(2);
  confereTextos(dica, solucao.length);
}

/** Aceita dicas até acabar, conferindo cada uma. */
function resolverSoComDicas(n: number, solucao: readonly Caminho[], comeco: readonly Caminho[]): number {
  let caminhos = comeco;
  for (let quantas = 0; quantas <= n * n; quantas++) {
    const dica = darDica(n, solucao, caminhos);
    if (!dica) {
      caminhos.forEach((c, k) => expect([[...solucao[k]], [...solucao[k]].reverse()]).toContainEqual([...c]));
      return quantas;
    }
    conferePasso(n, solucao, caminhos, dica);
    caminhos = aceitar(caminhos, dica);
  }
  throw new Error('As dicas não terminam.');
}

/** Cada cor riscada até um ponto ao acaso, a partir de uma das duas peças. */
function parcial(solucao: readonly Caminho[], sorteio: Sorteio): Caminho[] {
  return solucao.map((s) => {
    const lado = sorteio() < 0.5 ? [...s] : [...s].reverse();
    return sorteio() < 0.3 ? [] : lado.slice(0, 1 + Math.floor(sorteio() * s.length));
  });
}

/** Risca ao acaso, como quem erra: anda por casas livres, sem passar por peça de outra cor. */
function passeio(n: number, solucao: readonly Caminho[], comeco: readonly Caminho[], sorteio: Sorteio): Caminho[] {
  const caminhos = comeco.map((c) => [...c]);
  const cheias = new Set([...caminhos.flat(), ...solucao.flatMap((s) => [s[0], s[s.length - 1]])]);
  for (let k = 0; k < solucao.length; k++) {
    if (sorteio() < 0.5) continue;
    const s = solucao[k];
    const c = caminhos[k];
    if (!c.length) c.push(s[0]);
    const fim = c[0] === s[0] ? s[s.length - 1] : s[0];
    for (let passos = 1 + Math.floor(sorteio() * 6); passos > 0 && c[c.length - 1] !== fim; passos--) {
      const livres = vizinhasDe(n)[c[c.length - 1]].filter((v) => v === fim || !cheias.has(v));
      if (!livres.length) break;
      const casa = livres[Math.floor(sorteio() * livres.length)];
      cheias.add(casa);
      c.push(casa);
    }
  }
  return caminhos;
}

/* ------------------------------------------------------------------ Testes */

describe('o próximo passo', () => {
  it.each(COMBINACOES)('lado %i, nível %i: a fase se resolve inteira só aceitando dicas', PESADO, (n, nivel) => {
    for (let semente = 0; semente < (LONGO ? 60 : 2); semente++) {
      const solucao = fase(n, nivel, semente);
      expect(resolverSoComDicas(n, solucao, vazios(solucao))).toBeGreaterThan(solucao.length - 1);
    }
  });

  it('a partir de caminhos certos ao acaso, nunca vem errada nem lança erro', PESADO, () => {
    const sorteio = mulberry32(51);
    for (const [n, nivel] of COMBINACOES) {
      for (let semente = 0; semente < (LONGO ? 20 : 2); semente++) {
        const solucao = fase(n, nivel, semente);
        for (let i = 0; i < (LONGO ? 50 : 4); i++) {
          const caminhos = parcial(solucao, sorteio);
          const dica = darDica(n, solucao, caminhos);
          if (dica) conferePasso(n, solucao, caminhos, dica);
          else expect(caminhos.every((c, k) => c.length === solucao[k].length)).toBe(true);
        }
      }
    }
  });

  it('e dali também se chega ao fim', PESADO, () => {
    const sorteio = mulberry32(52);
    for (const [n, nivel] of COMBINACOES) {
      const solucao = fase(n, nivel, 7);
      resolverSoComDicas(n, solucao, parcial(solucao, sorteio));
    }
  });

  it('piso pronto: não há dica, qualquer que seja o lado de onde cada cor saiu', () => {
    const solucao = fase(6, 2, 3);
    expect(darDica(6, solucao, solucao)).toBeNull();
    expect(darDica(6, solucao, solucao.map((c, k) => (k % 2 ? [...c].reverse() : c)))).toBeNull();
  });

  it('não mexe no que recebe', () => {
    const solucao = fase(7, 3, 1);
    const caminhos = parcial(solucao, mulberry32(53));
    const copia = JSON.stringify([solucao, caminhos]);
    darDica(7, solucao, caminhos);
    expect(JSON.stringify([solucao, caminhos])).toBe(copia);
  });

  it('sem apoio e por suposição, o que a frase diz acontece mesmo', PESADO, () => {
    const comeco = { separa: 'alcança mais o seu par', semCor: 'sobra um pedaço', presa: 'uma casa fica sem saída', trombada: 'se atropelam' };
    let conferidas = 0;
    for (let semente = 0; semente < 30; semente++) {
      const solucao = fase(6, 2, semente);
      const cerebro = new Cerebro(6);
      let caminhos = vazios(solucao);
      for (let dica = darDica(6, solucao, caminhos); dica; dica = darDica(6, solucao, caminhos)) {
        if (dica.porque.startsWith('Se ') && !dica.apoio.length && !dica.bloqueios.length) {
          // Num cérebro à parte, com o mesmo tabuleiro, fechar a passagem da dica dá errado.
          cerebro.preparar(faseDe(6, solucao).pares);
          for (const c of caminhos) for (let j = 1; j < c.length; j++) cerebro.marcar(cerebro.ligacao(c[j - 1], c[j]), 1);
          cerebro.valor.forEach((v, e) => {
            if (!v && cerebro.impossivel(e)) cerebro.marcar(e, 2);
          });
          expect(cerebro.supor(cerebro.ligacao(dica.trecho[0], dica.trecho[1]), 2)).toBeGreaterThan(0);
          expect(dica.porque).toContain(comeco[cerebro.tropeco!.tipo]);
          conferidas++;
        }
        caminhos = aceitar(caminhos, dica);
      }
    }
    expect(conferidas).toBeGreaterThan(5);
  });

  it('o apoio se sustenta com o que está à vista, e a conta para imaginar é curta', PESADO, () => {
    let blocos = 0;
    for (const [n, nivel] of COMBINACOES) {
      for (let semente = 1; semente <= (LONGO ? 20 : 2); semente++) {
        const solucao = fase(n, nivel, semente);
        let caminhos = vazios(solucao);
        for (let dica = darDica(n, solucao, caminhos); dica; dica = darDica(n, solucao, caminhos)) {
          const { apoio, bloqueios } = dica;
          const imaginar = (tirado: readonly number[], contrario: 1 | 2) => {
            const cerebro = new Cerebro(n);
            cerebro.preparar(faseDe(n, solucao).pares);
            for (const c of caminhos) for (let j = 1; j < c.length; j++) cerebro.marcar(cerebro.ligacao(c[j - 1], c[j]), 1);
            for (const par of apoio) if (par !== tirado) cerebro.marcar(cerebro.ligacao(par[0], par[1]), 1);
            for (const par of bloqueios) if (par !== tirado) cerebro.marcar(cerebro.ligacao(par[0], par[1]), 2);
            const e = cerebro.ligacao(tirado[0], tirado[1]);
            return cerebro.valor[e] ? 1 : cerebro.supor(e, contrario);
          };
          // Tira um apoio e deixa os outros: o contrário dele tem de dar errado.
          for (const par of apoio) expect(imaginar(par, 2), `${n} ${nivel} ${semente} ${par}`).toBeGreaterThan(0);
          for (const par of bloqueios) expect(imaginar(par, 1), `${n} ${nivel} ${semente} ${par}`).toBeGreaterThan(0);
          blocos += apoio.length + bloqueios.length;
          if (dica.porque.startsWith('Se ')) {
            const trechos = imaginar(dica.trecho.slice(0, 2), 2);
            expect(trechos, `${n} ${nivel} ${semente} ${dica.trecho}`).toBeGreaterThan(0);
            // Já foram 33, quando o apoio que encurtava a conta era jogado fora.
            expect(trechos, `${n} ${nivel} ${semente} ${dica.trecho}`).toBeLessThanOrEqual(12);
          }
          caminhos = aceitar(caminhos, dica);
        }
      }
    }
    expect(blocos).toBeGreaterThan(20);
  });

  it('fase que não fecha por dedução é recusada com um erro claro', () => {
    // Um 5×5 de 4 cores com mais de uma solução: não há raciocínio que decida.
    const solucao = decodificar(AMBIGUA)!.solucao;
    expect(new Cerebro(5).resolver(faseDe(5, solucao).pares, Infinity)).toBeNull();
    let caminhos = vazios(solucao);
    expect(() => {
      for (let i = 0; i < 25; i++) caminhos = aceitar(caminhos, darDica(5, solucao, caminhos)!);
    }).toThrow('não fecha por dedução');
  });
});

describe('a chave', () => {
  it('é a mesma para o mesmo raciocínio, mesmo com o cérebro usado no meio', PESADO, () => {
    const sorteio = mulberry32(54);
    for (const [n, nivel] of COMBINACOES) {
      const solucao = fase(n, nivel, 4);
      const caminhos = passeio(n, solucao, parcial(solucao, sorteio), sorteio);
      const antes = darDica(n, solucao, caminhos);
      const outra = fase(n, 1, 77);
      darDica(n, outra, vazios(outra));
      expect(darDica(n, solucao, caminhos)).toEqual(antes);
    }
  });

  it('muda quando a dica é outra: nenhuma se repete ao longo da partida', PESADO, () => {
    for (const [n, nivel] of COMBINACOES) {
      const solucao = fase(n, nivel, 2);
      const chaves: string[] = [];
      let caminhos = vazios(solucao);
      for (let dica = darDica(n, solucao, caminhos); dica; dica = darDica(n, solucao, caminhos)) {
        chaves.push(dica.chave);
        caminhos = aceitar(caminhos, dica);
      }
      expect(new Set(chaves).size).toBe(chaves.length);
    }
  });
});

describe('o pedaço errado', () => {
  it('aponta o primeiro erro, e aceitar as dicas tira todos e chega ao fim', PESADO, () => {
    const sorteio = mulberry32(55);
    let comErro = 0;
    for (const [n, nivel] of COMBINACOES) {
      const solucao = fase(n, nivel, 6);
      const certas = ligacoes(solucao);
      const primeiroErro = (c: Caminho) => c.findIndex((casa, j) => j > 0 && !tem(certas, c[j - 1], casa));
      for (let i = 0; i < (LONGO ? 400 : 8); i++) {
        let caminhos = passeio(n, solucao, sorteio() < 0.5 ? vazios(solucao) : parcial(solucao, sorteio), sorteio);
        expect(caminhos.every((c) => continuo(n, c))).toBe(true);
        for (;;) {
          const cor = caminhos.findIndex((c) => primeiroErro(c) > 0);
          const dica = darDica(n, solucao, caminhos);
          if (cor < 0) break;
          comErro++;
          const c = caminhos[cor];
          const j = primeiroErro(c);
          expect(dica).toMatchObject({ tipo: 'erro', cor, trecho: c.slice(j - 1), olhar: c.slice(j - 1), caminho: j > 1 ? c.slice(0, j) : [], apoio: [], bloqueios: [] });
          confereTextos(dica!, solucao.length);
          caminhos = aceitar(caminhos, dica!);
          expect(primeiroErro(caminhos[cor])).toBe(-1);
        }
        if (i % 8 === 0) resolverSoComDicas(n, solucao, caminhos);
      }
    }
    expect(comErro).toBeGreaterThan(100);
  });

  it('chegar cedo demais ao par, deixando chão sem cor, é explicado assim', () => {
    // A Telha tinha de dar a volta pelas três linhas de cima antes de chegar à peça da ponta da linha 3.
    const solucao = decodificar('8:24LLLLLLNOOOOOONNLSLNLSLNLSLNLSSS;32LLLLLLL;40LLLLLLL;48LLLLLLL;56LLLLLLL')!.solucao;
    const caminhos = vazios(solucao);
    caminhos[0] = [24, 25, 26, 27, 28, 29, 30, 31];
    const dica = darDica(8, solucao, caminhos)!;
    expect(dica.trecho).toEqual([30, 31]);
    expect(dica.porque).toBe('Este pedaço da Telha (bola) não tem saída. Indo por aqui, sobra um pedaço de chão que nenhuma cor alcança.');
  });

  it('o erro vem antes do próximo passo, mesmo numa cor mais adiante', () => {
    const caminhos = vazios(LINHAS);
    caminhos[0] = [0, 1];
    caminhos[3] = [15, 16, 11];
    expect(darDica(5, LINHAS, caminhos)).toMatchObject({ tipo: 'erro', cor: 3, trecho: [16, 11], caminho: [15, 16], chave: 'e:3:16.11' });
  });

  it('o motivo é o deste erro, não o que sobrou da dica anterior', () => {
    // A Telha entrou na peça do Anil, o que a tela não deixa, mas um save estragado pode trazer.
    const caminhos = vazios(LINHAS);
    caminhos[0] = [0, 5];
    const solucao = fase(5, 2, 1);
    let outros = vazios(solucao);
    for (let dica = darDica(5, solucao, outros); dica; dica = darDica(5, solucao, outros)) {
      expect(darDica(5, LINHAS, caminhos)!.porque).toBe('Este pedaço da Telha (bola) não tem saída. Indo por aqui, os caminhos se atropelam.');
      outros = aceitar(outros, dica);
    }
  });
});

describe('os textos', () => {
  it('ao longo de muitas fases aparecem todas as frases', PESADO, () => {
    const vistas = new Set<string>();
    const guardar = (dica: Dica) => {
      for (const frase of [...dica.onde.split(/(?<=\.) /), ...dica.porque.split(/(?<=\.) /)]) {
        vistas.add(frase.replace(/\b[ao] [\p{L}]+ \([\p{L}]+\)/giu, '{cor}').replace(/\bd\{cor\}|\bd[ao] [\p{L}]+ \([\p{L}]+\)/giu, 'de {cor}'));
      }
    };
    const sorteio = mulberry32(56);
    for (const [n, nivel] of COMBINACOES) {
      for (let semente = 0; semente < 3; semente++) {
        const solucao = fase(n, nivel, semente);
        const errado = darDica(n, solucao, passeio(n, solucao, vazios(solucao), sorteio));
        if (errado) guardar(errado);
        let caminhos = vazios(solucao);
        for (let dica = darDica(n, solucao, caminhos); dica; dica = darDica(n, solucao, caminhos)) {
          guardar(dica);
          caminhos = aceitar(caminhos, dica);
        }
      }
    }
    const todas = [...vistas].join('\n');
    for (const pedaco of [
      'Olhe para a peça de {cor}.', 'Olhe para a ponta de {cor}.', 'Olhe para este canto.', 'Olhe para esta casa.', 'Olhe para perto de {cor}.',
      'Olhe para o caminho de {cor}.', 'Ele só tem dois vizinhos', 'Ela só tem duas saídas', 'O caminho que chega aqui',
      'O trecho pontilhado', 'Os trechos pontilhados', 'Pela passagem com ×', 'As passagens com ×', 'não alcança mais o seu par',
      'uma casa fica sem saída', 'os caminhos se atropelam', 'não dá para fechar o piso inteiro',
    ]) {
      expect(todas).toContain(pedaco);
    }
  });
});
