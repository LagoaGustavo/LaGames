/**
 * [3] Regras desta mesa: uma folha creme que rola, só leitura (a mesa não tem regras da casa na
 * v1), aberta pela mesa de arrumar e pelo menu da mesa. O "voltar" volta para onde estava (4.20).
 * O texto é o do design, palavra por palavra; só a linha de quem assiste muda com a opção do
 * anfitrião.
 */
import { useEffect, useRef } from 'react';
import { useFechaNoVoltar, useFocoDeVolta, useTruco } from '../contexto';

export function RegrasDestaMesa({ fechar }: { fechar: () => void }) {
  const { visao } = useTruco();
  useFechaNoVoltar(true, fechar);
  const fundo = useRef<HTMLDivElement>(null);
  useFocoDeVolta(fundo);
  const titulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="tc-regras-fundo" ref={fundo} role="dialog" aria-modal="true" aria-labelledby="tc-regras-titulo">
      <article className="tc-regras">
        <h2 id="tc-regras-titulo" ref={titulo} tabIndex={-1}>
          Truco Paulista <span>· Regras da Federação Paulista de Truco</span>
        </h2>
        <p>
          <b>Cartas:</b> baralho de 40 (sem 8, 9, 10 e coringas). Da mais forte para a mais fraca: 3, 2, A, K, J, Q, 7, 6, 5, 4. Fora as manilhas, o naipe não
          importa.
        </p>
        <p>
          <b>Manilhas:</b> a carta virada (a vira) diz quais são: as do posto seguinte. Vira J, manilhas K. Vira 3, manilhas 4. Entre elas: ♣ Zap &gt; ♥ Copas
          &gt; ♠ Espadilha &gt; ♦ Pica-fumo.
        </p>
        <p>
          <b>Mão:</b> 3 cartas, 3 vazas. Leva quem ganhar 2. A mão vale 1 tento.
        </p>
        <p>
          <b>Empates (melou; em algumas mesas, "cangou"):</b> empatou a 1ª, leva quem ganhar a 2ª. Empatou a 2ª ou a 3ª, leva quem ganhou a 1ª. Empatou a 1ª e a
          2ª, leva quem ganhar a 3ª. Empatou as três, ninguém marca.
        </p>
        <p>
          <b>Truco:</b> só na sua vez, antes de jogar. Vale 3. A outra dupla aceita, corre (você leva 1) ou pede seis. Depois vêm nove e doze. Correr do seis dá
          3; do nove, 6; do doze, 9. O app não oferece o pedido que já não muda nada no placar.
        </p>
        <p>
          <b>Carta coberta:</b> só na 2ª e na 3ª vaza. Ela não ganha a vaza.
        </p>
        <p>
          <b>Mão de onze:</b> a dupla com 11 vê as cartas do parceiro e escolhe jogar (vale 3) ou correr (a outra dupla leva 1). Ninguém pede truco.
        </p>
        <p>
          <b>Mão de ferro:</b> 11 a 11. Ninguém vê as próprias cartas: cada um escolhe uma carta virada. Quem levar a mão leva o jogo. Se empatar tudo, dá de
          novo.
        </p>
        <p>
          <b>Fim:</b> 12 tentos. Uma partida; no fim, revanche se quiserem.
        </p>
        <p>
          <b>Quem assiste:</b> {visao.espectadoresVeemMaos ? 'vê a mão de todos (menos na mão de ferro, em que ninguém vê).' : 'não vê as mãos, só a mesa.'} A
          mesa mostra sempre quem está assistindo.
        </p>
        <p>
          <b>Nesta mesa não tem:</b> sinais pelo app (os sinais são na mesa mesmo), relógio, espiar o parceiro antes de responder ao truco.
        </p>
      </article>
      <div className="tc-regras-rodape">
        <button type="button" className="tc-botao tc-botao--principal" onClick={fechar}>
          Voltar
        </button>
      </div>
    </div>
  );
}
