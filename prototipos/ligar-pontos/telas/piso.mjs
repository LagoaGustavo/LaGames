// O desenho do piso: cada casa são 3 ou 4 cacos cujas trincas continuam na casa vizinha do mesmo caminho.
import{SIMBOLOS}from'./paleta.mjs';import{pecas,ligado}from'./gesto.mjs';
const h=(a,b)=>{let x=Math.imul(a+1,374761393)^Math.imul(b+7,668265263);x=Math.imul(x^(x>>>13),1274126177);return((x^(x>>>16))>>>0)/4294967296};
const P=a=>a.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join('L');
/** O que há em cada casa: cor, lados ligados (N L S O = 1 2 4 8), se é peça, se o par está ligado, se leva símbolo leve. */
export function mapa(f,cs){const n=f.n,m=Array.from({length:n*n},()=>null);for(const[i,k]of pecas(f))m[i]={k,l:0,p:1,o:0,s:0};
 cs.forEach((c,k)=>{const o=ligado(f,k,c)?1:0;c.forEach((i,j)=>{const x=m[i]=m[i]?.p?{...m[i],o}:{k,l:0,p:0,o,s:o&&j%3===2&&j<c.length-2?1:0};for(const v of[c[j-1],c[j+1]])if(v!==undefined)x.l|=v===i-n?1:v===i+1?2:v===i+n?4:8})});return m}
export function casa(n,i,x){const X=i%n*100,Y=((i/n)|0)*100;if(!x)return'';const N=x.l&1,L=x.l&2,S=x.l&4,O=x.l&8,a=X+(O?-.4:4),b=X+(L?100.4:96),c=Y+(N?-.4:4),d=Y+(S?100.4:96),q=13;
 const canto=(cx,cy,livre,u,v)=>livre?[[cx,cy+v*q],[cx+u*q,cy]]:[[cx,cy]];
 const no=canto(a,c,!N&&!O,1,1),ne=canto(b,c,!N&&!L,-1,1).reverse(),se=canto(b,d,!S&&!L,-1,-1),so=canto(a,d,!S&&!O,1,-1).reverse();
 const eN=[X+30+40*h(i,1),c],eS=[X+30+40*h(i+n,1),d],eO=[a,Y+30+40*h(i,2)],eL=[b,Y+30+40*h(i+1,2)],m=[X+36+28*h(i,3),Y+36+28*h(i,4)];
 let g='';const k=x.k,tom=j=>['c','a','b'][(h(i,10+j)*3)|0]+k;
 const volta=[...no,...ne,...se,...so];
 if(x.p)g+=`<path fill="var(--c${k})" d="M${P(volta)}Z"/>`;
 else{const Q=[[...no,eN,m,eO],[eN,...ne,eL,m],[m,eL,...se,eS],[eO,m,eS,...so]],z=(h(i,5)*7)|0; // às vezes dois cacos são um só
  const cacos=z===0?[[...no,eN,m,eS,...so],Q[1],Q[2]]:z===1?[[...no,...ne,eL,m,eO],Q[2],Q[3]]:z===2?[Q[0],Q[3],[eN,...ne,...se,eS,m]]:Q;
  g+=cacos.map((t,j)=>`<path class="caco" fill="var(--${tom(j)})" d="M${P(t)}Z"/>`).join('')}
 // contorno só nos lados sem ligação
 const lado=[];if(!N)lado.push([no.at(-1),ne[0]]);if(ne.length>1)lado.push(ne);if(!L)lado.push([ne.at(-1),se[0]]);if(se.length>1)lado.push(se);if(!S)lado.push([se.at(-1),so[0]]);if(so.length>1)lado.push(so);if(!O)lado.push([so.at(-1),no[0]]);if(no.length>1)lado.push(no);
 g+=`<path class="borda" stroke="var(--o${k})" d="${lado.map(t=>'M'+P(t)).join('')}"/>`;
 if(x.p)g+=`<rect class="friso" x="${X+13}" y="${Y+13}" width="74" height="74" rx="9" stroke="var(--t${k})"/><path class="simb" fill="var(--t${k})" fill-rule="evenodd" transform="translate(${X+21.5} ${Y+21.5}) scale(2.375)" d="${SIMBOLOS[k]}"/>`;
 else if(x.s)g+=`<path fill="var(--t${k})" opacity=".55" fill-rule="evenodd" transform="translate(${X+32} ${Y+32}) scale(1.5)" d="${SIMBOLOS[k]}"/>`;
 return g}
export const chave=x=>x?`${x.k},${x.l},${x.p},${x.o},${x.s}`:'';
export function piso(f,cs,{classe='',extra='',vazias=[],rotulo='Tabuleiro'}={}){const n=f.n,m=mapa(f,cs),v=new Set(vazias);let a='',b='',c='';
 for(let i=0;i<n*n;i++){const x=i%n,y=(i/n)|0;a+=`<rect class="casa${v.has(i)?' falta':''}" x="${x*100+5}" y="${y*100+5}" width="90" height="90" rx="11"/>`;b+=`<rect class="rejunte" x="${x*100-1}" y="${y*100-1}" width="102" height="102"/>`;c+=`<g class="c" data-i="${i}">${casa(n,i,m[i])}</g>`}
 return`<svg class="piso ${classe}" viewBox="-6 -6 ${n*100+12} ${n*100+12}" role="img" aria-label="${rotulo}">${a}<g class="rejuntes">${b}</g><g class="cacos">${c}</g>${extra}</svg>`}
