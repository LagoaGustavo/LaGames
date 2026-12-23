# Connect — Design do jogo

> **O que é:** como o Connect se apresenta e responde ao dedo. O porquê das escolhas está no
> [estudo](ligar-pontos-estudo.md).
>
> **Para ver e jogar:** abra [connect-telas.html](../../prototipos/ligar-pontos/connect-telas.html) com dois
> cliques. Tem o jogo para experimentar, todas as telas nos dois temas, as cores e os ícones.
>
> **(medido)** = conferido por programa ou no navegador do PC, com dedo simulado.
>
> Status: ✅ **aprovado pelo dono em 22/12/2026**, com o ícone 1 e os dias passados abertos. Construção: [fase-7-connect.md](../fase-7-connect.md).

---

## 1. Os 6 pilares

1. **O tabuleiro manda.** Durante a partida só existem o nível, a pausa, o contador de casas e 4 ferramentas.
2. **O dedo nunca espera.** O traço aparece antes de qualquer outra conta.
3. **Errar não custa.** Recuar devolve, Desfazer é ilimitado, nada é apagado por um toque.
4. **Nunca só cor.** Toda cor tem símbolo, e todo aviso tem forma ou texto.
5. **A dica ensina.** Primeiro onde olhar, depois o porquê.
6. **O prêmio é o chão pronto.** Sem estrela, sem sequência de dias, sem bronca.

---

## 2. Identidade

**Nome:** Connect (escolha do dono). **Visual:** piso de cacos de cerâmica.

| Elemento | Como é |
|---|---|
| **Casa vazia** | Quadrado claro de contrapiso, com cantos arredondados |
| **Peça** | Ladrilho inteiro, de cantos cortados, com um friso e o símbolo |
| **Caminho** | Faixa de cacos que ocupa a casa toda. Cada casa tem 3 ou 4 cacos, e as trincas continuam na casa seguinte |
| **Entre caminhos** | Um vão e um contorno: mostra para onde a faixa vai e onde ela acaba |
| **Piso pronto** | O vão vira rejunte escuro |
| **Letra** | Nunito, que já está no projeto |
| **Cor de ação** | Vermelhão de cimento queimado, só fora do tabuleiro |

### 2.1 Parecer com o Flow? A lista conferida

Vimos as imagens da loja do Flow Free em 22/12/2026, só para saber o que evitar.

| No Flow | No Connect |
|---|---|
| Fundo preto, grade de linhas finas | Cimento claro ou pedra azulada; casas soltas, sem linhas |
| Bolinhas coloridas | Ladrilhos de cantos cortados com símbolos |
| Traço de cano, mais fino que a casa | Faixa de cacos que ocupa a casa toda |
| Cores puras de tela | Cores de cerâmica |
| Conta passos ao terminar | Não conta jogadas |

### 2.2 O nome

- Na busca da App Store Brasil não apareceu app chamado só "Connect", mas a palavra está em dezenas de jogos do gênero.
- **INPI, consulta de 22/12/2026, marca idêntica, classe 9 (programas e jogos):** nenhum registro em vigor nessa classe. Quatro pedidos de
  "CONNECT" foram negados nela, dois da Sony, e mais dois de "CONNECT+". Há um registro em vigor em outra classe (Kerr Corporation).
- **Na prática (dedução, não é parecer de advogado):** dá para usar como nome dentro do LaGames, mas dificilmente daria para registrar como marca
  sozinho, e será difícil de achar numa busca. As classes 28 e 41 (jogos e entretenimento) não foram consultadas.

### 2.3 Ícone

Três propostas em [connect-logos/](connect-logos/), feitas com o mesmo piso do jogo e vistas em 48, 32 e 24 px.

| Proposta | A favor | Contra |
|---|---|---|
| **1. C de caco** ([ver](connect-logos/logo-1-c-de-caco.svg)) | O caminho entre duas peças desenha o C: explica o jogo e o nome | As trincas viram textura em 24 px |
| **2. Par** ([ver](connect-logos/logo-2-par.svg)) | A que mais chama no catálogo | Não diz o nome |
| **3. Piso pronto** ([ver](connect-logos/logo-3-piso-pronto.svg)) | Mostra o prêmio | A mais carregada |

**Recomendação: 1.**

---

## 3. Cores

