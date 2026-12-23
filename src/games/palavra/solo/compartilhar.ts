/**
 * O texto de compartilhar uma partida que acabou (design, tela [9]). Puro. **A palavra nunca vai:** daqui
 * só saem a data, em quantas foi e, com o desenho, a forma de cada dica.
 */
import { TENTATIVAS } from '../motor/dicas';
import { NOME_DO_JOGO, porExtenso } from '../textos';
import { lancesDe, type Partida } from './regras';

const ENDERECO = 'lagames.lagames.workers.dev';
/**
 * Não está, em outro lugar e no lugar: quanto mais cheio, mais certo, como na grade. As três são da mesma
 * família e têm a mesma largura em quase toda letra: um ponto, mais estreito, desalinharia as colunas.
 */
const FORMAS = ['◌', '○', '●'];

/** `hoje`: a data do celular agora. A do dia que se manda depois não diz "hoje". */
export function textoDeCompartilhar(partida: Partida, hoje: string, comDesenho: boolean): string {
  const { data, palpites, fim } = partida;
  const quando = data === undefined ? '' : `, ${porExtenso(data)}`;
  const acertou = `achei a palavra${data === undefined ? '' : ' do dia'} em ${palpites.length} de ${TENTATIVAS}`;
  const frase = `${NOME_DO_JOGO}${quando}: ${fim === 'acertou' ? acertou : data === hoje ? 'hoje não deu' : 'não deu'}.`;
  const desenho = comDesenho ? lancesDe(partida).map(({ dicas }) => dicas.map((d) => FORMAS[d]).join('')) : [];
  return [frase, ...desenho, ENDERECO].join('\n');
}
