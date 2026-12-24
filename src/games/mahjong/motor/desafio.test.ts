import { describe, expect, it } from 'vitest';
import { LONGO, PESADO } from '../provas/longo';
import { reproduzir } from '../provas/mesa';
import { PRIMEIRO_DIA, criarBuscaDoDia, diasDoMes, ehData, sementeDoDia, sorteioDoDia, versaoDe } from './desafio';
import { formacaoPorId } from './formacoes';
import { mesaCheia } from './geometria';
import { terminarBusca } from './gerador';
import { NIVEIS, VERSOES, type Nivel } from './niveis';
import { temSaida } from './saida';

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
      '2027-02-29', '2100-02-29', '2027-04-31', '2027-00-10', '2027-13-10', '2027-01-00', '2027-01-32', '2027-1-1', '23/12/2026',
      '2026-12-23T00:00', ' 2026-12-23', '2026-12-23\n', '', null, undefined, 20261223, ['2026-12-23'],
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
});

describe('a versão de cada data', () => {
  it('vale a última linha que já começou; antes de todas, a primeira', () => {
    const tabela = [{ versao: 1, desde: '2026-12-23' }, { versao: 2, desde: '2027-05-01' }, { versao: 3, desde: '2028-01-01' }];
    const vale = ['2020-01-01', '2026-12-23', '2027-04-30', '2027-05-01', '2027-12-31', '2028-01-01', '2031-07-07'].map((d) => versaoDe(d, tabela));
    expect(vale).toEqual([1, 1, 1, 2, 2, 3, 3]);
  });

  it('o primeiro dia é da versão 1', () => {
    expect(versaoDe(PRIMEIRO_DIA)).toBe(1);
    expect(VERSOES.every((v) => ehData(v.desde))).toBe(true);
  });
});

describe('o sorteio do dia', () => {
  const DIAS = diasSeguidos(PRIMEIRO_DIA, 1461); // quatro anos

  it('os 2 tamanhos, os 3 níveis e as 8 formações saem bem espalhados', () => {
    const vezes = new Map<string, number>();
    for (const data of DIAS) {
      const { formacao, nivel } = sorteioDoDia(data);
      vezes.set(`${formacao.id} ${nivel}`, (vezes.get(`${formacao.id} ${nivel}`) ?? 0) + 1);
    }
    // Cada uma das 24 combinações deveria sair ~61 vezes.
    expect(vezes.size).toBe(24);
    for (const [qual, v] of vezes) expect(Math.abs(v - DIAS.length / 24), qual).toBeLessThan(30);
  });

  it('em 30 dias seguidos aparecem os 2 tamanhos e os 3 níveis', () => {
    for (let inicio = 0; inicio + 30 <= DIAS.length; inicio += 30) {
      const sorteios = DIAS.slice(inicio, inicio + 30).map(sorteioDoDia);
      expect(new Set(sorteios.map((s) => s.formacao.tamanho)).size).toBe(2);
      expect(new Set(sorteios.map((s) => s.nivel)).size).toBe(NIVEIS.length);
    }
  });

  it('cada dia tem a sua semente', () => {
    expect(new Set(DIAS.map(sementeDoDia)).size).toBe(DIAS.length);
  });

  it('a mesa do dia sai na formação anunciada, com saída e sempre igual', PESADO, () => {
    for (const data of DIAS.slice(0, LONGO ? 1461 : 15)) {
      const mesa = terminarBusca(criarBuscaDoDia(data));
      const f = formacaoPorId(mesa.formacao)!;
      expect(f).toBe(sorteioDoDia(data).formacao);
      expect(reproduzir(f, mesa.faces, mesaCheia(f), temSaida(f, mesa.faces, mesaCheia(f)).ordem), data).toBeNull();
      expect(terminarBusca(criarBuscaDoDia(data))).toEqual(mesa);
    }
  });
});

/** Foto: o desafio destes dias já está decidido, um algarismo de base 36 por peça. Não refaça: crie outra versão (niveis.ts). */
const FOTO: [string, string, Nivel, string][] = [
  ['2026-12-23', 'curta-balaio', 'medio', '3bbr0nz8pt3mpg0y11t1m8t6fygzm0dnd6zr1ftzu03xu3mx'],
  ['2026-12-24', 'media-ilha', 'dificil', '25arfhgytczr55sdyymdooxcghfu2yg6h5oodxud6zuauthsxx2gsfsmf66cmzzmtcraatr2'],
  ['2026-12-25', 'curta-pipa', 'facil', 'mjvdrlxgbaet5gvom7kxtep7oi2p12ijkr85lawsdzz81bws'],
  ['2026-12-31', 'media-sanfona', 'facil', 'hq6got08wfp35ls2ygbmusqia1p2aiyo8jhm1fc6lcwutj0veb5dvxr44e79d3knkxr9n7'],
  ['2028-02-29', 'media-quintal', 'medio', 'led3zex22d72cyg34s285if0ibv50rk3yrg8sl34fi8szcsku8iu7btbff0btnnoppvxko0k'],
  ['2030-10-15', 'curta-pipa', 'dificil', 'imiyj1pnpmxibml1gliynpyp1xjn1bnyggallbaxjbgxjama'],
];

describe('foto dos desafios', () => {
  it.each(FOTO)('%s', (data, formacao, nivel, texto) => {
    expect(sorteioDoDia(data).nivel).toBe(nivel);
    const mesa = terminarBusca(criarBuscaDoDia(data));
    expect(mesa.formacao).toBe(formacao);
    expect(mesa.faces.map((d) => d.toString(36)).join('')).toBe(texto);
  });
});
