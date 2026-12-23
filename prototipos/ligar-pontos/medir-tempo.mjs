// Tempo de "gerar até acertar" por tamanho e nível. Uso: node medir-tempo.mjs <lado>
import{mulberry32}from'./base.mjs';import{cobrir,nota}from'./fundir.mjs';import{Logica}from'./logica.mjs';import{contar}from'./contar.mjs';
const n=+process.argv[2];const FAIXAS={Facil:[0,0],Medio:[1,1],Dificil:[2,3],Mestre:[4,6]};
const KS={5:{Facil:[4,5],Medio:[4,4],Dificil:[4,4],Mestre:[4,4]},6:{Facil:[5,6],Medio:[5,6],Dificil:[4,5],Mestre:[4,5]},7:{Facil:[6,7],Medio:[6,7],Dificil:[6,7],Mestre:[5,6]},8:{Facil:[8,9],Medio:[7,8],Dificil:[7,8],Mestre:[7,8]},9:{Facil:[10,10],Medio:[9,10],Dificil:[9,10],Mestre:[9,10]},10:{Facil:[10,12],Medio:[10,12],Dificil:[10,12],Mestre:[10,12]}}[n];
for(const[nome,[lo_,hi]]of Object.entries(FAIXAS)){const ms=[];let te=0,ck=0;const ini=performance.now();
 for(let q=0;q<80&&performance.now()-ini<11000;q++){const r=mulberry32(n*1e5+q),lo=new Logica(n,n),t=performance.now();
  for(;;){te++;const K=KS[nome][0]+((r()*(KS[nome][1]-KS[nome][0]+1))|0),cs=cobrir(n,n,K,r);if(!cs)continue;const x=nota(lo,cs,hi);if(x.ok&&x.max>=lo_){ms.push(performance.now()-t);if(q<8){ck++;if(contar(n,n,cs).total!==1)throw Error('não única')}break}}}
 ms.sort((a,b)=>a-b);const Q=ms.length;console.log(`${n}x${n} ${nome.padEnd(7)} pares ${KS[nome].join('-')} n=${Q} tentativas ${(te/Q).toFixed(0)} média ${(ms.reduce((a,b)=>a+b,0)/Q).toFixed(1)} p90 ${ms[(Q*.9)|0].toFixed(0)} pior ${ms.at(-1).toFixed(0)} ms | únicas conferidas ${ck}`)}
