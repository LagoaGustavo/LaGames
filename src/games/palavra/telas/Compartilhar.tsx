/**
 * [9] Compartilhar: o texto à vista, com ou sem o desenho, e o botão que o manda. Sem o compartilhar do
 * celular, o botão copia; se nem isso der, o texto fica selecionado para copiar no dedo.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Chave } from '../componentes/Controles';
import { useFoco, useSurdez } from '../ganchos';
import { FOLHA_SURDA_MS } from '../roteiro';
import { textoDeCompartilhar } from '../solo/compartilhar';
import type { Partida } from '../solo/regras';
import { SEGURE } from '../textos';

export function Compartilhar({ partida, hoje, fechar }: { partida: Partida; hoje: string; fechar: () => void }) {
  const folha = useFoco<HTMLElement>();
  const surda = useSurdez(FOLHA_SURDA_MS);
  const [comDesenho, setComDesenho] = useState(false);
  const [jeito, setJeito] = useState<'mandar' | 'copiar' | 'segurar'>(() => (typeof navigator.share === 'function' ? 'mandar' : 'copiar'));
  /** O último texto copiado: com o desenho trocado, já é outro. */
  const [copiado, setCopiado] = useState<string | null>(null);
  const texto = textoDeCompartilhar(partida, hoje, comDesenho);

  // O segundo toque, com a folha do celular ainda abrindo, seria recusado por ele.
  const mandando = useRef(false);
  // Ele pode responder tarde, com esta folha já fechada: aí não há o que fechar.
  const aberta = useRef(false);
  useEffect(() => {
    aberta.current = true;
    return () => void (aberta.current = false);
  }, []);
  const mandar = async () => {
    if (mandando.current) return;
    mandando.current = true;
    try {
      await navigator.share({ text: texto });
      if (aberta.current) fechar();
    } catch (erro) {
      // Desistir na folha do celular não é erro.
      if ((erro as Error).name !== 'AbortError') setJeito('copiar');
    } finally {
      mandando.current = false;
    }
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(texto);
    } catch {
      setJeito('segurar');
    }
  };

  const campo = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    if (jeito === 'segurar') campo.current!.select();
  }, [jeito, texto]);

  return (
    <div className="pl-sobre pl-com-fundo">
      <button type="button" className="pl-fundo" tabIndex={-1} aria-label="Fechar" onClick={fechar} />
      <section ref={folha} className="pl-folha" tabIndex={-1} role="dialog" aria-modal="true" aria-label="Compartilhar" {...surda}>
        {jeito === 'segurar' ? (
          <textarea ref={campo} className="pl-texto" readOnly rows={texto.split('\n').length + 1} aria-label="Texto para copiar" value={texto} />
        ) : (
          <p className="pl-texto">{texto}</p>
        )}
        <Chave nome="Com desenho" ligada={comDesenho} aoMudar={setComDesenho} />
        <p className="pl-dito" role="status">
          {jeito === 'segurar' ? SEGURE : copiado === texto && 'Copiado.'}
        </p>
        <div className="pl-botoes">
          {jeito !== 'segurar' && (
            <button type="button" className="pl-botao pl-cheio" onClick={jeito === 'mandar' ? mandar : copiar}>
              {jeito === 'mandar' ? 'Mandar' : 'Copiar'}
            </button>
          )}
          <button type="button" className="pl-botao" onClick={fechar}>
            Fechar
          </button>
        </div>
      </section>
    </div>
  );
}
