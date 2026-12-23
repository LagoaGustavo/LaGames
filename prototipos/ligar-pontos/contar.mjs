// Conta TODAS as soluções por programação dinâmica de fronteira (casa por casa, da esquerda para a
// direita). Cada estado guarda, para cada coluna, o fio que cruza a fronteira: 0 = nenhum,
// 1..K = fio preso a uma ponta da cor, 64+ = fio solto (os dois lados ainda na fronteira).
// podeVazia=true conta também ligações que deixam casas vazias.
export function contar(L,A,caminhos,podeVazia=false){
 const ponta=new Int32Array(L*A);caminhos.forEach((c,k)=>{ponta[c[0]]=k+1;ponta[c[c.length-1]]=k+1});
 let mapa=new Map([[String.fromCharCode(...Array(L+1).fill(0)),1]]),pico=0;
 const N=L+1,e=new Array(N);
 for(let i=0;i<L*A;i++){const x=i%L,y=(i/L)|0,dir=x<L-1,bai=y<A-1,prox=new Map(),t=ponta[i];
  const por=(l,b,n)=>{ // l = fio p/ direita (posição L), b = fio p/ baixo (posição x)
   const s=e.slice();s[x]=b;s[L]=l;let id=64;const troca={};
   for(let j=0;j<N;j++)if(s[j]>=64){troca[s[j]]??=id++;s[j]=troca[s[j]]}
   const c=String.fromCharCode(...s);prox.set(c,(prox.get(c)||0)+n)};
  for(const[ch,n]of mapa){for(let j=0;j<N;j++)e[j]=ch.charCodeAt(j);
   const E=e[L],C=e[x];e[L]=0;e[x]=0;
   const parceiro=(p,v)=>{for(let j=0;j<N;j++)if(e[j]===p){e[j]=v;return}};
   if(t){ if(E&&C)continue;const p=E||C;
    if(!p){if(dir)por(t,0,n);if(bai)por(0,t,n)}
    else if(p<64){if(p===t)por(0,0,n)}
    else{parceiro(p,t);por(0,0,n)}
   }else if(!E&&!C){if(dir&&bai)por(99,99,n);if(podeVazia)por(0,0,n)}
   else if(!E||!C){const p=E||C;if(dir)por(p,0,n);if(bai)por(0,p,n)}
   else if(E<64&&C<64){if(E===C)por(0,0,n)}
   else if(E<64){parceiro(C,E);por(0,0,n)}
   else if(C<64){parceiro(E,C);por(0,0,n)}
   else if(E!==C){parceiro(E,C);por(0,0,n)}
  }
  mapa=prox;if(mapa.size>pico)pico=mapa.size}
 return{total:mapa.get(String.fromCharCode(...Array(N).fill(0)))||0,pico}}
// Conferência independente: busca exaustiva simples (só para grades pequenas).
import{vizinhas}from'./base.mjs';
export function contarForcaBruta(L,A,caminhos,podeVazia=false){const viz=vizinhas(L,A),dono=new Int32Array(L*A);
 caminhos.forEach((c,k)=>{dono[c[0]]=k+1;dono[c.at(-1)]=k+1});let total=0;
 const anda=(k,i)=>{const fim=caminhos[k].at(-1);for(const v of viz[i]){
   if(v===fim){if(k+1<caminhos.length)anda(k+1,caminhos[k+1][0]);else if(podeVazia||dono.every(Boolean))total++}
   else if(!dono[v]){dono[v]=k+1;anda(k,v);dono[v]=0}}};
 anda(0,caminhos[0][0]);return total}
