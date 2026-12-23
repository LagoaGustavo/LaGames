import{desenhar}from'../base.mjs';import{gerar2,avaliar}from'./gerar2.mjs';import{contar}from'../contar.mjs';
const casos=process.argv[2]?JSON.parse(process.argv[2]):[[5,[4,5]],[6,[4,5,6]],[7,[5,6,7]],[8,[6,7,8]],[9,[7,8,9]],[10,[8,10]]];const Q=+(process.argv[3]||12);
for(const[n,Ks]of casos)for(const K of Ks){const ms=[],av=[];let te=0,co=0,f;
 for(let q=0;q<Q;q++){const t=performance.now();f=gerar2(n,n,K,1000+q);ms.push(performance.now()-t);te+=f.tent;co+=f.cont;if(contar(n,n,f.caminhos).total!==1)throw Error('não é única');av.push(avaliar(n,n,f.caminhos))}
 ms.sort((a,b)=>a-b);const med=k=>av.map(a=>a[k]).sort((a,b)=>a-b)[Q>>1];
 console.log(`${n}x${n} K=${K} tent ${(te/Q).toFixed(1)} aval ${(co/Q)|0} ms mediana ${ms[Q>>1].toFixed(0)} pior ${ms.at(-1).toFixed(0)} | direto ${(med('direto')*100).toFixed(0)}% antecipações ${med('n')} maior ${med('max')}`)}
