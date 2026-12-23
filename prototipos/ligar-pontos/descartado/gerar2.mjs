// Gera por descida guiada pelo cérebro: a energia é quantas ligações ainda ficam em dúvida depois da dedução.
// Chegou a zero = existe UMA solução e ela sai por lógica.
import{mulberry32,vizinhas}from'../base.mjs';import{partir,trocar}from'./partir.mjs';import{toques}from'./gerar.mjs';import{Logica}from'../logica.mjs';
const pares=cs=>cs.map(c=>[c[0],c.at(-1)]);
export function gerar2(L,A,K,semente,{limite=1500,calor=1.2,min=3,antecipa=true,teto=Infinity,peso=2}={}){
 const r=mulberry32(semente),viz=vizinhas(L,A),lo=new Logica(L,A);let tent=0,cont=0;
 for(;;){tent++;const cs=partir(L,A,K,r,min),dono=new Int32Array(L*A);cs.forEach((p,k)=>p.forEach(i=>dono[i]=k));
  let t=toques(viz,dono,cs);for(let m=0;m<L*A*60;m++){const d=trocar(L,A,cs,dono,r,min);if(!d)continue;const t2=toques(viz,dono,cs);if(t2<=t||r()<Math.exp((t-t2)/(m<L*A*20?3:.3)))t=t2;else d()}
  const E=()=>{cont++;if(!lo.iniciar(pares(cs)))throw new Error('cérebro errou');if(lo.duv&&antecipa){const x=lo.antecipar({teto});if(x.erro)throw new Error('cérebro errou')}return lo.duv+peso*t};
  let a=E();
  for(let p=0;p<limite;p++){if(a===0)return{caminhos:cs,tent,cont};
   const antesT=t,ds=[];const q=1+((r()*3)|0);for(let g=0;g<200&&ds.length<q;g++){const d=trocar(L,A,cs,dono,r,min);if(d)ds.push(d)}
   if(!ds.length)break;t=toques(viz,dono,cs);const b=t>antesT+2?Infinity:E();
   if(b<=a||r()<Math.exp((a-b)/calor))a=b;else{while(ds.length)ds.pop()();t=antesT}}
 }}
export function avaliar(L,A,cs){const lo=new Logica(L,A);if(!lo.iniciar(pares(cs)))throw new Error('erro');const direto=1-lo.duv/lo.m;const x=lo.antecipar({medir:true});return{ok:x.ok,direto,n:x.notas.length,max:Math.max(0,...x.notas),soma:x.notas.reduce((a,b)=>a+b,0)}}
