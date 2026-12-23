// As 10 cores do Connect, na ordem em que entram em jogo. Conferidas por conferir-cores.mjs.
export const NOMES=['Telha','Anil','Mostarda','Mata','Céu','Rosa','Uva','Café','Capim','Pedra'];
export const FORMAS=['bola','quadrado','triângulo','cruz','losango','coração','estrela','lua','ampulheta','raio'];
export const PALETA={
 claro:{chao:'#EAE5DB',casa:'#F6F2EA',tinta:'#2A2723',cores:['#C93A01','#254CE3','#F0A620','#348960','#3DBEE5','#AD6590','#4A1A61','#642C1F','#8CC07E','#A9B0AE']},
 escuro:{chao:'#1A212A',casa:'#28323E',tinta:'#F1EDE4',cores:['#E0451B','#3375F6','#F7C30F','#6DC28A','#CED8DC','#BE749A','#D2AEF7','#8D766B','#C1FB9B','#FFF9E3']}};
const S={
 'bola':'M12 3.2a8.8 8.8 0 1 0 0 17.6a8.8 8.8 0 1 0 0-17.6Z',
 'quadrado':'M4 4H20V20H4ZM9.2 9.2V14.8H14.8V9.2Z',
 'triângulo':'M12 2.8L22 20.4H2Z',
 'cruz':'M8.7 2.5H15.3V8.7H21.5V15.3H15.3V21.5H8.7V15.3H2.5V8.7H8.7Z',
 'losango':'M12 1.5L20.5 12L12 22.5L3.5 12Z',
 'coração':'M12 21.2C4.4 15.3 2.2 12 2.2 8.4A5.2 5.2 0 0 1 12 5.9A5.2 5.2 0 0 1 21.8 8.4C21.8 12 19.6 15.3 12 21.2Z',
 'estrela':'M12 1.6L15 8.6L22.6 9.3L16.9 14.3L18.6 21.8L12 17.8L5.4 21.8L7.1 14.3L1.4 9.3L9 8.6Z',
 'lua':'M15.8 2.4A10 10 0 1 0 21.6 17.2A8.6 8.6 0 0 1 15.8 2.4Z',
 'ampulheta':'M3.6 2.8H20.4L14.4 12L20.4 21.2H3.6L9.6 12Z',
 'raio':'M14.6 1.4L4 13.6H10.6L8.8 22.6L20 9.9H13Z'};
export const SIMBOLOS=FORMAS.map(f=>S[f]);
