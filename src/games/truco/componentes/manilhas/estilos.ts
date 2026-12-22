/**
 * O encaixe dos estilos de manilha: cada estilo é um módulo com as camadas da carta na mão, o que
 * ele põe atrás da mão e o movimento do PA (`ModuloDoEstilo`). A fachada (CartaNaMao, FundoDoPA,
 * tocarPA) só pergunta aqui, sem saber qual estilo está ativo.
 *
 * Um estilo entra de um de dois jeitos:
 * - `JA_CARREGADOS`: vai junto no pedaço do Truco (o Naipe vivo, o padrão de quase todo mundo);
 * - `CARREGAR_DEPOIS`: um `import()` que o Vite separa num pedaço próprio (o JS e o CSS do estilo),
 *   baixado só por quem escolheu o estilo na Config (a Carta rara). A mão pede o módulo ao montar
 *   (`useModuloDoEstilo`), bem antes da 1ª abertura; até ele chegar, a carta só vira, sem efeito.
 *   Para não depender disso, a Config (etapa 11) chama `carregarEstilo` assim que a pessoa escolhe
 *   o estilo (e a tela do Truco, ao abrir, com o estilo salvo): o pedaço já vem antes da mesa.
 */
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import type { EstiloDasManilhas, ForcaDaManilha } from '../../manilhas/roteiro';
import { NAIPE_VIVO } from './NaipeVivo';
import type { EstiloDoPA } from './pa';

/** O que as camadas de um estilo recebem: a carta, a força e `children` (o verso e a face, `LadosDaCarta`). */
export interface PropsDasCamadas {
  carta: string;
  forca: ForcaDaManilha | 0;
  largura: number;
  children: ReactNode;
}

export interface ModuloDoEstilo {
  /** As camadas em volta da carta na mão, montadas desde já e escondidas com a mão fechada. */
  Camadas: ComponentType<PropsDasCamadas>;
  /** O que o estilo põe atrás da mão, dentro do `FundoDoPA` (o clarão do zap no Naipe vivo). */
  Fundo?: ComponentType;
  /** O movimento do PA. */
  pa: EstiloDoPA;
}

const JA_CARREGADOS: Partial<Record<EstiloDasManilhas, ModuloDoEstilo>> = {
  'naipe-vivo': NAIPE_VIVO,
};

const CARREGAR_DEPOIS: Partial<Record<EstiloDasManilhas, () => Promise<ModuloDoEstilo>>> = {
  'carta-rara': () => import('./CartaRara').then((m) => m.CARTA_RARA),
};

const carregados = new Map<EstiloDasManilhas, ModuloDoEstilo>(Object.entries(JA_CARREGADOS) as [EstiloDasManilhas, ModuloDoEstilo][]);
const chegando = new Map<EstiloDasManilhas, Promise<ModuloDoEstilo | undefined>>();

/** O módulo do estilo, se já está na página (o PA não espera: sem módulo, não toca). */
export function moduloDoEstilo(estilo: EstiloDasManilhas): ModuloDoEstilo | undefined {
  return carregados.get(estilo);
}

/**
 * Baixa o módulo do estilo (uma vez só; a pré-carga: chamar assim que o estilo for escolhido).
 * Estilo sem módulo, ou sem rede: `undefined` (e a próxima chamada tenta de novo).
 */
export function carregarEstilo(estilo: EstiloDasManilhas): Promise<ModuloDoEstilo | undefined> {
  const pronto = carregados.get(estilo);
  if (pronto) return Promise.resolve(pronto);
  let promessa = chegando.get(estilo);
  if (!promessa) {
    const carregar = CARREGAR_DEPOIS[estilo];
    promessa = carregar
      ? carregar().then(
          (modulo) => {
            carregados.set(estilo, modulo);
            return modulo;
          },
          () => {
            chegando.delete(estilo); // sem rede: tenta de novo na próxima vez
            return undefined;
          },
        )
      : Promise.resolve(undefined);
    chegando.set(estilo, promessa);
  }
  return promessa;
}

/** O módulo do estilo para desenhar; pede o download se ainda não veio e redesenha quando chegar. */
export function useModuloDoEstilo(estilo: EstiloDasManilhas): ModuloDoEstilo | undefined {
  const [, chegou] = useState(0);
  const modulo = carregados.get(estilo);
  useEffect(() => {
    if (modulo) return;
    let vivo = true;
    void carregarEstilo(estilo).then((m) => {
      if (vivo && m) chegou((n) => n + 1);
    });
    return () => {
      vivo = false;
    };
  }, [estilo, modulo]);
  return modulo;
}
