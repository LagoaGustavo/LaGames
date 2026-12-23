// Procura 10 cores por tema perto dos tons que queremos, empurrando até ficarem distintas nos 4 tipos de visão.
// node buscar-paleta.mjs claro|escuro semente
import{deOklch,deLin,cabe,contraste,deHex,simular,lab,de2000,visoes,paraHex}from'./cor.mjs';import{mulberry32}from'../base.mjs';
const tema=process.argv[2],r=mulberry32(+process.argv[3]||1),fim=Date.now()+45000;
const fundos=(tema==='claro'?['#EAE5DB','#F6F2EA']:['#1A212A','#28323E']).map(deHex);
const VAR=.05; // cacos: a cor com 5% de branco ou de preto
// L, C, matiz, folga de matiz
// As 7 primeiras cobrem até o 7×7 e têm de ficar a 16 ou mais; as 3 extras (8×8 e 9×9), a 12 ou mais.
// No claro, a peça tem um contorno escuro (que dá os 3:1 com o chão), então a cor pode ser clara e viva.
const alvo=tema==='claro'?[[.60,.18,35,10],[.45,.17,262,10],[.80,.15,82,10],[.50,.10,156,14],[.72,.11,222,14],[.74,.13,357,12],[.42,.14,315,12],[.38,.07,48,16],[.76,.15,130,14],[.66,.02,250,60]]
 :[[.66,.17,38,12],[.60,.16,262,12],[.85,.15,88,10],[.62,.12,155,14],[.80,.10,220,16],[.78,.12,355,14],[.60,.16,315,14],[.58,.06,55,18],[.90,.13,128,14],[.93,.015,90,60]];
const MINFUNDO=tema==='claro'?1.6:3.05;
const min2=(i,j)=>i<7&&j<7?15.4:11.6;
const faz=p=>{const l=deOklch(...p);if(!cabe(l))return null;const c=deLin(l);if(fundos.some(f=>contraste(c,f)<MINFUNDO))return null;
 const vs=[0,1].map(k=>c.map(v=>v*(1-VAR)+k*VAR));return[c,...vs].map(x=>visoes.map(v=>lab(simular(x,v))))};
const dist=(a,b)=>{let m=99;for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let v=0;v<4;v++){const d=de2000(a[i][v],b[j][v]);if(d<m)m=d}return m};
const custo=(ps,cs)=>{let min=99,s=0;for(let i=0;i<10;i++)for(let j=0;j<i;j++){const d=dist(cs[i],cs[j]);const f=min2(i,j);min=Math.min(min,d-f);if(d<f)s+=(f-d)**2*1.2}
 let a=0;ps.forEach((p,i)=>{const t=alvo[i];a+=((p[0]-t[0])/.1)**2+((p[1]-t[1])/.05)**2+(((p[2]-t[2]+540)%360-180)/t[3])**2});return{c:s+a*.5,min}};
let G=null;while(Date.now()<fim){let ps=alvo.map(t=>{for(;;){const p=[t[0]+(r()-.5)*.2,Math.max(.01,t[1]+(r()-.5)*.08),t[2]+(r()-.5)*t[3]*1.5];if(faz(p))return p}}),cs=ps.map(faz),k=custo(ps,cs);
 for(let n=0;n<2500&&Date.now()<fim;n++){const T=3*(1-n/2500)**2+.01,i=(r()*10)|0,q=ps.map(x=>[...x]),e=.02+T*.03;q[i][0]+=(r()-.5)*e*2;q[i][1]=Math.max(.008,q[i][1]+(r()-.5)*e);q[i][2]+=(r()-.5)*alvo[i][3]*e*8;
  const c=faz(q[i]);if(!c)continue;const cc=[...cs];cc[i]=c;const z=custo(q,cc);if(z.c<k.c||r()<Math.exp((k.c-z.c)/T)){ps=q;cs=cc;k=z}}
 if(!G||k.c<G.k.c)G={k,ps}}
console.log(tema,'folga sobre a exigência',G.k.min.toFixed(1),'custo',G.k.c.toFixed(1));console.log(JSON.stringify(G.ps.map(p=>paraHex(deLin(deOklch(...p))))));
