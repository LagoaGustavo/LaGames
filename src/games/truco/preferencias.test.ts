import { describe, expect, it } from 'vitest';
import {
  CHAVE_DAS_PREFERENCIAS,
  PREFERENCIAS_PADRAO,
  alternarSomDosArremessos,
  criarPreferencias,
  interpretarPreferencias,
  somDosArremessos,
  vibracaoLigada,
} from './preferencias';
import type { Armazenamento } from './primeiraVez';

/** Um `localStorage` de mentira; `quebrado`: lança erro ao ler e ao gravar (modo privado, cheio). */
function memoria(inicial: Record<string, string> = {}, quebrado: { ler?: boolean; gravar?: boolean } = {}): Armazenamento & { dados: Record<string, string>; gravacoes: number } {
  const dados = { ...inicial };
  const armazenamento = {
    dados,
    gravacoes: 0,
    getItem(chave: string) {
      if (quebrado.ler) throw new Error('sem acesso');
      return dados[chave] ?? null;
    },
    setItem(chave: string, valor: string) {
      if (quebrado.gravar) throw new Error('cheio');
      armazenamento.gravacoes++;
      dados[chave] = valor;
    },
  };
  return armazenamento;
}

describe('preferências do Truco ([18])', () => {
  it('sem nada guardado, ou estragado: feltro, som ligado, Naipe vivo, mão segurando', () => {
    expect(PREFERENCIAS_PADRAO).toEqual({ mesa: 'feltro', som: 'ligado', manilhas: 'naipe-vivo', maoSemSegurar: false });
    for (const texto of [null, '{', '[]', '7', 'null', '"feltro"']) expect(interpretarPreferencias(texto)).toEqual(PREFERENCIAS_PADRAO);
  });

  it('lê campo a campo: o que vier errado (ou não existir mais) volta ao padrão', () => {
    expect(interpretarPreferencias(JSON.stringify({ mesa: 'madeira', som: 'semArremessos', manilhas: 'carta-rara', maoSemSegurar: true }))).toEqual({
      mesa: 'madeira',
      som: 'semArremessos',
      manilhas: 'carta-rara',
      maoSemSegurar: true,
    });
    // Um estilo que não existe (a Escada de energia foi descartada), uma mesa amarela, um "sim".
    expect(interpretarPreferencias(JSON.stringify({ mesa: 'amarela', som: 'desligado', manilhas: 'escada', maoSemSegurar: 'sim' }))).toEqual({
      ...PREFERENCIAS_PADRAO,
      som: 'desligado',
    });
  });

  it('o som dos arremessos e a vibração seguem o Som', () => {
    const p = PREFERENCIAS_PADRAO;
    expect([somDosArremessos(p), vibracaoLigada(p)]).toEqual([true, true]);
    expect([somDosArremessos({ ...p, som: 'semArremessos' }), vibracaoLigada({ ...p, som: 'semArremessos' })]).toEqual([false, true]);
    expect([somDosArremessos({ ...p, som: 'desligado' }), vibracaoLigada({ ...p, som: 'desligado' })]).toEqual([false, false]);
  });

  it('o ícone de som da roda: liga e desliga "Sem arremessos"; com o Som desligado, liga o Som', () => {
    expect(alternarSomDosArremessos('ligado')).toBe('semArremessos');
    expect(alternarSomDosArremessos('semArremessos')).toBe('ligado');
    expect(alternarSomDosArremessos('desligado')).toBe('ligado');
  });

  it('a loja lê o que está guardado, grava a escolha e avisa quem ouve (uma vez por mudança)', () => {
    const guardado = memoria({ [CHAVE_DAS_PREFERENCIAS]: JSON.stringify({ mesa: 'madeira' }) });
    const loja = criarPreferencias(guardado);
    expect(loja.ler()).toEqual({ ...PREFERENCIAS_PADRAO, mesa: 'madeira' });
    // O mesmo objeto enquanto nada muda (o useSyncExternalStore depende disso).
    expect(loja.ler()).toBe(loja.ler());
    let avisos = 0;
    const parar = loja.ouvir(() => avisos++);
    const novas = loja.mudar({ manilhas: 'carta-rara' });
    expect(novas).toEqual({ ...PREFERENCIAS_PADRAO, mesa: 'madeira', manilhas: 'carta-rara' });
    expect(loja.ler()).toBe(novas);
    expect(JSON.parse(guardado.dados[CHAVE_DAS_PREFERENCIAS]!)).toEqual(novas);
    expect(avisos).toBe(1);
    // Mudar para o que já era: nada grava, ninguém é avisado.
    expect(loja.mudar({ manilhas: 'carta-rara' })).toBe(novas);
    expect([avisos, guardado.gravacoes]).toEqual([1, 1]);
    // Um valor estranho vindo da tela não entra.
    expect(loja.mudar({ som: 'alto' as never }).som).toBe('ligado');
    parar();
    loja.mudar({ som: 'desligado' });
    expect(avisos).toBe(1);
    // Outra loja (outra aba, o app aberto de novo) lê o que ficou guardado.
    expect(criarPreferencias(guardado).ler()).toEqual({ mesa: 'madeira', som: 'desligado', manilhas: 'carta-rara', maoSemSegurar: false });
  });

  it('sem armazenamento, ou com ele quebrado: o padrão, e as escolhas valem até fechar', () => {
    const semNada = criarPreferencias(null);
    expect(semNada.ler()).toEqual(PREFERENCIAS_PADRAO);
    expect(semNada.mudar({ mesa: 'madeira' }).mesa).toBe('madeira');

    const naoLe = criarPreferencias(memoria({ [CHAVE_DAS_PREFERENCIAS]: JSON.stringify({ mesa: 'madeira' }) }, { ler: true }));
    expect(naoLe.ler()).toEqual(PREFERENCIAS_PADRAO);

    const cheio = memoria({}, { gravar: true });
    const loja = criarPreferencias(cheio);
    expect(loja.mudar({ som: 'semArremessos' }).som).toBe('semArremessos');
    expect(loja.mudar({ mesa: 'madeira' })).toEqual({ ...PREFERENCIAS_PADRAO, som: 'semArremessos', mesa: 'madeira' });
    expect(cheio.dados).toEqual({});
  });
});
