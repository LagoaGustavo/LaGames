/**
 * "Sem conexão. Tentando voltar…" ([14], 4.20): a faixa no topo, só no próprio celular, enquanto a
 * conexão com a sala não volta (o cliente tenta sozinho). Os outros não veem nada até a tolerância
 * de saída passar. Na partida, enquanto ela está aqui, a mão vira de costas e não abre, e nenhum
 * botão de jogo funciona (Partida.tsx). Sem nada piscando: a faixa só entra e sai.
 *
 * Sem `role="status"`: a faixa "Reconectando…" do LaGames (TelaDaSala), escondida atrás desta, já é
 * a região viva; com as duas, o leitor de tela lia as duas frases juntas (revisão final).
 */
import { TEXTO_SEM_CONEXAO } from '../textos';

export function SemConexao() {
  return (
    <p className="tc-sem-conexao">
      <span className="tc-sem-conexao-ponto" aria-hidden="true" />
      {TEXTO_SEM_CONEXAO}
    </p>
  );
}
