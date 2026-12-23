/**
 * Letras (docs/fase-6-palavra.md): a moldura dos dois modos, com tema, movimento, som e preferências. O
 * modo um celular mora em telas/Solo.tsx; a corrida, em telas/corrida/.
 *
 * Identidade (design 2.5): tema claro, escuro ou o do celular, com a barra de status na cor do fundo. Tudo
 * mora em `.pl`: ao sair, não sobra nada nos outros jogos.
 */
import { useEffect, useState } from 'react';
import type { Kit, Sala } from '../../core/jogo';
import { comReact } from '../../core/react';
import type { VisaoDaCorrida } from './corrida/tipos';
import { registrarFontes } from './fontes';
import { useMidia, useToqueDuplo } from './ganchos';
import { gravarPreferencias, lerPreferencias, movimentoReduzido, temaEfetivo, type Preferencias } from './preferencias';
import { som } from './som';
import { Corrida } from './telas/corrida/Corrida';
import { Solo } from './telas/Solo';
import './palavra.css';

/** O `--fundo` de palavra.css: a barra de status some na página. */
const COR_DO_FUNDO = { claro: '#f6f7fb', escuro: '#0f1118' } as const;

function Letras({ kit }: { kit: Kit }) {
  const [preferencias, setPreferencias] = useState(lerPreferencias);
  const mudarPreferencias = (novas: Partial<Preferencias>) => {
    const todas = { ...preferencias, ...novas };
    setPreferencias(todas);
    gravarPreferencias(todas);
  };

  /* --- Identidade: letra, tema, barra de status, movimento e som --- */
  useEffect(registrarFontes, []);
  const tema = temaEfetivo(preferencias, useMidia('(prefers-color-scheme: dark)'));
  const reduzido = movimentoReduzido(preferencias, useMidia('(prefers-reduced-motion: reduce)'));
  useEffect(() => kit.corDaBarra(COR_DO_FUNDO[tema]), [kit, tema]);
  useEffect(() => {
    som.ligar(preferencias.som);
    som.ligarVibracao(preferencias.vibracao);
  }, [preferencias.som, preferencias.vibracao]);
  useEffect(() => {
    // O navegador só libera o som num gesto, e no iPhone só ao soltar o dedo. Quem veio do catálogo já
    // tocou em algo: o áudio, que demora a abrir, fica pronto antes da primeira tecla, e ela se ouve.
    const seJaTocou = () => navigator.userActivation?.hasBeenActive && som.destravar();
    seJaTocou();
    // Montar o primeiro som de todos demora: um mudo, agora, para não atrasar a primeira letra.
    som.tocar('tecla', { volume: 0 });
    window.addEventListener('pointerdown', seJaTocou, true);
    window.addEventListener('pointerup', som.destravar, true);
    window.addEventListener('keydown', som.destravar, true);
    return () => {
      window.removeEventListener('pointerdown', seJaTocou, true);
      window.removeEventListener('pointerup', som.destravar, true);
      window.removeEventListener('keydown', som.destravar, true);
      som.desligar();
    };
  }, []);
  useToqueDuplo();

  return (
    <div className="pl" data-tema={preferencias.tema === 'sistema' ? undefined : tema} data-movimento={reduzido ? 'reduzido' : undefined}>
      {kit.sala ? (
        <Corrida kit={kit} sala={kit.sala as Sala<VisaoDaCorrida>} preferencias={preferencias} mudarPreferencias={mudarPreferencias} reduzido={reduzido} />
      ) : (
        <Solo kit={kit} save={kit.save!} preferencias={preferencias} mudarPreferencias={mudarPreferencias} reduzido={reduzido} />
      )}
    </div>
  );
}

export default comReact(Letras);
