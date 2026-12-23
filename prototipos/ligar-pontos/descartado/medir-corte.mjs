import{mulberry32,desenhar,vizinhas}from'../base.mjs';import{contar,contarForcaBruta}from'../contar.mjs';import{partir,trocar,encosta}from'./partir.mjs';
const r=mulberry32(1);let ok=0;
for(let q=0;q<300;q++){const L=3+((r()*3)|0),A=3+((r()*3)|0),K=2+((r()*3)|0);if(L*A<K*3)continue;const c=partir(L,A,K,r);
 for(const v of[false,true]){const a=contar(L,A,c,v).total,b=contarForcaBruta(L,A,c,v);if(a!==b){console.log('ERRO',L,A,K,v,a,b);process.exit(1)}ok++}}
console.log('contagens iguais à força bruta:',ok);
for(const[n,Ks]of[[5,[4,5]],[6,[5,6]],[7,[6,7,8]],[8,[7,8,9]],[9,[8,9,10]],[10,[9,10,12]]])for(const K of Ks){let u=0,uv=0,pico=0,ms=0,Q=n>8?60:200,tot=[];
 for(let q=0;q<Q;q++){const c=partir(n,n,K,r);const dono=new Int32Array(n*n);c.forEach((p,k)=>p.forEach(i=>dono[i]=k));for(let m=0;m<n*n*20;m++)trocar(n,n,c,dono,r);
  const t=performance.now(),x=contar(n,n,c);ms+=performance.now()-t;pico=Math.max(pico,x.pico);tot.push(x.total);if(x.total===1){u++}}
 tot.sort((a,b)=>a-b);console.log(`${n}x${n} K=${K} únicas ${(100*u/Q).toFixed(1)}% mediana de soluções ${tot[Q>>1]} ms/contagem ${(ms/Q).toFixed(1)} pico ${pico}`)}
