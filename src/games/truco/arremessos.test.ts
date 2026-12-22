import { describe, expect, it } from 'vitest';
import { AUTOR_DA_SALA, AcaoInvalida, type Jogador, type RegrasOnline } from '../../core/sala/contrato';
import { criarRegistro, efemeroDe, limiteDeTaxa } from '../../core/sala/motor';
import {
  ACERTOS,
  ALTURA_DO_ARCO,
  CARINHAS_NO_AR,
  DURACAO_DA_CARINHA_MS,
  DURACAO_DO_ACERTO_MS,
  DURACAO_DO_VOO_MS,
  DURACAO_PARADO_MS,
  EMOJIS,
  ESPERA_MAXIMA_MS,
  ESPERA_POR_VAGA_MS,
  INTERVALO_DA_CARINHA_MS,
  INTERVALO_DO_ARREMESSO_MS,
  LIMITE_DA_ZOEIRA,
  OBJETOS,
  OBJETOS_NO_AR,
  PECAS_DO_ACERTO,
  RAIO_DA_RODA,
  RECUSAS_DA_ZOEIRA,
  RECUSA_DE_QUEM_NAO_ENTROU,
  RECUSA_DO_ALVO,
  RECUSA_DO_FORMATO,
  RECUSA_EM_SI_MESMO,
  RECUSA_FORA_DA_PARTIDA,
  SUBIDA_DA_CARINHA,
  TAMANHO_NA_RODA,
  andarAFila,
  arremessoNaTela,
  avisoQueImporta,
  carimboSeguraAte,
  carinhaNaTela,
  controleDoVoo,
  duracoesNaTela,
  entrarNaFila,
  esperaParaMandar,
  filaVazia,
  ladoDoArremesso,
  lerEfemero,
  lerZoeira,
  origemDaPlateia,
  pecasDoAcerto,
  podeArremessarEm,
  pontoNaCurva,
  posicaoDoPedido,
  posicoesDaRoda,
  quadrosDoVoo,
  type Caixa,
  type FilaDaZoeira,
  type Ponto,
  type TemposDosCarimbos,
} from './arremessos';
import { COR_DA_ZOEIRA, DESENHOS, idDoDesenho, marcacaoDaZoeira, svgDoDesenho } from './arremessos/desenhos';
import { mulberry32 } from './motor/baralho';
import { estadoInicial, regrasDoTruco } from './regras';
import type { EstadoDoTruco, EventoVisivel, VisaoDoTruco } from './tipos';

/**
 * Arremessos e carinhas (design [16], 2.10, 5.4; plano da Fase 5, etapa 10): o catálogo e os
 * desenhos, o `lerEfemero` que a sala usa (alvo sentado, quem assiste nunca é alvo), o limite do
 * servidor, a recusa em silêncio, o ritmo do celular, a fila (o carimbo, 3 no ar, o 4º descartado
 * depois de 2 s) e a geometria do voo, do acerto, da carinha e da roda.
 *
 * A mesa: j1 Ana (lugar 0), j2 Caio (1), j3 Bia (2), j4 Duda (3); j5 Edu assiste.
 */
const INICIO = 1_000_000;
const JOGADORES: Jogador[] = ['Ana', 'Caio', 'Bia', 'Duda', 'Edu'].map((nome, i) => ({ id: `j${i + 1}`, nome, conectado: true }));

function ctx(autor: string) {
  return { autor, jogadores: JOGADORES, agora: INICIO, aleatorio: mulberry32(3) };
}

/** A mesa de arrumar com os 4 sentados e, com `comecar`, a partida andando. */
function mesa(comecar = true): EstadoDoTruco {
  let estado = estadoInicial();
  ['j1', 'j2', 'j3', 'j4'].forEach((id, lugar) => {
    estado = regrasDoTruco.aplicar(estado, { tipo: 'sentar', lugar }, ctx(id));
  });
  return comecar ? regrasDoTruco.aplicar(estado, { tipo: 'comecar' }, ctx('j1')) : estado;
}

function visaoDe(estado: EstadoDoTruco, id: string): VisaoDoTruco {
  return regrasDoTruco.visao(estado, id, JOGADORES, INICIO);
}

function recusa(entrada: unknown, estado: EstadoDoTruco, autor: string, mensagem: string): void {
  let erro: unknown;
  try {
    lerEfemero(entrada, estado, autor, JOGADORES);
  } catch (e) {
    erro = e;
  }
  expect(erro).toBeInstanceOf(AcaoInvalida);
  expect((erro as Error).message).toBe(mensagem);
}

/* ------------------------------------------------------------------ Catálogo e desenhos (2.10) */

/** A cor de um "#RRGGBB" em matiz (graus), saturação e luminosidade (0 a 1). */
function hsl(cor: string): { h: number; s: number; l: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) * 60 : max === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  return { h, s, l };
}

