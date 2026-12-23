// Cobre a grade com caminhos: um caminho hamiltoniano embaralhado ("backbite"), cortado em K
// pedaços, e depois misturado por trocas de ponta (a ponta de um vira a ponta do vizinho).
import{vizinhas}from'../base.mjs';
export function hamiltoniano(L,A,r,voltas=8){const viz=vizinhas(L,A),n=L*A;let c=[];
 for(let y=0;y<A;y++)for(let x=0;x<L;x++)c.push(y*L+(y%2?L-1-x:x));
 const pos=new Int32Array(n);c.forEach((v,j)=>pos[v]=j);
 const vira=(a,b)=>{while(a<b){const t=c[a];c[a]=c[b];c[b]=t;pos[c[a]]=a;pos[c[b]]=b;a++;b--}};
 for(let k=0;k<n*voltas;k++){const fim=r()<.5,p=fim?c[n-1]:c[0],v=viz[p][(r()*viz[p].length)|0],j=pos[v];
  if(fim){if(j!==n-2)vira(j+1,n-1)}else if(j!==1)vira(0,j-1)}
 return c}
export const encosta=(viz,dono,c)=>{ // o caminho encosta nele mesmo?
 for(let j=0;j<c.length;j++){let g=0;for(const v of viz[c[j]])if(dono[v]===dono[c[j]])g++;if(g!==((j===0||j===c.length-1)?1:2))return true}return false};
export function partir(L,A,K,r,min=3){const c=hamiltoniano(L,A,r),n=L*A;let sobra=n-K*min;const t=Array(K).fill(min);while(sobra--)t[(r()*K)|0]++;
 let j=0;return t.map(q=>c.slice(j,j+=q))}
// uma troca: tira a ponta do caminho a e põe na ponta do caminho b. Devolve função de desfazer, ou null.
export function trocar(L,A,cs,dono,r,min=3){const viz=vizinhas(L,A),a=(r()*cs.length)|0,ca=cs[a];if(ca.length<=min)return null;
 const ini=r()<.5,p=ini?ca[0]:ca.at(-1),v=viz[p][(r()*viz[p].length)|0],b=dono[v];if(b===a)return null;const cb=cs[b];
 const bi=cb[0]===v,bf=cb.at(-1)===v;if(!bi&&!bf)return null;
 ini?ca.shift():ca.pop();bi?cb.unshift(p):cb.push(p);dono[p]=b;
 return()=>{bi?cb.shift():cb.pop();ini?ca.unshift(p):ca.push(p);dono[p]=a}}
