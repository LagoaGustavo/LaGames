import { describe, expect, it } from 'vitest';
import { LONGO, PESADO } from '../provas/longo';
import { formacaoDeMentira, reproduzir } from '../provas/mesa';
import { embaralhar, mulberry32 } from './aleatorio';
import { FORMACOES, FORMACOES_DA_V1, formacaoPorId } from './formacoes';
import { mesaCheia, type Formacao } from './geometria';
import { criarBusca, gerar, terminarBusca } from './gerador';
import { NIVEIS, VERSOES, armadilha, regrasDaVersao, type Nivel } from './niveis';
import { temSaida } from './saida';

const V1 = regrasDaVersao(1);
/** As únicas que têm Médio e Difícil. */
const DA_V1 = [...FORMACOES_DA_V1.curta, ...FORMACOES_DA_V1.media];
const mesaDe = (f: Formacao, nivel: Nivel, semente: number, teto?: number) => terminarBusca(criarBusca(f, nivel, mulberry32(semente), 1, teto));

/**
 * As mesas do protótipo medido, com a mesma semente, um algarismo de base 36 por peça. Foram geradas por ele, não por este
 * código. Só mudam se a versão 1 for quebrada, e aí os desafios passados mudam junto.
 */
const DO_PROTOTIPO: [string, Nivel, number, string][] = [
  ['curta-janela', 'facil', 7, 'admo7gx4g6tq7rqyxt8o3rn1alff1bm35546dnbyzccl28z2'],
  ['curta-janela', 'facil', 20261223, 'x6k84xp2yy3fth2nkj69qzamb39fzuhcacpm8utrnrs4qsjb'],
  ['curta-janela', 'medio', 7, '5w49vi7eu4842y7y8bb87v4au8uec2c51i7591ak5jeeukwj'],
  ['curta-janela', 'medio', 20261223, 'hbu7h7kwk7uaf7600mxzcatxzeeyzbtywpeczpfmc6effc66'],
  ['curta-janela', 'dificil', 7, 'y333w0lwowk017vo7yptv1kv7ywtyol0l1tl3o0p1tpkkvp7'],
  ['curta-janela', 'dificil', 20261223, 'uc57pp158gu588hngtcng7ycny571p1chh8pug7uy1ntthty'],
  ['curta-laco', 'facil', 7, 'spzo2o865dk9nhi26nhmw97x1d1ic3p5kxsm78z34wu4ubvbcv'],
  ['curta-laco', 'facil', 20261223, '4ud4zn3g2mt2h9bguvxdjqwl7thyc9jqwa73bayzmsxpsnlpvc'],
  ['curta-laco', 'medio', 7, '81n9ky29cinbdnbk12nrxrz8dyzl2hik0083lxkchoo8rc32cr'],
  ['curta-laco', 'medio', 20261223, 'mgnmpszm69x6bjfmg8sndbnclxbvojdbnzlzfzvp9xsaxsca8o'],
  ['curta-laco', 'dificil', 7, 'y7jgq5j9ciyhrq9ghy9zciqczq9i885hgc7ir5jhg8rzjy5r8z'],
  ['curta-laco', 'dificil', 20261223, '0728hsh6fdvl76sv6hld2f0f767cd8hylfsc8lsy0cdy8y02c2'],
  ['curta-pipa', 'facil', 7, 'amdgxog6t74o7xqry3553aqt1fnmfb41r8nd6blclc82zzy2'],
  ['curta-pipa', 'facil', 20261223, '6kxx8p2f43ytahynk92czbqha39f6jzcup8utmrnrs4msqjb'],
  ['curta-pipa', 'medio', 7, '79pp1np7ctdnt163akyyk76chtm9thdh3dmp7hfrfrd122a1'],
  ['curta-pipa', 'medio', 20261223, 'b5t0qib46kjqv2w560fwnky2iwf0jkvn0zz455wkt6ttxy6x'],
  ['curta-pipa', 'dificil', 7, 'mmfepisjmfsnes0ttfgi3nt3eng0peggns0t0pji33fpmijj'],
  ['curta-pipa', 'dificil', 20261223, 'ek1te1ttcy1p0kecjxpk0pgjjcj0xa0gcaykgtyaxegpx1ay'],
  ['curta-balaio', 'facil', 7, 'dmgg6xoqatx745oqry73f1tfbn34a1m5nb8r6dlyclcz2z82'],
  ['curta-balaio', 'facil', 20261223, 'x6xk8pfj2yty364k92haznbmhca3fqz9upm8uctrnsr4qsjb'],
  ['curta-balaio', 'medio', 7, '7q7xb7bnpkfqbyvkfjfaw7wybnnxsjnaj3kps3fd8keev8dj'],
  ['curta-balaio', 'medio', 20261223, 'c5eo4v9n9fkbumuib626mku52dnek4ikqo5qfvdvccv25cu2'],
  ['curta-balaio', 'dificil', 7, 'sbfvdfpdzeette1z4tfts91941bb9s4zd41fbedpzps9vpvv'],
  ['curta-balaio', 'dificil', 20261223, 'iihik313u6u6k1g7nannan67l161gkihl3ukhhll3a7gu7ga'],
  ['media-ilha', 'facil', 7, 's1ql6bi2gor29klog9is8eq4n487xw03zjwrpu6h1nxupkae507z3ymyftav5fmvbdtcdjhc'],
  ['media-ilha', 'facil', 20261223, 'pm7r2qcr01jwb7eaia4ikyyk3dwt3g8zevc8gz65lu901j69suslmhpbonvhdfxnq2t5fxo4'],
  ['media-ilha', 'medio', 7, 'wmjbe6nzwqrfgr9nrmojc3wjhlk3cz89lfwqrdjmaphdpuxsu8kmouiagxu6gsz6xzi6gbex'],
  ['media-ilha', 'medio', 20261223, '5nl9pqc7a7kiqt6y3y1p309fx6t1a46ktjcl34j04p3f88nldxip262ublt54onnbdqduqod'],
  ['media-ilha', 'dificil', 7, 'mhufnqyycfz3n1g72yd2qozgfh2ud3ciuhif77gcp1iyhdc1oo1omgpupq72zmzimn3qn3pd'],
  ['media-ilha', 'dificil', 20261223, 'rmimc1flaa1ngjkm5g5j7iimnbfgp5fhnfbh7np5kl1clikjh4k74lr41prj7pg4bcrhbaca'],
  ['media-sanfona', 'facil', 7, '528bept4bglo9q8gc9h42uahrvldzrdofk63eucq5jzfaiktssy7yvi00m171pwjxmw63x'],
  ['media-sanfona', 'facil', 20261223, 's2qiay8wi7mlzq565m9j7xjrlpwbhp1xr4kz6vay4cvgnng1d02huoosb0t3e9tkd83euc'],
  ['media-sanfona', 'medio', 7, 'g1bqckxy0h871dkb0hlilq8vb4cdis9588lw6a7b51e94have1xo6ajhmmsmwydomgjdla'],
  ['media-sanfona', 'medio', 20261223, '58lgi3uxgdfzoli4ifjodhovzzx26zahvnbo4si3n1saccaalp867hh52p5vkj5bluvk71'],
  ['media-sanfona', 'dificil', 7, 'prca53ekav1qgmcvygckrkoc1o1y51yqvprs5kymp35voapeiiq0qoaees0003g3msgrsm'],
  ['media-sanfona', 'dificil', 20261223, 'wfsmfgoel1wwjeexfm1mnfd0axlsnj60doallceccgj1owokmx06knakncxgkdaj1gd066'],
  ['media-portao', 'facil', 7, '1qlb6si22gr9i9kol4qson74e8rugxxn830wwjhz6pu1k5ap07yez3fytm5mbvfvadctdjhc'],
  ['media-portao', 'facil', 20261223, 'p72mr0crjkeqwb7k1ia4yuyliad3u3etwcz8g998vgz615j0s2slmponvhbhdxfnqt56fxo4'],
  ['media-portao', 'medio', 7, 'oy2kzf63g5kvjzgg3pj4surpc2psc71w0yennog76pvqzre56szqf6o7d0ttu4dswf7o1yyf'],
  ['media-portao', 'medio', 20261223, 'lfn6yak8n6avziutyupix8ltkvk2xl2px1wkz1hqfwfup0mz5ulzqf3bc0sttxqcmhsqb3p5'],
  ['media-portao', 'dificil', 7, 'op2gt6j6c1je3181jk8kbd2ncddgcnpeclott1pbz28n8t2dpnkje6e3gzzlb6bklzo3ol3g'],
  ['media-portao', 'dificil', 20261223, 'jzbe6lubgt1bv6fsshgf564e6lj5jxxfhhebezvs4u52g1ft5x22ghs1421ztlv4xjvutulz'],
  ['media-quintal', 'facil', 7, '1qlg26bi2rook99lg4ie88qs473hjaeyy0nxurw56wpxn1mb0kup75zfszv3tmjfvadtcdhc'],
  ['media-quintal', 'facil', 20261223, 'm7r0kj2crai1ye7aikl3bp3zwet8wqdcm8gy1gz6099j6bhsuusldvh245opvtxnnfq5xfo4'],
  ['media-quintal', 'medio', 7, '2ul66vdtufpcad523vr92toj1ct2wpt6w9rrynayl1al6l5apnf3rogpkw7jhwg0q0qh7kdd'],
  ['media-quintal', 'medio', 20261223, 'hlhxbvn3iwx553gcbkft2h2mtitqz2pihvmbfmwgt2nkmcivzovbop8qrds8spj18j8lr1dp'],
  ['media-quintal', 'dificil', 7, 'dph797lpazdb29d27zcga15g17pd2b1aipqlhrhhqircu2abgb9ulq5z5ruq5uzgcr19iicl'],
  ['media-quintal', 'dificil', 20261223, 'ptted1dkxapersjlusuxjenan1zankz1rdulslxbdbjlpu1nbxpsrej600ab0r66kk6zttz0'],
];

