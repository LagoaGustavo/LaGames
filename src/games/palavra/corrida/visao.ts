/**
 * O que cada celular recebe da corrida (design 7.5 e 7.6): a ÚNICA saída do estado, montada campo a
 * campo, nunca `{ ...estado }` escondendo depois. O teste "nunca vaza" (visao.test.ts) confere.
 *
 * - Meu: os palpites da palavra da vez e os da que acabou de fechar, com as dicas e a grafia certa.
 * - Das outras pessoas: nome (na sala), acertos e lugar. Mais nada, nem para quem assiste.
 * - A sequência nunca sai. As palavras alcançadas, só na fase `fim`.
 */
import type { Jogador } from '../../../core/sala/contrato';
import { dicas } from '../motor/dicas';
import { grafia } from '../palavras/dicionario';
import { quemComanda } from './pessoas';
import { certasDe, placarDa } from './placar';
import type { Corredor, Corrida, EstadoDaCorrida, LanceVisivel, MinhaCorrida, Resultado, VisaoDaCorrida } from './tipos';

/**
 * Até que palavra a turma chegou: quantas aparecem no fim, contando a que ficou pela metade. Quem
 * completou a meta não chegou a ver a seguinte: ela continua secreta.
 */
export function alcanceDa({ pessoas, meta }: Corrida): number {
  return Math.max(...Object.values(pessoas).map((p) => p.palavra + (certasDe(p).length < meta ? 1 : 0)));
}

export function visao(estado: EstadoDaCorrida, para: string, jogadores: readonly Jogador[]): VisaoDaCorrida {
  const { fase, corrida } = estado;
  return {
    fase,
    meta: estado.meta,
    soAssistem: [...estado.soAssistem],
    comanda: quemComanda(jogadores),
    corrida:
      fase === 'preparar' || !corrida
        ? null
        : {
            numero: corrida.numero,
            meta: corrida.meta,
            comecaEm: corrida.comecaEm,
            acabou: corrida.acabou && { em: corrida.acabou.em, como: corrida.acabou.como },
            placar: placarDa(corrida),
            minha: Object.hasOwn(corrida.pessoas, para) ? minhaCorrida(corrida.pessoas[para], corrida.sequencia) : null,
            resultado: fase === 'fim' ? resultadoDa(corrida) : null,
          },
  };
}

const lancesDe = (palpites: readonly string[], secreta: string): LanceVisivel[] =>
  palpites.map((letras) => ({ grafia: grafia(letras), dicas: dicas(letras, secreta) }));

function minhaCorrida({ palavra, palpites, anterior, fechadas }: Corredor, sequencia: readonly string[]): MinhaCorrida {
  return {
    palavra,
    lances: lancesDe(palpites, sequencia[palavra]),
    anterior: anterior && {
      palavra: anterior.palavra,
      como: fechadas[anterior.palavra].como,
      lances: lancesDe(anterior.palpites, sequencia[anterior.palavra]),
    },
  };
}

function resultadoDa(corrida: Corrida): Resultado {
  const { pessoas, comecaEm } = corrida;
  const naOrdem = placarDa(corrida).map(({ id }) => id);
  return {
    atrasos: Object.fromEntries(naOrdem.filter((id) => pessoas[id].entrouEm > comecaEm).map((id) => [id, pessoas[id].entrouEm - comecaEm])),
    palavras: corrida.sequencia.slice(0, alcanceDa(corrida)).map((secreta, i) => ({
      grafia: grafia(secreta),
      quem: naOrdem.flatMap((id) => {
        const fechada = pessoas[id].fechadas[i];
        return fechada?.como === 'certa' ? [{ id, palpites: fechada.palpites }] : [];
      }),
    })),
  };
}
