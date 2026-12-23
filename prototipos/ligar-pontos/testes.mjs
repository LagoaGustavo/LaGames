import{mulberry32}from'./base.mjs';import{cobrir,nota,pares}from'./fundir.mjs';import{Logica}from'./logica.mjs';import{contar,contarForcaBruta}from'./contar.mjs';
const r=mulberry32(7);let a=0,b=0,c=0;
while(a<400){const L=3+((r()*3)|0),A=3+((r()*3)|0),K=2+((r()*3)|0);if(L*A<K*3)continue;const cs=cobrir(L,A,K,r);if(!cs)continue;
 for(const v of[false,true])if(contar(L,A,cs,v).total!==contarForcaBruta(L,A,cs,v))throw Error('contador ≠ força bruta');a++}
for(let q=0;q<1500;){const n=5+((r()*4)|0),K=n-((r()*2)|0),cs=cobrir(n,n,K,r);if(!cs)continue;q++;const lo=new Logica(n,n),x=nota(lo,cs,Infinity);b++;
 if(x.ok){c++;if(contar(n,n,cs).total!==1)throw Error('fechou sem ser única');
  const dentro=new Set();for(const p of cs)for(let i=1;i<p.length;i++)dentro.add(Math.min(p[i],p[i-1])+','+Math.max(p[i],p[i-1]));
  lo.lig.forEach(([u,v],e)=>{if((lo.v[e]===1)!==dentro.has(u+','+v))throw Error('o cérebro chegou a outra solução')})}}
const f=()=>JSON.stringify(cobrir(7,7,7,mulberry32(99)));if(f()!==f())throw Error('semente');
console.log(`ok: ${a} contagens conferidas por força bruta; ${b} fases avaliadas, ${c} fechadas pelo cérebro, todas iguais à solução e únicas`)
