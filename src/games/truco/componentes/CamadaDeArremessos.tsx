/**
 * A camada dos arremessos e das carinhas ([16]; 5.4), dentro do tampo: acima do feltro e das
 * plaquinhas, **abaixo** da mão, das cartas da mesa, da vira, dos botões e dos carimbos, sem receber
 * toque. Isolada da mão (memo, um `div` só): o React não redesenha nada a cada tomate.
 *
 * Ouve o canal efêmero da sala; cada arremesso ou carinha entra na fila do celular (arremessos.ts):
 * espera o carimbo do grito e a abertura da onze/ferro, no máximo 3 objetos no ar (o 4º espera até
 * 2 s por uma vaga e, sem vaga, é descartado) e 4 carinhas. Na hora de sair, mede a mesa **desta
 * tela** (eu sempre embaixo): o objeto sai da plaquinha de quem jogou (quem assiste joga "da
 * plateia", da borda de baixo) e cai na plaquinha do alvo; a carinha sobe da plaquinha de quem
 * mandou (de quem assiste, do selo "N assistindo"). As peças são criadas e tiradas por efeitos.ts,
 * fora do React. Tela escondida (aba de trás, celular bloqueado) não guarda nada para depois.
 *
 * Etapa 11 ([16], 5.6, 5.7): o "woosh" do voo e o barulhinho do acerto (splat, craque, plim, plaft,
 * mua), o "pop" da carinha e, no celular do alvo, uma vibração curtinha no acerto; tudo isso cala
 * com o "Sem arremessos" (som.ts). Movimento reduzido: sem voo, sem "woosh"; o acerto soa na hora.
 */
import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import {
  DURACAO_DO_VOO_MS,
  ESPERA_MAXIMA_MS,
  andarAFila,
  arremessoNaTela,
  carimboSeguraAte,
  carinhaNaTela,
  duracoesNaTela,
  entrarNaFila,
  filaVazia,
  ladoDoArremesso,
  lerZoeira,
  origemDaPlateia,
  type FilaDaZoeira,
  type Ponto,
  type ZoeiraNaMesa,
} from '../arremessos';
import { garantirDesenhosDaZoeira } from '../arremessos/naPagina';
import { useTruco } from '../contexto';
import { soltarNaCamada } from '../efeitos';
import { VIBRA } from '../roteiro';
import { SOM_DO_ACERTO, tocarSom, vibrar } from '../som';
import { TEMPOS_DOS_CARIMBOS } from './Carimbo';

/** O avatar das plaquinhas (px), quando não há nenhum na tela para medir. */
const DIAMETRO_PADRAO = 44;

