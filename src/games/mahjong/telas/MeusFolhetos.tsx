import { useLayoutEffect, useRef, type RefObject } from 'react';
import { dataLocal } from '../../../core/data';
import { Barra, Tela } from '../componentes/Comuns';
import { Icone } from '../componentes/Icone';
import { miniatura, type Tema } from '../folheto';
import type { Folheto, Historia } from '../historia';
import { diasDoMes, PRIMEIRO_DIA } from '../motor/desafio';
import { diaCurto, diaEMes, mesEAno, NOME_DO_NIVEL, textoDoMes, vaosDoMes } from '../textos';

interface Props {
  historia: Historia;
  tema: Tema;
  hoje: string;
  /** 'AAAA-MM'. */
  mes: string;
  /** Até onde a tela foi rolada: quem volta de um folheto encontra a tela onde a deixou. */
  rolagem: RefObject<number>;
  mudarMes: (mes: string) => void;
  abrir: (folheto: Folheto) => void;
  jogar: (data: string) => void;
  voltar: () => void;
}

const dois = (n: number) => String(n).padStart(2, '0');

function mesVizinho(mes: string, passo: 1 | -1): string {
  const [a, m] = mes.split('-').map(Number);
  const total = a * 12 + m - 1 + passo;
  return `${Math.floor(total / 12)}-${dois((total % 12) + 1)}`;
}

export function MeusFolhetos({ historia, tema, hoje, mes, rolagem, mudarMes, abrir, jogar, voltar }: Props) {
  const corpo = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    corpo.current!.scrollTop = rolagem.current;
  }, [rolagem]);

  const [ano, numero] = mes.split('-').map(Number);
  const dias = Array.from({ length: diasDoMes(ano, numero) }, (_, i) => {
    const data = `${mes}-${dois(i + 1)}`;
    const folheto = historia.dias[data];
    return { dia: i + 1, data, folheto, aberto: !folheto && data >= PRIMEIRO_DIA && data <= hoje };
  });
  return (
    <Tela nome="Meus folhetos">
      <Barra titulo="Meus folhetos" voltar={voltar} />
      <div ref={corpo} className="mj-corpo-tela mj-mes" onScroll={(ev) => (rolagem.current = ev.currentTarget.scrollTop)}>
        <div className="mj-troca-mes">
          <button type="button" className="mj-so-icone" aria-label="Mês anterior" disabled={mes <= PRIMEIRO_DIA.slice(0, 7)} onClick={() => mudarMes(mesVizinho(mes, -1))}>
            <Icone nome="voltar" />
          </button>
          <h2 aria-live="polite">{mesEAno(ano, numero)}</h2>
          <button type="button" className="mj-so-icone" aria-label="Mês seguinte" disabled={mes >= hoje.slice(0, 7)} onClick={() => mudarMes(mesVizinho(mes, 1))}>
            <Icone nome="avancar" />
          </button>
        </div>
        <div className="mj-semana" aria-hidden="true">
          {[...'DSTQQSS'].map((letra, i) => (
            <span key={i}>{letra}</span>
          ))}
        </div>
        <div className="mj-grade">
          {dias.map(({ dia, data, folheto, aberto }) => {
            const estilo = dia === 1 ? { gridColumn: vaosDoMes(ano, numero) + 1 } : undefined;
            const marca = data === hoje ? ' mj-hoje' : '';
            if (folheto) return <Mini key={data} folheto={folheto} tema={tema} texto={String(dia)} nome={diaEMes(data)} classe={marca} estilo={estilo} abrir={abrir} />;
            if (!aberto) {
              return (
                <span key={data} style={estilo} className="mj-dia mj-fora">
                  <b>{dia}</b>
                </span>
              );
            }
            return (
              <button key={data} type="button" style={estilo} className={`mj-dia mj-vazio${marca}`} aria-label={`${diaEMes(data)}. Jogar`} onClick={() => jogar(data)}>
                <b>{dia}</b>
              </button>
            );
          })}
        </div>
        <p className="mj-explica">
          {textoDoMes(
            dias.filter((d) => d.folheto).length,
            dias.some((d) => d.aberto),
          )}
        </p>
        {historia.livres.length > 0 && (
          <section className="mj-livres">
            <h2>Jogo livre</h2>
            <div>
              {historia.livres.map((f) => {
                const data = dataLocal(new Date(f.em));
                return <Mini key={f.id} folheto={f} tema={tema} texto={diaCurto(data)} nome={`Jogo livre, ${diaEMes(data)}`} abrir={abrir} />;
              })}
            </div>
          </section>
        )}
      </div>
    </Tela>
  );
}

interface DaMini {
  folheto: Folheto;
  tema: Tema;
  /** O que está escrito nela. */
  texto: string;
  /** O que o leitor de tela diz. */
  nome: string;
  classe?: string;
  estilo?: { gridColumn: number };
  abrir: (folheto: Folheto) => void;
}

function Mini({ folheto, tema, texto, nome, classe = '', estilo, abrir }: DaMini) {
  const { desenhos, nivel } = folheto;
  return (
    <button
      type="button"
      style={estilo}
      className={`mj-dia${classe}`}
      aria-label={`${nome}, ${NOME_DO_NIVEL[nivel]}. Ver o folheto`}
      onClick={() => abrir(folheto)}
      dangerouslySetInnerHTML={{ __html: miniatura({ desenhos, nivel, tema, dia: texto }) }}
    />
  );
}
