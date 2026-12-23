/**
 * O Como jogar com os créditos e as licenças, um por cima do outro, nos dois modos. Quem usa guarda o passo
 * e, no "voltar", desce um com `ANTES_NA_AJUDA`.
 */
import { useEffect } from 'react';
import { ComoJogar } from './ComoJogar';
import { Creditos, Licencas } from './Creditos';

export type PassoDaAjuda = 'como' | 'creditos' | 'licencas';

/** Para onde cada tela volta; sem lugar aqui, fecha. */
export const ANTES_NA_AJUDA: { readonly [tela: string]: PassoDaAjuda | undefined } = { creditos: 'como', licencas: 'creditos' };

interface Props {
  passo: PassoDaAjuda;
  /** null: fechar. */
  ir: (passo: PassoDaAjuda | null) => void;
  /** Já apareceu: não abre mais sozinha. */
  aoVer: () => void;
}

export function Ajuda({ passo, ir, aoVer }: Props) {
  useEffect(aoVer, []);
  return (
    <>
      <ComoJogar coberta={passo !== 'como'} fechar={() => ir(null)} verCreditos={() => ir('creditos')} />
      {passo !== 'como' && <Creditos coberta={passo === 'licencas'} voltar={() => ir('como')} lerLicencas={() => ir('licencas')} />}
      {passo === 'licencas' && <Licencas voltar={() => ir('creditos')} />}
    </>
  );
}