describe('o catálogo e os desenhos', () => {
  it('5 objetos e 6 carinhas, nesta ordem', () => {
    expect(OBJETOS).toEqual(['tomate', 'ovo', 'flor', 'chinelo', 'beijo']);
    expect(EMOJIS).toEqual(['rindo', 'susto', 'fogo', 'olhos', 'palmas', 'chorando']);
  });

  it('todo objeto, carinha e peça do acerto tem desenho, com id próprio (prefixo tc-z-)', () => {
    const todos = [...OBJETOS, ...EMOJIS, ...PECAS_DO_ACERTO];
    expect(Object.keys(DESENHOS).sort()).toEqual([...todos].sort());
    const marcacao = marcacaoDaZoeira();
    for (const d of todos) {
      expect(idDoDesenho(d)).toBe(`tc-z-${d}`);
      expect(marcacao).toContain(`<symbol id="tc-z-${d}" viewBox="${DESENHOS[d].viewBox}"`);
      expect(svgDoDesenho(d)).toContain(`href="#tc-z-${d}"`);
      expect(DESENHOS[d].corpo).not.toMatch(/<text|<image|<script|filter/);
    }
  });

  it('no máximo 3 cores cada, além da tinta do contorno', () => {
    for (const [nome, desenho] of Object.entries(DESENHOS)) {
      const cores = new Set((desenho.corpo.match(/#[0-9A-Fa-f]{6}/g) ?? []).map((c) => c.toUpperCase()));
      cores.delete(COR_DA_ZOEIRA.tinta);
      expect(cores.size, `${nome}: ${[...cores].join(' ')}`).toBeLessThanOrEqual(3);
    }
  });

  it('sem as cores das duplas, sem o mostarda e sem laranja (2.5 regra 2, 2.10)', () => {
    const proibidas = ['#7DB8FF', '#FFA552', '#1F5FAF', '#A8490B', '#F2BF2E'];
    for (const [nome, desenho] of Object.entries(DESENHOS)) {
      for (const cor of new Set((desenho.corpo.match(/#[0-9A-Fa-f]{6}/g) ?? []).map((c) => c.toUpperCase()))) {
        expect(proibidas, `${nome} usa ${cor}`).not.toContain(cor);
        const { h, s, l } = hsl(cor);
        const alaranjado = h >= 15 && h <= 50 && s >= 0.5 && l >= 0.3 && l <= 0.75;
        expect(alaranjado, `${nome} usa ${cor}, alaranjado`).toBe(false);
      }
    }
  });

  it('a gema do ovo é o amarelo cremoso #FFE9A8, com contorno de tinta', () => {
    expect(COR_DA_ZOEIRA.gema).toBe('#FFE9A8');
    expect(DESENHOS.gema.corpo).toContain(`fill="${COR_DA_ZOEIRA.gema}" stroke="${COR_DA_ZOEIRA.tinta}"`);
  });

  it('o "POF!" do chinelo vem em letras desenhadas, sem fonte', () => {
    expect(DESENHOS.pof.corpo.match(/<path transform=/g)).toHaveLength(4);
  });
});

/* ------------------------------------------------------------------ No servidor */

describe('lerEfemero: o que a sala repassa', () => {
  const partida = mesa();

  it('um objeto do catálogo em quem está sentado: só o objeto e o alvo seguem', () => {
    for (const objeto of OBJETOS) expect(lerEfemero({ objeto, alvo: 'j3', lixo: 1 }, partida, 'j1', JOGADORES)).toEqual({ objeto, alvo: 'j3' });
  });

  it('quem assiste também arremessa', () => {
    expect(lerEfemero({ objeto: 'chinelo', alvo: 'j2' }, partida, 'j5', JOGADORES)).toEqual({ objeto: 'chinelo', alvo: 'j2' });
  });

  it('uma carinha do catálogo, de quem está sentado ou assistindo', () => {
    for (const emoji of EMOJIS) {
      expect(lerEfemero({ emoji }, partida, 'j4', JOGADORES)).toEqual({ emoji });
      expect(lerEfemero({ emoji, alvo: 'j1' }, partida, 'j5', JOGADORES)).toEqual({ emoji });
    }
  });

  it('quem assiste nunca é alvo; ninguém joga em si mesmo', () => {
    recusa({ objeto: 'tomate', alvo: 'j5' }, partida, 'j1', RECUSA_DO_ALVO);
    recusa({ objeto: 'tomate', alvo: 'j9' }, partida, 'j1', RECUSA_DO_ALVO);
    recusa({ objeto: 'tomate', alvo: 'j1' }, partida, 'j1', RECUSA_EM_SI_MESMO);
    recusa({ objeto: 'tomate', alvo: 'j5' }, partida, 'j5', RECUSA_EM_SI_MESMO);
  });

  it('fora do catálogo, sem alvo ou lixo: recusa', () => {
    for (const entrada of [null, undefined, 'tomate', 7, ['tomate', 'j2'], {}, { objeto: 'cerveja', alvo: 'j2' }, { objeto: 'tomate' }, { objeto: 'tomate', alvo: 2 }, { emoji: 'cerveja' }, { emoji: 3 }]) {
      recusa(entrada, partida, 'j1', RECUSA_DO_FORMATO);
    }
  });

  it('só com a partida andando, e só de quem está na sala', () => {
    recusa({ emoji: 'rindo' }, mesa(false), 'j1', RECUSA_FORA_DA_PARTIDA);
    recusa({ emoji: 'rindo' }, { ...partida, fase: 'fim' }, 'j1', RECUSA_FORA_DA_PARTIDA);
    recusa({ emoji: 'rindo' }, partida, 'j9', RECUSA_DE_QUEM_NAO_ENTROU);
  });

  it('as regras do Truco usam este lerEfemero e este limite', () => {
    expect(regrasDoTruco.lerEfemero).toBe(lerEfemero);
    expect(regrasDoTruco.limiteDeEfemeros).toBe(LIMITE_DA_ZOEIRA);
  });
});

describe('pela sala (efemeroDe): repassa sem gravar, corta o excesso', () => {
  const registro = {
    ...criarRegistro('4821', 'truco', regrasDoTruco, INICIO),
    jogadores: JOGADORES.map((j) => ({ id: j.id, nome: j.nome, chave: `chave-${j.id}` })),
    proximoJogador: 6,
    estado: mesa(),
  };
  const conectados = new Set(JOGADORES.map((j) => j.id));

  it('aceito: os dados limpos e o histórico; o registro não muda (nem a versao)', () => {
    const antes = structuredClone(registro);
    const r = efemeroDe(registro, regrasDoTruco as RegrasOnline, 'j1', { objeto: 'ovo', alvo: 'j2', x: 1 }, conectados, INICIO, []);
    expect(r).toEqual({ ok: true, dados: { objeto: 'ovo', alvo: 'j2' }, historico: [INICIO] });
    expect(registro).toEqual(antes);
  });

  it('10 tomates seguidos da mesma pessoa: a sala passa 4 e corta o resto', () => {
    let historico: number[] = [];
    let passaram = 0;
    for (let i = 0; i < 10; i++) {
      const r = efemeroDe(registro, regrasDoTruco as RegrasOnline, 'j2', { objeto: 'tomate', alvo: 'j1' }, conectados, INICIO + i * 50, historico);
      if (r.ok) {
        passaram++;
        historico = r.historico;
      } else expect(RECUSAS_DA_ZOEIRA.has(r.mensagem), r.mensagem).toBe(true);
    }
    expect(passaram).toBe(LIMITE_DA_ZOEIRA.rajada);
  });

  it('toda recusa do canal é das que ficam em silêncio no Truco', () => {
    const recusada = (regras: RegrasOnline, entrada: unknown, historico: number[] = []) => {
      const r = efemeroDe(registro, regras, 'j1', entrada, conectados, INICIO, historico);
      expect(r.ok).toBe(false);
      return r.ok ? '' : r.mensagem;
    };
    const truco = regrasDoTruco as RegrasOnline;
    const mensagens = [
      recusada(truco, { objeto: 'tomate', alvo: 'j5' }),
      recusada(truco, { objeto: 'tomate', alvo: 'j1' }),
      recusada(truco, 'lixo'),
      recusada(truco, { emoji: 'rindo' }, Array.from({ length: 60 }, (_, i) => INICIO - 59_000 + i * 900)),
      recusada({ ...truco, lerEfemero: () => { throw new Error('quebrou'); } }, { emoji: 'rindo' }),
      recusada({ ...truco, lerEfemero: undefined }, { emoji: 'rindo' }),
    ];
    for (const m of mensagens) expect(RECUSAS_DA_ZOEIRA.has(m), m).toBe(true);
  });

  it('o ritmo mais rápido do celular (um arremesso a cada 3 s e uma carinha a cada 2 s), com a rede atrasando e adiantando, nunca é cortado', () => {
    const sorteio = mulberry32(11);
    const envios: number[] = [];
    for (let t = 0; t < 5 * 60_000; t += INTERVALO_DO_ARREMESSO_MS) envios.push(t);
    for (let t = 100; t < 5 * 60_000; t += INTERVALO_DA_CARINHA_MS) envios.push(t);
    const chegadas = envios.map((t) => t + Math.round(sorteio() * 300)).sort((a, b) => a - b);
    let historico: number[] = [];
    for (const t of chegadas) {
      const novo = limiteDeTaxa(historico, INICIO + t, LIMITE_DA_ZOEIRA);
      expect(novo, `cortou em ${t} ms`).not.toBeNull();
      historico = novo!;
    }
  });

  it('e quem passa por cima do celular fica em uma por segundo, até 60 por minuto', () => {
    let historico: number[] = [];
    let passaram = 0;
    for (let t = 0; t < 60_000; t += 100) {
      const novo = limiteDeTaxa(historico, INICIO + t, LIMITE_DA_ZOEIRA);
      if (novo) {
        passaram++;
        historico = novo;
      }
    }
    expect(passaram).toBeLessThanOrEqual(LIMITE_DA_ZOEIRA.porMinuto);
    expect(passaram).toBeGreaterThan(55);
  });
});

/* ------------------------------------------------------------------ No celular */

describe('a recusa em silêncio', () => {
  const real = { mensagem: 'A mesa mudou.', em: 1 };
  it('a recusa do canal não troca o aviso que vale', () => {
    for (const mensagem of RECUSAS_DA_ZOEIRA) {
      expect(avisoQueImporta(real, { mensagem, em: 2 })).toBe(real);
      expect(avisoQueImporta(null, { mensagem, em: 2 })).toBeNull();
    }
  });
  it('as outras recusas passam', () => {
    const outro = { mensagem: 'Ainda não é sua vez.', em: 3 };
    expect(avisoQueImporta(real, outro)).toBe(outro);
    expect(avisoQueImporta(real, null)).toBeNull();
  });
  it('nenhuma recusa da zoeira se confunde com uma das ações', () => {
    expect(RECUSAS_DA_ZOEIRA.has('Entre na sala primeiro.')).toBe(false);
    expect(RECUSAS_DA_ZOEIRA.has('Algo deu errado com essa ação.')).toBe(false);
  });
});

describe('o ritmo: um arremesso a cada 3 s, uma carinha a cada 2 s', () => {
  it('quanto falta', () => {
    expect(INTERVALO_DO_ARREMESSO_MS).toBe(3_000);
    expect(INTERVALO_DA_CARINHA_MS).toBe(2_000);
    expect(esperaParaMandar(null, 5_000, 3_000)).toBe(0);
    expect(esperaParaMandar(5_000, 5_000, 3_000)).toBe(3_000);
    expect(esperaParaMandar(5_000, 6_000, 3_000)).toBe(2_000);
    expect(esperaParaMandar(5_000, 8_000, 3_000)).toBe(0);
    expect(esperaParaMandar(5_000, 9_000, 3_000)).toBe(0);
    // O relógio do celular voltou: nunca mais que o intervalo.
    expect(esperaParaMandar(5_000, 1_000, 3_000)).toBe(3_000);
  });
});

describe('lerZoeira: o que chegou, do ponto de vista da mesa', () => {
  const partida = mesa();
  const visao = visaoDe(partida, 'j1');
  const ler = (de: string, dados: unknown, v = visao) => lerZoeira({ de, em: 77, dados }, v);

  it('o arremesso de quem está sentado e o de quem assiste (da plateia)', () => {
    expect(ler('j2', { objeto: 'tomate', alvo: 'j3' })).toEqual({ tipo: 'objeto', objeto: 'tomate', quem: 'j2', de: 1, alvo: 2, em: 77 });
    expect(ler('j5', { objeto: 'beijo', alvo: 'j1' })).toEqual({ tipo: 'objeto', objeto: 'beijo', quem: 'j5', de: null, alvo: 0, em: 77 });
  });

  it('a carinha', () => {
    expect(ler('j4', { emoji: 'palmas' })).toEqual({ tipo: 'emoji', emoji: 'palmas', quem: 'j4', de: 3, em: 77 });
    expect(ler('j5', { emoji: 'olhos' })).toEqual({ tipo: 'emoji', emoji: 'olhos', quem: 'j5', de: null, em: 77 });
  });

  it('fica de fora: o aviso de volta da sala, lixo, quem já não está sentado, em si mesmo, fora da partida', () => {
    expect(ler(AUTOR_DA_SALA, { tipo: 'voltou', jogador: 'j2', como: 'chave', foraMs: 0 })).toBeNull();
    expect(ler('j2', null)).toBeNull();
    expect(ler('j2', 'tomate')).toBeNull();
    expect(ler('j2', { objeto: 'cerveja', alvo: 'j3' })).toBeNull();
    expect(ler('j2', { objeto: 'tomate' })).toBeNull();
    expect(ler('j2', { objeto: 'tomate', alvo: 'j5' })).toBeNull();
    expect(ler('j2', { objeto: 'tomate', alvo: 'j2' })).toBeNull();
    expect(ler('j2', { emoji: 'rindo' }, visaoDe(mesa(false), 'j1'))).toBeNull();
  });
});

describe('em quem dá para jogar', () => {
  it('na partida, qualquer um sentado, menos eu; quem assiste joga em todos', () => {
    const partida = mesa();
    const minha = visaoDe(partida, 'j1');
    expect([0, 1, 2, 3].map((l) => podeArremessarEm(minha, l))).toEqual([false, true, true, true]);
    expect([0, 1, 2, 3].map((l) => podeArremessarEm(visaoDe(partida, 'j5'), l))).toEqual([true, true, true, true]);
    expect(podeArremessarEm(minha, 7)).toBe(false);
    expect(podeArremessarEm(visaoDe(mesa(false), 'j1'), 1)).toBe(false);
  });
});

/* ------------------------------------------------------------------ A espera do carimbo */

const TEMPOS: TemposDosCarimbos = { atraso: 250, grito: 1_360, resposta: 1_000, onze: 1_800, ferro: 2_200, saida: 200 };

describe('a espera do carimbo', () => {
  const ev = (dados: Record<string, unknown>, em: number) => ({ n: 1, seq: 1, em, ...dados }) as EventoVisivel;

  it('sem carimbo grande, nada segura', () => {
    expect(carimboSeguraAte([], TEMPOS)).toBe(-Infinity);
    const comuns = [
      ev({ tipo: 'deu' }, 10),
      ev({ tipo: 'jogou', lugar: 0, carta: '4o', coberta: false }, 10),
      ev({ tipo: 'vaza', vencedor: 0 }, 10),
      ev({ tipo: 'fimDaMao', vencedor: 0, tentos: 1 }, 10),
      ev({ tipo: 'decidiu', lugar: 0, jogar: true }, 10),
      ev({ tipo: 'sentou', lugar: 0, quem: 'j5', saiu: 'j1' }, 10),
    ];
    expect(carimboSeguraAte(comuns, TEMPOS)).toBe(-Infinity);
  });

  it('o grito, a resposta, o CORRERAM e a abertura da onze e do ferro, do ponto comum até sair', () => {
    expect(carimboSeguraAte([ev({ tipo: 'pediu', lugar: 0, valor: 3 }, 1_000)], TEMPOS)).toBe(1_000 + 250 + 1_360 + 200);
    expect(carimboSeguraAte([ev({ tipo: 'respondeu', lugar: 1, resposta: 'aceito' }, 1_000)], TEMPOS)).toBe(1_000 + 250 + 1_000 + 200);
    expect(carimboSeguraAte([ev({ tipo: 'decidiu', lugar: 1, jogar: false }, 1_000)], TEMPOS)).toBe(1_000 + 250 + 1_000 + 200);
    expect(carimboSeguraAte([ev({ tipo: 'onze', dupla: 0 }, 1_000)], TEMPOS)).toBe(1_000 + 250 + 1_800 + 200);
    expect(carimboSeguraAte([ev({ tipo: 'ferro' }, 1_000)], TEMPOS)).toBe(1_000 + 250 + 2_200 + 200);
  });

  it('o último que acaba', () => {
    const eventos = [ev({ tipo: 'pediu', lugar: 0, valor: 3 }, 5_000), ev({ tipo: 'respondeu', lugar: 1, resposta: 'corro' }, 5_100)];
    expect(carimboSeguraAte(eventos, TEMPOS)).toBe(5_000 + 250 + 1_360 + 200);
  });
});

/* ------------------------------------------------------------------ A fila */

describe('a fila do celular', () => {
  const DURACOES = { objeto: 1_450, carinha: 1_200 };
  const encher = (itens: [string, boolean][], agora: number, fila: FilaDaZoeira<string> = filaVazia()) => itens.reduce((f, [item, objeto]) => entrarNaFila(f, item, objeto, agora), fila);

  it('sem nada na frente, sai na hora', () => {
    const passo = andarAFila(encher([['tomate', true], ['rindo', false]], 0), 0, -Infinity, DURACOES);
    expect(passo.lancar).toEqual(['tomate', 'rindo']);
    expect(passo.descartar).toEqual([]);
    expect(passo.acordarEm).toBeNull();
    expect(passo.fila.esperando).toEqual([]);
    expect(passo.fila.noAr).toEqual([
      { objeto: true, ate: 1_450 },
      { objeto: false, ate: 1_200 },
    ]);
  });

  it('um tomate mandado durante o carimbo do TRUCO! só sai depois dele', () => {
    const fila = encher([['tomate', true]], 100);
    const antes = andarAFila(fila, 100, 1_800, DURACOES);
    expect(antes.lancar).toEqual([]);
    expect(antes.acordarEm).toBe(1_800);
    const depois = andarAFila(antes.fila, 1_800, 1_800, DURACOES);
    expect(depois.lancar).toEqual(['tomate']);
  });

  it('um carimbo longo (a abertura do ferro) não descarta: espera ele acabar e ainda tem 2 s de vaga', () => {
    const fila = encher([['ovo', true]], 0);
    const durante = andarAFila(fila, 2_500, 2_600, DURACOES);
    expect(durante.descartar).toEqual([]);
    expect(andarAFila(durante.fila, 2_600, 2_600, DURACOES).lancar).toEqual(['ovo']);
  });

  it('no máximo 3 objetos no ar: o 4º espera uma vaga', () => {
    const fila = encher([['a', true], ['b', true], ['c', true], ['d', true]], 0);
    const passo = andarAFila(fila, 0, -Infinity, DURACOES);
    expect(passo.lancar).toEqual(['a', 'b', 'c']);
    expect(OBJETOS_NO_AR).toBe(3);
    expect(passo.acordarEm).toBe(1_450);
    const vaga = andarAFila(passo.fila, 1_450, -Infinity, DURACOES);
    expect(vaga.lancar).toEqual(['d']);
  });

  it('sem vaga em 2 s, o 4º é descartado', () => {
    const fila = encher([['a', true], ['b', true], ['c', true], ['d', true]], 0);
    const passo = andarAFila(fila, 0, -Infinity, { objeto: 5_000, carinha: 1_200 });
    expect(passo.acordarEm).toBe(ESPERA_POR_VAGA_MS);
    const desistiu = andarAFila(passo.fila, ESPERA_POR_VAGA_MS, -Infinity, { objeto: 5_000, carinha: 1_200 });
    expect(desistiu.lancar).toEqual([]);
    expect(desistiu.descartar).toEqual(['d']);
    expect(desistiu.acordarEm).toBeNull();
  });

  it('as carinhas contam à parte (4 no ar) e não seguram os objetos, nem eles a elas', () => {
    expect(CARINHAS_NO_AR).toBe(4);
    const fila = encher(
      [
        ['c1', false],
        ['c2', false],
        ['c3', false],
        ['c4', false],
        ['c5', false],
        ['o1', true],
      ],
      0,
    );
    const passo = andarAFila(fila, 0, -Infinity, DURACOES);
    expect(passo.lancar).toEqual(['c1', 'c2', 'c3', 'c4', 'o1']);
    expect(passo.fila.esperando.map((w) => w.item)).toEqual(['c5']);
    expect(passo.acordarEm).toBe(1_200);
  });

  it('nada espera mais que 5 s, nem por carimbo', () => {
    const fila = encher([['tomate', true]], 0);
    const passo = andarAFila(fila, 3_000, 9_000, DURACOES);
    expect(passo.acordarEm).toBe(ESPERA_MAXIMA_MS);
    expect(andarAFila(passo.fila, ESPERA_MAXIMA_MS, 9_000, DURACOES).descartar).toEqual(['tomate']);
  });

  it('a vaga desiste no limite total quando ele vem antes dos 2 s', () => {
    const cheia = encher([['a', true], ['b', true], ['c', true]], 0);
    const noAr = andarAFila(cheia, 0, -Infinity, { objeto: 9_000, carinha: 1_200 }).fila;
    const fila = entrarNaFila(noAr, 'd', true, 0);
    const passo = andarAFila(fila, 4_000, 3_900, { objeto: 9_000, carinha: 1_200 });
    expect(passo.acordarEm).toBe(ESPERA_MAXIMA_MS);
  });

  it('as durações na tela: o voo e o acerto; reduzido, o objeto parado', () => {
    expect(duracoesNaTela(false)).toEqual({ objeto: DURACAO_DO_VOO_MS + DURACAO_DO_ACERTO_MS, carinha: DURACAO_DA_CARINHA_MS });
    expect(duracoesNaTela(true)).toEqual({ objeto: DURACAO_PARADO_MS, carinha: DURACAO_DA_CARINHA_MS });
  });
});

/* ------------------------------------------------------------------ Geometria (5.4) */

const TELA_360: Caixa = { largura: 348, altura: 700 };
const TELA_320: Caixa = { largura: 308, altura: 530 };
const dentro = (p: Ponto, caixa: Caixa, margem = 0) => p.x >= margem - 1e-6 && p.x <= caixa.largura - margem + 1e-6 && p.y >= margem - 1e-6 && p.y <= caixa.altura - margem + 1e-6;
const distancia = (a: Ponto, b: Ponto) => Math.hypot(a.x - b.x, a.y - b.y);

describe('o voo em arco', () => {
  const centro = { x: 174, y: 260 };

  it('o ponto de controle sai para o lado de fora (longe do centro), a 2 × 30% da distância', () => {
    // Da esquerda para o parceiro em cima: a reta passa longe do centro, e a curva vai para a borda.
    const de = { x: 40, y: 120 };
    const para = { x: 174, y: 40 };
    const c = controleDoVoo(de, para, centro, TELA_360, 1);
    const meio = { x: 107, y: 80 };
    expect(distancia(c, centro)).toBeGreaterThan(distancia(meio, centro));
    expect(distancia(c, meio)).toBeCloseTo(Math.min(2 * ALTURA_DO_ARCO * distancia(de, para), distancia(c, meio)), 6);
    // No meio do tempo da curva, ela passa a 30% da distância da reta.
    const meioDaCurva = pontoNaCurva({ x: 100, y: 300 }, controleDoVoo({ x: 100, y: 300 }, { x: 248, y: 300 }, { x: 174, y: 600 }, TELA_360, 1), { x: 248, y: 300 }, 0.5);
    expect(300 - meioDaCurva.y).toBeCloseTo(ALTURA_DO_ARCO * 148, 6);
  });

  it('com a reta passando pelo centro, o lado decide; e nunca sai da camada', () => {
    const de = { x: 174, y: 640 };
    const para = { x: 174, y: 40 };
    const direita = controleDoVoo(de, para, centro, TELA_360, 1);
    const esquerda = controleDoVoo(de, para, centro, TELA_360, -1);
    expect(direita.x).not.toBe(esquerda.x);
    expect(Math.sign(direita.x - 174)).toBe(-Math.sign(esquerda.x - 174));
    for (const c of [direita, esquerda]) expect(dentro(c, TELA_360, 16)).toBe(true);
    // Da esquerda para a direita, pelo meio: sobe ou desce, sem sair.
    for (const lado of [1, -1] as const) expect(dentro(controleDoVoo({ x: 30, y: 260 }, { x: 318, y: 260 }, centro, TELA_320, lado), TELA_320, 16)).toBe(true);
    // Perto da borda de cima, a curva encolhe para caber.
    const rente = controleDoVoo({ x: 40, y: 30 }, { x: 300, y: 30 }, { x: 174, y: 300 }, TELA_360, 1);
    expect(rente.y).toBeCloseTo(16, 6);
  });

  it('de e para no mesmo ponto: o próprio ponto', () => {
    expect(controleDoVoo({ x: 10, y: 10 }, { x: 10, y: 10 }, centro, TELA_360, 1)).toEqual({ x: 10, y: 10 });
  });

  it('os quadros: de quem jogou até o alvo, aparecendo logo no começo, dentro da camada', () => {
    for (const objeto of OBJETOS) {
      for (const caixa of [TELA_360, TELA_320]) {
        const de = origemDaPlateia('j5', caixa);
        const para = { x: 40, y: 140 };
        const c = controleDoVoo(de, para, centro, caixa, 1);
        const quadros = quadrosDoVoo(objeto, de, para, c, 1);
        expect(quadros).toHaveLength(13);
        expect(quadros[0]).toMatchObject({ offset: 0, x: de.x, y: de.y, opacidade: 0 });
        expect(quadros.at(-1)).toMatchObject({ offset: 1, opacidade: 1 });
        expect(quadros.at(-1)!.x).toBeCloseTo(para.x, 6);
        expect(quadros.at(-1)!.y).toBeCloseTo(para.y, 6);
        for (let i = 1; i < quadros.length; i++) expect(quadros[i]!.offset).toBeGreaterThan(quadros[i - 1]!.offset);
        // Só o começo (da plateia, embaixo) fica fora da camada.
        for (const quadro of quadros.slice(2)) expect(dentro(quadro, caixa)).toBe(true);
      }
    }
  });

  it('cada objeto voa do seu jeito: o tomate gira devagar, o ovo rápido, o chinelo duas voltas, a flor balança, o beijo vai reto', () => {
    const giro = (objeto: (typeof OBJETOS)[number], lado: 1 | -1 = 1) => quadrosDoVoo(objeto, { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 50 }, lado).map((q) => q.giro);
    expect(giro('tomate').at(-1)).toBe(200);
    expect(giro('ovo').at(-1)).toBe(900);
    expect(giro('chinelo').at(-1)).toBe(720);
    expect(giro('chinelo', -1).at(-1)).toBe(-720);
    expect(Math.max(...giro('flor').map(Math.abs))).toBeLessThanOrEqual(18);
    expect(giro('beijo').every((g) => g === 0)).toBe(true);
    const escalasDoBeijo = quadrosDoVoo('beijo', { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 50 }, 1).map((q) => q.escalaX);
    expect(Math.max(...escalasDoBeijo)).toBeCloseTo(1.12, 6);
  });

  it('acelera no fim', () => {
    const quadros = quadrosDoVoo('tomate', { x: 0, y: 0 }, { x: 120, y: 0 }, { x: 60, y: 0 }, 1);
    expect(quadros[1]!.x - quadros[0]!.x).toBeLessThan(quadros[12]!.x - quadros[11]!.x);
  });

  it('o lado da curva e a plateia: sempre iguais para o mesmo arremesso e a mesma pessoa', () => {
    expect(ladoDoArremesso(10)).toBe(1);
    expect(ladoDoArremesso(11)).toBe(-1);
    expect(ladoDoArremesso(-3)).toBe(-1);
    const a = origemDaPlateia('j5', TELA_360);
    expect(origemDaPlateia('j5', TELA_360)).toEqual(a);
    for (const id of ['j5', 'j6', 'j12', 'j16']) {
      const p = origemDaPlateia(id, TELA_320);
      expect(p.x).toBeGreaterThanOrEqual(0.2 * TELA_320.largura);
      expect(p.x).toBeLessThanOrEqual(0.8 * TELA_320.largura);
      expect(p.y).toBeGreaterThan(TELA_320.altura);
    }
    expect(origemDaPlateia('j5', TELA_360).x).not.toBe(origemDaPlateia('j6', TELA_360).x);
  });
});

describe('o acerto na plaquinha', () => {
  it('cada objeto: até 5 peças, tudo some no fim (nada fica na tela)', () => {
    for (const objeto of OBJETOS) {
      const { pecas } = ACERTOS[objeto];
      expect(pecas.length).toBeGreaterThan(0);
      expect(pecas.length).toBeLessThanOrEqual(5);
      for (const peca of pecas) {
        expect(peca.quadros[0]!.offset).toBe(0);
        expect(peca.quadros.at(-1)!.offset).toBe(1);
        expect(peca.quadros.at(-1)!.opacidade).toBe(0);
        for (let i = 1; i < peca.quadros.length; i++) expect(peca.quadros[i]!.offset).toBeGreaterThan(peca.quadros[i - 1]!.offset);
      }
    }
    expect(ACERTOS.chinelo.balanca).toBe(true);
    expect(OBJETOS.filter((o) => ACERTOS[o].balanca)).toEqual(['chinelo']);
  });

  it('nada passa de 24 px da plaquinha (o avatar de 46 px em 360, 40 em 320)', () => {
    for (const diametro of [40, 46]) {
      for (const objeto of OBJETOS) {
        for (const peca of pecasDoAcerto(objeto, { x: 0, y: 0 }, diametro, 0)) {
          for (const q of peca.quadros) {
            if (q.opacidade === 0) continue;
            const alcance = Math.hypot(q.x, q.y) + (peca.tamanho / 2) * Math.max(Math.abs(q.escalaX), Math.abs(q.escalaY));
            expect(alcance, `${objeto} ${peca.desenho}`).toBeLessThanOrEqual(diametro / 2 + 24);
          }
        }
      }
    }
  });

  it('no pior caso, a camada inteira tem no máximo 30 peças', () => {
    const maisPecas = Math.max(...OBJETOS.map((o) => ACERTOS[o].pecas.length));
    expect(OBJETOS_NO_AR * (1 + maisPecas) + CARINHAS_NO_AR).toBeLessThanOrEqual(30);
  });

  it('o arremesso inteiro: o voo de 650 ms e o acerto de 800 ms logo depois, no lugar do alvo', () => {
    const voo = { de: { x: 174, y: 600 }, para: { x: 40, y: 150 }, centro: { x: 174, y: 260 }, caixa: TELA_360, diametro: 46, lado: 1 as const };
    for (const objeto of OBJETOS) {
      const a = arremessoNaTela(objeto, voo, false);
      expect(a.duracao).toBe(DURACAO_DO_VOO_MS + DURACAO_DO_ACERTO_MS);
      expect(a.pecas[0]).toMatchObject({ desenho: objeto, atraso: 0, duracao: DURACAO_DO_VOO_MS });
      expect(a.pecas[0]!.tamanho).toBeCloseTo(0.8 * 46, 6);
      for (const peca of a.pecas.slice(1)) expect(peca).toMatchObject({ atraso: DURACAO_DO_VOO_MS, duracao: DURACAO_DO_ACERTO_MS });
      expect(a.pecas).toHaveLength(1 + ACERTOS[objeto].pecas.length);
      expect(a.balancaEm).toBe(objeto === 'chinelo' ? DURACAO_DO_VOO_MS : null);
      expect(a.duracao).toBeLessThanOrEqual(2_000);
    }
  });

  it('com movimento reduzido: sem voo, o objeto parado na plaquinha some em 1 s', () => {
    const para = { x: 40, y: 150 };
    const a = arremessoNaTela('chinelo', { de: { x: 174, y: 600 }, para, centro: { x: 174, y: 260 }, caixa: TELA_360, diametro: 46, lado: 1 }, true);
    expect(a.balancaEm).toBeNull();
    expect(a.duracao).toBe(DURACAO_PARADO_MS);
    expect(a.pecas).toHaveLength(1);
    const [peca] = a.pecas;
    expect(peca!.duracao).toBe(DURACAO_PARADO_MS);
    for (const q of peca!.quadros) expect(q).toMatchObject({ x: para.x, y: para.y, giro: 0, escalaX: 1, escalaY: 1 });
    expect(peca!.quadros.map((q) => q.opacidade)).toEqual([0, 1, 1, 0]);
  });
});

describe('a carinha sobe como um balão', () => {
  it('sobe 2,2 diâmetros, cresce um pouco e some em 1,2 s', () => {
    const peca = carinhaNaTela('fogo', { x: 100, y: 600 }, 46, 1, false);
    expect(peca).toMatchObject({ desenho: 'fogo', atraso: 0, duracao: DURACAO_DA_CARINHA_MS });
    expect(peca.quadros[0]).toMatchObject({ y: 600, opacidade: 0 });
    expect(peca.quadros.at(-1)!.y).toBeCloseTo(600 - SUBIDA_DA_CARINHA * 46, 6);
    expect(peca.quadros.at(-1)!.opacidade).toBe(0);
    expect(Math.max(...peca.quadros.map((q) => q.escalaX))).toBeLessThanOrEqual(1.25);
  });

  it('perto do alto da mesa sobe menos, para sumir antes da borda (nunca menos de 0,8)', () => {
    const meio = carinhaNaTela('rindo', { x: 100, y: 70 }, 46, -1, false);
    expect(meio.quadros.at(-1)!.y).toBeCloseTo(70 - (70 / 46 - 0.45) * 46, 6);
    const rente = carinhaNaTela('rindo', { x: 100, y: 30 }, 46, -1, false);
    expect(rente.quadros.at(-1)!.y).toBeCloseTo(30 - 0.8 * 46, 6);
  });

  it('com movimento reduzido, só aparece e esmaece no lugar', () => {
    const peca = carinhaNaTela('olhos', { x: 100, y: 600 }, 40, 1, true);
    for (const q of peca.quadros) expect(q).toMatchObject({ x: 100, y: 600, escalaX: 1, giro: 0 });
    expect(peca.quadros.map((q) => q.opacidade)).toEqual([0, 1, 1, 0]);
  });
});

describe('a roda em volta da plaquinha', () => {
  // Os avatares de cada posição nas duas telas de referência (com e sem a faixa do pedido) e o meio da mesa.
  const casos: { caixa: Caixa; mesa: Ponto; avatares: Ponto[] }[] = [
    { caixa: TELA_360, mesa: { x: 174, y: 230 }, avatares: [{ x: 174, y: 37 }, { x: 40, y: 89 }, { x: 308, y: 89 }, { x: 40, y: 121 }, { x: 150, y: 664 }] },
    { caixa: TELA_320, mesa: { x: 154, y: 170 }, avatares: [{ x: 154, y: 34 }, { x: 36, y: 86 }, { x: 272, y: 86 }, { x: 36, y: 114 }, { x: 134, y: 498 }] },
  ];

  it('5 objetos num arco virado para o meio da mesa, sem se sobrepor e sem sair da tela', () => {
    for (const { caixa, mesa: meio, avatares } of casos) {
      for (const avatar of avatares) {
        const posicoes = posicoesDaRoda(avatar, meio, caixa, OBJETOS.length);
        expect(posicoes).toHaveLength(5);
        for (const p of posicoes) expect(dentro(p, caixa, TAMANHO_NA_RODA / 2)).toBe(true);
        for (let i = 1; i < posicoes.length; i++) expect(distancia(posicoes[i]!, posicoes[i - 1]!)).toBeGreaterThanOrEqual(TAMANHO_NA_RODA - 1e-6);
        for (const p of posicoes) expect(distancia(p, avatar)).toBeCloseTo(RAIO_DA_RODA, 6);
        // O do meio fica do lado do meio da mesa.
        const doMeio = posicoes[2]!;
        expect((doMeio.x - avatar.x) * (meio.x - avatar.x) + (doMeio.y - avatar.y) * (meio.y - avatar.y)).toBeGreaterThan(0);
      }
    }
  });

  it('com espaço, o do meio vai direto para o meio da mesa, com folga entre os objetos', () => {
    const posicoes = posicoesDaRoda({ x: 174, y: 37 }, { x: 174, y: 230 }, TELA_360, 5);
    expect(posicoes[2]!.x).toBeCloseTo(174, 6);
    expect(posicoes[2]!.y).toBeCloseTo(37 + RAIO_DA_RODA, 6);
    expect(distancia(posicoes[0]!, posicoes[1]!)).toBeGreaterThan(TAMANHO_NA_RODA + 4);
  });

  it('numa caixa pequena demais, presos à borda', () => {
    const caixa = { largura: 90, altura: 90 };
    for (const p of posicoesDaRoda({ x: 45, y: 45 }, { x: 45, y: 90 }, caixa, 5)) expect(dentro(p, caixa, TAMANHO_NA_RODA / 2)).toBe(true);
  });

  it('o "Pedir o lugar" além do arco, dentro da tela, sem encostar nos objetos', () => {
    for (const { caixa, mesa: meio, avatares } of casos) {
      for (const avatar of avatares) {
        const posicoes = posicoesDaRoda(avatar, meio, caixa, OBJETOS.length);
        const p = posicaoDoPedido(avatar, posicoes, caixa, 136);
        expect(p.x - 68).toBeGreaterThanOrEqual(0);
        expect(p.x + 68).toBeLessThanOrEqual(caixa.largura);
        expect(dentro(p, caixa, 28)).toBe(true);
        expect(distancia(p, avatar)).toBeGreaterThan(RAIO_DA_RODA);
        // O botão (136 × 44) não encosta em nenhum objeto (círculo de 48).
        for (const o of posicoes) {
          const x = Math.min(Math.max(o.x, p.x - 68), p.x + 68);
          const y = Math.min(Math.max(o.y, p.y - 22), p.y + 22);
          expect(Math.hypot(o.x - x, o.y - y), `avatar ${avatar.x},${avatar.y}`).toBeGreaterThanOrEqual(TAMANHO_NA_RODA / 2);
        }
      }
    }
    // Sem objetos (não acontece): sai do próprio avatar, para baixo.
    const semObjetos = posicaoDoPedido({ x: 100, y: 100 }, [], TELA_360, 136);
    expect(semObjetos.x).toBeCloseTo(100, 6);
    expect(semObjetos.y).toBeCloseTo(100 + RAIO_DA_RODA + TAMANHO_NA_RODA / 2 + 34, 6);
    // Sem lugar livre nenhum: o primeiro lugar, preso à caixa.
    const apertada = { largura: 150, altura: 120 };
    const p = posicaoDoPedido({ x: 75, y: 60 }, posicoesDaRoda({ x: 75, y: 60 }, { x: 75, y: 120 }, apertada, 5), apertada, 136);
    expect(dentro(p, apertada, 22)).toBe(true);
  });
});
