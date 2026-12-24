import { describe, expect, it } from 'vitest';
import { gradeFalada, nomeDaCasa, placar, recadoDe } from './anuncios';
import { HISTORICO_VAZIO, interpretarHistorico, registrar } from './historico';
import { interpretarMemoria } from './memoria';
import { desafioDoDia } from './motor/desafio';
import { casasDe, todasAsCasas } from './motor/grade';
import { chave } from './motor/letras';
import { MEMORIA_VAZIA, partidaLivre } from './motor/livre';
import { criarSorteio } from './motor/sorteio';
import { acervo, acervoDoDia, aquecer, procurar } from './palavras';
import { PREFERENCIAS_PADRAO, interpretarPreferencias, movimentoReduzido, quantasCom, temaEfetivo } from './preferencias';
import { aplicar, casasCheias, guardar, iguais, lerGuardado, lerPartida, mexida, novaDoDia, novaLivre, tirar, type Acao, type Partida } from './regras';
import { diaPorExtenso, mostrarExtra, placarFinal, resumo, trocarDia, vaosDoMes } from './textos';

const DIA = '2026-12-25';
const dia = () => novaDoDia(desafioDoDia(acervoDoDia(DIA), DIA), `dia:${DIA}`);
const livre = (s = 5, n: 5 | 6 | 7 = 6, q = 6) => novaLivre(partidaLivre(acervo(), n, q, s, MEMORIA_VAZIA), `livre:${s}`);
const fazer = (p: Partida, ...as: Acao[]) => as.reduce((x, a) => aplicar(x, a, procurar).partida, p);
const enviar = (k: string): Acao => ({ tipo: 'enviar', k: chave(k) });
const completa = (p: Partida) => fazer(p, ...p.grade.palavras.map((w) => enviar(w.p)));
const volta = (x: unknown) => JSON.parse(JSON.stringify(x)) as unknown;
/** Uma extra que vale nesta partida. */
const umaExtra = (p: Partida) => acervo().roda([...p.ordem].sort((a, b) => (a < b ? -1 : 1)).join('')).palavras.find((w) => !p.grade.palavras.some((g) => chave(g.p) === chave(w)))!;

