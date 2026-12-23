// Gerador escolhido: cada casa começa sozinha; funde pontas vizinhas em ordem sorteada, recusando fusão em que
// o caminho encoste nele mesmo; ajusta com trocas de ponta até ter K caminhos de 3+ casas. Quem não serve é recusado.
import{mulberry32,vizinhas}from'./base.mjs';import{Logica}from'./logica.mjs';
export function cobrir(L,A,K,r,min=3){const viz=vizinhas(L,A),n=L*A,dono=new Int16Array(n),cs=[];for(let i=0;i<n;i++){dono[i]=i;cs.push([i])}let q=n;
 const vizDe=(i,c)=>{let g=0;for(const v of viz[i])if(dono[v]===c)g++;return g};
 const fundir=(i,j)=>{const a=dono[i],b=dono[j];if(a===b)return false;const ca=cs[a],cb=cs[b];
  if((ca[0]!==i&&ca.at(-1)!==i)||(cb[0]!==j&&cb.at(-1)!==j))return false;
  let g=0;for(const x of cb)g+=vizDe(x,a);if(g!==1)return false; // só pode encostar no ponto da emenda
  if(ca.at(-1)!==i)ca.reverse();if(cb[0]!==j)cb.reverse();for(const x of cb){dono[x]=a;ca.push(x)}cs[b]=null;q--;return true};
 const lig=[];for(let i=0;i<n;i++)for(const v of viz[i])if(v>i)lig.push([i,v]);
 const passada=()=>{for(let i=lig.length-1;i>0;i--){const j=(r()*(i+1))|0,t=lig[i];lig[i]=lig[j];lig[j]=t}for(const[a,b]of lig){if(q<=K)break;fundir(a,b)}};
 passada();
 for(let v=0;v<60;v++){const curtos=cs.some(c=>c&&c.length<min);if(q===K&&!curtos)return cs.filter(Boolean);if(q<K)return null;
  for(let m=0;m<n;m++){const i=(r()*n)|0,a=dono[i],ca=cs[a];const ini=ca[0]===i;if(!ini&&ca.at(-1)!==i)continue; // passa a ponta i para o caminho vizinho
   const j=viz[i][(r()*viz[i].length)|0],b=dono[j];if(b===a)continue;const cb=cs[b],bi=cb[0]===j;if(!bi&&cb.at(-1)!==j)continue;if(vizDe(i,b)!==1)continue;
   if(ca.length===1){cs[a]=null;q--}else ini?ca.shift():ca.pop();bi?cb.unshift(i):cb.push(i);dono[i]=b;if(q<K)return null}
  passada()}
 return null}
export const pares=cs=>cs.map(c=>[c[0],c.at(-1)]);
// Nota: {ok, direto, n, max, soma}; ok=false quando não fecha com antecipações de até `teto` trechos.
export function nota(lo,cs,teto){if(!lo.iniciar(pares(cs)))throw Error('cérebro errou');const direto=1-lo.duv/lo.m;if(!lo.duv)return{ok:true,direto:1,n:0,max:0,soma:0};
 const x=lo.antecipar({medir:true,teto});if(x.erro)throw Error('cérebro errou');return{ok:x.ok,direto,n:x.notas.length,max:Math.max(0,...x.notas),soma:x.notas.reduce((a,b)=>a+b,0)}}
