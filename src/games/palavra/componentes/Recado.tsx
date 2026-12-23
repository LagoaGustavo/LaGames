/**
 * A linha entre a grade e o teclado: um recado curto por vez. `vez` muda: o mesmo texto de novo é outro.
 * Só aparece; quem fala com o leitor de tela é o Falado.
 */
export function Recado({ texto, vez, forte = false }: { texto: string | null; vez: number; forte?: boolean }) {
  return (
    <p className="pl-recado">
      <span key={vez}>{forte ? <b>{texto}</b> : texto}</span>
    </p>
  );
}
