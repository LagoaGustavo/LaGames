import { describe, expect, it } from 'vitest';
import { VERSAO_1 } from '../dados/pedidas-v1';
import { abrirAcervo } from './acervo';
import { conferir } from '../conferente';
import { PRIMEIRO_DIA, dataLocal, desafioDoDia, diaCorrido, diasDoMes, ehData, medidaDoDia } from './desafio';
import { CAIXA } from './gerador';
import { codificarGrade } from './grade';
import { chave } from './letras';

const acervo = abrirAcervo(VERSAO_1);
const depois = (data: string, dias: number) => {
  const [a, m, d] = data.split('-').map(Number);
  return dataLocal(new Date(a, m - 1, d + dias));
};

describe('datas', () => {
  it('a data é a do celular, com zeros', () => {
    expect(dataLocal(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });
  it('só vale data que existe', () => {
    for (const d of ['2026-12-23', '2028-02-29', '2000-02-29']) expect(ehData(d)).toBe(true);
    for (const d of ['2027-02-29', '2100-02-29', '2026-13-01', '2026-00-10', '2026-04-31', '2026-1-1', '', null, 20261223]) expect(ehData(d)).toBe(false);
    expect(diasDoMes(2026, 12)).toBe(31);
  });
  it('o dia corrido anda de um em um, até em ano bissexto e virada de século', () => {
    for (const inicio of ['2026-12-01', '2028-02-01', '2099-12-20', '2100-02-20']) for (let i = 0; i < 60; i++) expect(diaCorrido(depois(inicio, i + 1)) - diaCorrido(depois(inicio, i))).toBe(1);
  });
});

describe('desafio do dia', () => {
  it('"foto": estes dias nunca mudam, nem a grade nem a ordem da roda', () => {
    const fotos = ['2026-12-23', '2026-12-24', '2026-12-25', '2027-01-01', '2027-06-15', '2028-02-29'].map((data) => {
      const d = desafioDoDia(acervo, data);
      return `${data} ${d.letras}/${d.quantas} ${d.ordem} ${codificarGrade(d.grade)}`;
    });
    expect(fotos).toMatchInlineSnapshot(`
      [
        "2026-12-23 6/6 graieo 8x4 região,0,3h giro,5,0v agir,0,0v grão,0,1h rei,5,2h rio,7,1v",
        "2026-12-24 7/8 eidrtro 7x8 diretor,0,0h reitor,2,0v tédio,2,3h torre,0,5h redor,6,0v doer,4,3v tio,0,5v rio,4,6h",
        "2026-12-25 6/6 coaafl 6x7 falcão,0,5h fala,2,3v laço,5,2v faca,2,3h cola,3,0v ação,0,1h",
        "2027-01-01 6/8 clcaoa 8x6 calção,4,0v calça,0,1h caco,1,5h ação,3,3h laço,6,0v cola,4,0h cão,0,1v olá,2,0v",
        "2027-06-15 6/6 preasi 8x5 espiar,0,4h pires,1,0v pisar,5,0v pesar,3,2h ser,7,0v pai,3,2v",
        "2028-02-29 7/8 ncatree 8x7 carente,3,0v terça,3,5h carne,3,0h cena,7,2v neta,2,3h reta,5,0v era,1,1h arte,0,6h",
      ]
    `);
  });
  it('um ano inteiro: toda grade boa, na medida do dia, e nenhuma roda volta em 250 dias', () => {
    const visto = new Map<string, number>();
    const medidas = new Map<string, number>();
    for (let i = 0; i < 366; i++) {
      const data = depois(PRIMEIRO_DIA, i);
      const d = desafioDoDia(acervo, data);
      const roda = [...d.ordem].sort((a, b) => (a < b ? -1 : 1)).join('');
      expect(conferir(d.grade, roda, CAIXA), data).toEqual([]);
      expect({ letras: d.letras, quantas: d.quantas }).toEqual(medidaDoDia(data));
      expect(d.grade.palavras).toHaveLength(d.quantas);
      expect(i - (visto.get(roda) ?? -999), `${data} repete a roda`).toBeGreaterThan(250);
      visto.set(roda, i);
      const m = `${d.letras}/${d.quantas}`;
      medidas.set(m, (medidas.get(m) ?? 0) + 1);
    }
    expect(medidas.size).toBe(3);
    for (const n of medidas.values()) expect(n).toBeGreaterThan(90);
  }, 60_000);
  it('dias vizinhos têm pouca palavra em comum', () => {
    let iguais = 0;
    let antes: string[] = [];
    for (let i = 0; i < 60; i++) {
      const palavras = desafioDoDia(acervo, depois('2027-03-01', i)).grade.palavras.map((w) => chave(w.p));
      iguais += palavras.filter((p) => antes.includes(p)).length;
      antes = palavras;
    }
    expect(iguais).toBeLessThan(15);
  }, 60_000);
});
