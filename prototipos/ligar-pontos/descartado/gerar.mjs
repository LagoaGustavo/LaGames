// Gera por descida: mistura uma cobertura e vai aceitando trocas que diminuem o número de soluções,
// até sobrar UMA. Limite por número de passos (nunca por relógio), para a mesma semente dar a mesma fase.
import{mulberry32,vizinhas}from'../base.mjs';import{contar}from'../contar.mjs';import{partir,trocar}from'./partir.mjs';
export function toques(viz,dono,cs){let t=0;for(const c of cs)c.forEach((i,j)=>{let g=0;for(const v of viz[i])if(dono[v]===dono[i])g++;t+=g-((j===0||j===c.length-1)?1:2)});return t/2}
export function gerar(L,A,K,semente,{semBuraco=false,limite=400,calor=.25,min=3,peso=.7}={}){
 const r=mulberry32(semente),viz=vizinhas(L,A);let tent=0,cont=0;
 for(;;){tent++;const cs=partir(L,A,K,r,min),dono=new Int32Array(L*A);cs.forEach((p,k)=>p.forEach(i=>dono[i]=k));
  // mistura e tira os encostos sem contar soluções (barato)
  let t=toques(viz,dono,cs);for(let m=0;m<L*A*60;m++){const d=trocar(L,A,cs,dono,r,min);if(!d)continue;const t2=toques(viz,dono,cs);if(t2<=t||r()<Math.exp((t-t2)/(m<L*A*20?3:.3)))t=t2;else d()}
  const E=()=>{cont++;const x=contar(L,A,cs,semBuraco).total;return{x,e:Math.log(x)+peso*t}};
  let a=E();
  for(let p=0;p<limite;p++){if(a.x===1&&t===0)return{caminhos:cs,tent,cont};
   const antesT=t,ds=[];const q=1+((r()*3)|0);for(let g=0;g<200&&ds.length<q;g++){const d=trocar(L,A,cs,dono,r,min);if(d)ds.push(d)}
   if(!ds.length)break;t=toques(viz,dono,cs);const b=t>antesT+2?{x:Infinity,e:Infinity}:E();
   if(b.e<=a.e||r()<Math.exp((a.e-b.e)/calor))a=b;else{while(ds.length)ds.pop()();t=antesT}}
 }}
