/**
 * [7] Estatísticas deste celular: quantas palavras, quantos acertos e em quantas tentativas. Sem sequência,
 * média ou ranking; a corrida não entra. A barra azul é a do último acerto.
 */
import { useState } from 'react';
import { Escolha } from '../componentes/Controles';
import { Topo } from '../componentes/Topo';
import { useFoco, useSurdez } from '../ganchos';
import { FOLHA_SURDA_MS } from '../roteiro';
import { acertosDe, palavrasDe, type Estatisticas as Dados } from '../solo/estatisticas';
import type { TipoDePartida } from '../solo/regras';
import { APAGAR_NUMEROS, NOME_DA_PARTIDA, SEM_NUMEROS } from '../textos';

const TIPOS = (['dia', 'livre'] as const).map((valor) => ({ valor, conteudo: NOME_DA_PARTIDA[valor] }));

export function Estatisticas({ dados, coberta, voltar, apagar }: { dados: Dados; coberta: boolean; voltar: () => void; apagar: () => void }) {
  const [tipo, setTipo] = useState<TipoDePartida>('dia');
  const numeros = dados[tipo];
  const { acertosEm, naoDeu, ultimoAcerto } = numeros;
  const maior = Math.max(...acertosEm, naoDeu);
  const barras = [
    ...acertosEm.map((quantas, i) => ({ nome: String(i + 1), falado: i ? `Em ${i + 1} tentativas` : 'Em 1 tentativa', quantas, classe: i + 1 === ultimoAcerto ? 'pl-ultimo' : '' })),
    { nome: 'Não deu', falado: 'Não deu', quantas: naoDeu, classe: '' },
  ];
  return (
    <main className="pl-dentro pl-sobre" inert={coberta}>
      <Topo titulo="Estatísticas" voltar={voltar} />
      <div className="pl-tela">
        <Escolha nome="Qual jogo" opcoes={TIPOS} valor={tipo} aoMudar={setTipo} />
        {maior ? (
          <>
            <p className="pl-numeros">
              <span>
                <b>{palavrasDe(numeros)}</b> palavra{palavrasDe(numeros) === 1 ? '' : 's'}
              </span>
              <span>
                <b>{acertosDe(numeros)}</b> acerto{acertosDe(numeros) === 1 ? '' : 's'}
              </span>
            </p>
            <h2 className="pl-rotulo">Em quantas tentativas</h2>
            <ul className="pl-barras">
              {barras.map(({ nome, falado, quantas, classe }) => (
                <li key={nome}>
                  <span className="pl-so-leitor">
                    {falado}: {quantas}
                  </span>
                  <span aria-hidden="true">{nome}</span>
                  <i className={quantas ? classe : 'pl-zero'} style={{ width: `${(quantas / maior) * 100}%` }} aria-hidden="true">
                    {quantas}
                  </i>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="pl-espera pl-suave">{SEM_NUMEROS}</p>
        )}
        {palavrasDe(dados.dia) + palavrasDe(dados.livre) > 0 && (
          <button type="button" className="pl-link pl-fim" onClick={apagar}>
            Apagar os números
          </button>
        )}
      </div>
    </main>
  );
}

/** A pergunta antes de apagar: vale para os dois jogos. */
export function ApagarNumeros({ apagar, fechar }: { apagar: () => void; fechar: () => void }) {
  const folha = useFoco<HTMLElement>();
  const surda = useSurdez(FOLHA_SURDA_MS);
  return (
    <div className="pl-sobre pl-com-fundo">
      <button type="button" className="pl-fundo" tabIndex={-1} aria-label="Cancelar" onClick={fechar} />
      <section ref={folha} className="pl-folha pl-curta" tabIndex={-1} role="dialog" aria-modal="true" aria-label="Apagar os números" {...surda}>
        <p>{APAGAR_NUMEROS}</p>
        <div className="pl-botoes">
          <button type="button" className="pl-botao pl-cheio" onClick={apagar}>
            Apagar
          </button>
          <button type="button" className="pl-botao" onClick={fechar}>
            Cancelar
          </button>
        </div>
      </section>
    </div>
  );
}
