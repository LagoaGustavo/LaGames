import { describe, expect, it } from 'vitest';
import { diaEMes, diaPorExtenso, mesEAno, recadoDaPartida, textoDasDicas, vaosDoMes } from './textos';

describe('textos', () => {
  it('datas por extenso', () => {
    expect(diaPorExtenso('2026-12-22')).toBe('terça, 22 de dezembro');
    expect(diaEMes('2027-01-01')).toBe('1º de janeiro');
    expect(mesEAno(2027, 3)).toBe('março de 2027');
  });

  it('o calendário começa na segunda', () => {
    expect(vaosDoMes(2026, 12)).toBe(1); // 1º de dezembro de 2026: terça
    expect(vaosDoMes(2027, 2)).toBe(0); // segunda
    expect(vaosDoMes(2027, 8)).toBe(6); // domingo
  });

  it('recado e dicas', () => {
    expect(recadoDaPartida(31, 49, false)).toBe('31 de 49 casas');
    expect(recadoDaPartida(48, 49, true)).toBe('Tudo ligado! Falta 1 casa.');
    expect(recadoDaPartida(45, 49, true)).toBe('Tudo ligado! Faltam 4 casas.');
    expect(textoDasDicas(0)).toBe('nenhuma');
    expect(textoDasDicas(3)).toBe('3');
  });
});