describe('jogar', () => {
  it('palavra certa abre as casas; repetida e curta não mudam nada', () => {
    const p = livre();
    const w = p.grade.palavras[0];
    const { partida, efeito } = aplicar(p, enviar(w.p), procurar);
    expect(efeito).toMatchObject({ tipo: 'acerto', palavra: w });
    expect(partida.achadas).toContain(w.p);
    for (const c of casasDe(p.grade, w)) expect(casasCheias(partida).has(c.i)).toBe(true);
    expect(aplicar(partida, enviar(w.p), procurar)).toEqual({ partida, efeito: { tipo: 'repetida', palavra: w } });
    expect(aplicar(p, enviar('ab'), procurar).efeito.tipo).toBe('curta');
    expect(aplicar(p, enviar(''), procurar).efeito.tipo).toBe('nada');
    expect(aplicar(p, enviar('zzzz'), procurar).efeito).toEqual({ tipo: 'desconhecida', k: 'zzzz' });
  });
  it('extra conta uma vez, calada não conta nem fala', () => {
    const p = livre();
    const e = umaExtra(p);
    const { partida, efeito } = aplicar(p, enviar(e), procurar);
    expect(efeito.tipo).toBe('extra');
    expect(partida.extras).toHaveLength(1);
    expect(aplicar(partida, enviar(e), procurar)).toMatchObject({ partida, efeito: { tipo: 'extraRepetida' } });
    const calada = aplicar(p, enviar('trepo'), procurar);
    expect(calada).toEqual({ partida: p, efeito: { tipo: 'calada' } });
    expect(recadoDe(calada.efeito, p)).toMatchObject({ palavra: '', nota: '', voz: '' });
  });
  it('dica abre a casa pedida, e só uma vez', () => {
    const p = livre();
    const casa = todasAsCasas(p.grade)[3];
    const { partida, efeito } = aplicar(p, { tipo: 'dica', casa: casa.i }, procurar);
    expect(efeito).toMatchObject({ tipo: 'dica', casa: casa.i, letra: casa.letra });
    expect(partida).toMatchObject({ dicas: 1, abertas: [casa.i] });
    expect(aplicar(partida, { tipo: 'dica', casa: casa.i }, procurar)).toEqual({ partida, efeito: { tipo: 'nada' } });
    expect(aplicar(partida, { tipo: 'dica', casa: 999 }, procurar).efeito.tipo).toBe('nada');
  });
  it('só com dicas a partida termina, e depois do fim nada mais muda', () => {
    let p = livre();
    let ultima;
    for (const c of todasAsCasas(p.grade)) ({ partida: p, efeito: ultima } = aplicar(p, { tipo: 'dica', casa: c.i }, procurar));
    expect(p.pronta).toBe(true);
    expect(ultima).toMatchObject({ tipo: 'dica', fim: true });
    expect([...p.achadas].sort((a, b) => (a < b ? -1 : 1))).toEqual(p.grade.palavras.map((w) => w.p).sort((a, b) => (a < b ? -1 : 1)));
    for (const a of [enviar('casa'), { tipo: 'misturar', ordem: 'x' }, { tipo: 'dica', casa: 0 }] as Acao[]) expect(aplicar(p, a, procurar)).toEqual({ partida: p, efeito: { tipo: 'nada' } });
  });
  it('misturar só troca a ordem', () => {
    const p = livre();
    const ordem = [...p.ordem].reverse().join('');
    expect(aplicar(p, { tipo: 'misturar', ordem }, procurar)).toEqual({ partida: { ...p, ordem }, efeito: { tipo: 'misturou' } });
  });
  it('300 partidas ao acaso: toda ação segue as regras, e o que se guarda se lê igual', () => {
    for (let s = 0; s < 300; s++) {
      const r = criarSorteio(s);
      let p = livre(s, ([5, 6, 7] as const)[s % 3], 3 + (s % 6));
      let voltas = 0;
      while (!p.pronta) {
        if (++voltas > 400) throw new Error('não termina');
        const casas = todasAsCasas(p.grade);
        const a: Acao = r.ate(3) ? enviar(p.grade.palavras[r.ate(p.quantas)].p) : { tipo: 'dica', casa: casas[r.ate(casas.length)].i };
        const antes = p;
        p = aplicar(p, a, procurar).partida;
        expect(p.achadas.length).toBeGreaterThanOrEqual(antes.achadas.length);
        const cheias = casasCheias(p);
        for (const w of p.grade.palavras) expect(p.achadas.includes(w.p)).toBe(casasDe(p.grade, w).every((c) => cheias.has(c.i)));
        if (mexida(p) && !p.pronta) expect(lerPartida(volta(p), 'livre')).toEqual(p);
      }
      expect(lerPartida(volta(p), 'livre')).toBeNull();
    }
  }, 60_000);
});

