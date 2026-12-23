import { describe, expect, it } from 'vitest';
import { mulberry32 } from './aleatorio';
import { MENOR_CAMINHO, TAMANHOS, codificar, continuo, saoVizinhas, type Caminho, type Tamanho } from './geometria';
import { TETO_DE_TENTATIVAS, buscaComSorteio, cerebroDe, cobrir, criarBusca, terminarBusca, type Resultado } from './gerador';
import { ALGORITMO, NIVEIS, PARES, niveisDe, nivelDaNota, type Nivel } from './niveis';

/** Rodadas longas só à mão: CONNECT_LONGO=1 npx vitest run src/games/connect/motor. */
const LONGO = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.CONNECT_LONGO === '1';
/** Com a cobertura ligada fica várias vezes mais lento. */
const PESADO = { timeout: LONGO ? 1_800_000 : 60_000 };

const COMBINACOES = TAMANHOS.flatMap((n) => niveisDe(n).map((nivel) => [n, nivel] as const));
const gerar = (n: Tamanho, nivel: Nivel, semente: number) => terminarBusca(criarBusca(n, nivel, semente));

/** Duas casas vizinhas do mesmo caminho têm de ser seguidas nele. */
function encostaNeleMesmo(n: number, c: Caminho): boolean {
  return c.some((casa, i) => c.some((outra, j) => j > i + 1 && saoVizinhas(n, casa, outra)));
}

function confereCobertura(n: number, solucao: readonly Caminho[], menor = MENOR_CAMINHO) {
  expect(solucao.flat().sort((a, b) => a - b)).toEqual(Array.from({ length: n * n }, (_, i) => i));
  for (const c of solucao) {
    expect(c.length).toBeGreaterThanOrEqual(menor);
    expect(continuo(n, c)).toBe(true);
    expect(encostaNeleMesmo(n, c)).toBe(false);
  }
}

function confereResultado(n: Tamanho, r: Resultado) {
  confereCobertura(n, r.solucao);
  expect(r.n).toBe(n);
  expect(r.solucao.length).toBeGreaterThanOrEqual(PARES[n][0]);
  expect(r.solucao.length).toBeLessThanOrEqual(PARES[n][1]);
  expect(nivelDaNota(r.nota)).toBe(r.nivel);
}

describe('cobrir', () => {
  it('cobre tudo, com o número de caminhos pedido e sem nenhum encostar nele mesmo', () => {
    const sorteio = mulberry32(41);
    for (const n of TAMANHOS) {
      for (let pares = PARES[n][0]; pares <= PARES[n][1]; pares++) {
        let feitas = 0;
        for (let i = 0; i < 200 && feitas < 25; i++) {
          const solucao = cobrir(n, pares, sorteio);
          if (!solucao) continue;
          feitas++;
          expect(solucao).toHaveLength(pares);
          confereCobertura(n, solucao);
        }
        expect(feitas).toBe(25);
      }
    }
  });

  it('respeita outro comprimento mínimo', () => {
    const sorteio = mulberry32(42);
    let feitas = 0;
    for (let i = 0; i < 300; i++) {
      const solucao = cobrir(6, 5, sorteio, 5);
      if (!solucao) continue;
      feitas++;
      confereCobertura(6, solucao, 5);
    }
    expect(feitas).toBeGreaterThan(5);
  });

  it('pedido impossível devolve null, sem travar', () => {
    // Um caminho só que cobre o 5×5 sempre encosta nele mesmo; 25 casas não dão 9 caminhos de 3.
    for (let semente = 0; semente < 20; semente++) {
      expect(cobrir(5, 1, mulberry32(semente))).toBeNull();
      expect(cobrir(5, 9, mulberry32(semente))).toBeNull();
    }
  });
});

describe('a busca', () => {
  it.each(COMBINACOES)('lado %i, nível %i: entrega o tamanho e o nível pedidos, bem formados', PESADO, (n, nivel) => {
    for (let semente = 100; semente < (LONGO ? 400 : 103); semente++) {
      const r = gerar(n, nivel, semente);
      expect(r.nivel).toBe(nivel);
      confereResultado(n, r);
    }
  });

  it('mesma semente, mesmo resultado, mesmo com o cérebro usado por outras buscas no meio', () => {
    for (const nivel of NIVEIS) {
      const sozinha = gerar(7, nivel, 5);
      // Duas buscas iguais e uma diferente, uma tentativa de cada vez, no mesmo cérebro.
      const a = criarBusca(7, nivel, 5);
      const b = criarBusca(7, nivel, 5);
      const outra = criarBusca(7, 4, 99);
      let [ra, rb]: (Resultado | null)[] = [null, null];
      while (!ra || !rb) {
        ra ??= a.tentar();
        outra.tentar();
        cerebroDe(7).supor(3, 1); // e alguém deixa o cérebro no meio de uma conta
        rb ??= b.tentar();
      }
      expect(ra).toEqual(sozinha);
      expect(rb).toEqual(sozinha);
    }
  });

  it('sementes diferentes dão fases diferentes', () => {
    const fases = Array.from({ length: 40 }, (_, semente) => codificar(6, gerar(6, 2, semente).solucao));
    expect(new Set(fases).size).toBe(40);
  });

  it('há um cérebro por tamanho, reaproveitado', () => {
    expect(cerebroDe(6)).toBe(cerebroDe(6));
    expect(cerebroDe(6)).not.toBe(cerebroDe(7));
    expect(cerebroDe(7).casas).toBe(49);
  });
});

