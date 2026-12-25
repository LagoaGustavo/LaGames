import { describe, expect, it } from 'vitest';
import { LONGO, PESADO } from '../provas/longo';
import { reproduzir } from '../provas/mesa';
import { PRIMEIRO_DIA, criarBuscaDoDia, diasDoMes, ehData, sementeDoDia, sorteioDoDia, versaoDe } from './desafio';
import { formacaoPorId } from './formacoes';
import { TAMANHOS, mesaCheia } from './geometria';
import { terminarBusca } from './gerador';
import { VERSOES, type Nivel } from './niveis';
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

  it('24 e 25/12/2026 são da versão 1; de 26 em diante, da 2', () => {
    expect([PRIMEIRO_DIA, '2026-12-25', '2026-12-26', '2030-10-15'].map((d) => versaoDe(d))).toEqual([1, 1, 2, 2]);
    expect(VERSOES.every((v) => ehData(v.desde))).toBe(true);
  });
});

describe('o sorteio do dia', () => {
  const DIAS = diasSeguidos(PRIMEIRO_DIA, 1461); // quatro anos

  it('todo tamanho, nível e formação de cada versão saem bem espalhados', () => {
    for (const v of VERSOES) {
      const vezes = new Map<string, number>();
      for (const data of DIAS) {
        const { formacao, nivel } = sorteioDoDia(data, [v]);
        vezes.set(`${formacao.id} ${nivel}`, (vezes.get(`${formacao.id} ${nivel}`) ?? 0) + 1);
      }
      // São 24 combinações nas duas versões. Cada uma deveria sair ~61 vezes.
      expect(vezes.size).toBe(v.tamanhos.reduce((soma, t) => soma + v.formacoes[t].length, 0) * v.niveis.length);
      for (const [qual, n] of vezes) expect(Math.abs(n - DIAS.length / vezes.size), `versão ${v.versao}: ${qual}`).toBeLessThan(30);
    }
  });

  it('em 30 dias seguidos aparecem os 2 tamanhos e todos os níveis da versão', () => {
    for (const v of VERSOES) {
      for (let inicio = 0; inicio + 30 <= DIAS.length; inicio += 30) {
        const sorteios = DIAS.slice(inicio, inicio + 30).map((data) => sorteioDoDia(data, [v]));
        expect(new Set(sorteios.map((s) => s.formacao.tamanho)).size).toBe(TAMANHOS.length);
        expect(new Set(sorteios.map((s) => s.nivel)).size).toBe(v.niveis.length);
      }
    }
  });

  it('cada dia tem a sua semente', () => {
    expect(new Set(DIAS.map((data) => sementeDoDia(data))).size).toBe(DIAS.length);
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

/**
 * Fotos: a mesa de cada versão nestes dias, um algarismo de base 36 por peça. Não refaça: crie outra versão (niveis.ts).
 * As da versão 1 fora de 24 e 25/12/2026 nunca foram ao ar: só provam que o sorteio dela não mudou.
 */
const FOTO_DA_V1: [string, string, Nivel, string][] = [
  ['2026-12-23', 'curta-balaio', 'medio', '3bbr0nz8pt3mpg0y11t1m8t6fygzm0dnd6zr1ftzu03xu3mx'],
  ['2026-12-24', 'media-ilha', 'dificil', '25arfhgytczr55sdyymdooxcghfu2yg6h5oodxud6zuauthsxx2gsfsmf66cmzzmtcraatr2'],
  ['2026-12-25', 'curta-pipa', 'facil', 'mjvdrlxgbaet5gvom7kxtep7oi2p12ijkr85lawsdzz81bws'],
  ['2026-12-31', 'media-sanfona', 'facil', 'hq6got08wfp35ls2ygbmusqia1p2aiyo8jhm1fc6lcwutj0veb5dvxr44e79d3knkxr9n7'],
  ['2028-02-29', 'media-quintal', 'medio', 'led3zex22d72cyg34s285if0ibv50rk3yrg8sl34fi8szcsku8iu7btbff0btnnoppvxko0k'],
  ['2030-10-15', 'curta-pipa', 'dificil', 'imiyj1pnpmxibml1gliynpyp1xjn1bnyggallbaxjbgxjama'],
];

const FOTO_DA_V2: [string, string, Nivel, string][] = [
  ['2026-12-26', 'media-cogumelo', 'facil', '0urhpzr631esutkel7vm6yzc22scm7jnvjynkphtw0lq4aab5b4w51q3'],
  ['2026-12-27', 'curta-escada', 'facil', 's9kuhsaxq2v7pm2bcp7vca6bt6i55iuqntjxkomon9h11j'],
  ['2026-12-28', 'curta-pipa', 'facil', 'w8bvmjh198ieoqc1joyhqv4ia29ukb2am4ceuy0w6x60kzzx'],
  ['2026-12-29', 'curta-coracao', 'facil', '0xxcfnkku5tsou4pmdwvvwn9cp54lf0togl9sirmigrd'],
  ['2026-12-30', 'media-ilha', 'facil', 'td6hejz7i9znl4f015n8vtbh2ooep3qi93xf74gmk8510xpdvq6ysgslwyarwcj2uuckbmra'],
  ['2026-12-31', 'media-ilha', 'facil', 'kznlw96cko23t8rer6mj8dpuvbal92xs1hanqeqm3pzfcow7tfjdvxug5i01h0sg4574byiy'],
  ['2027-01-01', 'curta-mandacaru', 'facil', 'o373bk8hjl8e5kbsqqyu5fcczlyusjofziepgi7pddhgxx'],
  ['2028-02-29', 'media-sol', 'facil', '15g43rb5bp93sju48hj19y6yanr6gswzuh8apnxkkvilw77lxzi0o0ov'],
  ['2030-10-15', 'curta-barco', 'facil', '5kfp70gjh7zit60jre5iwfzergu26k3hput1939w21'],
];

describe.each([
  [1, FOTO_DA_V1],
  [2, FOTO_DA_V2],
])('foto dos desafios da versão %i', (versao, foto) => {
  it.each(foto)('%s', (data, formacao, nivel, texto) => {
    // Só com a linha desta versão, a data cai nela; quando é mesmo a dela, a tabela inteira dá igual.
    const tabelas = [VERSOES.filter((v) => v.versao === versao), ...(versaoDe(data) === versao ? [VERSOES] : [])];
    for (const tabela of tabelas) {
      expect(sorteioDoDia(data, tabela).nivel).toBe(nivel);
      const mesa = terminarBusca(criarBuscaDoDia(data, tabela));
      expect(mesa.formacao).toBe(formacao);
      expect(mesa.faces.map((d) => d.toString(36)).join('')).toBe(texto);
    }
  });
});
