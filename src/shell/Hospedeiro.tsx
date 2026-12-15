import { useEffect, useRef, useState } from 'react';
import type { Desmontar, Manifesto, Modo } from '../core/jogo';
import { sairParaCatalogo } from '../core/rotas';
import { Tela } from './Tela';

type Situacao = 'carregando' | 'jogando' | 'erro';

/**
 * Baixa o código do jogo, entrega a ele um espaço na tela e o kit,
 * e desmonta tudo ao sair. O shell nunca toca no que o jogo desenha.
 */
export function Hospedeiro({ jogo, modo, carregar }: { jogo: Manifesto; modo: Modo; carregar: NonNullable<Manifesto['carregar']> }) {
  const espaco = useRef<HTMLDivElement>(null);
  const [situacao, setSituacao] = useState<Situacao>('carregando');

  useEffect(() => {
    let cancelado = false;
    let desmontar: Desmontar | undefined;

    carregar()
      .then(({ default: modulo }) => {
        if (cancelado || !espaco.current) return;
        desmontar = modulo.montar(espaco.current, { modo, sair: sairParaCatalogo });
        setSituacao('jogando');
      })
      .catch((erro: unknown) => {
        console.error(`Falha ao abrir o jogo "${jogo.id}":`, erro);
        if (!cancelado) setSituacao('erro');
      });

    return () => {
      cancelado = true;
      desmontar?.();
    };
  }, [jogo.id, modo, carregar]);

  if (situacao === 'erro') {
    return (
      <Tela titulo={jogo.nome}>
        <p className="aviso">Não foi possível abrir o jogo. Verifique a conexão e tente de novo.</p>
        {/* Recarregar também resolve o caso de o app ter sido atualizado com a aba aberta. */}
        <button className="botao botao-principal" type="button" onClick={() => window.location.reload()}>
          Tentar de novo
        </button>
      </Tela>
    );
  }

  return (
    <>
      {situacao === 'carregando' && <p className="carregando">Carregando {jogo.nome}…</p>}
      {/* Este espaço pertence ao jogo: o shell nunca renderiza nada dentro dele. */}
      <div ref={espaco} className="espaco-do-jogo" />
    </>
  );
}