| # | Nome | Símbolo | Claro | Escuro |
|---|---|---|---|---|
| 1 | Telha | bola | `#C93A01` | `#E0451B` |
| 2 | Anil | quadrado | `#254CE3` | `#3375F6` |
| 3 | Mostarda | triângulo | `#F0A620` | `#F7C30F` |
| 4 | Mata | cruz | `#348960` | `#6DC28A` |
| 5 | Céu | losango | `#3DBEE5` | `#CED8DC` |
| 6 | Rosa | coração | `#AD6590` | `#BE749A` |
| 7 | Uva | estrela | `#4A1A61` | `#D2AEF7` |
| 8 | Café | lua | `#642C1F` | `#8D766B` |
| 9 | Capim | ampulheta | `#8CC07E` | `#C1FB9B` |
| 10 | Pedra | raio | `#A9B0AE` | `#FFF9E3` |

As cores entram nessa ordem: um tabuleiro com 5 pares usa as 5 primeiras. O símbolo é o mesmo nos dois temas.

**Conferido (medido), já com o caco mais claro e o mais escuro de cada cor:**

| Exigência | Claro | Escuro |
|---|---|---|
| Distância entre as 7 primeiras, na pior das 4 visões | 15,0 | 14,8 |
| Distância entre as 10, na pior das 4 visões | 11,4 | 11,5 |
| Contraste com o chão (mínimo 3) | 4,9, pelo contorno | 3,05 |
| Contraste do símbolo na peça (mínimo 3) | 4,3 | 4,3 |

**Mudou em relação ao estudo:** lá a meta era 16 entre todas. Com 10 cores, isso só fechava com quase-pretos e cinzas. Ficou
~15 nas 7 primeiras e ~11 nas 10, no nível das melhores paletas que o estudo comparou, e o símbolo sempre
visível garante o resto.

---

## 4. As telas

| Tela | O que tem | O "voltar" do celular |
|---|---|---|
| **1. Abertura** | Continuar (só com partida salva), Desafio do dia, Jogo livre; embaixo: Meu quintal, Estatísticas, Config, Como jogar | Sai para o catálogo |
| **2. Jogo livre** | 5 tamanhos, 4 níveis, Jogar. Lembra a última escolha. No 5×5, Difícil e Mestre ficam apagados | Abertura |
| **3. Partida** | Nível, pausa, tabuleiro, "31 de 49 casas", Desfazer, Refazer, Recomeçar, Dica | Pausa |
| **4. 9×9 cheio** | A tela mais carregada, nos dois temas | — |
| **5. Sobrou chão** | "Tudo ligado! Faltam 4 casas.", com contorno tracejado nelas | Pausa |
| **6. Dica** | Folha embaixo do tabuleiro, em 3 degraus | Fecha a dica |
| **7. Pausa** | Continuar, Recomeçar, Config, Como jogar, Sair e guardar | Sai, com a partida salva |
| **8. Piso pronto** | Tempo, dicas, melhor tempo. No livre, o botão principal é "Próxima fase" | Abertura |
| **9. Meu quintal** | O mês, com a miniatura de cada desafio feito | Abertura |
| **10. Config** | Aparência, cortar ou bloquear, som, vibração, mostrar tempo, menos movimento | De onde veio |
| **11. Estatísticas** | Por tamanho: prontos e melhor tempo de cada nível | Abertura |
| **12. Como jogar** | 3 cartões: ligar; não cruzar; não deixar buraco | O mesmo que Pular |

**Situações que não têm tela própria:**

- **Preparando:** quase nunca aparece, porque há fases de reserva. Se demorar mais de 0,3 s: "Assentando um piso novo…", com Cancelar.
- **Recomeçar** não pergunta nada: o Desfazer traz tudo de volta.
- **Começar outra fase livre com uma pela metade** pergunta: "Trocar a partida guardada por uma nova?". A do dia fica num espaço separado e não se perde.
- **Partida salva que não abre:** é descartada, com um aviso de uma linha na abertura.
- **O tabuleiro nunca muda de lugar** quando a dica ou um recado aparece.
- **Celular deitado:** aviso para virar em pé. Tablet: mesmo desenho, com o tabuleiro até 540 px.

---

## 5. O gesto

As regras são as da [seção 6 do estudo](ligar-pontos-estudo.md). O que o protótipo definiu:

| Detalhe | Como ficou |
|---|---|
| **Trocar de casa** | Só depois de o dedo passar 12% da casa além da divisa |
| **Dedo rápido** | O caminho passa por todas as casas que a reta do dedo cruzou |
| **Diagonal na esquina** | Entre os dois lados possíveis, escolhe o que não corta ninguém |
| **Contornar uma peça** | Se a ponta ficou até 3 casas para trás, e só há casas vazias no meio, ela alcança o dedo |
| **Cortar um caminho já ligado** | Fica o pedaço mais comprido, preso à sua peça |
| **Par ligado** | O caminho não passa da peça final; recuar o reabre |
| **Ajuda visual** | Aro da cor em volta do dedo e moldura na peça de destino |
| **Só com toques** | Toque na peça ou no caminho, depois numa casa em linha reta livre |