describe('guardar', () => {
  const umaPalavra = (p: Partida) => fazer(p, enviar(p.grade.palavras[0].p));
  it('sem nada feito, não guarda; com algo, guarda ao lado da outra e lembra a última', () => {
    expect(guardar(null, livre())).toBeNull();
    const l = umaPalavra(livre());
    const d = umaPalavra(dia());
    const g = guardar(guardar(null, l), d)!;
    expect(g).toEqual({ v: 1, ativa: 'dia', livre: l, dia: d });
    expect(guardar(g, livre(9))).toBe(g);
    expect(tirar(g, { tipo: 'dia', id: 'outra aba' })).toBe(g);
    expect(tirar(g, d)).toEqual({ v: 1, ativa: 'livre', livre: l });
    expect(tirar(g, l)).toEqual({ v: 1, ativa: 'dia', dia: d });
    expect(tirar(tirar(g, l), d)).toBeNull();
    expect(tirar(null, d)).toBeNull();
    expect(lerGuardado(volta(g))).toEqual({ guardado: g, descartou: false });
    expect(resumo(g)).toBe(`Desafio do dia ${d.achadas.length} de ${d.quantas} · Jogo livre ${l.achadas.length} de 6`);
    expect(resumo({ ...g, ativa: 'livre' })).toBe(`Jogo livre ${l.achadas.length} de 6 · Desafio do dia ${d.achadas.length} de ${d.quantas}`);
    expect(resumo(tirar(g, l)!)).toBe(`Desafio do dia · ${d.achadas.length} de ${d.quantas} palavras`);
    expect(resumo(tirar(g, d)!)).toBe(`Jogo livre · ${l.achadas.length} de 6 palavras`);
  });
  it('sabe se outra aba mexeu na partida', () => {
    const l = umaPalavra(livre());
    expect(iguais(l, volta({ ...l, ordem: [...l.ordem].reverse().join('') }) as Partida)).toBe(true);
    expect(iguais(undefined, undefined)).toBe(true);
    for (const outra of [undefined, livre(), { ...l, id: 'x' }, { ...l, dicas: 1 }]) expect(iguais(l, outra)).toBe(false);
  });
  it('estragado não quebra: cai só o que está ruim', () => {
    const l = umaPalavra(livre());
    const d = umaPalavra(dia());
    const g = { v: 1, ativa: 'dia', livre: l, dia: d };
    expect(lerGuardado(null)).toEqual({ guardado: null, descartou: false });
    for (const ruim of [3, 'x', [], { v: 2 }]) expect(lerGuardado(ruim)).toEqual({ guardado: null, descartou: true });
    expect(lerGuardado({ ...g, dia: { ...d, letras: 9 } })).toEqual({ guardado: { v: 1, ativa: 'livre', livre: l }, descartou: true });
    expect(lerGuardado({ v: 1, ativa: 'livre', livre: l })).toEqual({ guardado: { v: 1, ativa: 'livre', livre: l }, descartou: false });
    expect(lerGuardado({ ...g, ativa: 'xis' }).guardado?.ativa).toBe('dia');
    const w = l.grade.palavras;
    const ruins: Record<string, unknown>[] = [
      { v: 2 }, { tipo: 'dia' }, { id: 3 }, { data: DIA }, { letras: 5 }, { quantas: 5 }, { quantas: 'x' }, { ordem: 'abc' }, { ordem: 'zzzzzz' }, { ordem: 4 },
      { grade: null }, { grade: { ...l.grade, colunas: 1 } }, { grade: { ...l.grade, linhas: 'x' } }, { grade: { ...l.grade, palavras: 'x' } }, { grade: { ...l.grade, palavras: [...w.slice(1), null] } },
      { grade: { ...l.grade, palavras: [...w.slice(1), { ...w[0], v: 'sim' }] } }, { grade: { ...l.grade, palavras: [...w.slice(1), { ...w[0], p: 'A B' }] } }, { grade: { ...l.grade, palavras: [...w.slice(1), { ...w[0], x: -3 }] } },
      { achadas: ['nada'] }, { achadas: [w[0].p, w[0].p] }, { abertas: [999] }, { extras: ['<b>'] }, { dicas: -1 }, { abertas: [todasAsCasas(l.grade)[0].i], dicas: 0 }, { achadas: w.map((x) => x.p) }, { achadas: [] },
    ];
    for (const ruim of ruins) expect(lerPartida({ ...l, ...ruim }, 'livre'), JSON.stringify(ruim)).toBeNull();
    for (const data of [null, '2026-02-30', 5]) expect(lerPartida({ ...d, data }, 'dia')).toBeNull();
    expect(lerPartida(null, 'dia')).toBeNull();
    expect(lerPartida({ ...d, data: '2099-01-01' }, 'dia')?.data).toBe('2099-01-01'); // relógio mexido não perde a partida
  });
});

describe('histórico', () => {
  it('soma uma vez só: a mesma livre, ou o mesmo dia de novo, não contam', () => {
    const p = completa(livre());
    const h = registrar(HISTORICO_VAZIO, p);
    expect(h).toMatchObject({ cirandas: 1, palavras: 6, extras: 0 });
    expect(registrar(h, p)).toBe(h);
    expect(registrar(h, livre())).toBe(h);
    const d = completa(fazer(dia(), enviar(umaExtra(dia()))));
    const comDia = registrar(h, d);
    expect(comDia).toMatchObject({ cirandas: 2, extras: 1 });
    expect(registrar(comDia, { ...completa(dia()), id: 'outra', dicas: 3 })).toBe(comDia);
    expect(interpretarHistorico(JSON.stringify(comDia))).toEqual(comDia);
  });
  it('um dia pronto ocupa pouco: 10 anos cabem com folga', () => {
    const um = JSON.stringify(registrar(HISTORICO_VAZIO, completa(dia())).dias).length;
    expect(um * 3650).toBeLessThan(1_000_000);
  });
  it('estragado: cai o dia ruim, fica o resto', () => {
    for (const t of [null, '', '{', '3', 'null']) expect(interpretarHistorico(t)).toEqual(HISTORICO_VAZIO);
    const bom = registrar(HISTORICO_VAZIO, completa(dia()));
    const lido = interpretarHistorico(JSON.stringify({ ...bom, cirandas: -4, extras: 'x', contadas: [1, 'a'], dias: { ...bom.dias, '2026-02-31': bom.dias[DIA], '2026-12-26': null, '2026-12-27': { grade: 'x' }, '2026-12-28': { ...bom.dias[DIA], extras: 7, dicas: 'x' } } }));
    expect(Object.keys(lido.dias)).toEqual([DIA, '2026-12-28']);
    expect(lido).toMatchObject({ cirandas: 0, palavras: bom.palavras, extras: 0, contadas: ['a'] });
    expect(lido.dias['2026-12-28']).toMatchObject({ extras: [], dicas: 0 });
    expect(interpretarHistorico('{"dias":3,"contadas":3}')).toEqual(HISTORICO_VAZIO);
  });
});