describe('o teto de tentativas', () => {
  it('desce um nível a cada teto estourado, até o Fácil', () => {
    const niveis = new Set<Nivel>();
    for (let semente = 0; semente < 60; semente++) {
      const r = terminarBusca(buscaComSorteio(6, 4, mulberry32(semente), 2));
      expect(r.nivel).toBe(Math.max(1, 4 - Math.floor((r.tentativas - 1) / 2)));
      confereResultado(6, r);
      niveis.add(r.nivel);
    }
    expect([...niveis].sort((a, b) => a - b)).toEqual([1, 2, 3, 4]);
  });

  it('se nada serve em nível nenhum, cada tentativa termina: quem chama pode desistir', () => {
    const busca = buscaComSorteio(5, 4, () => 0, 3); // um sorteio viciado que nunca cobre
    for (let i = 0; i < 50; i++) expect(busca.tentar()).toBeNull();
  });

  it('conta as tentativas a partir de 1, com o teto do plano', () => {
    expect(TETO_DE_TENTATIVAS).toBe(3000);
    const busca = criarBusca(5, 1, 8);
    let vezes = 0;
    let r: Resultado | null = null;
    while (!r) {
      r = busca.tentar();
      vezes++;
    }
    expect(r.tentativas).toBe(vezes);
  });
});

/**
 * Foto: estas sementes têm de dar sempre estas fases. Se este teste falhar, o algoritmo mudou:
 * o desafio do dia deixaria de ser o mesmo entre celulares. Só refaça a foto subindo o ALGORITMO.
 */
