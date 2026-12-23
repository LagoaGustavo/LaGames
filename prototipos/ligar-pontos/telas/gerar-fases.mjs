// Sorteia as fases de amostra da prévia: 3 por combinação de tamanho e nível. Saída: fases.json
import{writeFileSync}from'node:fs';import{mulberry32}from'../base.mjs';import{cobrir,nota}from'../fundir.mjs';import{Logica}from'../logica.mjs';
const PARES={5:[4,5],6:[5,6],7:[5,7],8:[7,9],9:[9,10]},nivel=m=>m===0?0:m===1?1:m<=3?2:m<=6?3:-1,r=mulberry32(2212),out=[];
for(const n of[5,6,7,8,9]){const cota=(n===5?[0,1]:[0,1,2,3]).map(v=>[v,3]),lo=new Logica(n,n);for(let t=0;t<20000&&cota.some(c=>c[1]);t++){const[a,b]=PARES[n],K=a+((r()*(b-a+1))|0),cs=cobrir(n,n,K,r);if(!cs)continue;const x=nota(lo,cs,6);if(!x.ok)continue;const c=cota.find(c=>c[0]===nivel(x.max)&&c[1]);if(!c)continue;c[1]--;
  const ordem=cs.map((_,i)=>i);for(let i=K-1;i>0;i--){const j=(r()*(i+1))|0;[ordem[i],ordem[j]]=[ordem[j],ordem[i]]}out.push({n,v:c[0],s:ordem.map(i=>cs[i])})}
 if(cota.some(c=>c[1]))throw Error('faltou fase '+n+JSON.stringify(cota))}
writeFileSync('fases.json','[\n'+out.map(f=>JSON.stringify(f)).join(',\n')+'\n]\n');console.log(out.length,'fases');
// Exemplo real de "ligou tudo e sobrou chão": numa fase com solução única, liga os pares por atalhos.
{const f5=[];for(let i=0;i<6000&&f5.length<250;i++){const n=6,c=cobrir(n,n,5,r);if(!c)continue;const x=nota(new Logica(n,n),c,1);if(x.ok)f5.push({n,v:nivel(x.max),s:c})}const {contar}=await import('../contar.mjs');let achou=null;
 for(const f of f5){for(let t=0;t<150&&!achou;t++){const n=f.n,ps=f.s.map(c=>[c[0],c.at(-1)]),oc=new Set(ps.flat()),ord=ps.map((_,i)=>i).sort(()=>r()-.5),b=[];let ok=true;
   for(const k of ord){const[a,z]=ps[k],de=new Map([[a,-1]]),q=[a];while(q.length&&!de.has(z)){const i=q.shift();for(const v of[i-n,i+1,i+n,i-1].sort(()=>r()-.5))if(v>=0&&v<n*n&&(Math.abs(v-i)===n||((v/n)|0)===((i/n)|0))&&!de.has(v)&&(v===z||!oc.has(v))){de.set(v,i);q.push(v)}}
    if(!de.has(z)){ok=false;break}const c=[];for(let i=z;i!==-1;i=de.get(i))c.unshift(i);c.forEach(i=>oc.add(i));b[k]=c}
   const sobra=n*n-oc.size;if(ok&&sobra>=2&&sobra<=4)achou={f,b,sobra}}if(achou)break}
 if(!achou)throw Error('sem exemplo de buraco');if(contar(achou.f.n,achou.f.n,achou.f.s).total!==1)throw Error('exemplo ambíguo');achou.f.b=achou.b;out.push(achou.f);
 writeFileSync('fases.json','[\n'+out.map(f=>JSON.stringify(f)).join(',\n')+'\n]\n');console.log('exemplo de buraco:',achou.f.n,'sobram',achou.sobra)}
