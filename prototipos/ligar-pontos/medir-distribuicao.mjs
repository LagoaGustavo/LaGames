import{mulberry32}from'./base.mjs';import{cobrir,nota,pares}from'./fundir.mjs';import{Logica}from'./logica.mjs';import{contar}from'./contar.mjs';
const casos=[[5,4],[5,5],[6,5],[6,6],[7,5],[7,6],[7,7],[8,6],[8,7],[8,8],[9,7],[9,8],[9,9],[9,10],[10,9],[10,10],[10,12]];
for(const[n,K]of casos){const r=mulberry32(n*100+K),lo=new Logica(n,n),N=300;let pr=0,av=0,nul=0,un=0,uv=0,viz=0,faixa=[0,0,0,0,0,0,0],confere=0,dir=0;
 for(let q=0;q<N;){let t=performance.now();const cs=cobrir(n,n,K,r);pr+=performance.now()-t;if(!cs){nul++;continue}q++;
  t=performance.now();const x=nota(lo,cs,Infinity);av+=performance.now()-t;
  if(n<9||q<=40){confere++;const c=contar(n,n,cs).total;if(c===1){un++;if(contar(n,n,cs,true).total===1)uv++}if(x.ok&&c!==1)throw Error('lógica fechou sem ser única')}
  if(x.ok)dir+=0;faixa[!x.ok?6:x.max===0?0:x.max<=1?1:x.max<=3?2:x.max<=6?3:x.max<=12?4:5]++}
 console.log(`${n}x${n} K=${K} cobre ${((N/(N+nul))*100).toFixed(0)}% ${(pr/N).toFixed(2)}ms aval ${(av/N).toFixed(1)}ms | única ${(100*un/confere).toFixed(0)}% (sem buraco ${(100*uv/confere).toFixed(0)}%) | direto,1,2-3,4-6,7-12,13+,não: ${faixa.map(f=>(100*f/N).toFixed(0)).join(' ')}`)}
