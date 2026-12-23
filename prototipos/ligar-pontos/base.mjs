// Protótipo (fora do app): sorteio com semente e geometria da grade L×A.
export function mulberry32(s){let a=s>>>0;return()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
const guardadas=new Map();
export function vizinhas(L,A){const k=L*100+A;let v=guardadas.get(k);if(v)return v;v=[];
 for(let i=0;i<L*A;i++){const x=i%L,y=(i/L)|0,n=[];if(y)n.push(i-L);if(x<L-1)n.push(i+1);if(y<A-1)n.push(i+L);if(x)n.push(i-1);v.push(n)}
 guardadas.set(k,v);return v}
export function desenhar(L,A,caminhos){const g=Array(L*A).fill('.');caminhos.forEach((c,k)=>c.forEach((i,j)=>{const ch=String.fromCharCode(97+k);g[i]=(j===0||j===c.length-1)?ch.toUpperCase():ch}));
 return Array.from({length:A},(_,y)=>g.slice(y*L,y*L+L).join(' ')).join('\n')}