describe('memória e preferências', () => {
  it('memória estragada vira vazia, ou perde só o que não é texto', () => {
    for (const t of [null, '{', '3x']) expect(interpretarMemoria(t)).toEqual(MEMORIA_VAZIA);
    expect(interpretarMemoria('{"usadas":["a",3],"ultimas":[["b",1],4]}')).toEqual({ usadas: ['a'], ultimas: [['b'], []] });
    expect(interpretarMemoria('{"usadas":3,"ultimas":3}')).toEqual(MEMORIA_VAZIA);
  });
  it('preferências voltam ao padrão campo a campo', () => {
    for (const t of [null, '{', '3', 'null']) expect(interpretarPreferencias(t)).toEqual(PREFERENCIAS_PADRAO);
    const minhas = { ...PREFERENCIAS_PADRAO, tema: 'escuro', som: false, letras: 5, quantas: 12, veterano: true, movimento: 'reduzido' };
    expect(interpretarPreferencias(JSON.stringify(minhas))).toEqual(minhas);
    expect(interpretarPreferencias(JSON.stringify({ ...minhas, letras: 9, quantas: 13, som: 'x', tema: 'azul' }))).toMatchObject({ letras: 6, quantas: 6, som: true, tema: 'sistema', veterano: true });
    expect([quantasCom(5, 12), quantasCom(6, 12), quantasCom(5, 4)]).toEqual([8, 12, 4]);
  });
  it('tema e movimento seguem o celular até a pessoa escolher', () => {
    const p = PREFERENCIAS_PADRAO;
    expect([temaEfetivo(p, true), temaEfetivo(p, false), temaEfetivo({ ...p, tema: 'claro' }, true)]).toEqual(['escuro', 'claro', 'claro']);
    expect([movimentoReduzido(p, true), movimentoReduzido({ ...p, movimento: 'completo' }, true), movimentoReduzido({ ...p, movimento: 'reduzido' }, false)]).toEqual([true, false, true]);
  });
});

