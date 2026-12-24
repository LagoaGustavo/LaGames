/** Contas com as letras de uma palavra. A roda não tem acento: A vale Á, Â e Ã; C vale Ç. */

/** A palavra como a roda a escreve: "MAÇÃ" e "maca" têm a mesma chave. */
export function chave(palavra: string): string {
  return palavra.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** Quais das 26 letras aparecem, um bit para cada: descarta quase tudo sem contar letra por letra. */
export function mascara(k: string): number {
  let m = 0;
  for (let i = 0; i < k.length; i++) m |= 1 << (k.charCodeAt(i) - 97);
  return m;
}

/** A chave pode ser escrita com estas letras, cada uma usada no máximo uma vez? */
export function cabe(k: string, letras: string): boolean {
  let sobra = letras;
  for (const l of k) {
    const i = sobra.indexOf(l);
    if (i < 0) return false;
    sobra = sobra.slice(0, i) + sobra.slice(i + 1);
  }
  return true;
}

/**
 * Palavras irmãs não caem na mesma partida: MENINO e MENINA, FALA e FALAR, CANTO e CANTOR,
 * IRMÃ e IRMÃO, PATRÃO e PATROA.
 */
export function irmas(a: string, b: string): boolean {
  const [menor, maior] = a.length <= b.length ? [a, b] : [b, a];
  if (menor.endsWith('ã') && maior === `${menor}o`) return true;
  const [x, y] = [chave(menor), chave(maior)];
  if (x.length === y.length) {
    if ([a, b].some((p) => p.endsWith('ão')) && [x, y].some((k) => k.endsWith('oa'))) return x.slice(0, -2) === y.slice(0, -2);
    return x.slice(0, -1) === y.slice(0, -1) && /[aeo]$/.test(x) && /[aeo]$/.test(y);
  }
  if (y === `${x}r` || y === `${x}s`) return true;
  return y.length === x.length + 1 && y.endsWith('r') && y.slice(0, -2) === x.slice(0, -1);
}
