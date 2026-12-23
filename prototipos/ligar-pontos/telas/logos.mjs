// Três ícones, feitos com o mesmo piso do jogo. node logos.mjs grava os SVGs em docs/jogos/connect-logos/
import{casa,mapa}from'./piso.mjs';import{PALETA}from'./paleta.mjs';import{misturar}from'./cor.mjs';
const p=PALETA.claro,cor=(k,v)=>({c:p.cores[k],a:misturar(p.cores[k],'#FFFFFF',.09),b:misturar(p.cores[k],'#000000',.09),o:misturar(p.cores[k],'#1C1408',.4),t:'#FFFDF7'})[v];
const fixa=s=>s.replace(/var\(--([cabot])(\d)\)/g,(_,v,k)=>cor(+k,v)).replace(/class="caco"/g,'stroke="#FBF8F2" stroke-width="4" stroke-linejoin="round"').replace(/class="borda"/g,'fill="none" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"').replace(/class="friso"/g,'fill="none" stroke-width="3" opacity=".4"').replace(/class="simb"/g,'');
const faz=(nome,n,pares,cs,fundo,vazio)=>{const m=mapa({n,pares},cs);let g='';for(let i=0;i<n*n;i++)g+=m[i]?casa(n,i,m[i]):`<rect x="${i%n*100+6}" y="${((i/n)|0)*100+6}" width="88" height="88" rx="12" fill="${vazio}"/>`;
 const e=412/(n*100);return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Connect: ${nome}"><rect width="512" height="512" rx="114" fill="${fundo}"/><g transform="translate(50 50) scale(${e.toFixed(4)})">${fixa(g)}</g></svg>`};
export const LOGOS=[
 ['C de caco','O caminho entre duas peças iguais desenha a letra C.',faz('C de caco',3,[[2,8]],[[2,1,0,3,6,7,8]],'#EAE5DB','none'),'logo-1-c-de-caco'],
 ['Par','Duas peças e o caminho entre elas, bem de perto.',faz('Par',2,[[],[],[1,2]],[[],[],[1,0,2]],'#254CE3','#1B3BB8'),'logo-2-par'],
 ['Piso pronto','Um pedaço de chão completo, com dois caminhos encaixados.',faz('Piso pronto',3,[[],[4,7],[0,8]],[[],[4,3,6,7],[0,1,2,5,8]],'#EAE5DB','#DAD2C3'),'logo-3-piso-pronto']];
if(process.argv[1]?.endsWith('logos.mjs')){const{mkdirSync,writeFileSync}=await import('node:fs');const d=new URL('../../../docs/jogos/connect-logos/',import.meta.url);mkdirSync(d,{recursive:true});for(const[,,s,a]of LOGOS)writeFileSync(new URL(a+'.svg',d),s+'\n');console.log('3 ícones gravados')}