**Conferido (medido):** 15 regras; 24 mil movimentos aleatórios sem nenhum caminho inválido, sempre voltando ao estado inicial ao recuar; 122 fases
resolvidas com o dedo simulado. Na tela, cada movimento custou ~0,4 ms no PC, sem contar o desenho do navegador.
**Falta sentir num celular de verdade.**

---

## 6. A dica

| Degrau | O que mostra | Exemplo |
|---|---|---|
| 1 | **Onde olhar:** moldura na região | "Olhe para este canto." |
| 2 | **O porquê** | "Ele só tem dois vizinhos, então o caminho passa pelos dois." |
| 3 | **O trecho,** pontilhado, com o botão Riscar | "Um deles é a peça Rosa (coração): o canto é dela." |

- Se algum trecho já riscado estiver errado, a dica começa por ele: "Este pedaço do Anil (quadrado) não tem saída."
- Cor é sempre citada com o símbolo.
- Conta uma dica por raciocínio, do degrau 1 ao 3. O melhor tempo só vale sem dica.

---

## 7. Efeitos e sons

| Quando | Imagem | Som | Vibração (Android) |
|---|---|---|---|
| Nova casa | Os cacos assentam, 110 ms | "Toc" de cerâmica, uma nota acima da anterior | Nenhuma |
| Recuar | Os cacos somem na hora | O mesmo toc, grave e baixo | Nenhuma |
| Par ligado | As duas peças pulam, 280 ms | Duas notas | 12 ms |
| Cortar | O trecho solta | Um toc grave | Nenhuma |
| Sobrou chão | Contorno nas casas vazias | Nenhum | Nenhuma |
| **Piso pronto** | Linha do tempo abaixo | Uma nota por par e um acorde | 20, 60, 40 ms |

**Piso pronto, 1,6 s, e um toque pula:** (1) o rejunte corre a partir da última casa; (2) em 0,5 s, uma onda de brilho atravessa
o piso na diagonal; (3) o cartão sobe. Nada pisca.

- **Sons feitos na hora pelo celular,** em escala de 5 notas, em que qualquer combinação soa bem. Nenhum arquivo de áudio.
- Convivem com a música da pessoa e respeitam o silencioso do iPhone, como no Sudoku.
- **Menos movimento:** sem pulo nem onda; o rejunte aparece por inteiro.

---

## 8. Acessibilidade

- Casas de 36 px no 9×9 num celular de 360 px (medido); botões de 44 px ou mais.
- Jogável só com toques. O leitor de tela anuncia casa, cor, símbolo e o contador.
- Nome da cor sempre junto do símbolo nos textos.

---

## 9. Como será construído

```
src/games/connect/
  manifest.ts · jogo.tsx · connect.css · logo-simbolo.svg
  motor/     sorteio, geometria, gerador, cérebro, níveis, desafio do dia, dica   (puro, 100% testado)
  gesto.ts   o dedo, sem tela                                                    (puro, 100% testado)
  piso.ts    o desenho dos cacos
  regras.ts · preferencias.ts · estatisticas.ts · fabrica.ts · gerador.worker.ts · som.ts
  telas/ · componentes/
```

- **Fora da pasta do jogo:** só uma linha em `vitest.config.ts`, para exigir 100% de testes no motor. Aviso antes.
- **Ordem:** motor e medição com o processador limitado → gesto e tabuleiro → partida e save → dica → telas → sons e festa → revisão no navegador.
- **Quintal:** cada dia feito guarda o próprio desenho, para a miniatura não mudar se o gerador for atualizado.

---

## 10. Decisões do dono

| # | Pergunta | Recomendação |
|---|---|---|
| 1 | **O visual e as telas estão aprovados?** | — |
| 2 | **Qual ícone?** | **1, C de caco** |
| 3 | **Desafios de dias passados podem ser jogados depois?** | **Sim,** a partir do dia do lançamento. Combina com não cobrar quem faltou |

---

## 11. Limites

- Nada foi testado em celular real: nem o toque, nem os sons no alto-falante, nem a vibração.
- Os sons do protótipo são um rascunho; ninguém os ouviu ainda.
- O protótipo usa fases de amostra, não gera na hora, e nele a dica só existe como tela.
- A simulação de daltonismo é uma conta, não um teste com pessoas.
