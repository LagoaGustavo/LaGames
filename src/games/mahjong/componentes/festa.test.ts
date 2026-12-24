import { describe, expect, it } from 'vitest';
import { batidas } from './festa';

describe('a festa', () => {
  it('os carimbos caem na ordem, depois do papel e antes da batida grande', () => {
    for (const n of [23, 24, 34, 35]) {
      const b = batidas(n);
      expect(b).toHaveLength(n);
      expect(b[0]).toBe(430);
      expect(b[n - 1]).toBeCloseTo(1700);
      for (let k = 1; k < n; k++) expect(b[k]).toBeGreaterThan(b[k - 1]);
    }
  });
  it('com um carimbo ou nenhum não quebra', () => {
    expect(batidas(0)).toEqual([]);
    expect(batidas(1)).toEqual([1700]);
  });
});