export const CamadaDeArremessos = memo(function CamadaDeArremessos({ reduzido }: { reduzido: boolean }) {
  const { visao, ajusteDoRelogio, ouvirZoeira } = useTruco();
  const camada = useRef<HTMLDivElement>(null);
  const atual = useRef({ visao, ajusteDoRelogio, reduzido });
  useLayoutEffect(() => {
    atual.current = { visao, ajusteDoRelogio, reduzido };
  });
  useLayoutEffect(garantirDesenhosDaZoeira, []);

  useEffect(() => {
    let fila: FilaDaZoeira<ZoeiraNaMesa> = filaVazia();
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const soltos = new Set<() => void>();
    const agoraNaSala = () => Date.now() + atual.current.ajusteDoRelogio;

    const lancar = (z: ZoeiraNaMesa) => {
      const el = camada.current;
      const palco = el?.parentElement;
      if (!el || !palco) return;
      const caixaDaCamada = el.getBoundingClientRect();
      const caixa = { largura: caixaDaCamada.width, altura: caixaDaCamada.height };
      const meioDe = (alvo: Element | null | undefined): Ponto | null => {
        if (!alvo) return null;
        const r = alvo.getBoundingClientRect();
        return { x: r.left + r.width / 2 - caixaDaCamada.left, y: r.top + r.height / 2 - caixaDaCamada.top };
      };
      const avatarDe = (lugar: number) => palco.querySelector(`[data-lugar="${lugar}"] .tc-plaquinha-avatar`);
      const embaixoDoSelo = (selo: Element | null, d: number): Ponto | null => {
        if (!selo) return null;
        const r = selo.getBoundingClientRect();
        return { x: r.left + r.width / 2 - caixaDaCamada.left, y: r.bottom - caixaDaCamada.top + 0.55 * d };
      };
      const diametro = palco.querySelector('.tc-plaquinha-avatar')?.getBoundingClientRect().width || DIAMETRO_PADRAO;
      // Sem a plaquinha na tela (o painel da resposta no lugar da barra): o meio da barra do polegar.
      const embaixo = { x: caixa.largura / 2, y: caixa.altura - 36 };
      const lado = ladoDoArremesso(z.em);
      const { reduzido } = atual.current;
      let tirar: () => void;
      let dura: number;
      if (z.tipo === 'objeto') {
        const avatarDoAlvo = avatarDe(z.alvo);
        const para = meioDe(avatarDoAlvo) ?? embaixo;
        const de = z.de === null ? origemDaPlateia(z.quem, caixa) : (meioDe(avatarDe(z.de)) ?? embaixo);
        const centro = meioDe(palco.querySelector('.tc-mesa')) ?? { x: caixa.largura / 2, y: caixa.altura / 2 };
        const arremesso = arremessoNaTela(z.objeto, { de, para, centro, caixa, diametro, lado }, reduzido);
        tirar = soltarNaCamada(el, arremesso.pecas, arremesso.balancaEm === null ? null : { el: avatarDoAlvo, em: arremesso.balancaEm });
        dura = arremesso.duracao;
        // O som do voo e o do acerto; no celular do alvo, a vibração curtinha no acerto (5.7).
        const acerto = reduzido ? 0 : DURACAO_DO_VOO_MS;
        if (!reduzido) tocarSom('woosh');
        tocarSom(SOM_DO_ACERTO[z.objeto], { emMs: acerto });
        if (atual.current.visao.meuLugar === z.alvo) {
          const t = setTimeout(() => {
            soltos.delete(parar);
            vibrar(VIBRA.acerto, true);
          }, acerto);
          const parar = () => clearTimeout(t);
          soltos.add(parar);
        }
      } else {
        // Quem assiste não tem plaquinha: a carinha dele sobe de logo embaixo do selo "N assistindo"
        // (a plateia na mesa) até ele.
        const de = z.de === null ? (embaixoDoSelo(palco.querySelector('.tc-selo-assistindo'), diametro) ?? embaixo) : (meioDe(avatarDe(z.de)) ?? embaixo);
        const carinha = carinhaNaTela(z.emoji, de, diametro, lado, reduzido);
        tirar = soltarNaCamada(el, [carinha]);
        dura = carinha.duracao;
        tocarSom('pop');
      }
      soltos.add(tirar);
      setTimeout(() => soltos.delete(tirar), dura + 200);
    };

    const andar = () => {
      clearTimeout(relogio);
      const { visao, reduzido } = atual.current;
      const agora = agoraNaSala();
      const passo = andarAFila(fila, agora, carimboSeguraAte(visao.eventos, TEMPOS_DOS_CARIMBOS), duracoesNaTela(reduzido));
      fila = passo.fila;
      passo.lancar.forEach(lancar);
      if (passo.acordarEm !== null) relogio = setTimeout(andar, Math.max(0, passo.acordarEm - agora) + 10);
    };

    const parar = ouvirZoeira((efemero) => {
      const zoeira = lerZoeira(efemero, atual.current.visao);
      if (!zoeira || document.visibilityState !== 'visible') return;
      const agora = agoraNaSala();
      // Chegou atrasado demais (a rede segurou): passou a graça.
      if (agora - zoeira.em > ESPERA_MAXIMA_MS) return;
      fila = entrarNaFila(fila, zoeira, zoeira.tipo === 'objeto', agora);
      andar();
    });
    return () => {
      parar();
      clearTimeout(relogio);
      soltos.forEach((tirar) => tirar());
    };
  }, [ouvirZoeira]);

  return <div className="tc-zoeira" ref={camada} aria-hidden="true" />;
});
