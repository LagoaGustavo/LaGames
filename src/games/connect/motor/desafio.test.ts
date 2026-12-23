import { describe, expect, it } from 'vitest';
import { PRIMEIRO_DIA, criarBuscaDoDia, dataLocal, diasDoMes, ehData, sementeDoDia, sorteioDoDia } from './desafio';
import { codificar, type Tamanho } from './geometria';
import { terminarBusca } from './gerador';
import { NIVEIS, type Nivel } from './niveis';

/** Os dias seguidos a partir de `data`, contados à mão, sem Date. */
function diasSeguidos(data: string, quantos: number): string[] {
  let [ano, mes, dia] = data.split('-').map(Number);
  const dias: string[] = [];
  while (dias.length < quantos) {
    dias.push(`${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`);
    if (++dia > diasDoMes(ano, mes)) {
      dia = 1;
      if (++mes > 12) {
        mes = 1;
        ano++;
      }
    }
  }
  return dias;
}

describe('datas', () => {
  it('dias de cada mês, com os anos bissextos', () => {
    expect(Array.from({ length: 12 }, (_, i) => diasDoMes(2027, i + 1))).toEqual([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
    expect([2024, 2000, 2100, 2026].map((ano) => diasDoMes(ano, 2))).toEqual([29, 29, 28, 28]);
  });

  it('aceita só datas que existem', () => {
    for (const boa of [PRIMEIRO_DIA, '2026-12-31', '2028-02-29', '2027-04-30']) expect(ehData(boa), boa).toBe(true);
    const ruins = [
      '2027-02-29', '2100-02-29', '2027-04-31', '2027-00-10', '2027-13-10', '2027-01-00', '2027-01-32', '2027-1-1', '22/12/2026',
      '2026-12-22T00:00', ' 2026-12-22', '2026-12-22\n', '', '٢٠٢٦-12-22', null, undefined, 20261222, new Date(2026, 11, 22), ['2026-12-22'],
    ];
    for (const ruim of ruins) expect(ehData(ruim), String(ruim)).toBe(false);
  });

  it('data inválida é recusada em todas as portas', () => {
    for (const ruim of ['2027-02-29', 'hoje', '']) {
      expect(() => sementeDoDia(ruim)).toThrow('AAAA-MM-DD');
      expect(() => sorteioDoDia(ruim)).toThrow('AAAA-MM-DD');
      expect(() => criarBuscaDoDia(ruim)).toThrow('AAAA-MM-DD');
    }
  });

  it('perto da meia-noite, vale o dia do celular', () => {
    expect(dataLocal(new Date(2026, 11, 22, 0, 0, 0))).toBe('2026-12-22');
    expect(dataLocal(new Date(2026, 11, 22, 21, 30))).toBe('2026-12-22'); // em UTC, no Brasil, já é 23
    expect(dataLocal(new Date(2026, 11, 22, 23, 59, 59, 999))).toBe('2026-12-22');
    expect(dataLocal(new Date(2026, 11, 31, 24, 0))).toBe('2027-01-01');
    expect(dataLocal(new Date(2027, 2, 5, 12, 0))).toBe('2027-03-05');
    expect(ehData(dataLocal(new Date(1970, 0, 2)))).toBe(true);
  });
});

describe('o sorteio do dia', () => {
  const DIAS = diasSeguidos(PRIMEIRO_DIA, 1461); // quatro anos

  it('só dá 6×6 a 9×9, com tamanhos e níveis bem espalhados', () => {
    const vezes = new Map<string, number>();
    for (const data of DIAS) {
      const { n, nivel } = sorteioDoDia(data);
      vezes.set(`${n} ${nivel}`, (vezes.get(`${n} ${nivel}`) ?? 0) + 1);
    }
    const esperadas = ([6, 7, 8, 9] as Tamanho[]).flatMap((n) => NIVEIS.map((nivel) => `${n} ${nivel}`));
    expect([...vezes.keys()].sort((a, b) => (a < b ? -1 : 1))).toEqual(esperadas);
    // Cada uma das 16 combinações deveria sair ~91 vezes; o acaso raramente passa de 30 para o lado.
    for (const [qual, v] of vezes) expect(Math.abs(v - DIAS.length / 16), qual).toBeLessThan(35);
  });

  it('num mês qualquer aparecem todos os tamanhos e todos os níveis', () => {
    for (let inicio = 0; inicio + 45 <= 450; inicio += 45) {
      const sorteios = DIAS.slice(inicio, inicio + 45).map(sorteioDoDia);
      expect(new Set(sorteios.map((s) => s.n)).size).toBe(4);
      expect(new Set(sorteios.map((s) => s.nivel)).size).toBe(4);
    }
  });

  it('cada dia tem a sua semente', () => {
    expect(new Set(DIAS.map(sementeDoDia)).size).toBe(DIAS.length);
  });

  it('a fase do dia sai com o tamanho e o nível anunciados, sempre igual', { timeout: 60_000 }, () => {
    for (const data of DIAS.slice(0, 20)) {
      const r = terminarBusca(criarBuscaDoDia(data));
      expect({ n: r.n, nivel: r.nivel }).toEqual(sorteioDoDia(data));
      expect(terminarBusca(criarBuscaDoDia(data))).toEqual(r);
    }
  });
});

/** Foto: o desafio destes dias já está decidido. Só refaça subindo o ALGORITMO (ver gerador.test.ts). */
const FOTO: [string, Nivel, string][] = [
  ['2026-12-22', 3, '6:0SSSLSLLLN;13NNLL;4LS;20NNLL;21NLLSSSOO;24SLL'],
  ['2026-12-23', 2, '7:0LLLLLLSSO;21NNLLL;12OSO;16SLLLSSOO;15SSOSSLLLLLLNNN;36LNLL'],
  ['2026-12-24', 2, '7:0SSLLNLNLLLSSO;8NL;12OSSSOOOOSSLLLLLLNN;17SOOO;36LLLLNNL'],
  ['2026-12-25', 4, '8:0SSSLLSLLLNLN;1SS;12OSSL;20LNL;32SSLLLLSLLL;45SLLN;46NLNNNNOOOOOSS;33SLLL;56LLL'],
  ['2026-12-26', 1, '7:2OOSSLS;11LLSSOSS;8LSSS;19OSSS;21SLS;35SLLNLNNNNNLLL;45LLLNN'],
  ['2026-12-31', 1, '7:9NLLLLS;8SSLLLN;16LNLLSLSSSSOOON;39NO;1OSSSSSSLLN;30OS;26SS'],
  ['2027-01-01', 4, '8:0LLSSOSOSSSSLLNN;4OSSLLSSOOSSLLL;31NNNOOSO;9OS;14SSSL;49NNLNLL;44LL;59LLLLNN'],
  ['2027-02-28', 2, '6:6SSSLL;15ONNLLL;9LSSSSL;11SSS;30LLLNNOONNNO'],
  ['2027-06-24', 4, '7:28NNNNLLLSSLSLLSSSOOOOO;4SLSL;5LS;9OSSSL;16SLSSL;40NO;37OOS'],
  ['2028-02-29', 2, '8:8NLLSLSSSOSSO;3LLSSLS;7OS;18SOSS;16LN;12SSS;15SSSOON;54ONOOSSOOONNNN;52SLLLNNO'],
  ['2030-10-15', 2, '7:0LLSSSOON;6SSSO;7LS;11OS;3LLSSOSOSOOOSSLLLLNL;32LLSSO;36LL'],
];

describe('foto dos desafios', () => {
  it.each(FOTO)('%s', (data, nivel, texto) => {
    const r = terminarBusca(criarBuscaDoDia(data));
    expect(codificar(r.n, r.solucao)).toBe(texto);
    expect(r.nivel).toBe(nivel);
  });
});
