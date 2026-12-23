// As telas do Letras, paradas, a partir do design. Script comum (não módulo), para abrir com dois cliques.
const Letras = (() => {
  const sem = s => s.normalize('NFD').replace(/\p{M}/gu, '');
  // As dicas, exatamente como no design (seção 6): 0 não está, 1 em outro lugar, 2 no lugar.
  const dicas = (p, s) => {
    const d = [0, 0, 0, 0, 0], sobra = {};
    for (let i = 0; i < 5; i++) if (p[i] === s[i]) d[i] = 2; else sobra[s[i]] = (sobra[s[i]] ?? 0) + 1;
    for (let i = 0; i < 5; i++) if (d[i] === 0 && sobra[p[i]] > 0) { d[i] = 1; sobra[p[i]]--; }
    return d;
  };
  const NA_GRADE = ['pl-nada', 'pl-outro', 'pl-certo'], NA_TECLA = ['pl-n', 'pl-o', 'pl-c'];
  const RISCOS = {
    menu: 'M5 7h14M5 12h14M5 17h14', volta: 'M14.5 5.5 8 12l6.5 6.5', vai: 'M9.5 5.5 16 12l-6.5 6.5', menos: 'M6 12h12', mais: 'M6 12h12M12 6v12',
    ajuda: 'M9 9.2a3 3 0 1 1 4.3 2.7c-.9.5-1.3 1-1.3 2.1M12 17.6v.1',
    apaga: 'M9 6h10a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 18H9l-5.5-6zM11.5 9.8l4.4 4.4m0-4.4-4.4 4.4',
  };
  const icone = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${RISCOS[n]}"/></svg>`;
  const casa = (c, classe = '') => `<div class="pl-casa ${classe}">${c ? `<span>${c}</span>` : ''}</div>`;

  // 16 faíscas com as formas do jogo. Saltam das 4 emendas da barra, onde uma letra se juntou à outra,
  // para cima e para baixo: a maior perto, a menor longe. Assim passam entre as letras, nunca por cima.
  const faiscas = () => [0, 1, 2, 3].flatMap(e => [-1, 1].flatMap(lado => [0, 1].map(longe => ({
    x: 20 * (e + 1), y: lado < 0 ? 0 : 100, dx: [-6, -2, 2, 6][e] * (1 + longe), dy: lado * ([[20, 30], [54, 44]][longe][(e + (lado > 0)) % 2]),
    t: [[14, 10], [7, 9]][longe][(e + (lado > 0)) % 2], tipo: ['cfcf', 'faca'][longe][(e + (lado > 0)) % 4],
  }))));
  const faisca = (f, quanto) => {
    const cor = f.tipo === 'f' ? 'var(--festa)' : 'var(--certo)';
    return `<i class="pl-faisca" style="left:${f.x}%;top:${f.y}%;width:${f.t}px;height:${f.t}px;${f.tipo === 'a' ? `box-shadow:inset 0 0 0 2px ${cor}` : `background:${cor}`};transform:translate(${f.dx * quanto}px,${f.dy * quanto}px)"></i>`;
  };
  const enfeite = festa => `<i class="pl-brilho"></i><i class="pl-barra">${festa ? '<i class="pl-luz"></i>' : ''}</i>`;

  const feita = (p, s) => {
    const d = dicas(sem(p), sem(s));
    return `<div class="pl-linha">${[...p].map((c, i) => casa(c, NA_GRADE[d[i]] + (d[i] === 2 && d[i + 1] === 2 ? ' pl-ponte' : ''))).join('')}</div>`;
  };
  const vencedora = (p, festa) => `<div class="pl-linha pl-venceu">${enfeite(festa)}${[...p].map(c => casa(c)).join('')}${festa ? faiscas().map(f => faisca(f, 1)).join('') : ''}</div>`;
  const atual = l => `<div class="pl-linha pl-atual"><i class="pl-trilho"></i>${[0, 1, 2, 3, 4].map(k => l[k] ? casa(l[k]) : casa('', 'pl-vazia' + (k === l.length ? ' pl-cursor' : ''))).join('')}</div>`;
  const livre = () => `<div class="pl-linha pl-livre">${casa('').repeat(5)}</div>`;
  // venceu: 'festa' (o instante) ou 'barra' (depois que assentou). atual null: a partida acabou.
  const grade = o => `<div class="pl-grade${o.venceu === 'festa' ? ' pl-festa' : ''}">${[0, 1, 2, 3, 4, 5].map(i =>
    i < o.gs.length ? (o.venceu && i === o.gs.length - 1 ? vencedora(o.gs[i], o.venceu === 'festa') : feita(o.gs[i], o.s))
      : i === o.gs.length && o.atual != null ? atual(o.atual) : livre()).join('')}</div>`;
  const teclado = (gs, s) => {
    const m = {};
    for (const g of gs) dicas(sem(g), sem(s)).forEach((d, i) => { const c = sem(g)[i]; m[c] = Math.max(m[c] ?? 0, d); });
    const fila = t => [...t].map(c => `<button class="pl-tecla ${NA_TECLA[m[c]] ?? ''}" data-k="${c}"><i>${c}</i></button>`).join('');
    return `<div class="pl-teclado"><div class="pl-fila">${fila('QWERTYUIOP')}</div><div class="pl-fila">${fila('ASDFGHJKL')}</div><div class="pl-fila"><i class="pl-larga"></i>${fila('ZXCVBNM')}<button class="pl-tecla pl-larga" data-k="apaga" aria-label="Apagar"><i>${icone('apaga')}</i></button></div></div>`;
  };
  const botaoIcone = (n, rotulo) => `<button class="pl-icone" aria-label="${rotulo}">${icone(n)}</button>`;
  const topo = (t, dir = botaoIcone('ajuda', 'Como jogar'), esq = botaoIcone('volta', 'Voltar')) => `<div class="pl-topo">${esq}<b>${t}</b>${dir || '<i></i>'}</div>`;
  // A corrida é até acertar a meta: a trilha enche de zero até ela.
  const enche = (certas, meta) => `translateX(${(certas / meta - 1) * 100}%)`;
  const trilha = (certas, meta) => `<span class="pl-trilha"><i style="transform:${enche(certas, meta)}"></i></span>`;
  const topoCorrida = (certas, meta) => `<div class="pl-topo">${botaoIcone('menu', 'Menu')}<span class="pl-progresso"><b>${certas} de ${meta}</b>${trilha(certas, meta)}</span><i></i></div>`;
  const fita = (l, meta) => `<div class="pl-fita">${l.map(([n, a]) => `<span class="${n === 'Você' ? 'pl-eu' : ''}">${trilha(a, meta)}${n} <b>${a}</b></span>`).join('')}</div>`;
  const jogo = o => `${o.topo}<div class="pl-meio">${grade(o)}</div><div class="pl-recado">${o.recado ?? ''}</div>${teclado(o.gs, o.s)}<div class="pl-pe">${o.pular ? '<button class="pl-botao pl-pular">Pular</button>' : ''}<button class="pl-botao pl-tentar${o.atual?.length === 5 ? ' pl-cheio' : ''}" data-k="tenta">TENTAR</button></div>`;
  const botao = (t, cheio, acao = '') => `<button class="pl-botao${cheio ? ' pl-cheio' : ''}" data-acao="${acao}">${t}</button>`;

  const TITULOS = ['De primeira!', 'Só precisou de duas!', 'Pegou rápido!', 'Mandou bem!', 'Chegou lá!', 'Na última chance!'];
  const folhaAcerto = (n, dia = true) => `<div class="pl-folha"><div><h2>${TITULOS[n - 1]}</h2><p>Você achou em ${n}&nbsp;de&nbsp;6.${dia ? ' Amanhã tem outra.' : ''}</p></div><div class="pl-botoes">${botao(dia ? 'Jogar livre' : 'Outra palavra', 1, 'livre')}${botao('Compartilhar')}</div></div>`;
  const folhaNaoDeu = (s, dia) => `<div class="pl-folha"><div><p>A palavra era</p><div class="pl-linha pl-revelada">${[...s].map(c => casa(c)).join('')}</div></div><p>Desta vez não deu. ${dia ? 'Amanhã tem outra.' : 'A próxima já está aqui.'}</p><div class="pl-botoes">${botao(dia ? 'Jogar livre' : 'Outra palavra', 1, 'livre')}${botao(dia ? 'Compartilhar' : 'Início')}</div></div>`;

  const chave = (t, on) => `<div class="pl-chave"><span>${t}</span><i class="${on ? 'pl-on' : ''}"></i></div>`;
  const trio = (l, on) => `<div class="pl-trio">${l.map((t, i) => `<button class="${i === on ? 'pl-on' : ''}">${t}</button>`).join('')}</div>`;
  const quantidade = n => `<div class="pl-quantidade"><button aria-label="Menos uma palavra">${icone('menos')}</button><b>${n}</b><button aria-label="Mais uma palavra">${icone('mais')}</button></div>`;
  const placar = (l, meta) => `<ol class="pl-placar pl-rola">${l.map(([n, a, nota], i) => `<li class="${n === 'Você' ? 'pl-eu' : ''}"><b>${i + 1}</b><span>${n}${nota ? ` <small>${nota}</small>` : ''}</span><b>${a}</b>${trilha(a, meta)}</li>`).join('')}</ol>`;

  const DIA = { topo: topo('Palavra do dia'), s: 'CANTO', gs: ['TEMPO', 'PONTO'], atual: 'CAN' };
  const META = 10, ATALHOS = [5, 10, 20], ganha = n => `Ganha quem acertar ${n}&nbsp;primeiro.`;
  const CORRIDA = { topo: topoCorrida(3, META), s: 'LIVRO', gs: ['VERDE', 'LINDO'], atual: 'LIVRO', pular: 1, recado: fita([['Bia', 4], ['Caio', 4], ['Você', 3]], META) };
  const T = {
    entrada: () => `${topo('')}<div class="pl-tela"><div class="pl-centro" style="margin:auto 0"><img src="${Letras.capa}" width="120" height="120" alt="" style="display:block;margin:0 auto 14px"><div class="pl-nome">Letras</div><p class="pl-suave">Ache a palavra de 5 letras.</p></div><button class="pl-cartao pl-cheio"><b>Palavra do dia</b><small>22 de dezembro · igual para todos</small></button><button class="pl-cartao"><b>Jogo livre</b><small>Quantas quiser</small></button><div class="pl-links"><button>Como jogar</button><button>Estatísticas</button><button>Config</button></div></div>`,
    dia: () => jogo(DIA),
    vitoria: () => jogo({ ...DIA, gs: [...DIA.gs, 'CANTO'], atual: null, venceu: 'festa' }),
    folha: () => jogo({ ...DIA, gs: [...DIA.gs, 'CANTO'], atual: null, venceu: 'barra' }) + folhaAcerto(3),
    preparar: (gente = [['Ana', 'você'], ['Bia'], ['Caio', 'só assiste'], ['Duda', 'fora da sala']], meta = META) => `${topo('Corrida')}<div class="pl-tela"><div class="pl-centro"><p class="pl-suave">Código da sala</p><div class="pl-codigo">4821</div></div><p class="pl-centro pl-suave">As mesmas palavras para todos. ${ganha(meta)}</p>${trio([...ATALHOS, 'Outra'].map(t => `<b>${t}</b>`), ATALHOS.includes(meta) ? ATALHOS.indexOf(meta) : 3)}${ATALHOS.includes(meta) ? '' : quantidade(meta)}<ul class="pl-gente pl-rola">${gente.map(([n, o]) => `<li class="${o === 'fora da sala' ? 'pl-fora' : ''}">${n}${o ? ` <small>${o}</small>` : ''}</li>`).join('')}</ul>${chave('Só assistir')}<div class="pl-fim pl-botoes"><p class="pl-miudo pl-centro" style="margin-bottom:8px">Não fale a palavra em voz alta: outra pessoa ainda vai passar por ela.</p>${botao(`Começar com ${gente.filter(g => !/assiste|fora/.test(g[1])).length} pessoas`, 1)}</div></div>`,
    corrida: () => jogo(CORRIDA),
    placar: (lista = [['Bia', 10], ['Você', 7, 'chegou a 7 antes'], ['Caio', 7], ['Duda', 2, 'entrou aos 2:10']], n = 12) => `${topo('Fim da corrida', '', botaoIcone('menu', 'Menu'))}<div class="pl-tela"><div class="pl-centro"><h2>Bia ganhou!</h2><p class="pl-suave">${META} palavras em 8:12</p></div>${placar(lista, META)}<button class="pl-cartao pl-seta">Ver as ${n} palavras${icone('vai')}</button><div class="pl-fim pl-botoes pl-lado">${botao('Outra corrida', 1)}${botao('Mudar a meta')}</div></div>`,
    amostra: () => { const par = h => [h, h.replace('class="', 'class="pl-cinza ')].join(''); return `${topo('As dicas', '', '<i></i>')}<div class="pl-tela"><div class="pl-par"><span></span><span class="pl-miudo">Em cor</span><span class="pl-miudo">Em cinza</span><span class="pl-rotulo">No lugar</span>${par(casa('C', 'pl-certo'))}<span class="pl-rotulo">Em outro lugar</span>${par(casa('A', 'pl-outro'))}<span class="pl-rotulo">Não está</span>${par(casa('M', 'pl-nada'))}</div><p class="pl-rotulo">Letras certas vizinhas se juntam</p><div class="pl-exemplo">${par(feita('TANTO', 'CANTO'))}<i style="height:4px"></i>${par(feita('CANTO', 'CANTO'))}</div><p class="pl-rotulo">No teclado</p><div class="pl-teclas">${['', 'pl-cinza'].map(g => [['C', 'pl-c'], ['A', 'pl-o'], ['M', 'pl-n'], ['S', '']].map(([c, k]) => `<div class="pl-tecla ${k} ${g}"><i>${c}</i></div>`).join('')).join('<i></i>')}</div></div>`; },

    livre: () => jogo({ topo: topo('Jogo livre'), s: 'TREVO', gs: ['ERRAR', 'TERÇO', 'LÁPIS', 'AVIÃO', 'METRÔ'], atual: 'TREVO', recado: 'Última tentativa' }),
    naodeu: () => jogo({ topo: topo('Jogo livre'), s: 'CANTO', gs: ['TEMPO', 'PONTO', 'SENTA', 'MANTO', 'TANTO', 'JANTO'], atual: null }) + folhaNaoDeu('CANTO'),
    ajuda: () => `${topo('Como jogar', '')}<div class="pl-tela"><p>Escreva uma palavra de 5 letras e toque em TENTAR. O desenho de cada letra é a resposta:</p>${[['pl-certo', 'No lugar', 'Pode deixar onde está.'], ['pl-outro', 'Em outro lugar', 'Ela existe, mas em outra casa.'], ['pl-nada', 'Não está', 'Pode esquecer essa.']].map(([c, t, x], i) => `<div class="pl-dica">${casa('CAM'[i], c)}<div><p class="pl-rotulo">${t}</p><p class="pl-suave">${x}</p></div></div>`).join('')}<p>Letras certas vizinhas se juntam. As 5 numa barra só: você achou. São até 6 tentativas.</p><div class="pl-exemplo">${feita('TANTO', 'CANTO')}${feita('CANTO', 'CANTO')}</div></div>`,
    estatisticas: () => `${topo('Estatísticas', '')}<div class="pl-tela">${trio(['Palavra do dia', 'Jogo livre'], 0)}<div class="pl-numeros"><span><b>42</b>palavras</span><span><b>39</b>acertos</span></div><p class="pl-rotulo">Em quantas tentativas</p><div class="pl-barras">${[['1', 0], ['2', 3], ['3', 11], ['4', 14], ['5', 8], ['6', 3], ['Não deu', 3]].map(([k, v]) => `<span>${k}</span><i class="${v ? k === '4' ? 'pl-ultimo' : '' : 'pl-zero'}" style="width:${v / 14 * 100}%">${v}</i>`).join('')}</div></div>`,
    config: () => `${topo('Config', '')}<div class="pl-tela"><p class="pl-rotulo">Tema</p>${trio(['Igual ao<br>celular', 'Claro', 'Escuro'], 0)}<div>${chave('Som', 1)}${chave('Vibração', 1)}${chave('Modo exigente')}<p class="pl-miudo">Obriga a usar as dicas já reveladas. Vale a partir da próxima palavra.</p></div><p class="pl-rotulo">Animações</p>${trio(['Igual ao<br>celular', 'Completas', 'Reduzidas'], 0)}</div>`,
    // "Outra": o − e o + embaixo da cápsula, e o número também se digita
    outra: () => T.preparar(undefined, 7),
    // com 8 pessoas: a lista rola e os botões ficam
    preparar8: () => T.preparar([['Ana', 'você'], ['Bia'], ['Caio'], ['Duda'], ['Edu'], ['Fabi'], ['Gil', 'só assiste'], ['Helô']]),
    placar8: () => T.placar([['Bia', 10], ['Edu', 9], ['Fabi', 8, 'chegou a 8 antes'], ['Você', 8], ['Caio', 7], ['Helô', 5], ['Duda', 4], ['Gil', 2, 'entrou aos 5:20']], 13),
    largada: () => jogo({ ...CORRIDA, topo: topoCorrida(0, META), gs: [], atual: 'TEM', recado: '<b>2</b>' }),
    semrede: () => jogo({ ...CORRIDA, recado: 'Sem internet. A corrida continua.' }),
    faltauma: () => jogo({ ...CORRIDA, recado: 'Falta 1 palavra para Bia.' }),
    fim: () => `<div class="pl-dentro pl-morta">${jogo({ ...CORRIDA, recado: `<b>Bia acertou ${META}!</b>` })}</div>`,
    atrasado: () => `${topo('Corrida', '', botaoIcone('menu', 'Menu'))}<div class="pl-tela"><div class="pl-espera"><span class="pl-suave" style="max-width:250px">A corrida já começou. Quem está na frente tem</span><b>4 de ${META}</b><span class="pl-suave">Você começa da primeira palavra.</span></div><div class="pl-botoes">${botao('Entrar agora', 1)}${botao('Só assistir')}</div></div>`,
    assistindo: () => `${topo('Assistindo', '', botaoIcone('menu', 'Menu'))}<div class="pl-tela"><p class="pl-centro pl-suave">${ganha(META)}</p>${placar([['Bia', 4], ['Ana', 3, 'chegou a 3 antes'], ['Caio', 3], ['Duda', 0]], META)}<div class="pl-fim pl-botoes">${botao('Entrar agora')}</div></div>`,
    palavras: () => `${topo('As 12 palavras', '')}<div class="pl-tela"><ol class="pl-lista">${[['CANTO', 'Bia 3 · Você 4 · Caio 5'], ['LÁPIS', 'Bia 4 · Você 3'], ['BOLSA', 'Você 5'], ['BRISA', 'ninguém'], ['LIVRO', 'Bia 2 · Caio 4']].map(([p, q], i) => `<li><b>${i + 1}</b><span>${p}<small>${q}</small></span></li>`).join('')}</ol></div>`,
  };
  const montar = (alvo, tela, tema) => { alvo.innerHTML = `<div class="pl" data-tema="${tema}"><div class="pl-dentro">${T[tela]()}</div></div>`; };
  return { capa: '../../docs/jogos/palavra-logos/logo-1-l-de-pecas-simbolo.svg', T, montar, dicas, sem, casa, jogo, grade, topo, topoCorrida, enche, fita, enfeite, faiscas, faisca, folhaAcerto, folhaNaoDeu, NA_GRADE, NA_TECLA };
})();
