import { useEffect, useRef, useState } from 'react';
import type { Desmontar, Kit, Manifesto } from '../core/jogo';
import { devolverCorDaBarra } from './barra';
import { Tela } from './Tela';

type Situacao = 'carregando' | 'jogando' | 'erro';

/**
 * Baixa o código do jogo, entrega a ele um espaço na tela e o kit,
 * e desmonta tudo ao sair (devolvendo a cor da barra de status). O shell nunca toca no que o jogo desenha.
 *
 * `kit` precisa ser estável (mesmo objeto entre renderizações): trocar o kit
 * remonta o jogo.
 */
export function Hospedeiro({ jogo, kit, carregar }: { jogo: Manifesto; kit: Kit; carregar: NonNullable<Manifesto['carregar']> }) {
  const espaco = useRef<HTMLDivElement>(null);
  const [situacao, setSituacao] = useState<Situacao>('carregando');

  useEffect(() => {
    let cancelado = false;
    let desmontar: Desmontar | undefined;

    carregar()
      .then(({ default: modulo }) => {
        if (cancelado || !espaco.current) return;
        desmontar = modulo.montar(espaco.current, kit);
        setSituacao('jogando');
      })
      .catch((erro: unknown) => {
        console.error(`Falha ao abrir o jogo "${jogo.id}":`, erro);
        if (!cancelado) setSituacao('erro');
      });

    return () => {
      cancelado = true;
      desmontar?.();
      // O jogo pode ter trocado a cor da barra de status e esquecido de devolver.
      devolverCorDaBarra();
    };
  }, [jogo.id, kit, carregar]);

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