describe('as mesas', () => {
  it('são as do protótipo, para as mesmas sementes', PESADO, () => {
    for (const [id, nivel, semente, faces] of DO_PROTOTIPO) {
      const mesa = mesaDe(formacaoPorId(id)!, nivel, semente);
      expect(mesa.formacao).toBe(id);
      expect(mesa.faces.map((d) => d.toString(36)).join(''), `${id} ${nivel} ${semente}`).toBe(faces);
    }
    expect(DO_PROTOTIPO.length).toBe(DA_V1.length * NIVEIS.length * 2);
  });

  it('cada desenho sai 2 ou 4 vezes, e a quantidade de quartetos é a do nível', PESADO, () => {
    for (const [id, nivel, , texto] of DO_PROTOTIPO) {
      const vezes = new Map<string, number>();
      for (const d of texto) vezes.set(d, (vezes.get(d) ?? 0) + 1);
      expect([...vezes.values()].every((v) => v === 2 || v === 4)).toBe(true);
      expect([...vezes.values()].filter((v) => v === 4).length).toBe(V1.faixas[nivel].quartetos(formacaoPorId(id)!.n));
    }
  });

  it('todas têm saída, refeita jogada a jogada pela regra', PESADO, () => {
    const sorteio = mulberry32(20261223);
    for (const f of FORMACOES) {
      for (const nivel of NIVEIS) {
        for (let k = 0; k < (LONGO ? 1000 : 12); k++) {
          const faces = gerar(f, V1.faixas[nivel].quartetos(f.n), sorteio);
          const { tem, ordem } = temSaida(f, faces, mesaCheia(f));
          expect(tem).toBe(true);
          expect(reproduzir(f, faces, mesaCheia(f), ordem)).toBeNull();
        }
      }
    }
    for (const [id, , , texto] of DO_PROTOTIPO) {
      const f = formacaoPorId(id)!;
      const faces = [...texto].map((d) => parseInt(d, 36));
      expect(reproduzir(f, faces, mesaCheia(f), temSaida(f, faces, mesaCheia(f)).ordem)).toBeNull();
    }
  });

  it('formação que não desmonta é erro, não laço sem fim', () => {
    const torre = formacaoDeMentira('torre', [[0, 0, 0], [0, 0, 1]]);
    expect(() => mesaDe(torre, 'facil', 1)).toThrow('não desmonta');
  });
});

