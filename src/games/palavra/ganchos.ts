/** Os ganchos de React que mais de uma tela usa. */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type MouseEvent, type RefObject } from 'react';
import type { Kit } from '../../core/jogo';
import { liberarTela, manterTelaAcesa } from '../../core/telaAcesa';
import { pulsar } from './efeitos';
import { teclaFisica, type Tecla } from './teclaFisica';
import { repeteOToque, type Toque } from './toqueDuplo';

/** Acompanha uma media query do sistema (tema, movimento reduzido). */
export function useMidia(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      const midia = matchMedia(consulta);
      midia.addEventListener('change', avisar);
      return () => midia.removeEventListener('change', avisar);
    },
    () => matchMedia(consulta).matches,
  );
}

/** O teclado físico, enquanto `ligado`. `aoTeclar` precisa ser sempre a mesma função. */
export function useTecladoFisico(aoTeclar: (tecla: Tecla) => void, ligado = true): void {
  useEffect(() => {
    if (!ligado) return;
    const ouvir = (e: KeyboardEvent) => {
      const tecla = teclaFisica(e);
      const botao = (e.target as Element).closest?.<HTMLElement>('button, a');
      // Enter num botão com foco é do botão; mas quem voltou a escrever já saiu dele.
      if (!tecla || (tecla === 'tenta' && botao)) return;
      botao?.blur();
      e.preventDefault();
      aoTeclar(tecla);
    };
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, [aoTeclar, ligado]);
}

/**
 * O foco vem para o que acabou de abrir (o título da tela, a folha) e, ao fechar, volta para onde estava.
 * Se aquilo já não existe, ou se foi o dedo que abriu, vai para o título da tela que ficou: o leitor de
 * tela não se perde, e o Enter de quem joga no teclado físico não aperta de novo o botão. `volta`, chamada
 * ao fechar, diz se é para voltar.
 */
export function useFoco<E extends HTMLElement>(volta = () => true): RefObject<E | null> {
  const elemento = useRef<E>(null);
  // Já no primeiro desenho: depois dele, a tela de baixo fica inerte e perde o foco.
  const [antes] = useState(() => document.querySelector<HTMLElement>('.pl :focus-visible'));
  useEffect(() => {
    elemento.current?.focus({ preventScroll: true });
    return () => {
      if (!volta()) return;
      const onde = antes?.isConnected ? antes : document.querySelector<HTMLElement>('.pl main:not([inert]) h1');
      onde?.focus({ preventScroll: true });
    };
  }, [antes]);
  return elemento;
}

/** O "voltar" do celular e o Esc chamam `aoVoltar`, enquanto `ligado`; sem isso, o voltar sai do jogo. */
export function useVoltar(kit: Kit, ligado: boolean, aoVoltar: () => void): void {
  const agora = useRef(aoVoltar);
  useEffect(() => void (agora.current = aoVoltar));
  useEffect(() => {
    if (!ligado) return;
    const aoTeclar = (e: KeyboardEvent) => e.key === 'Escape' && agora.current();
    window.addEventListener('keydown', aoTeclar);
    const soltar = kit.aoVoltar(() => agora.current());
    return () => {
      window.removeEventListener('keydown', aoTeclar);
      soltar();
    };
  }, [kit, ligado]);
}

/**
 * Uma tela que aparece debaixo do dedo de quem ainda estava jogando não ouve, por `ms`, o toque que não
 * era para ela.
 */
export function useSurdez(ms: number) {
  const [desde] = useState(() => performance.now());
  const cedo = useRef(false);
  return {
    onPointerDownCapture: () => void (cedo.current = performance.now() - desde < ms),
    onClickCapture: (e: MouseEvent) => {
      if (cedo.current) e.stopPropagation();
      cedo.current = false;
    },
  };
}

/** Um `click` até este tempo depois do dedo é dele; o do Enter, ou do leitor de tela, não tem dedo antes. */
const CLIQUE_DO_DEDO_MS = 1000;

/** O segundo toque de um toque duplo não aperta o botão que a tela nova pôs ali (toqueDuplo.ts). */
export function useToqueDuplo(): void {
  useEffect(() => {
    let antes: { toque: Toque; botao: Element } | null = null;
    let calado = -Infinity;
    const aoDescer = (e: PointerEvent) => {
      const toque = { x: e.clientX, y: e.clientY, emMs: e.timeStamp };
      const saiu = antes !== null && (!antes.botao.isConnected || antes.botao.closest('[inert]') !== null);
      if (repeteOToque(antes && antes.toque, saiu, toque)) {
        calado = e.timeStamp;
        e.stopPropagation();
        return;
      }
      calado = -Infinity;
      const botao = (e.target as Element).closest?.('button');
      antes = botao ? { toque, botao } : null;
    };
    const aoClicar = (e: Event) => {
      if (e.timeStamp - calado < CLIQUE_DO_DEDO_MS) e.stopPropagation();
    };
    window.addEventListener('pointerdown', aoDescer, true);
    window.addEventListener('click', aoClicar, true);
    return () => {
      window.removeEventListener('pointerdown', aoDescer, true);
      window.removeEventListener('click', aoClicar, true);
    };
  }, []);
}

/** Pulsa quando o número sobe na frente da pessoa. */
export function usePulso<E extends Element>(numero: number, reduzido: boolean) {
  const elemento = useRef<E>(null);
  const antes = useRef(numero);
  useLayoutEffect(() => {
    if (numero > antes.current && !reduzido) pulsar(elemento.current!);
    antes.current = numero;
  }, [numero, reduzido]);
  return elemento;
}

/** Quanto a escolha vale sem a sala: depois disso, volta a valer o que ela diz. */
const OTIMISTA_MS = 2000;

/**
 * O que acabei de escolher aparece no toque, e fica até a sala alcançar: com duas escolhas seguidas, a
 * resposta da primeira ainda chega depois da segunda, e a tela não volta para ela.
 */
export function useOtimista<T>(daSala: T): [T, (escolha: T) => void] {
  const [toque, setToque] = useState<{ escolha: T } | null>(null);
  useEffect(() => {
    if (!toque) return;
    const espera = setTimeout(() => setToque(null), OTIMISTA_MS);
    return () => clearTimeout(espera);
  }, [toque]);
  return [toque ? toque.escolha : daSala, (escolha) => setToque({ escolha })];
}

/**
 * A tela acesa durante a corrida: apagada, ela derruba a conexão. O navegador solta a trava quando o app
 * sai da tela, e só a dá num toque: pede de novo ao voltar e a cada toque.
 */
export function useTelaAcesa(ligada: boolean): void {
  useEffect(() => {
    if (!ligada) return;
    const reacender = () => {
      if (document.visibilityState === 'visible') void manterTelaAcesa();
    };
    reacender();
    document.addEventListener('visibilitychange', reacender);
    window.addEventListener('pointerup', reacender, true);
    return () => {
      document.removeEventListener('visibilitychange', reacender);
      window.removeEventListener('pointerup', reacender, true);
      liberarTela();
    };
  }, [ligada]);
}
