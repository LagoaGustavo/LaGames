/**
 * [13] Fim da partida e revanche: partida única, até 12. A lousa desce para o meio da tela, grande,
 * com a dupla vencedora sublinhada a giz duas vezes (2.9); "Ana e Bia venceram!", o placar final
 * ("12 a 7") e o resumo ("14 mãos · 3 trucos aceitos"). Confete na cor da vencedora, no ponto comum
 * do relógio da sala (5.1; um toque pula; movimento reduzido: só o texto), com as palmas, a batucada
 * e o acorde (o som `fimDaPartida`, 5.6) e a vibração de todos (5.7), no mesmo ponto.
 *
 * - **Quem arruma a mesa:** Revanche (a mesma condição do Começar, contando os lugares vazios que
 *   a fila vai preencher, com a linha do que falta) e Mudar a mesa (volta para [2], todos onde
 *   estavam, a fila à vista).
 * - **Quem jogou:** "Ana decide a revanche." e Dar meu lugar (levanta e vai assistir; quem está de
 *   próximo entra na revanche).
 * - **Quem assiste:** Ficar de próximo (ou "Você é o 1º de próximo · Sair da fila").
 * - **Todos:** o link Sair da sala ([19], também no ⋮): sentado, "Sair da sala?" · Sair / Ficar,
 *   que levanta antes de sair; quem assiste sai sem perguntar (e sai da fila antes).
 *
 * Os nomes da lousa e do título são os de quem jogou (o evento `fimDaPartida` os guarda): quem dá o
 * lugar continua neles.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { momentoDoEfeito } from '../anuncios';
import {
  COR_DA_DUPLA,
  botaoDaFila,
  botaoDaRevanche,
  comoSairDaSala,
  duplaDaEsquerda,
  filaVisivel,
  nomeDe,
  nomesCurtosDasDuplas,
  nomesDasDuplas,
  resumoDaPartida,
} from '../consultas';
import { useFechaNoVoltar, useMidia, useTruco } from '../contexto';
import { Forma } from '../componentes/Forma';
import { Lousa } from '../componentes/Lousa';
import { OlhosDesenhados } from '../componentes/SeloAssistindo';
import { confete, descerLousa } from '../efeitos';
import { outraDupla } from '../motor/placar';
import { toqueDoFimDaPartida } from '../roteiro';
import { tocarSom, vibrar } from '../som';
import { TEXTO_CONFIRMA_DAR_O_LUGAR, TEXTO_DAR_MEU_LUGAR, TEXTO_FICAR, TEXTO_SAIR, TEXTO_SAIR_DA_SALA } from '../textos';

export function FimDaPartida() {
  const { visao, jogadores, codigo, enviar, abrirMenu, sair, ajusteDoRelogio } = useTruco();
  const reduzido = useMidia('(prefers-reduced-motion: reduce)');
  const { meuLugar, eu } = visao;

  // Os nomes de quem jogou (o evento do fim os guarda): quem dá o lugar continua no título e na lousa,
  // também para quem recarrega a tela ou chega depois.
  const nomes = nomesDasDuplas(visao, jogadores);
  const curtos = nomesCurtosDasDuplas(visao, jogadores);
  const resumo = resumoDaPartida(visao, nomes);

  // A lousa desce e o confete cai no ponto comum do fim da partida (quem chega muito depois vê a tela pronta).
  const tela = useRef<HTMLDivElement>(null);
  const lousa = useRef<HTMLDivElement>(null);
  const pararConfete = useRef<() => void>(() => {});
  const fimDaPartida = [...visao.eventos].reverse().find((e) => e.tipo === 'fimDaPartida');
  const [animado] = useState(() => (fimDaPartida ? momentoDoEfeito(fimDaPartida.em, Date.now() + ajusteDoRelogio) : { tipo: 'pular' as const }));
  useLayoutEffect(() => {
    if (animado.tipo === 'pular' || !fimDaPartida || fimDaPartida.tipo !== 'fimDaPartida') return;
    let descida: Animation | null = null;
    const toque = toqueDoFimDaPartida(fimDaPartida);
    const comecar = (comSom: boolean) => {
      descida = descerLousa(lousa.current, reduzido);
      pararConfete.current = confete(tela.current, COR_DA_DUPLA[fimDaPartida.vencedor], fimDaPartida.n, reduzido);
      // Chegou tarde para o som (mais de 600 ms depois do ponto): só a imagem.
      if (comSom && toque.som) tocarSom(toque.som);
      if (toque.vibrar !== null) vibrar(toque.vibrar);
    };
    const t = animado.tipo === 'esperar' ? setTimeout(() => comecar(true), animado.ms) : null;
    if (t === null) comecar(animado.tipo === 'agora' && animado.som);
    return () => {
      if (t !== null) clearTimeout(t);
      descida?.cancel();
      pararConfete.current();
    };
    // Uma vez, ao chegar ao fim.
  }, []);

  // Dar meu lugar e Sair da sala (sentado) pedem um "sim" curto, como o Levantar da mesa de arrumar.
  const saida = comoSairDaSala(visao);
  const [perguntando, setPerguntando] = useState<'dar' | 'sair' | null>(null);
  const pergunta = meuLugar !== null ? perguntando : null;
  if (perguntando !== null && pergunta === null) setPerguntando(null);
  useFechaNoVoltar(pergunta !== null, () => setPerguntando(null));
  // O foco não se perde quando o link vira a pergunta (e volta): vai para o botão seguro; ao fechar,
  // volta para o link que a abriu (ou, quem deu o lugar, para o botão da fila).
  const cancelar = useRef<HTMLButtonElement>(null);
  const linkDoLugar = useRef<HTMLButtonElement>(null);
  const linkDeSair = useRef<HTMLButtonElement>(null);
  const botaoDaFilaRef = useRef<HTMLButtonElement>(null);
  const perguntou = useRef<'dar' | 'sair' | null>(null);
  useEffect(() => {
    if (pergunta !== null) {
      perguntou.current = pergunta;
      cancelar.current?.focus({ preventScroll: true });
    } else if (perguntou.current !== null) {
      const link = perguntou.current === 'sair' ? linkDeSair.current : linkDoLugar.current;
      perguntou.current = null;
      (link ?? botaoDaFilaRef.current)?.focus({ preventScroll: true });
    }
  }, [pergunta]);
  // Deu o lugar: o link some quando a sala responde; o foco que estava nele vai para o botão da fila.
  const sentado = meuLugar !== null;
  const estavaSentado = useRef(sentado);
  useEffect(() => {
    const deu = estavaSentado.current && !sentado;
    estavaSentado.current = sentado;
    if (deu && (document.activeElement === null || document.activeElement === document.body)) botaoDaFilaRef.current?.focus({ preventScroll: true });
  }, [sentado]);

  const revanche = botaoDaRevanche(visao, jogadores);
  const fila = filaVisivel(visao, jogadores);
  const textoDaFila = botaoDaFila(visao);
  const esquerda = duplaDaEsquerda(meuLugar);
  const rotuloDaLousa = `Placar final: ${nomes[esquerda]} ${visao.placar[esquerda]}, ${nomes[outraDupla(esquerda)]} ${visao.placar[outraDupla(esquerda)]}`;

  return (
    <div className="tc-fim" ref={tela} onPointerDown={() => pararConfete.current()}>
      <header className="tc-arrumando-topo">
        <h1>Truco · sala {codigo}</h1>
        <button type="button" className="tc-botao-menu" onClick={abrirMenu} aria-label="Menu da mesa">
          ⋮
        </button>
      </header>

      <div className="tc-fim-conteudo">
        <div className="tc-fim-lousa" ref={lousa}>
          <Lousa placar={visao.placar} esquerda={esquerda} nomes={curtos} rotulo={rotuloDaLousa} pequena={false} grande vencedora={resumo?.vencedora ?? null} />
        </div>
        {resumo && (
          <>
            <h2 className={`tc-fim-titulo tc-dupla-${COR_DA_DUPLA[resumo.vencedora]}`} aria-live="polite">
              <Forma dupla={COR_DA_DUPLA[resumo.vencedora]} />
              {resumo.titulo}
            </h2>
            <p className="tc-fim-placar">{resumo.placar}</p>
            <p className="tc-fim-resumo">{resumo.resumo}</p>
          </>
        )}

        {visao.assistindo.length > 0 && (
          <p className="tc-linha-assistindo">
            <OlhosDesenhados className="tc-olhos" />
            <span>
              Assistindo:{' '}
              {visao.assistindo.map((id) => (id === eu ? `${nomeDe(id, jogadores)} (você)` : nomeDe(id, jogadores))).join(', ')}
            </span>
          </p>
        )}
        {fila.length > 0 && (
          <p className="tc-linha-fila">
            De próximo:{' '}
            {fila.map((pessoa, i) => (
              <span key={pessoa.id} className={pessoa.fora ? 'tc-apagado' : undefined}>
                {pessoa.nome}
                {pessoa.fora ? ' (fora)' : ''}
                {i < fila.length - 1 ? ', ' : ''}
              </span>
            ))}
          </p>
        )}
        {textoDaFila !== null && (
          <button type="button" className="tc-botao tc-botao-fila" ref={botaoDaFilaRef} onClick={() => enviar({ tipo: visao.fila.includes(eu) ? 'sairDaFila' : 'entrarNaFila' })}>
            {textoDaFila}
          </button>
        )}
      </div>

      <footer className="tc-arrumando-rodape tc-fim-rodape">
        {pergunta !== null && (
          <div className="tc-barra-de-acao">
            <p>{pergunta === 'dar' ? TEXTO_CONFIRMA_DAR_O_LUGAR : saida.pergunta}</p>
            <div className="tc-barra-de-acao-botoes">
              <button
                type="button"
                className="tc-botao tc-botao--pequeno"
                onClick={() => {
                  if (pergunta === 'sair') return sair(saida.antes);
                  enviar({ tipo: 'levantar' });
                  setPerguntando(null);
                }}
              >
                {pergunta === 'dar' ? TEXTO_DAR_MEU_LUGAR : TEXTO_SAIR}
              </button>
              <button ref={cancelar} type="button" className="tc-botao tc-botao--pequeno tc-botao--discreto" onClick={() => setPerguntando(null)}>
                {pergunta === 'dar' ? 'Cancelar' : TEXTO_FICAR}
              </button>
            </div>
          </div>
        )}
        {revanche.botao && (
          <div className="tc-fim-botoes">
            <button type="button" className="tc-botao tc-botao--principal" disabled={!revanche.ativo} onClick={() => enviar({ tipo: 'revanche' })}>
              Revanche
            </button>
            <button type="button" className="tc-botao" onClick={() => enviar({ tipo: 'mudarMesa' })}>
              Mudar a mesa
            </button>
          </div>
        )}
        {revanche.linha && (
          <p className="tc-linha-do-comecar" role="status">
            {revanche.linha}
          </p>
        )}
        {pergunta === null && (
          <div className="tc-fim-links">
            {meuLugar !== null && (
              <button ref={linkDoLugar} type="button" className="tc-link" onClick={() => setPerguntando('dar')}>
                {TEXTO_DAR_MEU_LUGAR}
              </button>
            )}
            <button ref={linkDeSair} type="button" className="tc-link" onClick={() => (saida.pergunta === null ? sair(saida.antes) : setPerguntando('sair'))}>
              {TEXTO_SAIR_DA_SALA}
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
