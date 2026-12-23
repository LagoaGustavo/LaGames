/**
 * O menu ≡ da corrida (design 7.4), que o "voltar" do celular também abre. Sobe no lugar do teclado: o
 * progresso continua à vista, porque a corrida não para.
 */
import { useEffect, useState } from 'react';
import { Chave, EscolhaDoTema } from '../../componentes/Controles';
import { useFoco, useSurdez } from '../../ganchos';
import type { Preferencias } from '../../preferencias';
import { FOLHA_SURDA_MS } from '../../roteiro';
import { ENCERRAR_PARA_TODOS } from '../../textos';

interface Props {
  preferencias: Preferencias;
  mudarPreferencias: (novas: Partial<Preferencias>) => void;
  /** Só jogando: o placar por cima da grade. */
  verPlacar?: () => void;
  comoJogar: () => void;
  /** Só com a corrida andando, e só para quem comanda. */
  encerrar?: () => void;
  sair: { nome: string; agora: () => void };
  fechar: () => void;
}

export function Menu({ preferencias, mudarPreferencias, verPlacar, comoJogar, encerrar, sair, fechar }: Props) {
  const [certeza, setCerteza] = useState(false);
  const folha = useFoco<HTMLElement>();
  const surda = useSurdez(FOLHA_SURDA_MS);
  const perguntando = certeza && encerrar !== undefined;
  // O botão tocado some com a troca e levaria o foco junto: ele vai para a folha, que já tem o nome novo.
  useEffect(() => folha.current!.focus({ preventScroll: true }), [folha, perguntando]);

  return (
    <div className="pl-sobre pl-com-fundo">
      <button type="button" className="pl-fundo" tabIndex={-1} aria-label="Fechar o menu" onClick={fechar} />
      <section ref={folha} className="pl-folha pl-menu" tabIndex={-1} role="dialog" aria-modal="true" aria-label={perguntando ? ENCERRAR_PARA_TODOS : 'Menu'} {...surda}>
        {perguntando ? (
          <>
            <p>{ENCERRAR_PARA_TODOS}</p>
            <div className="pl-botoes">
              <button type="button" className="pl-botao pl-cheio" onClick={encerrar}>
                Encerrar
              </button>
              <button type="button" className="pl-botao" onClick={() => setCerteza(false)}>
                Voltar
              </button>
            </div>
          </>
        ) : (
          <>
            <div>
              {verPlacar && (
                <button type="button" className="pl-item" onClick={verPlacar}>
                  Placar
                </button>
              )}
              <Chave nome="Som" ligada={preferencias.som} aoMudar={(som) => mudarPreferencias({ som })} />
              <div className="pl-tema">
                <span aria-hidden="true">Tema</span>
                <EscolhaDoTema valor={preferencias.tema} aoMudar={(tema) => mudarPreferencias({ tema })} />
              </div>
              <button type="button" className="pl-item" onClick={comoJogar}>
                Como jogar
              </button>
              <button type="button" className="pl-item" onClick={sair.agora}>
                {sair.nome}
              </button>
              {encerrar && (
                <button type="button" className="pl-item" onClick={() => setCerteza(true)}>
                  Encerrar agora
                </button>
              )}
            </div>
            <button type="button" className="pl-botao" onClick={fechar}>
              Fechar
            </button>
          </>
        )}
      </section>
    </div>
  );
}
