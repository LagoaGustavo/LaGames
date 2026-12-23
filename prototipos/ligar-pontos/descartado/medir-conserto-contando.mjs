import{desenhar}from'../base.mjs';import{gerar}from'./gerar.mjs';import{contar}from'../contar.mjs';
const sb=process.argv[2]==='sem';
for(const[n,Ks]of[[5,[4,5]],[6,[4,5,6]],[7,[5,6,7]],[8,[6,7,8]],[9,[7,9]],[10,[8,10]]])for(const K of Ks){const Q=n<8?30:n<9?12:5,ms=[];let te=0,co=0,f;
 for(let q=0;q<Q;q++){const t=performance.now();f=gerar(n,n,K,1000+q,{semBuraco:sb});ms.push(performance.now()-t);te+=f.tent;co+=f.cont;if(contar(n,n,f.caminhos,sb).total!==1)throw 1}
 ms.sort((a,b)=>a-b);console.log(`${n}x${n} K=${K} tent ${(te/Q).toFixed(1)} contagens ${(co/Q)|0} ms mediana ${ms[Q>>1].toFixed(0)} pior ${ms.at(-1).toFixed(0)}`);if(q=>1&&K===Ks[Ks.length-1])console.log(desenhar(n,n,f.caminhos))}