describe('o que se lê e se ouve', () => {
  it('cada efeito tem o seu recado', () => {
    const p = livre();
    const [a] = p.grade.palavras;
    const um = aplicar(p, enviar(a.p), procurar);
    expect(recadoDe(um.efeito, um.partida)).toMatchObject({ palavra: a.p.toUpperCase(), aviso: false });
    expect(recadoDe(um.efeito, um.partida).voz).toMatch(/achada\..* Faltam \d\.$/);
    expect(recadoDe({ tipo: 'acerto', palavra: a, junto: ['rua', 'sol'], fim: false }, { ...p, achadas: ['1', '2', '3', '4', '5'] })).toMatchObject({ nota: 'e RUA, SOL', voz: `${a.p}, achada. Também: rua, sol. Falta 1.` });
    expect(recadoDe({ tipo: 'acerto', palavra: a, junto: [], fim: true }, completa(p)).voz).toBe(`${a.p}, achada.`);
    expect(recadoDe({ tipo: 'dica', casa: 0, letra: 'ã', junto: [], fim: false }, p)).toMatchObject({ palavra: 'Uma letra aberta', voz: 'Letra Ã aberta' });
    expect(recadoDe({ tipo: 'dica', casa: 0, letra: 'a', junto: ['rua'], fim: false }, p)).toMatchObject({ palavra: 'RUA', nota: 'completa', voz: 'Letra A. rua, completa. Faltam 6.' });
    expect(recadoDe({ tipo: 'dica', casa: 0, letra: 'a', junto: ['rua', 'sol'], fim: false }, p)).toMatchObject({ palavra: 'RUA', nota: 'e SOL', voz: 'Letra A. rua, sol, completas. Faltam 6.' });
    const simples: [Parameters<typeof recadoDe>[0], string][] = [
      [{ tipo: 'nada' }, ''], [{ tipo: 'curta' }, 'Pelo menos 3 letras'], [{ tipo: 'misturou' }, 'Letras misturadas'], [{ tipo: 'desconhecida', k: 'sroa' }, 'SROA não conheço esta'],
      [{ tipo: 'repetida', palavra: a }, `${a.p.toUpperCase()} já está na grade`], [{ tipo: 'extra', mostra: 'avó/avô' }, 'AVÓ / AVÔ palavra extra!'], [{ tipo: 'extraRepetida', mostra: 'rap' }, 'RAP extra, já achada'],
    ];
    for (const [e, voz] of simples) expect(recadoDe(e, p).voz).toBe(voz);
  });
  it('a grade em lista mostra só o que está à vista', () => {
    const p = livre();
    const w = p.grade.palavras[0];
    const c = casasDe(p.grade, w)[1];
    expect(nomeDaCasa(p, c.i)).toContain(', casa ');
    const q = fazer(p, { tipo: 'dica', casa: c.i });
    const linha = gradeFalada(q)[0];
    expect(linha.startsWith(`${w.v ? 'Vertical' : 'Horizontal'}, ${w.p.length} letras: vazia, ${c.letra}, vazia`)).toBe(true);
    expect(gradeFalada(completa(p))[0]).toContain(`: ${w.p}`);
    expect(gradeFalada(p).join()).not.toMatch(/: (?!vazia)/);
  });
  it('placar, datas e textos', () => {
    const p = livre();
    expect(placar(p)).toEqual({ texto: '0 de 6', voz: '0 de 6 palavras' });
    expect(placar({ ...p, extras: ['rap'] })).toEqual({ texto: '0 de 6 · +1', voz: '0 de 6 palavras, 1 extra' });
    expect(placarFinal(8, 3, 0)).toBe('8 palavras · 3 extras · sem dica');
    expect(placarFinal(1, 0, 2)).toBe('1 palavra · 2 dicas');
    expect(mostrarExtra('avó/avô')).toBe('AVÓ / AVÔ');
    expect(diaPorExtenso('2026-12-23')).toBe('Quarta, 23 de dezembro');
    expect(trocarDia('2026-12-01', '2026-12-23')).toBe('O desafio de 1º de dezembro está pela metade. Trocar por este?');
    expect(trocarDia('2026-12-23', '2026-12-23')).toContain('O desafio de hoje');
    expect(vaosDoMes(2026, 12)).toBe(1); // 1º de dezembro de 2026 é terça
  });
});

describe('as listas', () => {
  it('toda palavra pedida é reconhecida, e nenhuma é calada', () => {
    aquecer();
    expect(acervoDoDia('2026-12-23')).toBe(acervo());
    for (const p of acervo().pedidas) expect(procurar(chave(p)).tipo, p).toBe('extra');
  });
  it('as pesadas que o dicionário não tem também nunca ficam legíveis em volta', () => {
    expect(acervo().roda('aegnno').evitar).toContain('negona');
    expect(procurar('rabona').tipo).toBe('extra');
  });
  it.each(['trepo', 'boceta', 'nazi', 'morre', 'mortes', 'matei', 'veado', 'cus', 'merda', 'droga', 'negao', 'negona', 'merdao', 'fodase'])('%s é calada', (p) => {
    expect(procurar(p).tipo).toBe('calada');
  });
  it.each([['coco', 'coco'], ['morro', 'morro'], ['avo', 'avó/avô'], ['faca', 'faca/faça'], ['dia', 'dia'], ['sopa', 'sopa'], ['durmo', 'durmo'], ['tag', 'tag'], ['pau', 'pau']])('%s aparece como %s', (k, mostra) => {
    expect(procurar(k)).toEqual({ tipo: 'extra', mostra });
  });
  it('as duas grafias saem em ordem alfabética: a de uso não é publicada', () => {
    for (const p of acervo().pedidas) {
      const a = procurar(chave(p));
      if (a.tipo === 'extra' && a.mostra.includes('/')) expect([...a.mostra.split('/')].sort((x, y) => (x < y ? -1 : 1)).join('/')).toBe(a.mostra);
    }
  });
});
