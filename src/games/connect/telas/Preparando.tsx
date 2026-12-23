/** Quase nunca aparece: há fases de reserva. O texto só surge depois de 0,3 s (CSS). */
export function Preparando({ erro, cancelar, tentar }: { erro: boolean; cancelar: () => void; tentar: () => void }) {
  return (
    <div className={`cn-tela cn-preparando${erro ? ' cn-erro' : ''}`}>
      <p role="status">{erro ? 'Não deu para assentar este piso.' : 'Assentando um piso novo…'}</p>
      {erro && (
        <button type="button" className="cn-botao cn-principal" onClick={tentar}>
          Tentar de novo
        </button>
      )}
      <button type="button" className="cn-botao" onClick={cancelar}>
        {erro ? 'Voltar' : 'Cancelar'}
      </button>
    </div>
  );
}