const FOTO: [Tamanho, Nivel, number, number, string][] = [
  [5, 1, 1, 0, '5:0LLSSLS;9SSS;4OS;11SL;6OSSSLLL'],
  [5, 1, 2026, 0, '5:23ONONNNLLLSSO;0SSSSL;8OS;18LS'],
  [5, 2, 1, 1, '5:0SSSL;1SSLS;7NLLSSSS;20LLLNNN'],
  [5, 2, 2026, 1, '5:6SOSSLLLLN;12NNLLSS;8SSOO;1OS'],
  [6, 1, 1, 0, '6:0LLLL;6LS;8LLLN;12SLLNLLSS;17SSSOOOO;21SOOOS'],
  [6, 1, 2026, 0, '6:7LSSO;6NLL;10SLSSS;13OSSLLL;30LLLLNNONNNLLS'],
  [6, 2, 1, 1, '6:0LLLLSS;5SSSSO;9OOOSSSS;19SSL;13LSSLSLL;22ON'],
  [6, 2, 2026, 1, '6:1LSLSSLS;3LSS;0SL;30NNNLLSS;19SSL;27SLLNNNNN'],
  [6, 3, 1, 3, '6:1OSSSSSLLNN;7LNLLLSSOSSS;10OSSSS;14OSS;23SS'],
  [6, 3, 2026, 3, '6:14NOOSSSL;0LLLSSSSLLN;11SOS;5OS;13SLSSOO;33LL'],
  [6, 4, 1, 4, '6:1LLLL;12NN;25LNNNLLLS;15SSL;16SLSSOOOOONNLNN'],
  [6, 4, 2026, 4, '6:0SSSLLLSL;14ONNLLLS;5SSSSSOOOOO;8LSLS;24LL'],
  [7, 1, 1, 0, '7:0SSSSLS;16NNLLLLSSOO;1SSS;12OOSSOSSSLLNLNLN;41SO;26OSOS;43ON'],
  [7, 1, 2026, 0, '7:0SSSSLLLSSOOO;22NNNLLLL;6SOOSO;10OSSLLLNL;27SOOSSL;35LL;40LS'],
  [7, 2, 1, 1, '7:1LSSSLLNLLSSSSOOOOOO;17NNLL;14SSSLLLL;6SOO;0SLSSSLLL;26SS'],
  [7, 2, 2026, 1, '7:3OOOSSLSSSLLLSLLNNNN;8LSSSL;24NNLNLLS;18SSLS;21SSSLLL;12SS'],
  [7, 3, 1, 3, '7:9NOOSSSLSS;6OOOSSLLSSLSSOO;11LLSS;37NNNON;28SSLLLNN;24LSSL'],
  [7, 3, 2026, 3, '7:39SOOONNLNNNNOOSS;4SL;5LSSOOSSLSS;8SSOSSS;26LSSS;37LNNNNN'],
  [7, 4, 1, 5, '7:21SS;39ONNNNNOOOSSLSSSSO;4SSSSLS;6OSSS;8LSSSSSLLLLNNNNN'],
  [7, 4, 2026, 5, '7:6OOOOOOSSSSSSLL;8SSLLLSSL;9SL;12LSS;36NLL;37LSLLLNNONNONO'],
  [8, 1, 1, 0, '8:2OOSSLSSLS;9LLNLLLLSSSSSSSOOOO;14SO;18SL;19LNL;24SSLS;37SOS;53LNNNOOSOSSOSOON'],
  [8, 1, 2026, 0, '8:9SLLNLLNL;4OOS;1OSSSSLSLSSOO;7SO;25LSLSSSLLLLNNNNNOOO;27LLLSS;36SS;37SSL;40SL'],
  [8, 2, 1, 1, '8:9SS;19NLLLS;21OSOONNNLLLLLSSSO;1OSSSSLLLLSLSL;29SLL;46LSSOOON;50NO;49ON;56LLLNN'],
  [8, 2, 2026, 1, '8:46ONONNOOOONNLLLL;29NNNLLSSS;9LLL;14SS;44ONNOOOSSLS;33LSS;57ON;51LLLLNNO;58LLLLL'],
  [8, 3, 1, 3, '8:8LLS;0LLLLLLL;25LLNNLLLLSSSSSSOOOONONOOSS;17OSSLLLLNN;21SSSSL;22SSS;49SL;43LS'],
  [8, 3, 2026, 3, '8:7SSOONO;9SOSS;39NOO;38OSSO;27SOS;54NL;49LLNLNNNONNLLLS;55SOOOOOOONNLNNLNNNOOS'],
  [8, 4, 1, 4, '8:48SLLLNNONNNOONNLL;9LLNLLLLS;20LSLSS;24LS;19SS;32SLSL;37SSLLNNNNONOO;28SSSSLLL'],
  [8, 4, 2026, 5, '8:9LLNLLSS;14SSO;19OOONNLL;12SSOOOOSSLS;6LSSSS;33LSSLLLL;35SLL;48SLLLLLLLNNONOO'],
  [9, 1, 1, 0, '9:10LLNLLLLLSSSOOOSOSSSOO;2OOSSL;47LNNLNNLL;54NLNLNNL;23LLN;28OS;80OONNNNLLSS;52SSL;63LNLL;72LLLLLNNN'],
  [9, 1, 2026, 0, '9:9SSLL;0LSS;4OOSSLSLLSLSSSS;80NNNNONONONNLLLS;12LS;15LSLS;56SSOONNNNLLLLSL;76LNNOONOOSS;52SSS;75NL'],
  [9, 2, 1, 1, '9:4OOOOSSSSSSS;10LSSSSLSLLLLLNNONN;8OOOSOOSSLLSLSL;15LLSS;19SSSSSSO;22LLS;39LSL;56SSLLL;66LLLSL;70LS'],
  [9, 2, 2026, 1, '9:0LLLLLLLLSSS;42NNOONOOOOSSSSSSSLLL;14LLSS;28SS;19LSSLLLSLL;21SLL;65LN;43LS;64NLNLLSSSLLNL;68NLLLSSO'],
  [9, 3, 1, 3, '9:68OOOSOONNNNNNNNLLLLLSLS;10SLLSSOS;11LLSLSLSLLNNNNOO;16SS;46NNL;41ON;58LLLS;64NLLNLLLLLSSSOON;75LL'],
  [9, 3, 2026, 2, '9:0LLSSOSSLLLSSS;5OOSSSO;14OSSLSSSS;10OSSSSLSS;23LLN;33SSS;52NN;57SSLLLNLNLNNNNNNOOS;48OSSSOONN;71SO'],
  [9, 4, 1, 6, '9:0LLLLSLLL;5LLLSSOO;10OSSLLLNLLSLLLSSSS;12OSO;41LLSSS;55NLL;39OOOSSSSLLLNLNL;64LNL;68SO;80OONNNOONN'],
  [9, 4, 2026, 6, '9:27NNNLLLSSOSS;13SLSLLLSSSSOOOSOOONONNL;11OSSSOSSSSL;4LSLL;24LLNNOO;39NL;48SO;59NL;60LNNOOOSSSO;78LL'],
];

describe('foto do algoritmo 1', () => {
  it('é a versão da foto', () => expect(ALGORITMO).toBe(1));

  it.each(FOTO)('lado %i, nível %i, semente %i', (n, nivel, semente, nota, texto) => {
    const r = gerar(n, nivel, semente);
    expect(codificar(n, r.solucao)).toBe(texto);
    expect(r.nota).toBe(nota);
  });
});
