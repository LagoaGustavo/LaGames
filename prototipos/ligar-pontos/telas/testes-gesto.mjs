import assert from'node:assert/strict';import*as G from'./gesto.mjs';import{mulberry32}from'../base.mjs';import{cobrir,pares}from'../fundir.mjs';
// 4×4: cor 0 nas casas 0 e 3 (linha de cima), cor 1 em 4 e 7, cor 2 em 8 e 15
const f={n:4,pares:[[0,3],[4,7],[8,15]]},V=[[],[],[]],meio=i=>[i%4+.5,((i/4)|0)+.5],ir=(g,...is)=>is.forEach(i=>G.mover(g,...meio(i)));let n=0;const t=(nome,fn)=>{fn();n++};
t('tocar não apaga',()=>{const cs=[[0,1,2,3],[],[]],g=G.comecar(f,cs,0);assert.equal(G.atual(g),cs);G.mover(g,.9,.9);assert.equal(G.atual(g),cs)});
t('arrastar liga',()=>{const g=G.comecar(f,V,0);ir(g,1,2,3);assert.deepEqual(G.atual(g)[0],[0,1,2,3]);assert(G.ligado(f,0,G.atual(g)[0]))});
t('dedo rápido completa as casas do meio',()=>{const g=G.comecar(f,V,0);ir(g,3);assert.deepEqual(G.atual(g)[0],[0,1,2,3])});
t('ligado não passa do fim',()=>{const g=G.comecar(f,V,0);ir(g,3,7,11);assert.deepEqual(G.atual(g)[0],[0,1,2,3])});
t('peça alheia é parede',()=>{const g=G.comecar(f,V,0);ir(g,4);assert.deepEqual(G.atual(g)[0],[])});
t('cortar e devolver',()=>{const cs=[[],[4,5,6,7],[]],g=G.comecar(f,cs,0);ir(g,1,5);assert.deepEqual(G.atual(g)[0],[0,1,5]);assert.deepEqual(G.atual(g)[1],[7,6]);ir(g,1);assert.deepEqual(G.atual(g)[1],[4,5,6,7]);ir(g,0);assert.equal(G.atual(g),cs)});
t('bloquear',()=>{const cs=[[],[4,5,6,7],[]],g=G.comecar(f,cs,0,{bloquear:true});ir(g,1,5);assert.deepEqual(G.atual(g)[0],[0,1]);assert.deepEqual(G.atual(g)[1],[4,5,6,7])});
t('do meio continua dali',()=>{const cs=[[0,1,2,3],[],[]],g=G.comecar(f,cs,2);ir(g,6);assert.deepEqual(G.atual(g)[0],[0,1,2,6])});
t('recuar por cima',()=>{const cs=[[0,1,2],[],[]],g=G.comecar(f,cs,2);ir(g,1);assert.deepEqual(G.atual(g)[0],[0,1]);ir(g,0);assert.deepEqual(G.atual(g)[0],[])});
t('tremor na divisa não troca',()=>{const g=G.comecar(f,V,0);assert(!G.mover(g,1.05,.5));assert(G.mover(g,1.2,.5));assert(!G.mover(g,.95,.5));assert.deepEqual(G.atual(g)[0],[0,1])});
t('interrupção devolve as outras cores',()=>{const cs=[[],[4,5,6,7],[]],g=G.comecar(f,cs,0);ir(g,1,5,9);const r=G.interromper(g);assert.deepEqual(r[0],[0,1]);assert.deepEqual(r[1],[4,5,6,7])});
t('esquina prefere não cortar',()=>{const cs=[[],[4,5],[]],g=G.comecar(f,cs,0);ir(g,1);G.mover(g,2.6,1.6);assert.deepEqual(G.atual(g)[1],[4,5]);assert.deepEqual(G.atual(g)[0],[0,1,2,6])});
t('contorna peça por atalho vazio',()=>{const ff={n:4,pares:[[0,3],[1,15]]},g=G.comecar(ff,[[],[]],0);G.mover(g,2.5,.5);assert.deepEqual(G.atual(g)[0],[]);});
t('só com toques',()=>{assert.deepEqual(G.tocar(f,V,0,0,2)[0],[0,1,2]);assert.deepEqual(G.tocar(f,V,0,0,3)[0],[0,1,2,3]);assert.equal(G.tocar(f,V,0,0,5),null);assert.equal(G.tocar(f,V,0,0,8),null)});
t('buraco avisado',()=>{const s=G.situacao(f,[[0,1,2,3],[4,5,6,7],[8,9,10,11,15]]);assert(s.sobrou&&!s.pronto);assert.deepEqual(s.vazias,[12,13,14])});
// Dedo aleatório: em qualquer gesto, os caminhos continuam válidos e voltar ao início devolve tudo.
const r=mulberry32(5);let mov=0;for(let q=0;q<1500;q++){const N=5+((r()*5)|0),c=cobrir(N,N,N,r);if(!c)continue;const F={n:N,pares:pares(c)};let cs=F.pares.map(()=>[]);
 for(let h=0;h<12;h++){const i=(r()*N*N)|0,op={bloquear:r()<.3},g=G.comecar(F,cs,i,op);if(!g)continue;for(let m=0;m<8;m++){const s=r()<.2?N:1.5;G.mover(g,(g.x??i%N)+(r()-.5)*2*s,(g.y??(i/N|0))+(r()-.5)*2*s);mov++;const a=G.atual(g),visto=new Set(),P=G.pecas(F);
   a.forEach((p,k)=>p.forEach((x,j)=>{assert(!visto.has(x),'casa dividida');visto.add(x);if(j)assert(G.vizinha(N,p[j-1],x),'salto');else assert(F.pares[k].includes(x),'não começa na peça');if(P.has(x))assert.equal(P.get(x),k)}));if(op.bloquear)a.forEach((p,k)=>{if(k!==g.k)assert.deepEqual(p,cs[k])})}
  const fim=G.atual(g);const vai=g.t.slice(0,g.inicio.length).join()===g.inicio.join();if(vai){const z={...g,t:[...g.inicio]};assert.equal(G.atual(z),cs)}cs=r()<.15?G.interromper(g):fim}}
// Resolver traçando a solução com o dedo
let feitas=0;for(let q=0;q<300;q++){const N=5+(q%5),c=cobrir(N,N,N,r);if(!c)continue;const F={n:N,pares:pares(c)};let cs=F.pares.map(()=>[]);for(const p of c){const g=G.comecar(F,cs,p[0]);for(const i of p.slice(1))G.mover(g,i%N+.2+r()*.6,((i/N)|0)+.2+r()*.6);cs=G.atual(g)}assert(G.situacao(F,cs).pronto,'não fechou');feitas++}
console.log(`PASSOU: ${n} regras, ${mov} movimentos aleatórios, ${feitas} fases resolvidas com o dedo`);
