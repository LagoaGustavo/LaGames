/**
 * O toque firme dos gritos (design [8] e 7.1), puro e testado em Node: TRUCO! / SEIS! / NOVE! /
 * DOZE! e os botões da resposta (ACEITO, CORRO, aumentar) só disparam com o dedo parado no botão
 * por `DURACAO_DO_TOQUE_FIRME_MS` (o anel enche). Soltar antes não faz nada; roçar (o dedo andar
 * mais de `FOLGA_DO_ROCAR` px) desiste. A tela (BotaoFirme.tsx) repassa os eventos e faz o que os
 * efeitos pedem (encher e esvaziar o anel, mandar o grito); a máquina só decide.
 *
 * ⚠️ Ajuste ao código (plano, seção 8): o Vitest roda só em Node, sem DOM, por isso o toque mora
 * aqui e não no componente.
 *
 * - **Teclado e leitor de tela:** Enter e Espaço disparam na hora, e o `click` com `detail === 0`
 *   também (é assim que chegam o clique de teclado e o do TalkBack, que manda o `pointerdown` e o
 *   `pointerup` juntos e nunca encheria o anel). Um toque de dedo de verdade tem `detail ≥ 1` e
 *   continua precisando do anel.
 * - **Um dedo só no botão:** o primeiro que aperta; os outros são ignorados. Um dedo em outro lugar
 *   (segurando a mão aberta para olhar) não atrapalha: dá para gritar com a mão aberta.
 * - **Disparou, fica disparado:** o grito vai uma vez só (o `pointerup` e o `click` que vêm
 *   depois não contam), até a tela reiniciar (a mesa mudou, a sala recusou, o tempo passou).
 * - **Soltou cedo:** o efeito `cedo` deixa a tela lembrar "Toque firme para gritar.". Não vem
 *   quando o soltar chega junto do apertar (menos de `CEDO_MINIMO_MS`): é o leitor de tela, e o
 *   `click` dele dispara logo em seguida.
 */

/** Quanto o dedo segura até o grito sair (decisão 8 do design: 0,15 s; o dono confere no teste de mesa). */
export const DURACAO_DO_TOQUE_FIRME_MS = 150;
/** O dedo que anda mais que isto (px) enquanto segura está roçando, não apertando: desiste. */
export const FOLGA_DO_ROCAR = 12;
/** Soltar antes disto (ms) depois de apertar é o leitor de tela, não um toque curto de verdade. */
export const CEDO_MINIMO_MS = 40;

export type ToqueFirme =
  | { fase: 'parado' }
  /** O dedo encostou em (`x`, `y`) às `desde` (ms) e o anel está enchendo. */
  | { fase: 'segurando'; dedo: number; x: number; y: number; desde: number }
  | { fase: 'disparado' };

export type EventoDoToque =
  /** `primario`: o dedo (e, no mouse, o botão esquerdo; o direito não aperta). `agora` em ms. */
  | { tipo: 'apertar'; dedo: number; x: number; y: number; agora: number; primario: boolean }
  | { tipo: 'mover'; dedo: number; x: number; y: number }
  | { tipo: 'soltar'; dedo: number; agora: number }
  /** O relógio da tela: chega quando o anel deveria ter enchido. */
  | { tipo: 'tempo'; agora: number }
  /** O sistema tirou o dedo (pointercancel, a aba saiu). */
  | { tipo: 'cancelar' }
  | { tipo: 'tecla'; tecla: string; repetida: boolean }
  | { tipo: 'clique'; detalhe: number }
  /** A tela volta o botão ao começo (a mesa mudou, a sala recusou, o tempo passou). */
  | { tipo: 'reiniciar' };

export type EfeitoDoToque =
  | { tipo: 'encher' }
  | { tipo: 'esvaziar' }
  | { tipo: 'disparou' }
  /** O relógio da tela chegou antes da hora (arredondamento do `performance.now()`): conferir de novo daqui a `ms`. */
  | { tipo: 'conferir'; ms: number }
  /** Soltou antes de o anel encher (um toque curto de verdade). */
  | { tipo: 'cedo' };

export interface PassoDoToque {
  toque: ToqueFirme;
  efeitos: EfeitoDoToque[];
}

export const PARADO: ToqueFirme = { fase: 'parado' };

const DISPAROU: PassoDoToque = { toque: { fase: 'disparado' }, efeitos: [{ tipo: 'disparou' }] };

/** Enter e Espaço (sem a repetição de quem segura a tecla) disparam na hora. */
function teclaDispara(tecla: string, repetida: boolean): boolean {
  return !repetida && (tecla === 'Enter' || tecla === ' ');
}

/** Um passo da máquina: o toque novo e o que a tela tem de fazer. */
export function avancarToque(toque: ToqueFirme, evento: EventoDoToque): PassoDoToque {
  const nada: PassoDoToque = { toque, efeitos: [] };
  if (evento.tipo === 'reiniciar') return { toque: PARADO, efeitos: toque.fase === 'segurando' ? [{ tipo: 'esvaziar' }] : [] };
  if (toque.fase === 'disparado') return nada;

  // Teclado e leitor de tela: na hora, mesmo com um dedo segurando.
  if (evento.tipo === 'tecla') return teclaDispara(evento.tecla, evento.repetida) ? DISPAROU : nada;
  if (evento.tipo === 'clique') return evento.detalhe === 0 ? DISPAROU : nada;

  if (toque.fase === 'parado') {
    if (evento.tipo !== 'apertar' || !evento.primario) return nada;
    return { toque: { fase: 'segurando', dedo: evento.dedo, x: evento.x, y: evento.y, desde: evento.agora }, efeitos: [{ tipo: 'encher' }] };
  }

  // Segurando: só o dedo que apertou conta.
  switch (evento.tipo) {
    case 'apertar':
      return nada;
    case 'cancelar':
      return { toque: PARADO, efeitos: [{ tipo: 'esvaziar' }] };
    case 'tempo': {
      // Sem conferir de novo, o relógio que chega cedo deixaria o grito para quando o dedo soltasse.
      const falta = DURACAO_DO_TOQUE_FIRME_MS - (evento.agora - toque.desde);
      return falta <= 0 ? DISPAROU : { toque, efeitos: [{ tipo: 'conferir', ms: falta }] };
    }
    case 'mover': {
      if (evento.dedo !== toque.dedo) return nada;
      const andou = Math.hypot(evento.x - toque.x, evento.y - toque.y);
      return andou > FOLGA_DO_ROCAR ? { toque: PARADO, efeitos: [{ tipo: 'esvaziar' }] } : nada;
    }
    case 'soltar': {
      if (evento.dedo !== toque.dedo) return nada;
      const segurou = evento.agora - toque.desde;
      // O relógio da tela atrasou (aba ocupada): segurou o bastante, vale.
      if (segurou >= DURACAO_DO_TOQUE_FIRME_MS) return DISPAROU;
      const efeitos: EfeitoDoToque[] = [{ tipo: 'esvaziar' }];
      if (segurou >= CEDO_MINIMO_MS) efeitos.push({ tipo: 'cedo' });
      return { toque: PARADO, efeitos };
    }
  }
}
