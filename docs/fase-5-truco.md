# Fase 5 — Truco (plano de construção)

> Complementa o estudo ([jogos/truco-estudo.md](jogos/truco-estudo.md), seção 9.0 com as duas
> rodadas de decisões) e o design ([jogos/truco-design.md](jogos/truco-design.md)), os dois
> aprovados pelo dono em 20/12/2026. A seção 9.1 do design vale sobre o resto; as perguntas
> técnicas da seção 9 (13 a 19) seguem a recomendação. Aqui fica o **como construir**, em etapas
> pequenas, cada uma com o seu "pronto quando". O detalhe técnico (módulos, motor, estado, visão,
> protocolo, testes, metas) está na seção 7 do design e não se repete; onde o design propõe algo
> que não bate com o código de hoje, vale o que o código pede, marcado com **⚠️ Ajuste ao código**
> (resumo na seção 8).
> Base visual: os protótipos em [../prototipos/truco/](../prototipos/truco/) (mesa, tokens) e o
> logo "Carimbo" em [jogos/truco-logos/](jogos/truco-logos/).
>
> Status: 🟡 **todas as etapas, 1 a 12 (blocos A a H), construídas e verificadas em abas (sem
> commit).** O Truco já abre sem `?bancada` (`carregar` sempre). Falta o dono: aprovar a página das
> cartas (`/prototipos/truco/cartas.html`), o teste de mesa com 5 celulares reais e a mão inteira com
> TalkBack (seção 7, etapa 12), o "sim" para o Truco sair do "Em breve" no ar e o deploy.
> Histórico por etapa:
> - **Etapa 1 (A):** motor em `src/games/truco/motor/`, 224 testes, 100% de cobertura. Para a
>   etapa 3: traduzir `JogadaInvalida` → `AcaoInvalida`; `fechouEm` fica no estado online; a mão
>   de onze vale 1 no motor enquanto a dupla decide e a visão deve mostrar "vale 3" já na decisão.
> - **Etapa 2 (B):** 2a sorteio criptográfico, 2b canal efêmero (recusa responde `acao-invalida`,
>   o design dizia "em silêncio": a etapa 10 decide se o Truco cala o aviso), 2c presença com 15 s,
>   2d "voltou" (também na volta pela mesma conexão). Papelito testado em 4 abas: igual a antes.
> - **Etapa 3 (C):** `tipos.ts`, `presenca.ts`, `regras.ts` (`regrasDoTruco`, `presencaImporta`,
>   tolerância 15 s, `prazoDaMesa`), `visao.ts` montada campo a campo; Truco em `worker/jogos.ts`;
>   107 testes de regras/visão; "nunca vaza" com 2.000 sementes (20.000 no `TRUCO_LONGO=1`, ~53 s)
>   sem vazamento; roteiro de 27+14 itens num Worker local. Decisões: `deixaram[4]` no estado (não
>   sai na visão); eventos com `n`; quem senta no lugar de quem caiu vê as cobertas que aquele lugar
>   jogou; pedido de lugar de quem saiu deixa de travar após 15 s; "Edu já sentou.". Pendente
>   (etapa 11): visão chega a 2.665 B no pior caso; cortar para os últimos 8 eventos (2.032 B).
> - **Etapa 4 (D):** cartas SVG, tokens, carimbos, selo, logo Carimbo no manifesto (`4 jogadores`,
>   ainda "Em breve"). Abertos para o dono: `nomeCurto` corta em 8 contando as reticências;
>   CORRO/CORREU com fundo creme apagado (legibilidade).
> - Build: 949 testes verdes em 21/12/2026 (contando os novos de outra frente em andamento);
>   testes antigos sem nenhuma alteração.
> - **Manilhas (21/12/2026, feito e verificado, dentro do bloco D):** o dono trocou o brilho parado
>   pelo "PA!" ao abrir a mão, em dois estilos (design 2.6 e 9.2): **Naipe vivo** (padrão) e
>   **Carta rara** (opção da Config, 4º item; zap sem fogo). Parte pura em
>   `src/games/truco/manilhas/` (100% de cobertura), fachada em `componentes/manilhas/`
>   (`CartaNaMao`, `FundoDoPA`, `CeuDoPA`, `tocarPA`, `carregarEstilo`; `forcaNaMao` em
>   `manilhas/roteiro.ts`), estado parado na `Carta` (mesa, parceiro, espectador) e seção
>   "Manilhas" em `cartas.html`. Verificação adversarial: `checar`, testes, cobertura 100% e
>   `build` verdes; os 2 estilos no navegador (completo, curto, soltar no meio sem sobrar nada,
>   até 28 partículas); mão escondida igual pixel a pixel; mesa de 64 px com anel e filete, com
>   deuteranopia e protanopia; CPU 4x sem tarefa longa; gzip do Truco com as manilhas 25,7 KB e a
>   Carta rara à parte 8,8 KB. Capturas em `prototipos/truco/manilhas/capturas/`. Ficam para a
>   etapa 6 (`Mao.tsx` liga a fachada) e a 11 (Config "Manilhas", `preferencias.ts`, vibração
>   pelo Som).
> - **Etapa 5 (E):** `jogo.tsx` (`kit.sala`, `useSala`, `kit.aoVoltar`, `kit.corDaBarra`),
>   `contexto.ts`, `consultas.ts` (+ 27 testes: 4 posições × 4 lugares e espectador, botões por
>   fase, cada linha do Começar, lugar vago e fila, vez, chip do valor), `telas/ArrumandoAMesa`,
>   `Partida`, `RegrasDestaMesa`, `componentes/Mesa`, `Lousa`, `Plaquinha` (selo MÃO), `MenuDaMesa`
>   e o balão do `SeloAssistindo`; `carregar` só com `?bancada`; `TelaDaSala`/`EntrarEmSala`
>   separam "O Truco ainda não está liberado neste aparelho" (sem botão; pelo código, nem pede o
>   nome) de "Atualizar o app" (+ "Recarregar" após 4 s). Verificado em 5 abas (Edge headless,
>   Worker local; no Vite e no app compilado): sentar/levantar, "Edu, sente aqui", mover, sortear,
>   linhas com 1–3 sentados, "Esperando…" e "fora da sala" após 15 s, Regras pelo ⋮ e pelo
>   "voltar", Começar só com 4 ●; mesa com placar, vira e "Manilha: K", MÃO, selo com o nome; 320 ×
>   600 e 360 × 780 com nomes de 20 letras; feltro e madeira; console limpo no compilado (no Vite,
>   só o aviso do StrictMode do shell). Decisões: "Espere a pessoa voltar" (sem "ela"); quem cria
>   a sala entra assistindo; nomes curtos na linha das duplas; mão de costas sem "Segure para ver"
>   (etapa 6); Sair da sala fica na 12 (o "voltar" do lobby só abre o menu). Gzip do Truco: 14,9 KB
>   JS + 7,4 KB CSS. Nada novo para o dono (deploy e celulares a partir da 6).
> - **Etapa 5, verificação adversarial (21/12/2026):** 6 defeitos corrigidos. Toque duplo mandava a
>   ação 2 vezes e a 2ª virava aviso falso ("Você já está na mesa.", "A partida já começou.") →
>   `criarFiltroDeToqueDuplo` (`consultas.ts`, + teste); a escolha do anfitrião ficava presa em quem
>   saiu da sala → `podeSerMovido` (+ teste); foco não voltava ao ⋮ (`useFocoDeVolta`) e Esc fecha
>   o que estiver aberto; balão do selo reabria sozinho; o MÃO ficava embaixo do selo "N
>   assistindo" (parceiro em 360, lado direito em 320); quem entra pelo link sem `?bancada` ficava
>   na sala como "assistindo" (recebendo as 4 mãos) → `TelaDaSala` sai da sala nesse caso. Roteiros
>   em 5 a 6 abas (Vite e compilado): console limpo, Papelito e Mural iguais; 982 testes; gzip
>   15,3 KB JS + 7,5 KB CSS; capturas em `prototipos/truco/capturas/etapa-5-*.png`. Nota: o número
>   da lousa tem 25 px (design 6: 32 px; protótipo: 29). Nada novo para o dono.
> - **Etapa 6 (E):** `componentes/Mao.tsx` (vagas, leque de 0,62× centrado no dedo, 1,1×/1,2×, teto
>   na carta da mesa, mira com giz, carta levada seguindo o dedo, Coberta na 2ª/3ª, "Solte para
>   jogar"; liga `CartaNaMao`, `FundoDoPA`/`CeuDoPA` no tampo, `tocarPA` com `PararPA.dedo`,
>   `criarMemoriaDoPA` pela chave da mão, `ESTILO_PADRAO` e `vibrar` ligado até a 11);
>   `gestoDaMao.ts` (máquina pura, borda de 28 px, 26 testes) e `primeiraVez.ts` (9 testes; os dois
>   no `include` da cobertura, 100%); `consultas` ganha minha vez, coberta, motivo ("Ainda não é sua
>   vez." / "Esperando a resposta do truco."), `cabeOLeque` (360 × 780 cabe; 320 × 600 vira vaza em
>   miniatura), `vazaNaMesa` (otimista, a que ganha por cima, a vaza fechada 2 s com a vencedora),
>   `anuncioDaMesa` ("Bia levou.", os "Melou!" da UFFS e o fim de mão simples, com nomes curtos) e
>   `vazaMaisPerto` (+ 22 testes); balões da vira e da lousa; segurar os marcadores mostra a vaza.
>   Decisões: jogada otimista volta na recusa ou depois de 6 s, e o filtro de toque duplo ganhou
>   janela de 2 s (senão o reenvio ficava preso); a carta coberta pousa de verso também para quem
>   jogou; a mira não vem para a frente (o índice da vizinha fica à vista); com a mão aberta o
>   "voltar" não faz nada; a dica da Coberta aparece ao lado dela na 1ª carta levada com Coberta;
>   `primeiraVez` relê o armazenamento a cada pergunta. Verificado em 4 a 5 janelas (Edge headless,
>   Worker local; Vite e compilado): mãos inteiras sem ação perdida (26 jogadas seguidas), recusa e
>   queda da jogada otimista, PA completo 1,1 s na 1ª abertura e curto 0,5 s ao reabrir, soltar no
>   meio do zap sem sobra, mão fechada igual pixel a pixel com e sem manilha, movimento reduzido,
>   Carta rara com o dedo (teste temporário), 320 × 600 e 360 × 780, feltro e madeira, nomes de 20
>   letras, console limpo no compilado; 1.042 testes; gzip do Truco 29,0 KB JS + 11,2 KB CSS;
>   capturas em `prototipos/truco/capturas/etapa-6-*.png`. Com o dono: deploy com `?bancada` e uma
>   mão em 4 celulares (gesto de borda no Android com gestos e no Safari, leque em celular pequeno).
> - **Etapa 6, verificação adversarial (21/12/2026):** 1 defeito e 2 ajustes de desempenho. A carta
>   otimista que voltava para a mão (recusa ou 6 s sem resposta) com a mão aberta deixava o leque
>   velho: a carta nova ficava de face fora do leque e a mira passava para outra carta (jogou-se o
>   Ás em vez do Rei mirado) → `Mao.tsx` fecha o gesto quando as cartas da mão mudam, antes de
>   pintar. `useLarguraDaJanela` refazia o ouvinte de `resize` a cada passo do dedo; `Partida` passa
>   a mesma lista de cartas enquanto elas não mudam (a mão memo não redesenha a cada jogada dos
>   outros). Conferido em 5 janelas (Edge headless, Worker local, compilado): 4 mãos inteiras pelo
>   gesto (~40 jogadas, nenhuma perdida, uma vaza melada de verdade), "Ainda não é sua vez.",
>   Coberta só para quem jogou e para quem assiste vendo as mãos, dica da Coberta uma vez, "Segure
>   para ver" some na 4ª mão, PA 1,1 s / 0,5 s / soltar no meio sem sobra, teclado (Espaço segura),
>   "voltar" (mão aberta: nada; balão: fecha; sem nada: menu), recarregar as 5 abas no meio da mão
>   (todos voltam com a mesma mão), nenhuma face alheia no DOM, CPU 4x sem tarefa longa no gesto,
>   320 × 600 com madeira e miniatura; console limpo; 1.042 testes, cobertura 100%, `build` verde.
>   Capturas `etapa-6-verif-*.png`. Com o dono: o mesmo teste em celulares (nada novo).
> - **Etapa 7 (E):** `toqueFirme.ts` (máquina pura: 0,15 s, roçar > 12 px desiste, soltar antes
>   cancela, Enter/Espaço e `click` com `detail === 0` na hora; 21 testes) e `componentes/BotaoFirme`
>   (anel no redondo, barra no largo, "gritando…" até a mesa mudar); TRUCO!/SEIS!/NOVE!/DOZE! no
>   canto do polegar; painel ACEITO · CORRO · aumentar no lugar da barra (CORRO "● Ana·Bia +1", ou
>   "● +1" se os nomes não cabem; depois de uma resposta os outros apagam); `anuncios.ts` (gritos,
>   ACEITO!/CORREU, "Caio é o mão", ponto comum `em + 250 ms`, 600 ms com som, > 3 s nada; 14
>   testes), `componentes/Carimbo` (véu, tranco, tremor 6/9 px, pó, encolhe para a faixa, o grito
>   de antes meio apagado atrás) e `efeitos.ts` (Web Animations, só `transform`/`opacity`; reduzido
>   só esmaece); faixa do pedido; chip pulando; `primeiraVez` com "Toque firme para gritar." (os
>   dois no `include` da cobertura); `consultas` com `aumentar`, `painelDaResposta`,
>   `faixaDoPedido`, `gritoDoBotao` ("9 respondendo a TRUCO: SEIS! some"); `regras.test` com a
>   escada até o DOZE!, correr em cada degrau e a resposta duplicada nas 9 combinações. Decisões: a
>   faixa ocupa o alto da mesa e o parceiro, os lados, o selo e a cruz descem 32 px (28 em 320;
>   entre o parceiro e as cartas não há espaço, em 320 × 600 eles se encostam); "Caio é o mão" no
>   meio da mesa (vazia ao dar); toque curto (≥ 40 ms) lembra "Toque firme para gritar." na linha da
>   vez, roçar não; a dica da 1ª vez é um balão com fio até o TRUCO! (some com a mão aberta, marcada
>   quando o botão sai); "Esperando Caio ou Duda…" com nomes curtos; giro do carimbo pelo `n` do
>   evento; pó em creme (tinta some no véu). Verificado em 5 abas (Edge headless, Worker local;
>   compilado e Vite): escada até o DOZE! alternando, carimbo nas 5 abas em ≤ 6 ms, correr em cada
>   degrau (+1, +3, +6, +9), corrida dos dois parceiros ("A mesa mudou." na segunda), roçar e toque
>   de 80 ms sem grito, Enter grita, "voltar" com o painel abre o menu e o painel volta, SEIS! no
>   polegar de quem aceitou, 320 × 600 e 360 × 780 com nomes de 20 letras, feltro e madeira,
>   movimento reduzido, CPU 4x sem tarefa longa; console limpo no compilado (no Vite, só o aviso do
>   StrictMode do shell). 1.091 testes, cobertura 100%, `build` verde; gzip do Truco 35,4 KB JS +
>   12,5 KB CSS. Capturas `etapa-7-*.png`. Ficam para a 11: sons, vibração e a virada das cartas
>   de quem correu (5.3); para a 12: os gritos com confirmação no "Mostrar a mão sem segurar". Com o
>   dono: deploy e o toque firme de 0,15 s com 3 pessoas em celulares (seção 7).
> - **Etapa 7, verificação adversarial (21/12/2026):** 5 defeitos corrigidos. Segurando a mão aberta
>   com um dedo, o TRUCO! e os botões da resposta não apertavam com outro (pediam `isPrimary`) →
>   `BotaoFirme` aceita o dedo que for (a máquina já ignora um 2º no mesmo botão); o botão da
>   resposta apertado apagava junto com os outros → só os outros apagam, e a escolha solta sozinha
>   em 6 s sem resposta da sala; o relógio do anel que chegasse cedo (`performance.now()`
>   arredondado) deixava o grito para quando o dedo soltasse → efeito `conferir` em `toqueFirme.ts`
>   (+ teste); "gritando…" passava da borda do disco em 320 → 10 px (9 em 320); o aumento depois de
>   um grito pulado (tela apagada) mostrava atrás o grito de outra mão → o `Carimbo` guarda o último
>   grito também quando pula. Conferido em 5 abas (Edge headless, Worker local, compilado): escada
>   até o DOZE! (carimbo nas 5 em ≤ 6 ms), correr em cada degrau (+1, +3, +6, +9), corrida dos
>   parceiros ("A mesa mudou."), toque de 80 ms e roçar sem grito, Enter, dica da 1ª vez, "voltar" e
>   Esc com o painel, recarregar no meio do pedido (o painel volta; o carimbo só até 3 s), mão 2 sem
>   "é o mão", 320 × 600 com nomes de 20 letras e madeira, nada encostando na faixa, movimento
>   reduzido (só opacidade, sem pó nem tremor), nenhum pó ou animação sobrando, CPU 4x sem tarefa
>   longa, console limpo; 1.092 testes, cobertura 100%, `build` verde; gzip 35,5 KB JS + 12,5 KB CSS.
>   Capturas `etapa-7-verif-*.png`. Com o dono: nada novo (deploy e toque firme em celulares).
> - **Etapa 8 (F):** `telas/FimDaPartida.tsx` (lousa grande descendo, vencedora sublinhada, "Caio e
>   Edu venceram!", "12 a 9", "9 mãos · 5 trucos aceitos", confete de 26 papéis na cor da dupla no
>   ponto comum, um toque pula, reduzido só texto; Revanche/Mudar a mesa, "Ana decide a revanche.",
>   Dar meu lugar com confirmação, fila); `consultas` (+ `painelDaOnze`, `maoDoParceiro`,
>   `onzeNaLousa`, `ehMaoDeFerro`, `resumoDaPartida`, `botaoDaRevanche`, `itensDoMenu`; "Primeiro,
>   jogar ou correr."); `anuncios` (faixa MÃO DE ONZE "Ana e Bia decidem"/"Vocês decidem" e MÃO DE
>   FERRO com a luz caindo, "Bia escolheu jogar."/"Ana e Bia jogam · vale 3", CORRERAM, carimbo médio
>   do fim da mão "Ana e Bia levaram! +3"/"Ninguém marca."/"Melou tudo! Dando de novo.", "Edu entrou
>   no lugar de Duda"; carimbos pequenos em fila); `Partida` (JOGAR · CORRER de toque firme, "Ver as
>   de Bia ⇄" que troca a mão do leque também com o outro dedo, rótulo "Suas cartas"/"Cartas de Bia",
>   mão do parceiro com as manilhas paradas e sem PA, "Ninguém vê. Escolha uma.", círculo de giz no
>   11); `MenuDaMesa` ("Quem assiste vê as mãos" e "Encerrar partida" com confirmação, só o
>   anfitrião); aviso "Ana encerrou a partida."; `CORRERAM` nas letras; 28 testes novos (1.120).
>   Decisões: sem artigo antes do nome ("Ver as de Bia", "Cartas de Bia"); "3 trucos aceitos" (o
>   plural); o CORREU/CORRERAM dispensa o carimbo do fim (um evento, uma resposta); o círculo nos
>   dois 11 na de ferro; o chip "Mão de onze / vale 3" em duas linhas (numa só a lousa sumia em
>   360) e "vale 3" também depois de correr; o botão de trocar à direita, embaixo do adversário;
>   Sair da sala segue para a 12. Verificado em 5 abas (Edge headless, Worker local, compilado):
>   4 partidas a 12 pelo gesto e pelos gritos, passando por 11 × 8 (jogar e correr), 3 CORRERAM até
>   11 × 11, 3 mãos de ferro (110 mensagens da rede sem carta de ninguém, nem de quem assiste, com
>   recarga no meio), revanche com troca pela fila duas vezes, Mudar a mesa, Encerrar (Esc volta),
>   espectador sem `maos` ao desligar; 320 × 600 e 360 × 780, feltro e madeira, reduzido, console
>   limpo; cobertura 100%, `build` verde; gzip do Truco 39,5 KB JS + 13,4 KB CSS. Capturas
>   `etapa-8-*.png`. Com o dono: deploy e, em celulares, trocar a mão com dois dedos de verdade (no
>   computador o 2º dedo foi simulado) e a onze/ferro com 4 pessoas.
> - **Etapa 8, verificação adversarial (21/12/2026):** 7 defeitos corrigidos. O número da lousa
>   encolhia e passava por cima dos riscos com 10, 11 e 12 (o 11 do círculo de giz, o 12 do fim) →
>   `flex: none`; com nomes longos, "Caio Henrique Barros e Duda Fernandes Lima estão decidindo…"
>   perdia o "estão decidindo…" nas reticências → nomes curtos (também no "Esperando" de dois nomes);
>   quem recarregava a tela do fim (ou chegava) depois de alguém dar o lugar lia "Ana e ? venceram!"
>   e "Ana·?" na lousa → o evento `fimDaPartida` guarda `jogaram` (`quemJogou`, `nomesDasDuplas`,
>   `nomesCurtosDasDuplas` em `consultas`, + teste; sala gravada sem ele cai em quem está sentado);
>   quem dava o lugar e voltava pela fila ganhava "Duda entrou no lugar de Duda" → "Duda sentou" (+
>   teste); "Ver as de Bia⇄" sem espaço e, com nome curto de 8 letras, o ⇄ vazava da borda → `gap` e
>   quebra em 2 linhas dentro do botão; o foco se perdia no "Dar meu lugar" (vai ao Cancelar, volta
>   ao link e, depois de dar, ao "Ficar de próximo"); o título do fim com nomes longos deixava a forma
>   sozinha à esquerda → centrado, a forma antes do 1º nome. Conferido em 5 abas (Edge headless,
>   Worker local, compilado), 6 partidas a 12 (nomes de 4 e de 20 letras): corrida JOGAR × CORRER (a
>   1ª vale; a outra lê "A mesa mudou."), CORRERAM com o chip "vale 3", 3 mãos de ferro (110
>   mensagens sem carta alheia, com recarga), "voltar"/Esc no painel da onze, no Encerrar e no Dar meu
>   lugar, "Ana encerrou a partida.", Revanche parada por quem saiu ("Esperando Caio…"; 15 s depois,
>   "…ou use Mudar a mesa."), revanche pela fila, Mudar a mesa, espectador sem `maos` ao desligar, 320
>   × 600 e 360 × 780, madeira, reduzido (sem confete), confete de 26 papéis só `transform`/`opacity`,
>   CPU 4× sem tarefa longa na onze, no fim e no Começar (uma de ~80 ms logo depois de recarregar a
>   página, código frio); console limpo. 1.122 testes, cobertura 100%, `build` verde; gzip do Truco
>   39,7 KB JS + 13,5 KB CSS. Capturas `etapa-8-verif-*.png`. Ficam: "Melou tudo! Dando de novo." e a
>   manilha parada na mão do parceiro só nos testes (não saíram no sorteio); o Levantar da mesa de
>   arrumar ainda perde o foco (etapa 12). Com o dono: nada novo (deploy e celulares, como acima).
> - **Etapa 9 (F):** `src/core/telaAcesa.ts` (cópia da do Sudoku; ligada só na partida, pedida de
>   novo ao voltar e a cada toque); `componentes/SemConexao` ("Sem conexão. Tentando voltar…" do
>   `status`; na partida a mão trava e `botoesPossiveis(…, status)` desliga tudo); `jogo.tsx` ouve
>   o efêmero `voltou` e avisa "Bia agora arruma a mesa." / "Bia pode encerrar a partida." e
>   "Ana desligou a visão das mãos para quem assiste."; `anuncios` (+ volta, "Edu está assistindo"
>   uma vez por pessoa, faixa da pausa, pedido de lugar, troca de anfitrião; 100%); `Partida`
>   (faixa a giz "Esperando Duda… O jogo continua quando voltar." com as linhas do código e do
>   anfitrião; quem assiste segura para ver as 4 mãos em 48 px com as manilhas paradas e as
>   cobertas marcadas; "Sentar no lugar de Duda" com confirmação e "Edu, a vez é sua"; "Edu está
>   no seu lugar." · Pedir o lugar de volta; balão Devolver / Continuar jogando, o "voltar" é o
>   Continuar); "Pedir o lugar" provisório no menu da plaquinha. Regras: `deixaram` na partida é
>   quem perdeu o lugar ao cair, até voltar (sai na visão como `sentavaAntes`), e o `sentou` ganha
>   `volta` ("Olha quem voltou: Duda!" ao devolver). Decisões: carimbo de volta pela chave só de
>   quem está sentado e passou dos 15 s, pelo nome sempre de quem senta ou perdeu o lugar, nunca
>   de quem só assiste, e só na partida; `nomeCurtoDe` põe a inicial da 2ª palavra quando dois nomes
>   curtos batem ("Duda B", não "Duda"); "Dar o lugar" para quem não perdeu o lugar; confirmação
>   sem "dela" ("Você fica com as cartas de Duda"); balão acima da barra (não cobre a vira); faixa
>   à direita da vira. Verificado em 7 a 8 abas (Edge headless, Worker local, compilado; o Offline
>   do DevTools não corta WebSocket aberto, então a queda foi simulada na página, derrubando ou
>   calando a conexão): (a) "Sem conexão" em 0,2 s, pausa em 15,0 s (calada: 58,5 s), dois sentando
>   juntos ("Edu já sentou."), cartas iguais, volta pelo nome numa aba nova com o carimbo em todas,
>   "Alguém entrou como Duda…", "Duda B" pede, Continuar jogando, a Duda pede e recebe; (b) recarga
>   em menos de 15 s sem nada; (c) lobby e fim (15 s, fila apagada, destaque no próximo); (d)
>   anfitriã cai e volta; (e) Worker parado e de volta; 320 × 600 e 360 × 780, feltro e madeira,
>   reduzido, console limpo. Rede: 1.598 mensagens em 2 partidas (onze, ferro, 160 cobertas, visão
>   desligada, troca de lugar), nenhuma carta alheia para quem senta; `TRUCO_LONGO` sem vazamento.
>   1.159 testes, cobertura 100%, `build` verde; gzip do Truco 43,3 KB JS + 14,3 KB CSS. Capturas
>   `etapa-9-*.png`. Fica: em 320 × 600 a faixa da pausa cobre os marcadores das vazas. Com o
>   dono: tolerância de 15 s em celulares (bloquear 10 s e 20 s), uma queda de verdade e o deploy.
> - **Etapa 9, verificação adversarial (21/12/2026):** 7 defeitos corrigidos. Com o menu aberto, o
>   pedido de lugar que chegava ficava no topo do "voltar", que respondia Continuar jogando em vez de
>   fechar o menu → `useFechaNoVoltar(…, porBaixo)`; o balão do pedido cobria 2/3 da mão (o polegar
>   caía no "Dar o lugar") → fora dos dois botões o dedo passa para a mão (e o texto ganhou
>   `role="status"`); o aviso "Caio pode encerrar a partida." repetia a linha da faixa e cobria (e
>   travava ao toque) o "Sentar no lugar de Ana" bem quando ele aparecia → sem aviso com a mesa
>   parada (`avisoDeAnfitriao`, + teste) e `.tc-aviso` sem pegar toque; quem assiste segurando o
>   botão da fila (a largura toda em 320) não via as mãos e, ao soltar, saía da fila → segurar 0,3 s
>   num botão da área também mostra as mãos e o clique não vale (o toque curto continua clique); as
>   chamas do zap parado na mão em miniatura cobriam a forma e o nome da plaquinha → a fileira desce
>   14 px com o zap; o rótulo da coberta na mesa dava a face ao leitor de tela de quem assiste sem
>   segurar; o Sentar da confirmação não apagava sem conexão. Conferido em 6 a 8 abas (Edge headless,
>   Worker local, compilado; 360 × 780 e 320 × 600 com nomes de 19–20 letras; feltro e madeira):
>   queda fechada ("Sem conexão" 0,2 s, pausa 15,1 s) e calada (23,8 s e 49 s), dois sentando juntos,
>   volta pelo nome numa aba nova, "Alguém entrou como Duda…", "Duda B", "voltar" = Continuar,
>   Devolver, recarga sem nada em 20 s, anfitriã caindo e voltando, lobby, Worker parado e de volta,
>   "Gil está assistindo" uma vez, visão desligada, coberta, TRUCO!/ACEITO e mãos pelo gesto; teclado
>   e Esc no Sentar (foco vai e volta); CPU 4× sem tarefa longa; 477 mensagens de estado sem carta
>   alheia; console limpo. 1.159 testes, cobertura 100%, `build` verde; gzip 43,6 KB JS + 14,4 KB
>   CSS. Capturas `etapa-9-verif-*.png`. Ficam: a fila marca "(fora)" e passa o destaque assim que a
>   pessoa fica ○ (não depois dos 15 s, regra da etapa 3); quem volta numa aba nova não vê o próprio
>   "Olha quem voltou". Com o dono: nada novo.
> - **Etapa 10 (G):** `arremessos.ts` (puro; só contrato e tipos, também no servidor: catálogo,
>   `lerEfemero` com alvo sentado e nunca quem assiste nem si mesmo, `LIMITE_DA_ZOEIRA` 1 s / rajada 4
>   / 60 por minuto, recusa em silêncio via `avisoQueImporta`, ritmo 3 s / 2 s, fila que espera o
>   carimbo e a abertura da onze/ferro com 3 objetos no ar e o 4º descartado depois de 2 s, voo em
>   Bézier, acertos a até 24 px da plaquinha, roda); `arremessos/desenhos.ts` (5 objetos, 6 carinhas e
>   8 peças em SVG, até 3 cores além da tinta, sem cor de dupla, mostarda nem laranja; gema `#FFE9A8`);
>   `CamadaDeArremessos` (z 2, por baixo de cartas, botões e carimbos), `RodaDeArremessos` (roda com
>   "Pedir o lugar" para quem assiste, fileira de carinhas, 😀, anel de espera só com `transform`),
>   `efeitos.soltarNaCamada`; sai o "Pedir o lugar" provisório. 57 testes (1.216), cobertura 100%.
>   Decisões: limite do servidor folgado (o padrão 1,5 s / 20 por minuto cortaria o ritmo do celular);
>   só na partida; seguram só os carimbos grandes e a onze/ferro, as carinhas também, nada espera mais
>   de 5 s; carinha de quem assiste sobe do selo; roda e fileira fecham ao lançar; arco gira até caber
>   (em 320 os objetos se encostam); sem som nem vibração até a 11. Verificado em 5 abas (compilado,
>   e uma 6ª no Vite): 30 arremessos de 3 pessoas com cartas jogadas no meio (nenhum cortado, ≤ 3
>   objetos e 18 peças no ar, sem tarefa longa, também com CPU 4×), 10 seguidos pelo canal (passam 4,
>   6 cortados em silêncio, `versao` igual), sonda `elementsFromPoint` (só as plaquinhas embaixo da
>   camada), tomate do TRUCO! saindo depois do carimbo, "Pedir o lugar" chegando, 320 × 600 e 360 ×
>   780, feltro e madeira, reduzido, console limpo. Gzip 51,8 KB JS + 14,9 KB CSS. Capturas
>   `etapa-10-*.png`. Com o dono: deploy
>   e a rajada em celulares (toque na roda, 60 quadros num Android simples).
> - **Etapa 10, verificação adversarial (21/12/2026):** 4 defeitos corrigidos. A roda (ou a fileira)
>   aberta quando o painel do TRUCO!/SEIS! (ou a decisão da onze) chegava cobria o ACEITO/CORRO/JOGAR
>   com o fundo dela, e o 1º toque só fechava a roda → `Partida` fecha a roda quando o painel chega; a
>   faixa do pedido descia as plaquinhas 32 px e a roda aberta ficava no lugar antigo (o tomate em cima
>   da faixa) → `RodaDeArremessos` mede de novo a cada desenho, só troca se mudou; quem assiste
>   segurando via as cartas de face do lugar de baixo (ao lado da plaquinha da barra) por baixo da
>   camada, com o tomate voando por cima delas → `.tc-plaquinha--com-maos` sobe a plaquinha da barra
>   (a sonda fica vazia); as plaquinhas da partida eram lidas como botão de alternar (`aria-pressed`)
>   → `aria-expanded` (a minha, com a fileira aberta). Conferido em 6 abas (Edge headless, Worker
>   local, compilado) e uma 7ª no Vite (StrictMode): 30 arremessos de 3 pessoas (≤ 3 objetos, máx. 15
>   peças, nada sobrando) e mais 18 + 8 carinhas com CPU 4× (sem tarefa longa), 10 pelo canal (4
>   passam, 6 cortados sem aviso, nenhum estado novo, `seq` igual), payload adulterado (campos a mais
>   somem; copo, em si mesmo e alvo de fora, recusados em silêncio), tomate do NOVE! saindo ~100 ms
>   depois do carimbo nas 6 abas, Pedir o lugar pela roda (chega, apaga 30 s depois de Continuar
>   jogando), recarga sem zoeira velha, mão inteira com SEIS!/NOVE! e a próxima dada, Esc/"voltar"
>   (fileira fecha; depois, menu), 320 × 600 e 360 × 780, madeira, reduzido (só opacidade, anel parado),
>   console limpo. 1.216 testes, cobertura 100%, `build` verde; gzip 52,0 KB JS + 14,9 KB CSS.
>   Capturas `etapa-10-verif-*.png`. Fica: a minha carinha sobe da barra por trás da minha mão (só o
>   começo aparece, para não cobrir carta). Com o dono: nada novo.
> - **Etapa 11 (G):** `src/core/som/` (`motor.ts`, o do Sudoku com sessão, volume, teto e vozes como
>   receita, e a vibração só com ativação do usuário; `blocos.ts`); `som.ts` (as vozes da 5.6, mais
>   "tic", "tuc", o "toc" da vez e o de cadeira; `playback`, mestre 0,8, teto 48; "Sem arremessos"
>   cala os 7 sons da zoeira); `roteiro.ts` (puro: um evento, uma resposta, ponto comum, cortes de
>   600 ms e 3 s, quem vibra; 20 testes) e `preferencias.ts` (Mesa, Som, Manilhas, mão sem segurar;
>   6 testes), os dois no `include` (100%); `telas/Config.tsx` (folha sem rolar, 3 itens, prévias da
>   mesa e do zap parado), Config no menu [17] (também no lobby); `EfeitosDaMesa` (dar as cartas, vaza
>   aos 450 ms com destaque, recolher, costas de quem correu virando, "Sua vez" com toc e vibração,
>   "Esperando…", sininho da volta); voo da carta (`Mesa.tsx`: do dedo ou da plaquinha, ±6° pelo
>   `seq`, tapa, onda do zap, trombada, comum dos outros a 60%), giz na lousa (`stroke-dashoffset`),
>   mini-mesa crescendo, pulinho e "toc" no lobby, selo e nome da plaquinha; ícone de som na roda;
>   estilo da Config na mão, no PA, na mesa, no parceiro e em quem assiste; madeira na raiz; vibração
>   do PA pelo Som; Carta rara pedida ao abrir e ao escolher. Consertos: o chip "Manilha" saiu da
>   caixa da vira (não cobre mais os marcadores) e o "Solte para jogar" desce para cima do leque
>   quando a carta levada o cobre. Decisões: **visão com os últimos 6 eventos** (com o relógio de
>   13 dígitos, 8 davam 2.093 B) e só o `jogou` da última jogada; o `fimDaPartida` sempre no fim; o
>   4º item da Config salvo e fora da folha até a 12; a carta pousa no ponto comum ou 260 ms depois de
>   chegar (a minha, do dedo, sem esperar a rede); jogar na onze toca o ACEITO, correr vira as cartas;
>   o recolher começa 450 ms antes de a vaza sair (a última fica até a mão nova); o ícone de som no fim
>   do arco quando os 6 cabem, senão além dele. Verificado em 5 abas isoladas (Edge headless, Worker
>   local, compilado; cada aba um "celular"): TRUCO! com som e carimbo em ≤ 11 ms em todas, vibração só
>   na dupla desafiada e nunca com Som desligado (também o PA e o fim), "Sem arremessos" pela roda e
>   pela Config, mesa e Carta rara só no celular que escolheu, partida a 12 com palmas e batucada, onze
>   com o coração, reduzido (só opacidade), 320 × 600 e 360 × 780, deuteranopia e protanopia nas duas
>   mesas, CPU 4× sem tarefa longa, console limpo. Rede: maior visão 1.808 B (quem assiste), mensagem
>   inteira 2.132 B com a sala; no teste, 1.964 B em 20.000 partidas (modo longo, sem vazamento). 1.243 testes, cobertura 100%,
>   `build` verde; gzip do Truco 62,5 KB JS + 15,4 KB CSS (Carta rara à parte 6,9 + 2,1). Capturas em
>   `etapa-11-*.png`. Ficam: a mão de ferro (gongo) só nos testes. Com o dono: os sons de ouvido em 4
>   celulares, a vibração e o PA num Android, as mesas ao sol, 60 quadros num Android simples, deploy.
> - **Etapa 11, verificação adversarial (21/12/2026):** 3 defeitos e 1 ajuste. Dar as cartas pulava:
>   as costas da mão nova apareciam nos lugares, saltavam todas para o meio da mesa (a opacidade
>   somada, `composite: 'add'`, não escondia nada) e voltavam → `darCartas` separa a opacidade do
>   movimento e o dar começa quando o estado chega, com a espera dentro (escondidas até a vez delas;
>   na 1ª visão, depois do commit, porque a `ref` do tampo ainda não existe); a 1ª mão da revanche
>   (e do Começar depois de Mudar a mesa) saía sem embaralhar, dar nem vira, porque o
>   `fimDaPartida` da partida anterior ainda estava na visão e "engolia" o roteiro → só conta o fim
>   depois do último `deu` (`roteiro.ts`, + teste); a batida da carta dos outros nunca caía no ponto
>   comum (com `ATRASO_COMUM` 250 < voo 260, "o que vier depois" era sempre chegada + 260: o tapa e o
>   zap, S2, soavam com a rede de cada um) → o voo encurta até 160 ms para pousar em `em + 250`
>   (`vooDaCarta` devolve `duracaoMs`, + teste); ajuste: o "toc" e a vibração da vez na mão nova
>   esperam a vira (antes tocavam por cima do embaralhar, com as costas ainda chegando). Conferido
>   em 5 abas isoladas (Edge headless, Worker local, compilado) com rede simulada de 0, 40, 60, 80 e
>   120 ms por aba: batida em ≤ 7 ms entre as abas até 90 ms de rede (a de 120 ms, 35 ms depois; quem
>   joga, antes pela própria ida), escada até o DOZE (som e carimbo em ≤ 9 ms, vibração só na dupla
>   desafiada, nunca em quem assiste), partida a 12 (palmas uma vez, `[20, 60, 40]` em todos, `15` na
>   dupla que ganhou), revanche e Começar depois de Encerrar dando as cartas, Config pelo ⋮ do lobby e
>   pelo menu da partida (textos, `radio`, foco, "voltar" e Esc fecham a Config e depois o menu, sem
>   rolar em 320 × 600), madeira só no celular que escolheu, reduzido só com opacidade, CPU 4× sem
>   tarefa longa, deuteranopia e protanopia na madeira em 320, 26 mensagens sem carta alheia (quem
>   assiste com as 4 mãos), console limpo. 1.244 testes, cobertura 100%, `build` verde; gzip do
>   Truco 62,7 KB JS + 15,4 KB CSS. Capturas `etapa-11-verif-*.png`. Ficam: quem assiste recebe a
>   mensagem inteira com ~2,1 KB (a visão, 1,8 KB; o resto é a lista da sala); quem joga a carta ouve
>   a própria batida antes dos outros pela ida da rede (dezenas de ms); a Config ocupa 471 de 600 px
>   em 320 × 600 com 3 itens (sobram 129 px para o 4º, na 12). Com o dono: nada novo.
> - **Etapa 12 (H):** `telas/ComoJogar.tsx` (4 cartões, desenho que anima uma vez só com
>   `transform`/`opacity` e fica parado no reduzido, Pular/Próximo/Entendi, a linha do leitor de tela;
>   abre sozinho uma vez no 1º lobby do aparelho, `primeiraVez.comoJogarSozinho`, e o "voltar"/Esc é o
>   Pular); menu com Como jogar e Sair da sala ([19], `comoSairDaSala`: "Sair da sala?" levanta antes,
>   "Sair da mesa? O jogo para…" não levanta, quem assiste sai sem perguntar e sai da fila); Config
>   com o 4º item (cabe sem rolar em 320 × 600); `maoSemSegurar.ts` (máquina pura, 100%) e
>   `componentes/MaoSemSegurar` (cartas de face como botões: tocar levanta, tocar de novo, Jogar ou
>   deslizar joga, Coberta na 2ª e 3ª, Esc/"voltar" baixam); gritos, respostas e onze com um toque e
>   a confirmação "Gritar TRUCO?" · TRUCO!/Cancelar (fecha se a mesa muda); quem assiste vê as mãos sem
>   segurar; "Rei de paus, manilha, zap" e "1 pessoa assistindo: Edu" no leitor de tela; `carregar`
>   sempre. Consertos: o foco caía no começo da página (grito e resposta pelo teclado, sentar e
>   levantar no lobby) → `useFocoQueNaoSePerde`; jogar com "gritando…" virava "A mesa mudou." → a
>   carta espera ("Esperando a resposta do truco."); o reenvio de 6 s com aceite tardio virava "A mesa
>   mudou." → `criarMemoriaDoReenvio` cala essa recusa (a corrida dos parceiros segue avisando); o dedo
>   que soltava depois de o painel da resposta sair abria a fileira de carinhas ou a roda (clique
>   fantasma) → `engolirCliqueFantasma`. Decisões: na mão à vista, manilhas paradas (sem PA), cartas no
>   pé da área e a linha da vez em pílula escura por cima da carta levantada; fora da vez dá para
>   levantar e o Jogar (apagado) diz por quê; a confirmação foca o Cancelar e a tecla segurada não
>   confirma; com a opção ligada, o 3º e o 4º cartões do Como jogar contam o jeito dela; o Como jogar
>   que abriu sozinho fecha quando a partida começa; em 320 o rótulo "Acessibilidade" fica só para o
>   leitor de tela. Verificado em 5 abas (Edge headless, Worker local, compilado, sem `?bancada`):
>   catálogo sem "Em breve", Como jogar sozinho uma vez (e pelo menu; Pular, "voltar", Esc, Entendi),
>   3 partidas a 12 (uma, a revanche com troca pela fila), queda (pausa em 15,1 s), Edu sentando no lugar
>   e Duda voltando e pedindo o lugar, onze (JOGAR e 3 CORRER), ferro (32 estados sem mão alheia),
>   tomates de 3 pessoas, Config (madeira só num celular), Sair no lobby, na partida e de quem assiste;
>   uma mão inteira só pelo teclado com a opção ligada (Tab e Enter), toque, deslizar, clique do leitor
>   de tela, Coberta, árvore de acessibilidade pelo DevTools; nomes de 20 letras em 320 × 600 em todas
>   as telas (nenhum texto de botão passa de 2 linhas), feltro e madeira, reduzido; Papelito, Mural e
>   Sudoku abrindo e jogando como antes; console limpo. 1.272 testes, cobertura 100%, `build` verde;
>   gzip do Truco 67,0 KB JS + 16,6 KB CSS. Capturas no rascunho da sessão. Fica: um espectador que
>   entra na fila durante os 0,15 s do toque firme reinicia o botão (o `seq` muda). Com o dono: o
>   teste de mesa da seção 7 (5 celulares, queda de verdade, TalkBack com a opção ligada, tela
>   bloqueada 10 e 20 s), o deploy (com uma sala de Papelito e uma de Mural abertas) e o "sim" do
>   "Em breve".
> - **Etapa 12, verificação adversarial (21/12/2026):** 4 defeitos corrigidos. Com a opção ligada, o
>   Enter segurado numa carta levantava, jogava e levantava a próxima (a repetição da tecla virava
>   cliques) → `MaoSemSegurar` ignora a tecla repetida, como a confirmação do grito; o TRUCO! com
>   confirmação era lido "Toque firme para gritar" → `rotuloDoGrito` ("Toque para gritar (pede
>   confirmação)", + teste); quem assiste via a 3ª carta do lugar de baixo cortada pela borda do
>   tampo (14 px em 320, 8 em 360 com nomes de 8 letras; com a opção, o tempo todo) → cartas mais
>   encostadas na barra; cancelar a confirmação do Sair/Encerrar no menu devolvia o foco ao 1º item →
>   volta ao item que a abriu. Conferido em 6 abas isoladas (Edge headless, Worker local, compilado;
>   nomes de 20 letras em 320 × 600 e 360 × 780, feltro e madeira): catálogo sem "Em breve", Como
>   jogar sozinho uma vez (toque, Esc, "voltar", Enter) e com os cartões da opção, Config sem rolar
>   em 320, mão inteira só pelo teclado (foco na carta seguinte e no ⋮), "Ainda não é sua vez." e
>   "Esperando a resposta do truco." (rede lenta), confirmação (foco no Cancelar, Esc, "voltar",
>   Enter repetido), deslizar e Coberta pelo toque com CPU 4× (sem tarefa longa), onze com "Ver as de
>   Duda" e CORRER confirmado, 10 onzes corridas até a de ferro (só "viradas"), revanche pela fila,
>   Sair no fim (levanta), na partida (pausa em 15,2 s, Caio senta, Duda volta e pede) e de quem
>   assiste (sai da fila), "voltar" no lobby, 80 mensagens sem carta alheia (conferidas com as mãos
>   de quem assiste), mão sem redesenhar nas jogadas dos outros, só `transform`/`opacity` (e o giz da
>   etapa 11), reduzido parado; Papelito (4 abas), Mural (2) e Sudoku iguais; console limpo. 1.273
>   testes, cobertura 100%, `build` verde; gzip do Truco 67,1 KB JS + 16,7 KB CSS. Capturas
>   `etapa-12-verif-*.png`. Não se confirmou o "fica de fora" do construtor: entrar na fila não muda o
>   `seq` (nem fecha a confirmação). Com o dono: nada novo (a seção 7, o deploy e o "sim").
> - **Revisão final, desempenho e robustez (21/12/2026, só apontado, nada corrigido):** 2 médios e 5
>   pequenos. Médios: na mão de ferro a carta de quem joga entra duas vezes na própria mesa (a
>   otimista "virada" e a confirmada têm chaves diferentes em `Mesa.tsx`; o 2º voo sai da plaquinha
>   de baixo); conexão calada: a jogada otimista volta em 6 s só com o "tuc" e o "Sem conexão" leva
>   28,6 s (até ~35 s, o ping de 25 s). Pequenos: tarefas longas de 52 a 79 ms com CPU 4× nas trocas
>   grandes de tela (Começar, Revanche, fim); 67,1 KB JS (96% da meta) + 16,7 KB CSS; a `Mao` memo
>   redesenha a cada mensagem (contexto) e a árvore inteira a cada pong que muda o relógio; o anel do
>   `BotaoFirme` anima `stroke-dashoffset`; visão de 2.035 B com 16 na sala (o teste vai até 7).
>   Sem vazamento (4 saídas e voltas, 7 mãos: timers, ouvintes, animações, nós e áudio estáveis);
>   servidor 0,36 ms por ação (p99, 16 na sala). Com o dono: nada novo.
> - **Revisão final, lente vazamento e regras (21/12/2026, sem correção):** motor, `regras.ts`,
>   `visao.ts`, sala e Worker relidos contra o design. A visão de cada instante não vaza (onze,
>   ferro, cobertas, queda, sentar, ceder, revanche, visão desligada), a sala recusa o inválido e o
>   `seq` resolve as corridas; regras do Paulista conferidas (escada, melou, onze, ferro). 1 defeito,
>   provado em `revisaoVazamento.test.ts` (3 `it.fails`): quem teve um lugar na mão (deu o lugar ou o
>   perdeu ao cair) pode sentar, pedir e receber outro lugar na mesma mão, inclusive na outra dupla,
>   levando as cartas que viu (na onze, as 6), mesmo com a visão de quem assiste desligada. Texto: as
>   Regras desta mesa dizem "não tem guardar o seis", mas a dupla que aceitou pode pedir SEIS depois,
>   na vez dela (design [8]). Com o dono: o texto do "guardar o seis" e se quem perdeu o lugar pode
>   ver as 4 mãos (opção ligada) e pedi-lo de volta na mesma mão (risco aceito em 10b).
> - **Revisão final, lente consistência e outros jogos (21/12/2026, sem correção de código):**
>   `checar`, 1.273 testes, cobertura 100%, `TRUCO_LONGO` e `build` verdes; testes antigos
>   rastreados intactos; Truco somando 8,9 s; o precache leva o Truco e a Carta rara. Worker local
>   próprio, compilado: catálogo sem "Em breve"; Mural (2 abas, efêmero recusado, nada novo na
>   rede), Papelito (4 abas: preparação, turno, pausa, saída e volta pelo nome, prazo pelo alarme),
>   Sudoku, Truco pelo código e os protótipos abrindo. Design atualizado nas decisões já tomadas
>   (CORRO/CORREU com fundo creme apagado e `nomeCurto` de 8 contando as reticências, do dono;
>   "Espere a pessoa voltar", "Ver as de Bia", "trucos aceitos", sentar sem "dela", 7.7.4, visão
>   com 6 eventos, cabeçalho). Ficam, sem decisão: descrição do catálogo fora do design [1], número
>   da lousa 25 px (design 6: 32), Carta rara no precache de todos (design: "baixada só por quem
>   escolhe"), meta de ~70 KB só com o JS (67,1 + 16,7 de CSS), PLANO.md com "Em breve" que não
>   existe mais, 23 MB de capturas PNG sem rastrear e o aviso `?bancada` sem uso. Dono: nada novo.
> - **Revisão final, lente interface e acessibilidade (21/12/2026, sem correção):** 5 abas isoladas
>   (Edge headless, Worker local próprio, compilado; 320 × 600 e 360 × 780, nomes de 20 letras,
>   feltro e madeira, reduzido, teclado, árvore de acessibilidade, regiões vivas gravadas), do lobby à
>   revanche pela fila, onze, ferro, queda e volta. Textos do design, Config, Regras, Como jogar,
>   confirmações, foco de volta e "voltar" certos. 14 achados: 3 médios (as folhas `aria-modal` não
>   prendem o foco nem deixam o fundo inerte; o menu cobre a mesa, até 75% da tela no anfitrião em
>   320, contra [17]; as mãos à vista de quem assiste cobrem a carta jogada pelo lugar de cima, em
>   320 e 360) e 11 pequenos (linha da vez viva sem `aria-atomic`, carta aberta na mesa sem o nome de
>   quem jogou, mãos de quem assiste mudas dentro do botão da plaquinha, foco invisível no Voltar das
>   Regras, fontes em px contra o "rem" do design 6, fim sem o link Sair da sala [13], lousa cortando
>   nomes em 360, lousa com 42 px em 320, leque cobrindo "Manilha" e marcadores em 360, faixa da
>   pausa sobre os marcadores também em 360, "Reconectando…" e "Sem conexão…" lidos juntos). Dono:
>   nada novo (a seção 7 continua: TalkBack de verdade e os celulares).
> - **Revisão final (21/12/2026, correções dos 4 relatórios):** todos os achados conferidos; nenhum
>   falso. Corrigidos: quem teve um lugar na mão não senta nem pede outro na mesma mão com a visão de
>   quem assiste desligada (`sentaramNaMao`, "Espere a próxima mão para sentar em outro lugar.";
>   voltar ao próprio lugar vale; com a opção ligada, nada muda: 10b) e `revisaoVazamento.test.ts`
>   com `it` (6 testes); "guardar o seis" sai das Regras e do design [3]; folhas modais com o fundo
>   `inert` e o Tab dando a volta (`useFocoDeVolta(folha)`); menu na partida da altura da mão e da
>   barra, rolando por dentro ([17]); a mão à vista de cima vai sobre a plaquinha e as cartas da mesa
>   ficam por cima das mãos à vista; linha da vez `aria-atomic`; carta aberta e plaquinhas de quem
>   assiste com nome e cartas no rótulo; anel de foco nas Regras; link Sair da sala no fim ([13]);
>   lousa de 44 px em 320; o "Sem conexão" do Truco sem `role`; mão de ferro com a carta voando uma
>   vez (chave por mão, vaza e lugar); conexão calada notada em 6,7 s (antes 28,6), com
>   `Sala.conferirConexao()` depois de 3 s sem resposta; a mão e as telas sem redesenhar a cada
>   mensagem ou pong (`ContextoDoVoltar`, `memo`, ajuste do relógio só de 5 ms em 5 ms); anel do
>   TRUCO! só com `transform`; teste com 16 na sala (dava 2.055 B: a visão perdeu o `dupla` dos
>   lugares, 2.015 B); descrição do catálogo do design [1]; `?bancada` fora do aviso do shell;
>   PLANO.md sem "Em breve"; `prototipos/truco/capturas/` no `.gitignore`. Decisões: número da lousa
>   fica 25 px (32 não cabe no orçamento de 56 px; design 6 atualizado); a meta de ~70 KB é do JS;
>   a Carta rara é "carregada" (o precache a guarda para todos). Ficam: fontes em px (rem exige
>   refazer as alturas), nomes cortados na lousa em 360, leque cobrindo o chip "Manilha" e os
>   marcadores em 360, faixa da pausa sobre os marcadores, tarefas longas de 52–79 ms nas trocas de
>   tela (medir num Android). Verificado em 5 abas (Edge headless, Worker local, compilado): menu,
>   Regras, Config e Como jogar empilhados, confirmação do grito, 4 mãos à vista em 320 e 360, ferro,
>   fim, conexão calada, a regra do lugar na sala de verdade, catálogo e Mural; console limpo. 1.283
>   testes, cobertura 100%, `build` verde; gzip do Truco 68,2 KB JS + 16,8 KB CSS. Com o dono: nada
>   novo (a seção 7, o deploy, o "sim" do "Em breve" e o commit).

## 1. O que entra

Truco Paulista, **4 celulares na mesma roda, 2 duplas, só online** (sala do LaGames):

- Baralho de 40, vira e manilhas, força, vazas com o **"melou"** (empates da UFFS), carta coberta
  só na 2ª e 3ª vazas, escada 1-3-6-9-12 sem pedido inútil, mão de onze (a dupla vê a própria mão
  e troca para ver a do parceiro), mão de ferro às cegas de verdade, partida a 12 e **revanche**.
- Lobby "Arrumando a mesa": lugares, duplas (mover, sortear), anfitrião, fila "de próximo",
  "Regras desta mesa", espectadores (até 16 na sala) que **veem as 4 mãos** (opção do anfitrião;
  nunca na mão de ferro), com o selo "👀 N assistindo" sempre à vista.
- Sem relógio de jogada: quem cai faz a mesa parar ("Esperando D"), com **tolerância de 15 s**;
  quem assiste pode **sentar no lugar**; retorno anunciado com o carimbo "Olha quem voltou: D!".
- Segurar para ver a mão, deslizar e subir para jogar; **TRUCO! num toque firme de 0,15 s**;
  carimbos dos gritos em todos os celulares; manilhas com um **"PA!" ao abrir a mão**, mudo e
  só no próprio celular, em dois estilos: **Naipe vivo** (padrão) e **Carta rara** (opção, zap
  sem fogo).
- Arremessos (tomate, ovo, flor, chinelo, beijo) e emojis, pelo canal efêmero da sala, com limite.
- Identidade Boteco (sem copo), cartas SVG próprias, mesa **feltro verde ou madeira** à escolha de
  cada um, placar a giz por cor de dupla (● azul, ◆ laranja), sons sintetizados, vibração.
- Config de **4 itens**: Mesa, Som (Ligado / Sem arremessos / Desligado), Manilhas (Naipe vivo /
  Carta rara), "Mostrar a mão sem segurar". Como jogar curto.

**Fica fora da v1:** Truco Mineiro (entra depois sobre o mesmo motor, com `Variante`), mano a mano,
melhor de 3, bot de qualquer tipo, relógio de jogada, sinais no app, conferência do baralho, chat
e falas prontas, estilo de baralho, copo, "VIROU!", notificação push. Migrar Papelito e Sudoku
para o motor de som e a tela acesa do `src/core/` é **passo separado, depois** da fase.

## 2. Decisões técnicas

As técnicas da seção 9 do design, todas pela recomendação:

| # | Decisão |
|---|---|
| 13 | A próxima mão é dada **sozinha, ~3 s depois** (o único `prazo` do Truco) |
| 14 | Som no iPhone em sessão **`playback`** sempre (sem interruptor; quem quer silêncio desliga o Som) |
| 15 | Motor de som e tela acesa **extraídos para `src/core/`** agora, só o Truco usa; Papelito e Sudoku migram depois |
| 16 | Som da carta comum **em todos os celulares, a 60%** em quem não jogou |
| 17 | O anfitrião pode **encerrar a partida** (com confirmação), voltando à mesa de arrumar com placar zerado |
| 19 | **Tolerância de saída de 15 s** (`TOLERANCIA_DE_SAIDA_MS`), a ajustar no teste de mesa |
| — | **`PROTOCOLO` continua 2** (design 7.7, mudança 5): todas as mudanças na sala são aditivas |

**Dependências novas:** nenhuma. Fontes, Vitest e cobertura já estão no projeto.

**Mudanças fora de `src/games/truco/`.** Todas aditivas e opcionais; cada uma entra na etapa em que
o Truco precisa dela:

| Mudança | Arquivos | Etapa |
|---|---|---|
| **Cobertura do motor do Truco** no `npm run cobertura` (o `include` hoje só tem o Sudoku) | `vitest.config.ts` | 1 |
| **Sorteio criptográfico** (`aleatorioSeguro`) no lugar de `Math.random` | `src/core/sala/sorteio.ts` (+ teste), `worker/sala.ts` | 2a |
| **Canal efêmero** com limite de taxa | `contrato.ts`, `motor.ts`, `worker/sala.ts`, `src/net/cliente.ts`, `src/core/jogo.ts` (+ `efemero.test.ts`, `src/net/cliente.test.ts`) | 2b |
| **Presença: `foraDesde`, tolerância e conferência** (só com `presencaImporta`) | `contrato.ts`, `motor.ts`, `worker/sala.ts` (+ `presenca.test.ts`) | 2c |
| **"Fulano voltou"** (`entrar` devolve `como`) e texto novo do `nomeEmUso` (só com `presencaImporta`) | `motor.ts`, `worker/sala.ts` (+ `voltou.test.ts`) | 2d |
| **Truco no servidor** | `worker/jogos.ts` | 3 |
| **Manifesto:** `{ min: 4, max: 4 }`, descrição nova, `icone` (Carimbo); `carregar` só com `?bancada` até a etapa 12 | `src/games/truco/manifest.ts` | 4, 5, 12 |
| **Jogo sem tela neste aparelho:** "ainda não liberado" × "Atualizar o app" (⚠️ Ajuste ao código, seção 8) | `src/shell/TelaDaSala.tsx`, `src/shell/EntrarEmSala.tsx` | 5 |
| **Motor de som** e **tela acesa** no core (cópia do Sudoku, sessão como parâmetro) | `src/core/som/`, `src/core/telaAcesa.ts` | 9 e 11 |
| **`Sala.conferirConexao()`**: ping de 3 s pedido pelo jogo (uma ação sem resposta), como o do `aoVoltar` | `src/core/jogo.ts`, `src/net/cliente.ts` (+ `cliente.test.ts`) | revisão final |
| Aviso "ainda não liberado" sem citar o `?bancada` (nenhum manifesto o usa mais) | `src/shell/TelaDaSala.tsx`, `src/shell/EntrarEmSala.tsx` | revisão final |
| Capturas das verificações fora do Git | `.gitignore` | revisão final |

## 3. Etapas

Cada etapa termina com **`npm run checar` e `npm test` verdes**. As etapas 1 a 3 não têm tela.
Da etapa 2 em diante, toda etapa roda também os testes de quem divide a sala:
`npx vitest run src/core/sala src/net src/games/papelito src/games/mural` (abreviado abaixo como
**"testes da sala"**), que têm de passar **sem nenhuma mudança neles**. Por isso os testes novos da
sala vão para **arquivos novos** (`src/core/sala/sorteio.test.ts`, `efemero.test.ts`,
`presenca.test.ts`, `voltou.test.ts`; `src/net/cliente.test.ts`) e o `motor.test.ts` de hoje fica
**intocado**. O verificador confere com `git diff --stat` nos arquivos de teste existentes (nenhuma
linha neles).

**Teste com várias abas** (como nas Fases 1 e 3): `npm run dev:worker` (API e salas no 8787) **junto
com** `npm run dev` (o Vite repassa `/api` e o WebSocket para o 8787), e as abas no endereço do Vite,
com `?bancada` enquanto o Truco estiver escondido. **Uma aba por jogador, na mesma janela:** a chave
de cada sala fica no `sessionStorage`, por aba (`src/net/identidade.ts`). O "Voltar para a sala" e o
último nome vêm do `localStorage`, comum a todas as abas (é o que interessa no teste de retorno pelo
nome). O `localhost:8787` (ou `npm run previa`), com o app compilado e o service worker de verdade,
fica só para o teste final de cada bloco.

| # | Etapa | Pronto quando |
|---|---|---|
| 1 | **Motor puro** (`motor/`) | Tabela da UFFS e escada testadas; 100% de cobertura no `motor/` |
| 2 | **Sala compartilhada**, em 4 passos (2a sorteio, 2b efêmero, 2c presença, 2d voltou) | Testes novos verdes e os testes da sala iguais a cada passo; Papelito e Mural em 4 abas como antes |
| 3 | **Regras online e visão** (`regras.ts`, `visao.ts`), Truco no servidor | "Nunca vaza" em 2.000 partidas (20.000 no modo longo); partida roteirizada do lobby à revanche |
| 4 | **Identidade, tokens, cartas SVG, logo no manifesto**, e as **manilhas** nos dois estilos | As 40 faces, os 2 versos e as manilhas conferidos na página de conferência; catálogo mostra "4 jogadores" com o Carimbo |
| 5 | **Lobby e mesa** (`?bancada`) | 4 abas entram, sentam, trocam, sorteiam e começam; a mesa mostra a mão dada, a vira e o placar |
| 6 | **A mão:** segurar para ver, escolher e jogar | Uma mão inteira jogada em 4 abas; deploy com `?bancada` e uma mão em 4 celulares |
| 7 | **Truco, respostas e carimbos** | Escada até o DOZE, correr em cada degrau, corrida de dois parceiros resolvida pelo `seq` |
| 8 | **Mão de onze e de ferro, fim de mão e de partida, revanche e fila** | Partida a 12 em 4 abas, passando pela onze e pelo ferro; revanche com troca pela fila |
| 9 | **Queda, retorno, sentar no lugar, espectador**, tela acesa, "Sem conexão" | Uma aba sem rede no meio: pausa 15 s depois; o 5º senta; D volta pelo nome e pede o lugar |
| 10 | **Arremessos e emojis** | Rajada de 3 pessoas em 5 abas sem cobrir carta; o servidor corta o excesso; `versao` igual |
| 11 | **Efeitos, sons, estilo de mesa e Config** (Mesa, Som e Manilhas; o 4º item entra na 12) | Checklist da seção 5 do design; feltro e madeira legíveis; movimento reduzido; daltonismo e visão ≤ 2 KB |
| 12 | **Como jogar, acessibilidade, acabamento, `carregar` sempre, revisão final e ponta a ponta** | Critérios da seção 5 deste plano (os do design 7.11) |

**Deploy no meio do caminho** (como o `?bancada` do Sudoku): da etapa 6 em diante dá para ir ao
ar, com o Truco escondido.

- **Endereço normal:** o Truco continua "Em breve" no catálogo.
- **Endereço com `?bancada`** (o endereço do LaGames seguido de `/?bancada`): o Truco abre. Fica no
  `location.search`, antes do `#`, então sobrevive à troca de rotas.
- **Todos os celulares da mesa** precisam abrir com `?bancada`; quem entrar pelo código sem ele vê
  "O Truco ainda não está liberado neste aparelho" (etapa 5), não "Atualize o app".
- **No iPhone, usar o Safari:** o app instalado abre sempre no endereço inicial, sem o `?bancada`.
- **Na etapa 12** o `carregar` passa a valer sempre.

---

### Etapa 1 — Motor puro de regras

**Entrega:** o Truco Paulista inteiro como funções puras, sem DOM, React, rede nem contrato da sala
(o `motor/` não importa nada de fora dele). É a base do Mineiro depois.

**Arquivos (cria):** `src/games/truco/motor/` com `cartas.ts`, `baralho.ts`, `forca.ts`,
`vaza.ts`, `escada.ts`, `mao.ts`, `placar.ts`, `variante.ts` (só `PAULISTA`: função das manilhas e
tabela da escada, design 7.2) e um `*.test.ts` para cada um; `pureza.test.ts` (confere por leitura
dos arquivos que nada no `motor/` importa de fora, como o do Sudoku). **Muda:** `vitest.config.ts`
(`coverage.include` ganha `src/games/truco/motor/**/*.ts`).

**O que o motor cobre** (design 7.3): cartas `'7c'`; ciclo da vira `4 → … → 3 → 4`; força (comum =
índice do posto; manilha = 10 + naipe, zap 13; coberta −1); vaza (maior de cada dupla; parceiros
empatados no topo = da dupla, abre quem jogou primeiro; vaza que **melou** = abre quem abriu a
melada); a mão com a tabela da UFFS; coberta proibida na 1ª vaza; escada com alternância
(`podeAumentar`), "aumentar" como resposta e `pedidoInutil(placar, dupla, valorSeGanhar)`
(`mao.valor` na vez, `pedido.valor` na resposta); mão de onze (jogar vale 3, correr dá 1 e dá de
novo, sem pedido); mão de ferro (sem pedido, quem vence a mão vence a partida; as três meladas dão
de novo, ainda em ferro); placar a 12 (mostra no máximo 12); o mão gira; embaralhar Fisher-Yates
com `aleatorio` recebido e dar uma carta por vez a partir de quem está depois de quem deu, vira =
a seguinte.

**Testes:** os da tabela 7.8 do design para `motor/*`, em especial: **a tabela do "melou" linha por
linha** (1ª melou → quem ganhar a 2ª; 1ª e 2ª meladas → quem ganhar a 3ª; ganhou a 1ª e a 2ª melou
→ quem ganhou a 1ª; 1 a 1 e a 3ª melou → quem ganhou a 1ª; as 3 meladas → ninguém pontua);
uniformidade do embaralhar (as 6 ordens de 3 cartas em 60.000 embaralhadas, ±3%); pedido inútil
com as duas leituras numa tabela (a valendo marcada); "9 pontos respondendo a TRUCO: o SEIS! some";
"7 a 4 com o seis aceito: o NOVE não aparece".

**Como verificar:** `npm test` (Truco do motor em poucos segundos) e `npm run cobertura` (100% no
`motor/` do Sudoku e do Truco).

**Pronto quando:** tudo acima verde; cobertura 100%; nenhum `Math.random` ou `Date.now` no
`motor/`.

**Depende de:** nada.

---

### Etapa 2 — Mudanças na sala compartilhada (uma de cada vez)

A sala serve o Mural e o Papelito. **Cada passo fecha isolado** (pronto para virar um commit à parte quando o dono pedir) e termina com os testes da sala
iguais e uma rodada de Papelito em 4 abas (preparação, um turno, pausa, ausente). Sem a flag
`presencaImporta`, nada muda para eles. O `PROTOCOLO` **não sobe**.

**⚠️ Ajuste ao código:** o design pede que "os testes do cliente e da sala passem iguais", mas hoje
**não há teste do cliente** (`src/net/` só testa o `relogio.ts`) nem do Worker (`worker/sala.ts`
não tem teste). Por isso: toda decisão nova vira **função pura em `src/core/sala/motor.ts`**
(testada num **arquivo de teste novo** por passo; o `motor.test.ts` não muda), o Worker só chama; e
o passo 2b cria um teste pequeno do cliente com um WebSocket falso.

**Assinaturas:** todo parâmetro novo das funções que já existem é **opcional e vai no fim**, com
padrão que reproduz o comportamento de hoje. Assim as cerca de 30 chamadas do `motor.test.ts`
continuam valendo sem mudança.

**Não pedem mudança na sala** (design 7.7): espectadores (a sala já aceita 16 e entrega todos às
regras), "sentar no lugar", a pausa (é das regras) e o "4 jogadores" do catálogo. Ficam nas etapas
3 e 9.

#### 2a — Sorteio criptográfico

- **Arquivos:** cria `src/core/sala/sorteio.ts` e `sorteio.test.ts`; muda `worker/sala.ts` (passa
  `aleatorioSeguro` onde hoje passa `Math.random`, em `agir` e `aplicarPrazo`).
- **Forma:** uma fábrica, para o lote guardado não vazar de um teste para outro:
  `criarAleatorioSeguro(preencher = (a: Uint32Array) => crypto.getRandomValues(a))` devolve a função
  (lote `Uint32Array` de 256, dois `Uint32` por número, 53 bits); `export const aleatorioSeguro =
  criarAleatorioSeguro()`.
- **Testes:** cada teste cria **uma instância nova** com um `preencher` falso que conta as chamadas:
  sempre em [0, 1), inclusive com o lote todo 0 e todo 0xFFFFFFFF; 1 chamada até o 128º número, 2 no
  129º.
- **Pronto quando:** testes da sala iguais; Papelito em 4 abas sorteia o pote normalmente.

#### 2b — Canal efêmero com limite de taxa

- **Arquivos:** `contrato.ts` (mensagens `{ t: 'efemero'; dados }` do celular e
  `{ t: 'efemero'; de; em; dados }` da sala; `lerMensagemDoCelular` aceita o tipo novo;
  `limiteDeEfemeros?`, padrão 1500 ms, rajada 3, 20 por minuto; e, **já com o contrato final**, para
  a etapa 10 validar o alvo sem mexer de novo na sala:
  `RegrasOnline.lerEfemero?(entrada: unknown, estado: Estado, autor: string, jogadores: readonly
  Jogador[]): unknown`, que lança `AcaoInvalida` para recusar); `motor.ts` (puros:
  `limiteDeTaxa(historico, agora, limite)` e `efemeroDe(registro, regras, autor, entrada,
  conectados, agora, historico, foraDesde = {}) → { ok: true; dados; historico } | { ok: false;
  mensagem }`, que junta a decisão: jogo sem `lerEfemero` recusa, entrada recusada pelas regras
  recusa, limite estourado recusa); `worker/sala.ts` (só chama `efemeroDe` com o histórico do anexo
  da conexão, grava o histórico novo no anexo e manda a todos os conectados; **não grava a sala, não
  muda `versao`, não conta como atividade**; recusa → `erro` com `acao-invalida`); `src/net/cliente.ts`
  (trata `efemero` **sem** guardar em `atual`; `enviarEfemero`, `aoEfemero`); `src/core/jogo.ts`
  (`Sala.enviarEfemero(dados)` e `Sala.aoEfemero(ouvinte) → cancelar`).
- **Testes** (novo `src/core/sala/efemero.test.ts`): `limiteDeTaxa` (intervalo, rajada, por minuto,
  janela deslizante); `lerMensagemDoCelular` com `efemero` válido e lixo; `efemeroDe`: jogo sem
  `lerEfemero` recusa, lixo recusa, limite estourado recusa, aceito devolve os dados e o histórico.
  **Novo `src/net/cliente.test.ts`:** o Vitest roda em Node, sem DOM, e o `ClienteDaSala` usa
  `window.location`, `document` e `performance.now()`. Por isso o teste usa `vi.stubGlobal` para
  `WebSocket` (classe falsa com `readyState`, `send`, `onopen` / `onmessage` / `onclose` e
  `OPEN = 1`), `window` (`{ location: { protocol: 'http:', host: 'x' }, addEventListener,
  removeEventListener }`) e `document` (`{ visibilityState: 'visible', addEventListener,
  removeEventListener }`), com `vi.useFakeTimers()` por causa do ping de 25 s. Dispara `onopen`,
  depois `onmessage` com `bem-vindo` e com `efemero`: o `efemero` chega aos ouvintes de `aoEfemero`
  e o `atual` não muda; uma mensagem de tipo desconhecido é ignorada (é o que protege celulares
  antigos).
- **Como verificar:** no navegador, só o Mural em 2 abas, como antes, e a aba de rede sem mensagem
  nova. A recusa "jogo sem `lerEfemero`" já está no teste de `efemeroDe` (nada de WebSocket cru numa
  sala de Mural, que ganharia um jogador para sempre).
- **Pronto quando:** testes da sala iguais + os novos; Mural e Papelito sem diferença.

#### 2c — Presença: `foraDesde`, tolerância e conferência

- **Arquivos:** `contrato.ts` (`RegrasOnline.presencaImporta?`, `toleranciaDeSaidaMs?`,
  `Jogador.foraDesde?` só para quem está ○, `visao(estado, para, jogadores, agora?)`); `motor.ts`
  (assinaturas abaixo; `agir` passa `agora` também na conferência das visões; `estadoPara` passa
  `agora` à visão; função pura `presencaMudou(anterior, atual, foraDesde, agora, tolerancia)`);
  `worker/sala.ts` (chave `foraDesde` no `kv`, lida e repassada em `webSocketMessage`, `alarm` e
  `transmitir`; apagada ao reconectar; chave `presenca` com a última lista transmitida; no `alarm`,
  transmite se a presença mudou ou se uma tolerância venceu; `aoDesconectar` passa a armar o alarme;
  `ler()` também apaga as chaves novas quando descarta a sala).
- **Assinaturas** (parâmetro novo sempre opcional, no fim; hoje `agir` e `aplicarPrazo` chamam
  `listaDeJogadores` por dentro, então os três mudam juntos):
  `listaDeJogadores(registro, conectados, foraDesde = {})`;
  `agir(registro, regras, autor, entrada, conectados, agora, aleatorio, foraDesde = {})`;
  `aplicarPrazo(registro, regras, conectados, agora, aleatorio, foraDesde = {})`;
  `proximoAlarme(registro, regras, proximaLimpeza, agora, prazoTentado = null, presenca?: {
  foraDesde: Record<string, number>; sinais: number[]; tolerancia: number })`. Sem `presenca` (ou
  sem `presencaImporta`), `proximoAlarme` dá exatamente o que dá hoje.
- **Quando conta como fora** (nenhum evento avisa o Worker que a conexão de um celular sumido deixou
  de valer: o ping vai pela auto-resposta e não acorda a sala):
  - conexão **fechada** (`webSocketClose`/`webSocketError` da última conexão do jogador):
    `foraDesde = agora`;
  - conexão **vencida** (sem sinal há `SINAL_VALIDO_MS`, 60 s): `foraDesde = max(último ping,
    anexo.desde)`, o mesmo valor que `conectados()` usa, e **não** a hora em que o alarme notou a
    queda. Assim um celular que some sem avisar pausa em 60 s, não em 60 + 15;
  - jogador ○ ainda sem `foraDesde` gravado conta como fora desde o último sinal (mesma conta).
  - `sinais` são os `max(último ping, desde)` das conexões vivas: o alarme arma também no vencimento
    de cada um (`sinal + SINAL_VALIDO_MS`), para gravar o `foraDesde` e transmitir.
- **Testes** (novo `src/core/sala/presenca.test.ts`; o `motor.test.ts` não muda): com
  `presencaImporta` ausente, `proximoAlarme` dá o mesmo resultado com e sem `presenca` (tabela com os
  casos dos testes de hoje); com a flag, alarme em `foraDesde + tolerância` e no vencimento do sinal
  das conexões vivas; **um ping há 61 s, com tolerância de 15 s, já conta como tolerância vencida**;
  `listaDeJogadores` com e sem `foraDesde`; `agir` e `aplicarPrazo` entregam o `foraDesde` em
  `ctx.jogadores`; `presencaMudou` nos casos de entrar, sair, vencer a tolerância.
- **Como verificar:** Papelito em 4 abas segue igual (pausa, prazo do turno, ausente). A
  verificação com `presencaImporta` ligado, no navegador, fica para a etapa 9, com o Truco.
- **Pronto quando:** testes da sala iguais + `presenca.test.ts` verde (com a tabela "sem a flag,
  igual a hoje"); Papelito em 4 abas sem diferença.

#### 2d — "Fulano voltou"

- **Arquivos:** `motor.ts` (`entrar` devolve também `como: 'chave' | 'nome' | 'novo'`; o caso "pelo
  nome troca a chave" já existe); `worker/sala.ts` (ao entrar alguém que já existia, **só com
  `presencaImporta`**, manda a todos `{ t: 'efemero', de: 'sala', dados: { tipo: 'voltou', jogador,
  como, foraMs } }`, com `foraMs` do `foraDesde`; e, também só com `presencaImporta`, fecha a chave
  antiga que tenta voltar com o nome já conectado por `this.fechar(ws, 'nomeEmUso', { codigo:
  'nomeEmUso', mensagem: 'Alguém entrou como D. Se não foi você, avise a mesa.' })`, com o nome de
  verdade no lugar do D: o mesmo mecanismo que hoje serve ao `nome-invalido`. O `ClienteDaSala` já
  guarda essa mensagem em `mensagemDoFim` e o shell a mostra em "Seu nome"; o Truco não precisa
  estar montado).
- **Testes** (novo `src/core/sala/voltou.test.ts`): `entrar` devolve `como` nos três caminhos; quem
  retoma pelo nome fica com a chave nova e a chave antiga, com o nome conectado, recebe `nomeEmUso`
  (o caso da Duda de verdade).
- **Pronto quando:** testes da sala iguais + os novos; Papelito e Mural não recebem nenhuma
  mensagem nova (conferido na aba de rede).

**Depende de:** nada (pode correr junto com a etapa 1). A etapa 3 depende de 2c; a 9, de 2c e 2d;
a 10, de 2b.

---

### Etapa 3 — Regras online e visão

**Entrega:** o Truco roda no servidor: `RegrasOnline` com lobby, lugares, duplas, fila, anfitrião,
pausa calculada da presença, sentar no lugar, revanche, eventos, `prazo` entre mãos; visão por
jogador e de espectador. O Truco passa a existir no Worker (ainda sem tela).

**Arquivos (cria):** `src/games/truco/regras.ts` (+ `.test.ts`): `EstadoDoTruco`, `lerAcao`,
`aplicar`, `prazo` (`mao.fechouEm + INTERVALO_ENTRE_MAOS_MS` só com a mão fechada),
`presencaImporta: true`, `toleranciaDeSaidaMs: 15_000`, `anfitriao(jogadores, agora)`;
`src/games/truco/visao.ts` (+ `.test.ts`), **construída campo a campo**; `src/games/truco/tipos.ts`
(estado, ações, eventos e `VisaoDoTruco` do design 7.4 e 7.5). **Muda:** `worker/jogos.ts` (linha do
Truco).

**⚠️ Ajuste ao código (design 7.4):** a linha do resumo de [13], "14 mãos · 3 truco aceitos",
precisa de um dado que o estado não guarda (`eventos` tem só os últimos 16). O `EstadoDoTruco` ganha
`trucosAceitos: number` (sobe a cada pedido aceito, zera ao começar a partida e na revanche), e a
`visao.ts` o entrega a todos (não é segredo), com teste de visão.

**Regras de ouro a testar** (tabela 7.8 do design, linhas `regras` e `visao`):
- Quem pode cada ação (anfitrião, vez, dupla desafiada, espectador recusado); `comecar` e
  `revanche` só com 4 sentados e todos ●; `seq` velho recusado; **fila, `pedirLugar`, `manterLugar`
  e `verMaosEspectadores` não exigem nem mudam o `seq`**.
- **Tolerância:** ○ há 14 s não pausa, não deixa sentar e não troca o anfitrião; ○ há 15 s pausa,
  deixa sentar e troca; o anfitrião volta quando reconecta.
- Pausa recusa `jogar`, `pedir`, `responder`, `decidirOnze`; aceita `sentar`, `cederLugar`,
  `encerrar` e `prazo`.
- Sentar no lugar de D: **as cartas são do lugar**; evento `sentou { quem, saiu }`. Pedir (qualquer
  espectador) / ceder / manter o lugar (botão apagado 30 s).
- Revanche preenche só lugares vazios com o 1º **presente** da fila; nunca troca sentado ○.
- `prazo` só da sala, só depois do intervalo, idempotente.
- **Visão "nunca vaza":** 2.000 partidas sorteadas com semente fixa (20.000 no modo longo, abaixo);
  a cada passo, para cada sentado, toda carta no JSON ⊆ minhas + abertas + vira (+ parceiro na
  `decisaoOnze`) e nunca há `maos`; espectador com a opção ligada ⊆ 4 mãos + mesa + vira; desligada,
  ⊆ mesa + vira; **mão de ferro: ninguém vê mão nenhuma, nem o espectador**; logo depois de
  `sentar`, `cederLugar` e da fila na revanche, quem sentou não recebe `maos`; a visão não tem
  `monte` nem campo fora da lista.
- Uma partida inteira roteirizada, do lobby à revanche.

**Tempo do teste de propriedade.** O Vitest dá 5 s por `it`; com a cobertura ligada tudo fica mais
lento. Por isso: `it(..., 60_000)` com timeout explícito; **200 partidas** quando
`process.env.COBERTURA` está ligado (como os testes de tempo do Sudoku já fazem), 2.000 no
`npm test`; o modo longo (20.000) só com `process.env.TRUCO_LONGO`, com timeout próprio de 600 s.
No PowerShell deste projeto: `$env:TRUCO_LONGO=1; npx vitest run src/games/truco` (e
`Remove-Item Env:TRUCO_LONGO` depois). Sem script novo e sem dependência nova.

**Cobertura de `regras.ts` e `visao.ts`.** O `thresholds: { 100: true }` de `vitest.config.ts` vale
para todo o `coverage.include`: eles **não entram** no `include` (o portão de 100% continua só nos
`motor/`). Para olhar, à parte: `npx vitest run --coverage --coverage.include=src/games/truco/*.ts
--coverage.thresholds.100=false`. Linha descoberta ali vira teste se for regra de jogo; não é portão.

**Como verificar:** `npm test` (Truco somando menos de 10 s); `npm run cobertura` (100% nos
`motor/`, inalterado); a medição à parte acima; `npm run dev:worker` e criar uma sala de Truco pela
API responde (a tela ainda não existe).

**Pronto quando:** tudo acima verde; modo longo com 20.000 partidas sem vazamento; testes da sala
iguais.

**Depende de:** 1 e 2c (`foraDesde` e o `agora` na visão).

---

### Etapa 4 — Identidade, tokens, cartas SVG e logo

**Entrega:** a base visual do Boteco, pronta para as telas: tokens, as duas mesas, as cartas
próprias e o logo no catálogo.

**Arquivos (cria):** `src/games/truco/truco.css` (tokens `tc-` vindos de
`prototipos/truco/identidade-tokens.css`; feltro por padrão e `.tc-mesa-madeira`);
`src/games/truco/cartas/` com **`pecas.ts`** (sem JSX: `SIMBOLOS`, a lista dos `<symbol>` de
naipes, postos e as 3 figuras, garçom, sambista, dono do bar; e `faces(): { carta, usos: string[]
}[]`, a receita de cada uma das 40 faces) e os desenhos dos símbolos; verso vinho no feltro e
azulejo na madeira; `src/games/truco/componentes/Carta.tsx` (memo; recebe só texto, `'7c'` ou
`'virada'`, e estados simples; só desenha a partir de `pecas.ts`, com `<use>`).
**Manilhas** (design 2.6 e 9.2; feitas aqui por inteiro, efeito incluído, depois da decisão do
dono de 21/12/2026): o **estado parado** dos dois estilos na `Carta` (`estiloDaManilha`; classes
`tc-nv-parada` e `tc-cr-parada` em `truco.css`, por dentro do contorno), usado na mesa, na mão do
parceiro na mão de onze e no espectador; na mesa, anel da dupla com **filete de tinta de 2 px por
fora** (2.5, regra 2); na mão aberta, a **faixa mostarda com o apelido** (ZAP, COPAS, ESPADILHA,
PICA-FUMO), a pista que não depende de cor. E o **PA** com o laço calmo e o movimento reduzido:
`src/games/truco/manilhas/` (puro: `roteiro.ts` com estilos, receitas, plano, `criarMemoriaDoPA` e
`forcaNaMao`; `naipeVivo.ts`; `cartaRara.ts`) e `src/games/truco/componentes/manilhas/` (a
fachada: `CartaNaMao.tsx` com `CartaNaMao`, `FundoDoPA` e `CeuDoPA`; `pa.ts` com `tocarPA`;
`estilos.ts` com `carregarEstilo`; o Naipe vivo vai junto, a Carta rara num pedaço à parte por
`import()`).
**Desenhos da identidade:** as letras dos carimbos no alfabeto "tipo de madeira" (2.8: S, E, I, N,
V, D, Z, A, M, F, H, L, P, além das que o logo já tem), ou a decisão registrada pelo plano B, Alfa
Slab One (OFL, subset latino); a **máscara estática de tinta falhada** (2.7, gerada uma vez, sem
filtro em tempo real); os **olhos desenhados** do selo "N assistindo" ([6], não o emoji do sistema).
`src/games/truco/logo-simbolo.svg` e `logo-completo.svg` (cópia do Carimbo, sem o `<rect
id="fundo">` no completo); `src/games/truco/fontes.ts`; `src/games/truco/textos.ts` com
`nomeCurto()` (+ teste com nomes de 20 letras). **Para conferir:** `prototipos/truco/cartas.html`
(abre pelo Vite e importa os componentes de `src/`: a seção **Manilhas** com os dois estilos (a
mão com "Segure para ver", PA completo e curto, as 4 paradas na mesa de 64 px com anel e filete,
sem PA para parceiro e espectador, movimento reduzido, 360 ou 320 px), as 40 faces, os 2 versos,
a faixa do apelido, as palavras dos gritos com as
letras desenhadas e a tinta falhada, o selo com os olhos, nas duas mesas). **Muda:**
`src/games/truco/manifest.ts` (`icone`, `jogadores: { min: 4, max: 4 }`, descrição sem "mano a
mano"; ainda **sem** `carregar`).

**Testes:** `textos.test.ts` (`nomeCurto`: primeira palavra, até 8 letras, reticências);
`cartas/cartas.test.ts`, sobre os dados de `pecas.ts` (o Vitest só roda `.test.ts` em Node, sem
JSX): 40 faces, todas diferentes, cada uma usando só nomes que existem em `SIMBOLOS`, e nenhuma
peça de fogo entre os símbolos. Manilhas: `manilhas/roteiro.test.ts`, `naipeVivo.test.ts`,
`cartaRara.test.ts` (100% de cobertura) e `regras-visuais.test.ts` (só `transform` e `opacity`
animam, também nas transições; nenhum laço acima de 2 Hz; nada laranja no Naipe vivo; zap da
Carta rara sem fogo).

**Como verificar:** `npx vite` e abrir `/prototipos/truco/cartas.html`: índices legíveis a 48 px,
naipes distintos, verso que não some em nenhuma das mesas, as 4 manilhas distinguíveis sem cor
(faixa do apelido) nos dois estilos, a mão fechada igual com ou sem manilha; catálogo mostra o Carimbo e "4 jogadores", o Truco ainda "Em breve".

**Pronto quando:** página de conferência aprovada pelo verificador (captura das duas mesas);
`npm run build` mostra o pedaço das cartas dentro da meta (o JS do Truco ≤ ~70 KB gzip; o CSS à parte).

**Depende de:** nada (pode correr junto com 1 a 3).

---

### Etapa 5 — Lobby e mesa

**Entrega:** a primeira tela de verdade, atrás do `?bancada`: "Arrumando a mesa" ([2]) e a mesa
([6]) mostrando a mão dada (ainda sem jogar).

**Arquivos (cria):** `src/games/truco/jogo.tsx` (liga `kit.sala`, `useSala`, `kit.aoVoltar`,
`kit.corDaBarra`); `consultas.ts` (+ teste: posição de cada lugar na **minha** tela, eu embaixo;
espectador com a azul embaixo; "vez de Fulano"; botões possíveis; **as linhas do Começar** de [2]
e o destaque do lugar vago); `telas/ArrumandoAMesa.tsx`, `telas/Partida.tsx`,
`telas/RegrasDestaMesa.tsx`; `componentes/Mesa.tsx`, `Lousa.tsx`, `Plaquinha.tsx` (com o **selo
MÃO**), `SeloAssistindo.tsx` (com os olhos da etapa 4); **`componentes/MenuDaMesa.tsx`** ([17]),
aberto pelo ⋮ do lobby e da mesa e pelo "voltar" (`kit.aoVoltar`: fecha o que estiver aberto; sem
nada aberto, abre o menu, 4.20), já com Regras desta mesa, Sala 4821 / Copiar código e Fechar (as
etapas 8, 11 e 12 acrescentam os outros itens). **Muda:** `manifest.ts` (`carregar` só quando
`location.search` tem `bancada`); `src/shell/TelaDaSala.tsx` e `src/shell/EntrarEmSala.tsx` (dois
casos, ⚠️ seção 8): (1) `buscarJogo` acha o manifesto, mas sem `carregar` → "O Truco ainda não está
liberado neste aparelho." (com o `?bancada` ausente: "Abra o endereço com ?bancada."), **sem** botão
de atualizar; (2) o manifesto não existe → a mensagem de hoje + **"Atualizar o app"**
(`forcarAtualizacao`) e, alguns segundos sem versão nova, **"Recarregar"** (como em `Atualizando`).

**Linhas do Começar** ([2], todas em `consultas.ts`, com teste): "Falta 1 pessoa na mesa." /
"Faltam 2 pessoas na mesa."; "Esperando Duda…" (sentado fora há menos de 15 s); "Duda está fora da
sala. Espere ela voltar ou tire do lugar."; "Só você aqui. Passe o código 4821 para a turma.";
para quem não é anfitrião, "Ana começa a partida quando a mesa estiver pronta.". **Lugar vago:**
destaque só para o 1º de próximo **presente** ("Edu, sente aqui" para ele, "Vez de Edu sentar" para
os outros); na fila, quem está fora aparece apagado.

**Dando as cartas** ([5]): o chip **"Manilha: K"** ao lado da vira e o selo MÃO no avatar de quem é
o mão (o carimbo pequeno "Caio é o mão" da 1ª mão entra na etapa 7, com o `Carimbo`). Tocar na vira
abre o balão "Vira J. Manilhas: os K…" e tocar na lousa, o placar por extenso (etapa 6).

**Testes:** `consultas.test.ts` (as 4 posições × 4 lugares + espectador; botões por fase; cada linha
do Começar e o destaque do 1º de próximo presente).

**Como verificar:** 5 abas com `?bancada`: criar a sala, 4 sentam, o anfitrião move e sorteia
duplas, o 5º fica assistindo e de próximo (com "Edu, sente aqui" quando um lugar vaga), as linhas
do Começar mudam com 1, 2 e 3 sentados, "Regras desta mesa" abre pelo ⋮ e pelo "voltar" (o menu
[17]), **Começar** só com 4 ●; a mesa mostra placar, vira com o chip da manilha, selo MÃO,
plaquinhas com `nomeCurto`, selo "👀 1 assistindo" com o nome; em 320 × 600 e 360 × 780; uma aba
sem `?bancada` entrando pelo código vê "ainda não está liberado", sem botão de atualizar.

**Pronto quando:** o roteiro acima sem erro no console; sem `?bancada` o Truco continua "Em breve".

**Depende de:** 3 e 4.

---

### Etapa 6 — A mão: segurar para ver e jogar carta

**Entrega:** a mão ([7]): segurar a área de baixo mostra o leque sobreposto (até 1,1× em ≤ 360 px,
nunca acima das cartas da mesa); deslizar escolhe, subir joga; carta coberta na 2ª e 3ª vazas;
otimista no próprio celular, corrigido pelo estado; vazas, "melou!" e fim de mão simples.

- **Vaza em miniatura** ([6], teto da mão aberta): quando o leque não cabe sem cobrir as cartas da
  mesa, as cartas da vaza aparecem em miniatura na linha da vez (forma da dupla + índice).
- **Marcadores das vazas:** um alvo único de 44 px; segurar ali mostra as cartas da vaza mais perto
  do dedo enquanto o dedo segura ([6]).
- **Balões:** tocar na vira ("Vira J. Manilhas: os K. ♣ Zap…") e na lousa (placar por extenso).
- **Dicas de primeira vez do aparelho:** "Segure para ver" nas costas da mão, que some depois das 3
  primeiras mãos ([7]); "Solte em Coberta para jogar de costas…" na primeira vez que a coberta é
  possível ([7]).
- **Manilhas** (prontas desde a etapa 4; design 2.6): a `Mao.tsx` só liga a fachada.
  - Cada carta da própria mão é uma `CartaNaMao` (`componentes/manilhas/CartaNaMao.tsx`) com
    `carta`, `forca = forcaNaMao(carta, vira)` (`manilhas/roteiro.ts`), `aberta`, `largura`,
    `estilo` e `reduzido`.
  - Ela fica dentro de uma **vaga**, o elemento que a mão posiciona; as vagas são irmãs entre si,
    porque o PA muda o z-index delas.
  - O palco monta `<FundoDoPA estilo={…} />` atrás da mão e `<CeuDoPA />` por cima de tudo.
  - Ao abrir: `parar = tocarPA({ estilo, vagas, forcas, palco: { ceu, fundo, tremor }, pa, vibrar,
    reduzido, leque })` (`componentes/manilhas/pa.ts`), com `pa` vindo de
    `memoria(numeroDaMao)`, onde `memoria = criarMemoriaDoPA()`: completo na 1ª abertura de cada
    mão, curto ao reabrir. O `leque` traz os centros das cartas, a largura aberta, a escala e a
    largura do palco.
  - Enquanto o dedo anda, `parar.dedo(x, y)`; ao fechar e ao desmontar, `parar()`.
  - Até a etapa 11: `estilo = ESTILO_PADRAO`, `vibrar` ligado.
  - Mão de ferro: de costas, sem PA. Parceiro na mão de onze e espectador: `Carta` no estado
    parado (`estiloDaManilha`), sem PA.

**Arquivos (cria):** `componentes/Mao.tsx`; `gestoDaMao.ts` (+ teste: a máquina de estados do
gesto, pura, com eventos de ponteiro simulados: segurar, escolher, subir, soltar, cancelar, borda
de 28 px ignorada); **`primeiraVez.ts`** (+ teste: contadores e marcadores de "primeira vez do
aparelho", salvos no `localStorage`, com o armazenamento recebido como parâmetro para testar em
Node; as etapas 7 e 12 acrescentam os seus). **⚠️ Ajuste ao código:** o Vitest roda só
`src/**/*.test.ts` em Node, sem DOM; por isso o gesto fica numa função pura separada do componente
(o design não listava esse módulo).

**Detalhes de toque** (design 7.1): área com `touch-action: none`, `user-select: none`,
`-webkit-touch-callout: none` e *pointer capture*, recuada 28 px de cada lateral.

**Testes:** `gestoDaMao.test.ts` (inclusive "toque começando a menos de 28 px da borda é
ignorado"); `primeiraVez.test.ts` ("Segure para ver" some na 4ª mão; a dica da coberta só uma
vez); `consultas` ganha "posso jogar coberta?", "é minha vez?" e "o leque cabe ou vira vaza em
miniatura?" (pela altura da tela).

**Como verificar:** 4 abas, uma mão inteira até o fim (inclusive uma vaza melada por baralho fixo
num teste de regras); em 320 × 600, com a mão aberta, a vaza aparece em miniatura; segurar o
marcador de vaza mostra a vaza; balões da vira e da lousa; as dicas aparecem numa aba com o
`localStorage` limpo e não voltam depois; com manilha na mão, o PA completo na 1ª abertura, o
curto ao reabrir e o completo de novo na mão seguinte, e soltar no meio do PA não deixa partícula
nem carta fora de ordem; **deploy** e a mesma mão em 4 celulares reais com
`?bancada` (verificador pede ao dono, seção 7).

**Pronto quando:** uma mão inteira em 4 abas sem ação perdida; vaza em miniatura em 320 × 600;
teste da borda de 28 px verde. O gesto de borda de verdade (Android com gestos e Safari) não existe
no computador: fica com o dono no deploy (seção 7).

**Depende de:** 5.

---

### Etapa 7 — Truco, respostas e carimbos

**Entrega:** [8]: TRUCO! / SEIS! / NOVE! / DOZE! num **toque firme de 0,15 s** (anel enchendo),
painel ACEITO / CORRO / aumentar para a dupla desafiada, carimbo (mostarda e tinta, nome na cor da
dupla) em todos os celulares, "Vale N" na lousa; botão some quando o pedido é inútil; nada de
pedido na onze e no ferro.

**Arquivos (cria):** `componentes/BotaoFirme.tsx` e `toqueFirme.ts` (+ teste: tempo mínimo, roçar
não dispara, soltar antes cancela, Enter/Espaço e `click` com `detail === 0` disparam na hora);
`componentes/Carimbo.tsx` (com as letras e a tinta falhada da etapa 4); **`efeitos.ts`** (Web
Animations, só `transform` e `opacity`, elementos criados e removidos fora do React, design 5.3 e
5.4), nascendo com a **entrada do carimbo** (140% → 100%, giro, tremor; as etapas 10 e 11
acrescentam o resto); `anuncios.ts` (+ teste) com os textos dos gritos e o carimbo pequeno **"Caio
é o mão"** da 1ª mão da partida ([5]). `primeiraVez.ts` ganha **"Toque firme para gritar."** na
primeira vez do aparelho ([8]).

**Testes:** `toqueFirme.test.ts`; `consultas` com o aumentar na resposta (inclusive "9 respondendo
a TRUCO: SEIS! some"); `anuncios.test.ts` dos gritos; em `regras.test.ts`, **duas ações `responder`
com o mesmo `seq` vindas dos dois parceiros**: a primeira é aceita e a segunda lança `AcaoInvalida`
("A mesa mudou"), sem mudar o estado.

**Como verificar:** 4 abas: subir até o DOZE alternando duplas, o carimbo entrando em todas;
correr em cada degrau (1, 3, 6, 9 para o outro); os dois parceiros respondendo quase juntos: o
primeiro vale, a segunda aba mostra "A mesa mudou"; "Caio é o mão" na 1ª mão; "Toque firme para
gritar." só na primeira vez.

**Pronto quando:** roteiro acima; o teste da resposta duplicada em `regras.test.ts` verde.

**Depende de:** 6.

---

### Etapa 8 — Mão de onze, mão de ferro, fim, revanche e fila

**Entrega:** [10] a [13]: fim de mão com os tentos; mão de onze (a dupla vê a própria mão e troca
com "Ver as da Bia" / "Ver as minhas"; Jogar ou Correr em toque firme); mão de ferro (3 cartas
viradas, escolher uma sem saber; empate nas três dá de novo, ainda em ferro); próxima mão sozinha
~3 s depois; fim da partida a 12; **Revanche** (o anfitrião pode mexer em lugares e duplas com
`mudarMesa`; a fila entra nos lugares vazios); o resumo de [13] com **"14 mãos · 3 truco
aceitos"** (o `trucosAceitos` da etapa 3); o **círculo de giz** no 11 de quem está na mão de onze
(2.9). O menu [17] ganha **"Quem assiste vê as mãos"** (que também aparece no lobby, [2]) e **"Encerrar partida"** (com confirmação),
os dois só para o anfitrião.

**Linhas da Revanche** ([13], em `consultas.ts`): as mesmas do Começar, com a de quem está fora
terminando em "…ou use Mudar a mesa.".

**Arquivos (cria):** `telas/FimDaPartida.tsx`; ajustes em `Partida.tsx`, `Mao.tsx`, `Lousa.tsx`,
`MenuDaMesa.tsx`; `anuncios.ts` ganha onze, ferro, fim e revanche.

**Testes:** já cobertos no motor e nas regras (etapas 1 e 3); aqui `consultas` (botões da onze e do
ferro, linhas da Revanche, itens do menu por papel) e `anuncios`. Nos testes, um estado montado à
mão (placar 11 × 8 e 11 × 11) e um `aleatorio` com semente levam direto à onze e ao ferro.

**Como verificar:** 4 abas + 1 espectador: uma partida até 12 (trucar e aceitar acelera: 3 por
mão); chegar a 11 × 8 e a 11 × 11 jogando (onze e ferro exatos já estão provados nos testes, com
baralho fixo; **nenhum atalho de placar no app**, que seria uma porta para trapaça); o resumo e o
círculo de giz; o anfitrião desliga "Quem assiste vê as mãos" pelo menu e o espectador passa a ver
só as costas; "Encerrar partida" pede confirmação e volta à mesa de arrumar com placar zerado (o
menu dos outros não tem esses itens); revanche com o espectador entrando no lugar de quem levantou.

**Pronto quando:** partida inteira e revanche com troca pela fila em 5 abas; na mão de ferro, a aba
de rede não mostra carta de ninguém, nem do espectador.

**Depende de:** 7.

---

### Etapa 9 — Queda, retorno, sentar no lugar, espectador

**Entrega:** [14] e [15]: "Esperando D" 15 s depois de D sair (≤ 60 s se o celular sumir sem
avisar); "Sentar no lugar de D" (destaque para o 1º de próximo, com confirmação); carimbos "E entrou
no lugar de D" e "Olha quem voltou: D!" (só pelo nome ou depois de a pausa aparecer); "Alguém entrou
como D. Se não foi você, avise a mesa." e pedir o lugar com outro nome; pedir / devolver / continuar;
anfitrião que cai (passa depois de 15 s, volta quando ele reconecta); espectador segurando para ver
as 4 mãos em miniatura; "E está assistindo" (só com a partida andando, uma vez por pessoa); **tela
acesa** durante a partida.

- **"Sem conexão. Tentando voltar…"** ([14], 4.20), a partir do `status` de `useSala`: faixa no
  topo só no próprio celular; a mão vira de costas e não abre; nenhum botão de jogo funciona (o
  shell e o Papelito não têm isso: o cliente só gera um `aviso`).
- **"Pedir o lugar"** provisório: no menu da plaquinha de quem está no lugar, e "Pedir o lugar de
  volta" na linha "Edu está no seu lugar" ([14]); na etapa 10 ele passa para a roda da plaquinha.
- **Presença de verdade nas linhas** das etapas 5 e 8 e **"Bia agora arruma a mesa."** ([19]) quando
  o anfitrião passa.

**Arquivos (cria):** `src/core/telaAcesa.ts` (cópia da do Sudoku; o Sudoku continua com a dele até
a migração); `jogo.tsx` ouve o efêmero `voltou`; `componentes/SemConexao.tsx`; `anuncios.ts` ganha
sentou, voltou, esperando, pedido de lugar, assistindo, troca de anfitrião, visão das mãos
ligada/desligada. (O texto "Alguém entrou como D…" vem da sala, passo 2d.)

**Testes:** `anuncios.test.ts` (carimbo de retorno só com `como === 'nome'` ou `foraMs ≥ 15 s`;
"assistindo" uma vez por pessoa); `consultas` (mão travada e botões desligados com
`status !== 'conectada'`); as regras de pausa e lugar já vêm da etapa 3.

**Como verificar** (5 abas, `npm run dev` + `npm run dev:worker`):
- **(a) Queda:** na aba de D, DevTools > Network > **Offline**, com a aba aberta: ela mostra "Sem
  conexão", mão de costas, botões desligados; 15 s depois (≤ 60 s, pela regra do 2c) a pausa
  aparece nas outras. O 5º senta e a mão continua com as cartas de D. Numa **aba nova**, "Voltar
  para a sala" (ou o código) com o nome de D: entra pelo nome (`como = 'nome'`) e o carimbo de
  retorno sai em todas. Ao voltar o Online na aba original, ela tenta com a chave velha e recebe
  "Alguém entrou como D. Se não foi você, avise a mesa.", entra com outro nome e pede o lugar; E
  devolve. (Conferir na aba de rede que o WebSocket de D caiu; se o navegador não cortar um
  WebSocket já aberto no modo Offline, o ping de 25 s sem resposta derruba; em último caso, a
  queda de verdade fica no teste do dono.)
- **(b) Fechar e reabrir** a aba de D em menos de 15 s → nada muda para ninguém.
- **(c) Presença nas linhas:** fechar a aba de um sentado no lobby e no fim da partida: "Esperando
  Duda…" e, depois de 15 s, "Duda está fora da sala…" (no fim, "…ou use Mudar a mesa."); na fila, a
  pessoa fora fica apagada e o destaque do lugar vago vai para o próximo presente.
- **(d) Anfitrião:** a aba do anfitrião offline: depois de 15 s todos veem "Bia agora arruma a
  mesa." e a Bia tem "Encerrar partida" no menu; o anfitrião volta e recupera os controles.
- **(e) Worker caído:** parar o `dev:worker`: todas as abas mostram "Sem conexão" e voltam sozinhas
  quando ele sobe de novo.

**Pronto quando:** roteiros acima sem erro; anfitrião caindo e voltando sem perder os controles.

**Depende de:** 8, 2c, 2d.

---

### Etapa 10 — Arremessos e emojis

**Entrega:** [16]: tocar num jogador sentado e escolher tomate, ovo, flor, chinelo ou beijo; o
objeto cruza a mesa **por baixo das cartas** em todas as telas e some em até 2 s; emojis sem alvo
(rindo, susto, fogo, olhos, palmas, chorando); espectador arremessa e nunca é alvo; 3 s entre
arremessos no celular, no máximo 3 no ar. Regras de [16]: os arremessos **esperam o carimbo e a
abertura da onze / do ferro acabarem**; o **4º objeto espera até 2 s** por uma vaga e, sem vaga, é
descartado. A **roda da plaquinha** passa a ter **"Pedir o lugar"** para o espectador (sai o
provisório da etapa 9); o ícone de som da roda ("Sem arremessos") entra na etapa 11, com
`preferencias.ts`.

**Arquivos (cria):** `arremessos.ts` (+ teste: catálogo; `lerEfemero(entrada, estado, autor,
jogadores)`, com o contrato do 2b, que aceita só objeto ou emoji do catálogo e alvo sentado,
espectador nunca é alvo; a fila do lado do celular: espera do carimbo, 3 no ar, descarte do 4º
depois de 2 s); **`arremessos/`** com os **5 objetos e as 6 carinhas em SVG próprio** (2.10: no
máximo 3 cores cada, sem mostarda nem as cores das duplas; a gema do ovo `#FFE9A8` com contorno de
tinta); `componentes/CamadaDeArremessos.tsx` (isolada da mão, para não redesenhá-la); `efeitos.ts`
ganha o **voo em arco (Bézier) dos arremessos**, fora do React (5.4). **Muda:** `regras.ts` ganha
`lerEfemero` e `limiteDeEfemeros`.

**Testes:** `arremessos.test.ts`.

**Como verificar:** 5 abas, 3 pessoas mandando 10 tomates seguidos: nenhum cobre carta nem botão,
o toque não trava, o servidor corta o excesso, a `versao` do estado não muda (aba de rede); um
tomate mandado durante o carimbo do TRUCO! só sai depois dele; o espectador acha "Pedir o lugar" na
roda e o pedido chega a quem está sentado.

**Pronto quando:** roteiro acima.

**Depende de:** 9 e 2b.

---

### Etapa 11 — Efeitos, sons, estilo de mesa e Config

**Entrega:** seção 5 do design: voo da carta, recolher a vaza, giz no placar, mesa que treme no
TRUCO! (o carimbo e o voo dos arremessos já estão em `efeitos.ts`). As **manilhas já estão
prontas** (efeito e estado parado, etapa 4; ligadas na mão na etapa 6): aqui só o estilo
escolhido chega à `Mao` e à `Carta` da mesa, e o `vibrar` do `tocarPA` passa a seguir o Som
(Desligado = sem vibração). Sons sintetizados da 5.6 agendados pelo relógio do servidor
(atrasado > 600 ms toca sem som; > 3 s não anima; carta comum a 60% em quem não jogou); vibração da
5.7 (só Android, no máximo 1 por evento); movimento reduzido (5.5); feltro e madeira trocando mesa,
verso e lousa; **Config** ([18], os 4 itens: Mesa, Som e **Manilhas** aqui; o 4º, "Mostrar a mão
sem segurar", aparece na etapa 12), aberta pelo ⋮ do lobby e pelo menu [17] (que ganha o
item **Config**); o **ícone de som da roda** ([16]) liga e desliga "Sem arremessos" na mesma
preferência. A opção "Mostrar a mão sem segurar" já é salva aqui, mas o modo de mão dela é da etapa
12 (até lá a opção fica fora da folha, para não aparecer sem fazer nada). **Manilhas:** Naipe
vivo (padrão, `ESTILO_PADRAO`) / Carta rara, com "Como a manilha aparece quando você abre a mão.
Só no seu celular."; escolher a Carta rara chama na hora o `carregarEstilo`
(`componentes/manilhas/estilos.ts`), e a tela do Truco também o chama ao abrir com a Carta rara
salva, para o pedaço dela chegar antes da 1ª abertura. O estilo vale também para a `Carta` da
mesa, do parceiro na mão de onze e do espectador (`estiloDaManilha`).

**Arquivos (cria):** `src/core/som/` (motor copiado do Sudoku, com a sessão do iPhone como
parâmetro: `ambient` para quem migrar depois, **`playback`** no Truco; Papelito e Sudoku **não
mudam** nesta fase); `src/games/truco/som.ts` (as vozes da 5.6); `roteiro.ts` (+ teste: um evento,
uma resposta, ordem da 5.2, cortes por atraso); `preferencias.ts` (+ teste: mesa, som, manilhas
(`EstiloDasManilhas`, padrão `ESTILO_PADRAO`; valor desconhecido volta ao padrão), mão sem segurar;
salvo no aparelho; as dicas de primeira vez ficam em `primeiraVez.ts`, etapa 6);
`telas/Config.tsx`. **Muda:** `efeitos.ts` (voo da carta, vaza, giz, tremor da mesa),
`MenuDaMesa.tsx`, a roda de arremessos.

**Testes:** `roteiro.test.ts`, `preferencias.test.ts`; os de Sudoku e Papelito iguais (eles não
importam o core novo).

**Como verificar:** 4 abas lado a lado: o TRUCO! soa e o carimbo aparece junto; Som "Sem
arremessos" (na Config ou no ícone da roda) silencia só os arremessos; "Desligado" tira a vibração;
trocar a mesa na Config (pelo menu [17] e pelo ⋮ do lobby) muda só aquele celular;
`prefers-reduced-motion` no navegador corta voos, tremores e o PA das manilhas (fica o estado
parado); trocar Manilhas na Config muda só aquele celular (mão e carta da mesa), a Carta rara já
toca na 1ª abertura depois da troca, e Som "Desligado" tira a vibração do PA.
**Daltonismo** (2.5): capturas com DevTools > Rendering > *Emulate vision deficiencies*,
deuteranopia e protanopia, nas duas mesas: nomes e anéis laranja no feltro, e um zap azul ao lado
de uma carta laranja. **Tamanho da visão** (7.9): na aba de rede, a mensagem de estado no fim de uma
mão ≤ 2 KB (se passar, cortar `eventos` para os últimos 8).

**Pronto quando:** checklist da seção 5 do design; capturas de daltonismo aprovadas pelo
verificador; visão ≤ 2 KB; build dentro de ~70 KB gzip para o Truco. Os 60 quadros num Android
simples ficam com o dono (seção 7).

**Depende de:** 10 (precisa de todos os eventos e da camada de arremessos).

---

### Etapa 12 — Como jogar, acabamento, revisão final e ponta a ponta

**Entrega:** [4] Como jogar (curto, cita "Mostrar a mão sem segurar"; 4 cartões com **Próximo**,
**Pular** e, no último, **Entendi**; abre sozinho **uma vez**, no primeiro lobby do aparelho, por
cima do lobby, marcado em `primeiraVez.ts`; o "voltar" faz o mesmo que Pular); o menu [17] ganha
**Como jogar** e **Sair da sala**; [19] Sair (manda `levantar` / `sairDaFila` antes, como
tentativa); 4.20 os estados vazios que faltarem; acessibilidade da seção 6 (rótulos como "Rei de
paus, manilha, zap", região `aria-live` com `anuncios.ts`, `BotaoFirme` com teclado e leitor de
tela); **"Mostrar a mão sem segurar"** entra na Config e passa a valer:
- **modo de mão:** cartas de face sempre à vista; **tocar levanta** a carta, com **Jogar** e
  **Coberta** ao lado; **tocar de novo ou deslizar joga**; cada carta com as ações acessíveis
  "Jogar" e "Jogar coberta";
- gritos com **um toque e confirmação** (o TalkBack ativa com clique simulado e nunca encheria o
  anel de 0,15 s);
- **espectador** com as 4 mãos sempre à vista, sem segurar (quando o anfitrião deixa ver).

**`carregar` sempre ligado** (o Truco sai do "Em breve"); deploy; revisão de código com várias
lentes.

**Arquivos (cria):** `telas/ComoJogar.tsx`; `maoSemSegurar.ts` (+ teste: máquina pura do modo
"tocar levanta / tocar de novo joga", irmã de `gestoDaMao.ts`); ajustes em todas as telas e em
`MenuDaMesa.tsx`, `Config.tsx`, `primeiraVez.ts`. **Muda:** `manifest.ts` (`carregar: () =>
import('./jogo')` sem condição); `docs/PLANO.md` (status da Fase 5).

**Testes:** `maoSemSegurar.test.ts` (levantar, trocar de carta, tocar de novo joga, coberta só na
2ª e 3ª vazas); `primeiraVez.test.ts` (Como jogar automático só uma vez).

**Como verificar:** ponta a ponta em 5 abas, partida do lobby à revanche com troca pela fila, uma
queda, um retorno pelo nome, uma rajada de tomates; nomes de 20 letras em 320 × 600 em todas as
telas (nenhum texto passa de 2 linhas nos botões); árvore de acessibilidade e uma mão jogada só
pelo teclado, com a opção ligada; Como jogar abrindo sozinho numa aba com o `localStorage` limpo, e
não de novo; **Papelito e Mural jogados de novo**, com uma sala de cada aberta durante o deploy.

**Pronto quando:** critérios da seção 5 deste plano, menos os que só o dono faz (seção 7), entre
eles **uma mão inteira com TalkBack** (meta mínima da seção 6 do design).

**Depende de:** todas.

## 4. Blocos para construir com workflows

Cada etapa é feita por um **construtor** e conferida por um **verificador** independente (outro
agente, que não escreveu o código). O verificador roda `npm run checar`, `npm test`, os testes da
sala (da etapa 2 em diante) e `npm run cobertura` quando a etapa mexe no motor, lê o diff contra o
design e o "pronto quando", e testa no navegador com várias abas quando a etapa tem tela. Achou
problema: volta ao construtor; só passa para o próximo bloco com tudo verde. Commit só quando o dono pedir ("Commit e
deploy"); cada etapa, e cada passo da etapa 2, fecha verde e isolado para poder virar um commit à parte.

| Bloco | Etapas | Em paralelo? | Portão para seguir |
|---|---|---|---|
| **A — Motor** | 1 | Sim, com B e D | 100% de cobertura no `motor/` |
| **B — Sala** | 2a → 2b → 2c → 2d (em série) | Sim, com A e D | Testes da sala iguais a cada passo + Papelito em 4 abas |
| **C — Regras e visão** | 3 | Não (precisa de A e 2c) | "Nunca vaza" no modo longo (20.000 partidas) |
| **D — Identidade** | 4 | Sim, com A e B | Página de conferência das cartas aprovada |
| **E — Mesa jogável** | 5 → 6 → 7 | Não | Mão com truco em 4 abas; deploy com `?bancada` |
| **F — Partida completa** | 8 → 9 | Não | Partida, revanche e queda em 5 abas |
| **G — Graça** | 10 → 11 | Não | Rajada sem travar; checklist da seção 5 do design |
| **H — Final** | 12 + revisão multi-lente | Não | Critérios da seção 5; o dono testa (seção 7) |

**Instrução fixa para todo construtor:** ler o design (seção 7 e a tela da etapa), não mexer nos
testes do Papelito, do Mural nem do `motor.test.ts` de hoje (testes novos em arquivos novos), nada de `Math.random`
ou `Date.now` em `motor/`, `regras.ts` e `visao.ts`, e `visao.ts` sempre campo a campo.

## 5. Pronto quando

Os critérios da seção 7.11 do design, resumidos:

- Uma partida do lobby à **revanche com troca pela fila**, em **4 celulares reais e um 5º
  assistindo**, sem travar e sem ação perdida.
- **Ninguém vê carta que não deveria**, conferido também pela rede: adversário nunca recebe `maos`
  nem carta alheia; espectador recebe as 4 mãos só com a opção ligada e nunca no ferro; quem senta
  deixa de recebê-las na transmissão seguinte. Inclusive na onze e no ferro.
- Selo "👀 N assistindo" certo em todos, com os nomes; "Edu está assistindo" com a partida andando.
- Feltro e madeira legíveis em 4 celulares (verso, lousa, nomes, anéis), ao sol e no brilho mínimo.
- Internet de um jogador desligada: "Esperando D" em ≤ 60 s; o espectador senta; carimbo em todos
  e a mão continua com as cartas de D.
- D volta pelo nome: carimbo em todos; com E no lugar, D pede e recebe o lugar.
- **Bloquear a tela por 10 s** (iPhone no Safari e Android) não pausa nem mostra carimbo; **por 20
  s** pausa, e ninguém conseguiu sentar antes dos 15 s.
- Leque que não cobre a mesa em 360 × 780; vaza em miniatura em 320 × 600; deslizar da borda não
  dispara o "voltar" (Android com gestos e Safari).
- Todas as telas com nomes de 20 letras em 320 × 600: nenhum texto passa de 2 linhas nos botões.
- O TRUCO! em 4 celulares soa junto, sem eco, e o carimbo aparece junto; o **toque firme de
  0,15 s** não dispara por roçar (3 pessoas).
- 10 tomates de 3 pessoas: nada coberto, nada travado, servidor cortando, `versao` igual.
- Movimento reduzido respeitado; "Sem arremessos" silencia só os arremessos.
- Manilhas: o PA só na mão aberta do dono, sem som; soltar no meio não deixa nada na tela; a mão
  fechada é igual com ou sem manilha.
- **Papelito e Mural funcionam como antes.**
- `npm test` verde; motor do Truco com 100% de cobertura; Truco somando menos de 10 s.

## 6. Riscos principais

Os riscos técnicos completos estão no design (7.12). Os que podem mudar o plano:

| Risco | Plano |
|---|---|
| **Vazar carta** (um campo novo no estado ou num evento chega a quem não devia) | `visao.ts` campo a campo; teste de propriedade em milhares de partidas; ações pela posição na mão; conferência pela aba de rede nas etapas 8, 9 e 12 |
| **Mexer na sala quebra o Papelito ou o Mural** (cliente e Worker sem testes hoje) | Etapa 2 em 4 passos isolados (um commit cada, quando o dono pedir); lógica nova pura em `motor.ts`; teste novo do cliente; testes da sala iguais e Papelito em 4 abas a cada passo; deploy com uma sala aberta |
| **Pausa falsa ou atrasada** (Safari derruba o WebSocket ao bloquear a tela; celular que some sem avisar) | Tolerância de 15 s com `foraDesde` no `kv`; conferência de presença (≤ 60 s); tela acesa; o dono mede no iPhone e ajusta o número |
| **Toque firme de 0,15 s dispara por roçar** ou o gesto da mão briga com o "voltar" do sistema | Lógica pura testada (`toqueFirme.ts`, `gestoDaMao.ts`); margens de 28 px; teste de mão com 3 pessoas na etapa 6/7, antes dos efeitos |
| **Eco do som em 4 celulares** | Agendamento pelo relógio da sala; atrasado demais toca sem som; carta comum a 60% |
| **Alarme da sala com três motivos** (limpeza, prazo, presença) | `proximoAlarme` puro e testado; presença só com a flag; os testes de hoje sem mudança |
| **Cartas pesadas** | Peças com `<use>`; tamanho conferido no build nas etapas 4 e 11 |

## 7. O que fica com o dono

Nada para decidir agora. O dono entra nestes momentos:

| Quando | O quê |
|---|---|
| Fim da etapa 6 (deploy com `?bancada`) | Uma mão em 4 celulares reais (iPhone no Safari e Android): segurar para ver, deslizar da borda sem disparar o "voltar", leque em celular pequeno |
| Etapa 7 | **Toque firme de 0,15 s** com 3 pessoas: não dispara por roçar e não demora; se precisar, trocar o número (o design compara 0,15, 0,25 e 0,4) |
| Etapa 9 | **Tolerância de 15 s** no iPhone e no Android: bloquear 10 s não pausa, 20 s pausa; ajustar o número se a mesa achar curto ou longo |
| Etapa 11 | **Sons** de ouvido em 4 celulares juntos (TRUCO! sem eco, volume da carta comum, arremessos), vibração no Android, feltro e madeira em telas diferentes, ao sol; **60 quadros num Android simples** no pior caso (3 arremessos, o carimbo e o PA do zap juntos, design 7.9); o PA das manilhas nos dois estilos e a vibração dele num Android |
| Etapa 12 | **Teste de mesa com 5 celulares reais** (4 jogando + 1 assistindo; iPhone e Android): partida do começo à revanche com troca pela fila, uma queda de verdade (internet desligada), retorno pelo nome, rajada de tomates; **uma mão inteira com TalkBack** e "Mostrar a mão sem segurar"; e o "sim" para tirar o Truco do "Em breve" |

## 8. Ajustes ao código (onde o design não bate com o que existe)

| Onde | O design diz | O código pede / o plano faz |
|---|---|---|
| Manifesto | "(já existe) jogadores { min: 4, max: 4 }" | Hoje é `{ min: 2, max: 4 }` com "Em duplas ou mano a mano": muda na etapa 4 |
| Testes da sala (7.7, mudança 4) | "os testes do cliente e da sala precisam passar iguais" | Não há teste do cliente nem do Worker; a lógica nova vai para funções puras em `motor.ts`, testadas em arquivos novos (`motor.test.ts` intocado), e a etapa 2b cria `src/net/cliente.test.ts` com WebSocket, `window` e `document` falsos |
| App antigo numa sala de Truco (7.7, mudança 5) | "cai na tela 'Atualizando o app' (com Recarregar)" | Cai em "jogo que esta versão do app não conhece", **sem botão**, em `TelaDaSala.tsx` e em `EntrarEmSala.tsx`. A etapa 5 separa dois casos: manifesto sem `carregar` (o `?bancada`) → "O Truco ainda não está liberado neste aparelho", sem botão; manifesto ausente (app velho) → "Atualizar o app" (`forcarAtualizacao`) e, sem versão nova, "Recarregar" |
| Visão com relógio (7.7, mudança 2) | `visao(…, agora?)` | Além do contrato, `agir` (que confere a visão de todos antes de gravar) e `estadoPara` passam o `agora`; `listaDeJogadores`, `agir` e `aplicarPrazo` ganham `foraDesde = {}` no fim, e `proximoAlarme` ganha `presenca?` no fim (assinaturas no 2c); o Worker lê o `foraDesde` do `kv` e o repassa |
| Texto do `nomeEmUso` ([15]) | "Alguém entrou como D…" na tela do Truco | Com 4009 o jogo é desmontado antes; o texto vem da sala, no 2d (`fechar(ws, 'nomeEmUso', { codigo, mensagem })`, só com `presencaImporta`) |
| Resumo de [13] | "14 mãos · 3 truco aceitos" com "dados que o jogo já tem" | `eventos` guarda só os últimos 16: o estado ganha `trucosAceitos` na etapa 3 |
| Cobertura de `regras.ts` e `visao.ts` | — | O `thresholds: { 100: true }` vale para todo o `include`: eles ficam fora e são medidos à parte (etapa 3) |
| Testes de tela | Módulos `Mao`, `BotaoFirme` testados | O Vitest só roda `src/**/*.test.ts` em Node, sem DOM: gesto e toque firme viram funções puras (`gestoDaMao.ts`, `toqueFirme.ts`), módulos que o design não listava |
| Cobertura | "Motor com 100%" | `vitest.config.ts` só mede o Sudoku: o `include` ganha o `motor/` do Truco na etapa 1 |
| Som (7.1, decisão 14) | Motor do Papelito/Sudoku em `src/core/som/` | O do Sudoku usa sessão `ambient`; no core a sessão vira parâmetro, com `playback` no Truco |
| Espectadores e "sentar no lugar" | Listados por alguns textos junto das mudanças da sala | Não mudam a sala (já aceita 16): ficam nas regras (etapas 3 e 9) |
| `?bancada` | "`carregar` só com `?bancada`" | Todo celular da mesa precisa do `?bancada` no endereço (no iPhone, pelo Safari); sem ele, a sala mostra "O Truco ainda não está liberado neste aparelho" |
| Manilhas (2.6, decisão 18) | Brilho parado que cresce com a força; estados parados na etapa 4 e o movimento (reflexo de 3 s, pulso de 1,6/0,9 s, chamas) na 11 | O dono trocou o brilho, em 21/12/2026 (design 9.2), pelo "PA!" ao abrir a mão em dois estilos. Tudo foi feito na etapa 4 (`manilhas/`, `componentes/manilhas/`, estado parado na `Carta`); a 6 liga a fachada na `Mao.tsx`; a 11 só põe o item Manilhas na Config, o estilo em `preferencias.ts` e a vibração do PA seguindo o Som |
| Chaves novas no `kv` | `foraDesde` e `presenca` | `ler()` do Worker hoje só apaga `sala` e `limpeza` ao descartar uma sala: passa a apagar as novas também |

## 9. Revisão do plano

Revisão de 20/12/2026: 31 apontamentos, todos conferidos no plano, no design e no código; **todos
reais**, nenhum descartado. O que mudou:

| Apontado | Feito |
|---|---|
| Menu [17] só na etapa 12, usado antes | `MenuDaMesa.tsx` nasce na etapa 5 (⋮, "voltar", Regras, Sala/Copiar, Fechar); a 8 põe "Quem assiste vê as mãos" e "Encerrar"; a 11, Config; a 12, Como jogar e Sair |
| `efeitos.ts` só na etapa 11 | Nasce na 7 com a entrada do carimbo; a 10 acrescenta o voo dos arremessos; a 11, o resto |
| Desenhos sem dono (letras, tinta falhada, olhos, objetos) | Etapa 4: alfabeto (ou Alfa Slab One), máscara e olhos; etapa 10: `arremessos/` com 5 objetos e 6 carinhas |
| Vaza em miniatura, marcadores e balões | Etapa 6, com verificação em 320 × 600 |
| "Sem conexão. Tentando voltar…" | Etapa 9 (`SemConexao.tsx`), com o roteiro do Worker caído |
| Linhas de presença do Começar e da Revanche | Etapa 5 (`consultas.ts`, com teste), etapa 8 (Revanche), etapa 9 (presença real e "Bia agora arruma a mesa.") |
| TalkBack e modo "Mostrar a mão sem segurar" | Etapa 12 (`maoSemSegurar.ts`, rótulos, espectador); TalkBack no "pronto quando" e na seção 7 |
| Dicas de primeira vez | `primeiraVez.ts` na etapa 6 (não na 11, para não usar antes de existir); dicas nas etapas 6, 7 e 12 |
| Resumo "3 truco aceitos", selo MÃO, chip da manilha, "Caio é o mão", círculo de giz | `trucosAceitos` no estado (etapa 3, ⚠️); selo e chip na 5; "Caio é o mão" na 7; resumo e giz na 8 |
| Brilho das manilhas, faixa do apelido e filete | Estados parados na etapa 4; só o movimento na 11 (depois, 21/12/2026: as manilhas inteiras na 4, seção 8) |
| "Pedir o lugar" e roda do arremesso | Provisório no menu da plaquinha na 9; na roda na 10; ícone de som na 11; espera do carimbo e descarte do 4º na 10 |
| Seção 5 incompleta | Item dos nomes de 20 letras e as partes cortadas de dois itens |
| Daltonismo e desempenho | Capturas e visão ≤ 2 KB na etapa 11; 60 quadros com o dono (seção 7) |
| Assinaturas do 2c | Escritas, com parâmetro opcional no fim; seção 8 atualizada |
| `foraDesde` de conexão vencida | `max(último ping, desde)`; ○ sem `foraDesde` conta do último sinal; teste dos 61 s |
| Cobertura de `regras.ts`/`visao.ts` | Fora do `include`, medidos à parte (etapa 3) |
| Teste de 2.000 partidas e `TRUCO_LONGO` no PowerShell | Timeout explícito, 200 partidas com `COBERTURA`, comando do PowerShell |
| Testes novos em `motor.test.ts` | Arquivos novos; `motor.test.ts` intocado |
| `lerEfemero` sem estado | Contrato final no 2b e `efemeroDe` puro no motor |
| Efêmero pelo console | Coberto pelo teste de `efemeroDe`; no navegador só o Mural igual |
| `cliente.test.ts` sem `window`/`document` | `vi.stubGlobal` e timers falsos descritos no 2b |
| "Atualizar o app" inútil no `?bancada` | Dois casos em `TelaDaSala` e `EntrarEmSala` (etapa 5, seção 8) |
| Texto do `nomeEmUso` no Truco | Levado para a sala no 2d |
| Abas anônimas e `localStorage` | Uma aba por jogador na mesma janela (`sessionStorage`) |
| `dev:worker` como ambiente das abas | `npm run dev` + `npm run dev:worker`; 8787/`previa` só no fim do bloco |
| Roteiro da etapa 9 contraditório | Dividido em queda (Offline com a aba aberta) e fechar/reabrir, mais presença, anfitrião e Worker caído |
| Alarme do Papelito "nos mesmos horários" | Trocado por teste "sem a flag, igual a hoje" + Papelito em 4 abas |
| Gesto de borda no computador | Só o teste dos 28 px; o gesto real com o dono |
| "Nenhuma resposta duplicada no servidor" | Teste em `regras.test.ts` com o mesmo `seq` |
| Lote do sorteio entre testes | Fábrica `criarAleatorioSeguro(preencher)` |
| Teste das 40 faces sem lugar | Dados em `cartas/pecas.ts`, sem JSX |
