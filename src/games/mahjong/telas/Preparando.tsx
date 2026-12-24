import { Tela } from '../componentes/Comuns';
import { PREPARANDO } from '../textos';

/** Quase nunca aparece: há mesas de reserva. O texto só surge depois de 0,3 s (mahjong.css). */
export function Preparando({ erro, cancelar, tentar }: { erro: boolean; cancelar: () => void; tentar: () => void }) {
  return (
    <Tela nome={PREPARANDO}>
      <div className={`mj-preparando${erro ? '' : ' mj-espera'}`}>
        <p role="status">{erro ? 'Não deu para arrumar a mesa.' : PREPARANDO}</p>
        {erro && (
          <button type="button" className="mj-bt mj-principal" onClick={tentar}>
            Tentar de novo
          </button>
        )}
        <button type="button" className="mj-bt" onClick={cancelar}>
          {erro ? 'Voltar' : 'Cancelar'}
        </button>
      </div>
    </Tela>
  );
}