describe('a faixa do nível', () => {
  /** Refaz a busca passo a passo e diz a armadilha de cada mesa sorteada. */
  function armadilhas(f: Formacao, nivel: Nivel, semente: number): { notas: number[]; ultima: readonly number[] } {
    const { quartetos, de, ate } = V1.faixas[nivel];
    const sorteio = mulberry32(semente);
    const notas: number[] = [];
    for (;;) {
      const faces = gerar(f, quartetos(f.n), sorteio);
      notas.push(armadilha(f, faces, V1, sorteio));
      const nota = notas[notas.length - 1];
      if ((nota < de || nota > ate) && notas.length < V1.teto) continue;
      const mapa = embaralhar(Array.from({ length: 36 }, (_, i) => i), sorteio);
      return { notas, ultima: faces.map((d) => mapa[d]) };
    }
  }

  it('a mesa entregue é a primeira que caiu na faixa', PESADO, () => {
    for (const f of DA_V1) {
      for (const nivel of ['medio', 'dificil'] as const) {
        const { de, ate } = V1.faixas[nivel];
        for (let semente = 500; semente < (LONGO ? 550 : 501); semente++) {
          const { notas, ultima } = armadilhas(f, nivel, semente);
          const nota = notas[notas.length - 1];
          expect(nota >= de && nota <= ate, `${f.id} ${nivel} ${semente}: ${nota}`).toBe(true);
          expect(mesaDe(f, nivel, semente).faces).toEqual(ultima);
        }
      }
    }
  });

  it('medida de novo, com outro acaso: Médio trava de vez em quando, Difícil na maior parte', PESADO, () => {
    const sorteio = mulberry32(99);
    const trava = (nivel: Nivel) => {
      const mesas = DO_PROTOTIPO.filter((m) => m[1] === nivel);
      const soma = mesas.reduce((s, [id, , , texto]) => s + armadilha(formacaoPorId(id)!, [...texto].map((d) => parseInt(d, 36)), V1, sorteio), 0);
      return soma / (mesas.length * V1.partidas);
    };
    expect(trava('facil')).toBe(0);
    expect(trava('medio')).toBeGreaterThan(0.1);
    expect(trava('medio')).toBeLessThan(0.35);
    expect(trava('dificil')).toBeGreaterThan(0.5);
  });

  it('no teto, vale a mesa mais perto da faixa; no empate, a primeira', () => {
    // Nesta semente o teto de 6 chega antes da faixa, com empate. Todas abaixo de 11: a mais perto é a maior.
    const f = formacaoPorId('curta-janela')!;
    const semente = 328;
    const notas = armadilhas(f, 'dificil', semente).notas.slice(0, 6);
    expect(notas).toEqual([2, 9, 0, 0, 9, 2]);
    const melhor = 1;
    const busca = criarBusca(f, 'dificil', mulberry32(semente), 1, 6);
    const respostas = Array.from({ length: 6 }, () => busca.tentar());
    expect(respostas.slice(0, 5)).toEqual([null, null, null, null, null]);

    // A mesma mesa, a menos da troca de desenhos do fim.
    const sorteio = mulberry32(semente);
    let faces: number[] = [];
    for (let k = 0; k <= melhor; k++) {
      faces = gerar(f, 12, sorteio);
      if (k < melhor) armadilha(f, faces, V1, sorteio);
    }
    const iguais = (l: readonly number[]) => l.map((d) => l.indexOf(d));
    expect(iguais(respostas[5]!.faces)).toEqual(iguais(faces));
  });

  it('quase nunca chega perto do teto', PESADO, () => {
    let mais = 0;
    for (const f of DA_V1) {
      for (let semente = 0; semente < (LONGO ? 150 : 2); semente++) {
        for (const nivel of ['medio', 'dificil'] as const) mais = Math.max(mais, armadilhas(f, nivel, semente).notas.length);
      }
    }
    expect(mais).toBeLessThan(200);
    if (LONGO) console.log(`Mais sorteios até cair na faixa: ${mais} de ${V1.teto}`);
  });

  it('toda versão da tabela gera mesa em todas as suas formações', () => {
    for (const v of VERSOES) {
      for (const f of [...v.formacoes.curta, ...v.formacoes.media]) {
        expect(terminarBusca(criarBusca(f, 'facil', mulberry32(3), v.versao)).faces.length).toBe(f.n);
      }
    }
  });
});
