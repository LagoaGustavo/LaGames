// Junta tudo num arquivo só, que abre com dois cliques: connect-telas.html
import{readFileSync as L,writeFileSync}from'node:fs';import{LOGOS}from'./logos.mjs';import{createRequire}from'node:module';
const u=f=>new URL(f,import.meta.url),ler=f=>L(u(f),'utf8'),arq=['cor','paleta','gesto','piso','logos','telas-html','app'];
let js='';for(const a of arq){let s=ler(a+'.mjs');if(a==='logos')s=s.replace(/\nif\(process[\s\S]*$/,'\n');
 const nomes=[...s.matchAll(/export (?:const|function) (\w+)/g)].map(m=>m[1]);s=s.replace(/import\s*(\{[^}]*\})\s*from\s*'\.\/([\w-]+)\.mjs';/g,(_,n,m)=>`const ${n.replace(/ as /g,':')}=M['${m}'];`).replace(/import\s*\*\s*as (\w+) from\s*'\.\/([\w-]+)\.mjs';/g,(_,n,m)=>`const ${n}=M['${m}'];`).replace(/export (const|function)/g,'$1');
 js+=`M['${a}']=(()=>{\n${s}\nreturn{${nomes.join(',')}}})();\n`}
let fonte='';try{const p=createRequire(import.meta.url).resolve('@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2');fonte=`@font-face{font-family:'Nunito Connect';font-weight:200 1000;font-display:swap;src:url(data:font/woff2;base64,${L(p).toString('base64')}) format('woff2')}`}catch{console.log('sem a Nunito: usa a do sistema')}
const por=(h,a,b)=>h.split(a).join(b);let h=ler('pagina.html');h=por(h,'/*FONTE*/',fonte);h=por(h,'/*CSS*/',ler('estilo.css'));h=por(h,'<!--LOGO-->',LOGOS[0][2]);h=por(h,'/*FASES*/',ler('fases.json'));h=por(h,'/*JS*/','"use strict";{const M={};\n'+js+'}');
new Function(js); // erro de sintaxe aparece aqui, não na tela
writeFileSync(u('../connect-telas.html'),h);console.log((h.length/1024|0)+' KB');
