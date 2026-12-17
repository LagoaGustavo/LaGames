/** A fileira de ferramentas (design 2.8): 4 colunas iguais, rótulo sempre visível. */
import { memo } from 'react';
import { Icone, type NomeDoIcone } from './Icone';

interface Props {
  podeDesfazer: boolean;
  podeApagar: boolean;
  lapis: boolean;
  desfazer: () => void;
  apagar: () => void;
  alternarLapis: () => void;
  dica: () => void;
}

function Ferramenta({ icone, rotulo, ativa, ligada, aoTocar }: { icone: NomeDoIcone; rotulo: string; ativa: boolean; ligada?: boolean; aoTocar: () => void }) {
  return (
    // aria-disabled, não disabled: o botão desativado pela própria jogada (Apagar, o último
    // Desfazer) segura o foco do teclado em vez de soltá-lo na página.
    <button
      type="button"
      className="sd-ferramenta"
      aria-disabled={!ativa || undefined}
      data-ligada={ligada || undefined}
      aria-pressed={ligada}
      onClick={() => ativa && aoTocar()}
    >
      <Icone nome={icone} />
      {rotulo}
    </button>
  );
}

export const Ferramentas = memo(function Ferramentas(p: Props) {
  return (
    <div className="sd-ferramentas" role="group" aria-label="Ferramentas">
      <Ferramenta icone="desfazer" rotulo="Desfazer" ativa={p.podeDesfazer} aoTocar={p.desfazer} />
      <Ferramenta icone="apagar" rotulo="Apagar" ativa={p.podeApagar} aoTocar={p.apagar} />
      <Ferramenta icone="lapis" rotulo={p.lapis ? 'Lápis ligado' : 'Lápis'} ativa ligada={p.lapis} aoTocar={p.alternarLapis} />
      <Ferramenta icone="dica" rotulo="Dica" ativa aoTocar={p.dica} />
    </div>
  );
});
