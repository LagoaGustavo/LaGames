// Confere a paleta: distância entre cores nos 4 tipos de visão (com o caco mais claro e o mais escuro) e contrastes.
import{deHex,deLin,contraste,simular,lab,de2000,visoes,misturar}from'./cor.mjs';import{PALETA,NOMES}from'./paleta.mjs';
export const CLAREIA=.05,ESCURECE=.05;
let falhou=0;const principal=process.argv[1]?.endsWith('conferir-cores.mjs');const exige=(n,ok)=>{if(!ok){falhou++;console.log('FALHA',n)}};
if(principal)for(const[t,p]of Object.entries(PALETA)){const tons=p.cores.map(c=>[c,misturar(c,'#FFFFFF',CLAREIA),misturar(c,'#000000',ESCURECE)]);
 for(const n of[7,10]){let m={d:99};for(let i=0;i<n;i++)for(let j=0;j<i;j++)for(const v of visoes)for(const a of tons[i])for(const b of tons[j]){const d=de2000(lab(simular(deHex(a),v)),lab(simular(deHex(b),v)));if(d<m.d)m={d,q:NOMES[i]+'×'+NOMES[j],v}}
  console.log(t,`${n} cores: menor distância ${m.d.toFixed(1)} (${m.q}, ${m.v})`);exige(t+n,m.d>=(n===7?14.5:11))}
 const borda=c=>t==='claro'?misturar(c,'#1C1408',.52):misturar(c,'#FFFFFF',.35),tinta=c=>['#FFFDF7','#17130F'].map(k=>contraste(deHex(k),deHex(c))).reduce((a,b)=>Math.max(a,b));
 const L=p.cores.map(c=>({fundo:Math.min(...[p.chao,p.casa].map(f=>contraste(deHex(f),deHex(c)))),borda:Math.min(...[p.chao,p.casa].map(f=>contraste(deHex(f),deHex(borda(c))))),tinta:tinta(c)}));
 const mi=k=>Math.min(...L.map(x=>x[k])).toFixed(2);console.log(t,`contra o chão ${mi('fundo')} · contorno ${mi('borda')} · símbolo na peça ${mi('tinta')}`);L.forEach((x,i)=>{exige(t+NOMES[i]+' contorno',x.borda>=3||x.fundo>=3);exige(t+NOMES[i]+' símbolo',x.tinta>=3)})}
if(principal)console.log(falhou?'FALHOU':'PASSOU');if(principal)process.exitCode=falhou?1:0;
