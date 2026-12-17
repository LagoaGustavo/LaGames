/**
 * Confirmação pequena na área do teclado (design [12]): o botão seguro é o principal e fica no
 * polegar, à direita; o destrutivo fica à esquerda, em vermelho.
 */
export interface PedidoDeConfirmacao {
  texto: string;
  destrutivo: string;
  seguro: string;
  confirmar: () => void;
}

export function Confirmacao({ pedido, cancelar }: { pedido: PedidoDeConfirmacao; cancelar: () => void }) {
  return (
    <div className="sd-folha sd-confirmacao" role="alertdialog" aria-label={pedido.texto}>
      <p>{pedido.texto}</p>
      <div className="sd-confirmacao-botoes">
        <button type="button" className="sd-botao sd-botao-destrutivo" onClick={pedido.confirmar}>
          {pedido.destrutivo}
        </button>
        <button type="button" className="sd-botao sd-botao-principal" onClick={cancelar} autoFocus>
          {pedido.seguro}
        </button>
      </div>
    </div>
  );
}
