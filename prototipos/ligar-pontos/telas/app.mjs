import{PALETA,NOMES,FORMAS}from'./paleta.mjs';import*as G from'./gesto.mjs';import{piso,casa,mapa,chave}from'./piso.mjs';import{LOGOS}from'./logos.mjs';import{visoes,simular,deHex,paraHex}from'./cor.mjs';import{telas}from'./telas-html.mjs';
const $=s=>document.querySelector(s),FASES=JSON.parse($('#fases').textContent).map(f=>({...f,pares:f.s.map(c=>[c[0],c.at(-1)])})),NIV=['Fácil','Médio','Difícil','Mestre'];
let tema=matchMedia('(prefers-color-scheme:dark)').matches?'escuro':'claro',aba='jogar';
const pintarTema=()=>{document.body.className=tema;document.querySelectorAll('[data-tema]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tema===tema))};
document.querySelectorAll('[data-tema]').forEach(b=>b.onclick=()=>{tema=b.dataset.tema;pintarTema()});
const abrir=a=>{aba=a;document.querySelectorAll('[data-aba]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.aba===a));document.querySelectorAll('main>section').forEach(s=>s.hidden=s.id!==a);scrollTo(0,0)};
document.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>abrir(b.dataset.aba));
/* ---------- som: cerâmica batida, feita na hora ---------- */
let ac,som=true;const ESC=[0,2,4,7,9].flatMap((_,i,a)=>a).slice(0,5),nota=g=>523.25*2**((ESC[g%5]+12*Math.floor(g/5))/12);
const audio=()=>{if(!som)return null;try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume();return ac}catch{return null}};
function toc(f,t=0,v=.16,d=.07){const a=audio();if(!a)return;const q=a.currentTime+t+.005,g=a.createGain();g.connect(a.destination);g.gain.setValueAtTime(v,q);g.gain.exponentialRampToValueAtTime(.0008,q+d);
 for(const[m,p]of[[1,1],[2.76,.35],[5.4,.12]]){const o=a.createOscillator(),h=a.createGain();o.type='sine';o.frequency.value=f*m;h.gain.value=p;o.connect(h).connect(g);o.start(q);o.stop(q+d+.02)}}
/* ---------- jogo ---------- */
let f,cs,passado=[],futuro=[],g=null,ponteiro=null,sel=null,fim=false,vez=0,visto=[],bloquear=false,inicio=0,tempoFesta=0;
const q=$('#quadro'),halo=$('#halo'),rec=$('#recado');
function nova(prox){clearTimeout(tempoFesta);const n=+$('#tam').value,nv=$('#niv');[...nv.options].forEach(o=>o.disabled=n===5&&+o.value>1);if(n===5&&+nv.value>1)nv.value='1';const l=FASES.filter(x=>x.n===n&&x.v===+nv.value);if(prox)vez++;f=l[vez%l.length];limpar()}
function limpar(){clearTimeout(tempoFesta);cs=f.pares.map(()=>[]);passado=[];futuro=[];g=null;sel=null;fim=false;inicio=Date.now();$('#fim').hidden=true;$('#botoes').hidden=false;const n=f.n;
 q.querySelector('svg')?.remove();q.insertAdjacentHTML('afterbegin',piso(f,cs,{extra:'<g id="marcas"></g><g id="brilhos"></g>',rotulo:`Tabuleiro ${n} por ${n}`}));visto=mapa(f,cs).map(chave);pintar()}
function pintar(anima){const n=f.n,v=g?G.atual(g):cs,m=mapa(f,v),els=q.querySelectorAll('.cacos>.c'),pulam=new Set();
 m.forEach((x,i)=>{const c=chave(x);if(c===visto[i])return;const a=visto[i];visto[i]=c;els[i].innerHTML=casa(n,i,x);if(x&&anima&&(!a||a.split(',')[0]!==''+x.k)){els[i].classList.remove('novo');els[i].getBoundingClientRect();els[i].classList.add('novo')}else els[i].classList.remove('novo');if(anima&&x?.p&&x.o&&a&&a.split(',')[3]==='0')pulam.add(i)});
 for(const i of pulam){els[i].classList.remove('pulo');els[i].getBoundingClientRect();els[i].classList.add('pulo')}
 const s=G.situacao(f,v),k=g?g.k:sel?.k;let mk='';if(k!==undefined&&!fim){const c=v[k],de=g?g.t[0]:c[0]??sel?.de,pr=G.ligado(f,k,c)?[]:f.pares[k].filter(i=>i!==de),at=!g&&sel?[c.at(-1)??sel.de]:[];
  for(const i of[...pr,...at])mk+=`<rect class="alvo" stroke="var(--tinta)" x="${i%n*100+1}" y="${((i/n)|0)*100+1}" width="98" height="98" rx="16"/>`}$('#marcas').innerHTML=mk;
 const falta=s.sobrou?new Set(s.vazias):null;q.querySelectorAll('.casa').forEach((e,i)=>e.classList.toggle('falta',!!falta?.has(i)&&!g));
 rec.innerHTML=s.sobrou&&!g?`Tudo ligado! ${s.vazias.length===1?'Falta 1 casa':'Faltam '+s.vazias.length+' casas'}.`:`<b>${s.cheias}</b> de ${n*n} casas`;
 $('#desf').disabled=!passado.length||fim;$('#ref').disabled=!futuro.length||fim;$('#apa').hidden=!(sel&&cs[sel.k].length&&!g);return s}
function guardar(novo){if(JSON.stringify(novo)!==JSON.stringify(cs)){passado.push(cs);futuro=[];cs=novo}const s=pintar(true);if(s.pronto&&!fim)festa()}
function festa(){fim=true;sel=null;pintar();const n=f.n,sv=q.querySelector('svg'),u=ultima??0,ux=u%n,uy=(u/n)|0;let b='';sv.querySelectorAll('.rejunte').forEach((e,i)=>e.style.setProperty('--d',(Math.abs(i%n-ux)+Math.abs(((i/n)|0)-uy))*42+'ms'));
 sv.querySelectorAll('.c').forEach((e,i)=>{e.classList.remove('novo');e.style.setProperty('--d',(Math.abs(i%n-ux)+Math.abs(((i/n)|0)-uy))*42+'ms');b+=`<rect class="brilho" x="${i%n*100}" y="${((i/n)|0)*100}" width="100" height="100" style="--b:${520+(i%n+((i/n)|0))*560/(2*n-2)}ms"/>`});
 $('#brilhos').innerHTML=b;sv.classList.add('pronto','festa');f.pares.forEach((_,k)=>toc(nota(k),.08+k*.075,.13,.35));const z=.12+f.pares.length*.075;[0,2,4,5].forEach(x=>toc(nota(x),z+.05,.1,1.6));navigator.vibrate?.([20,60,40]);
 const t=Math.round((Date.now()-inicio)/1000);$('#fim p').textContent=`${f.n}×${f.n} · ${NIV[f.v]} · ${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;tempoFesta=setTimeout(acabou,1600)}
function acabou(){clearTimeout(tempoFesta);q.querySelector('svg').classList.remove('festa');$('#brilhos').innerHTML='';$('#fim').hidden=false;$('#botoes').hidden=true}
let ultima=0,ret=null,x0=0,y0=0;const pos=e=>{const u=ret.width/(f.n*100+12);return[(e.clientX-ret.left-6*u)/(100*u),(e.clientY-ret.top-6*u)/(100*u)]};
const mexerHalo=e=>{halo.style.transform=`translate(${e.clientX-ret.left}px,${e.clientY-ret.top}px)`};
q.addEventListener('pointerdown',e=>{audio();if(fim){if($('#fim').hidden)acabou();return}if(ponteiro!==null||e.button)return;ret=q.getBoundingClientRect();const n=f.n,[x,y]=pos(e),cx=Math.min(n-1,Math.max(0,Math.floor(x))),cy=Math.min(n-1,Math.max(0,Math.floor(y))),i=cy*n+cx;
 ponteiro=e.pointerId;ultima=i;x0=i;g=G.comecar(f,cs,i,{bloquear});try{q.setPointerCapture(e.pointerId)}catch{}
 if(g){g.x=x;g.y=y;g.casa=i;halo.style.borderColor=`var(--c${g.k})`;mexerHalo(e);halo.classList.add('on')}});
q.addEventListener('pointermove',e=>{if(e.pointerId!==ponteiro||!g)return;let mudou=false;const antes=G.atual(g),tam=g.t.length;const l=e.getCoalescedEvents?.()??[];for(const p of l.length?l:[e])mudou=G.mover(g,...pos(p))||mudou;mexerHalo(e);if(!mudou)return;sel=null;
 ultima=g.t.at(-1);const d=G.atual(g);pintar(true);if(d.some((c,k)=>k!==g.k&&c.length<antes[k].length))toc(196,0,.12,.09);else if(G.ligado(f,g.k,d[g.k])){toc(nota(Math.min(14,g.t.length)),0,.16,.12);toc(nota(Math.min(16,g.t.length+2)),.08,.16,.25);navigator.vibrate?.(12)}else if(g.t.length>tam)toc(nota(Math.min(14,g.t.length-1))*(.99+Math.random()*.02));else toc(nota(Math.min(14,g.t.length-1))/2,0,.07)});
const solta=(e,cancelou)=>{if(e.pointerId!==ponteiro)return;ponteiro=null;halo.classList.remove('on');const a=g;g=null;if(a&&a.t.join()!==a.inicio.join()){guardar(cancelou?G.interromper(a):G.atual(a));return}
 if(cancelou||fim)return;const i=x0; // só um toque
 if(sel){const de=cs[sel.k].at(-1)??sel.de,r=G.tocar(f,cs,sel.k,de,i);if(r){const k=sel.k;ultima=i;toc(nota(4));guardar(r);if(!fim){sel=G.ligado(f,k,cs[k])?null:{k,de};pintar()}return}}
 sel=a&&!(sel&&sel.k===a.k&&i===(cs[a.k].at(-1)??sel.de))?{k:a.k,de:i}:null;if(sel)toc(nota(0),0,.08);pintar()};
q.addEventListener('pointerup',e=>solta(e));q.addEventListener('pointercancel',e=>solta(e,true));q.addEventListener('contextmenu',e=>e.preventDefault());
q.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
$('#desf').onclick=()=>{futuro.push(cs);cs=passado.pop();sel=null;pintar();toc(nota(2),0,.08)};$('#ref').onclick=()=>{passado.push(cs);cs=futuro.pop();sel=null;pintar();toc(nota(3),0,.08)};
$('#rec').onclick=()=>{if(cs.some(c=>c.length))guardar(cs.map(()=>[]));sel=null;pintar()};$('#apa').onclick=()=>{const k=sel.k;sel=null;guardar(cs.map((c,j)=>j===k?[]:c))};
$('#outro').onclick=$('#prox').onclick=()=>nova(true);$('#tam').onchange=$('#niv').onchange=()=>nova();
$('#som').onclick=e=>{som=!som;e.currentTarget.setAttribute('aria-pressed',som);e.currentTarget.textContent=som?'Som ligado':'Som desligado'};
$('#blo').onclick=e=>{bloquear=!bloquear;e.currentTarget.textContent=bloquear?'Outra cor: bloqueia':'Outra cor: corta'};
/* ---------- telas, cores e ícones ---------- */
$('#telas').innerHTML='<div class="galeria">'+telas(FASES,LOGOS[0][2]).map(([t,d,h,tm])=>`<figure><div class="fone ${tm??''}" inert>${h}</div><figcaption><b>${t}</b>${d}</figcaption></figure>`).join('')+'</div>';
const uma=k=>`<svg viewBox="0 0 200 100">${casa(2,0,{k,l:2,p:1,o:1,s:0})}${casa(2,1,{k,l:8,p:0,o:1,s:1})}</svg>`,f9=FASES.find(x=>x.n===9&&x.s.length===10)??FASES.at(-1),VN={normal:'Visão comum',protanopia:'Sem vermelho (protanopia)',deuteranopia:'Sem verde (deuteranopia)',tritanopia:'Sem azul (tritanopia)'};
$('#cores').innerHTML=`<div class="cores">${NOMES.map((n,k)=>`<div class="cor">${uma(k)}<div>${n}<span>${FORMAS[k]}</span></div></div>`).join('')}</div><h2>Como cada pessoa vê</h2><p class="nota">O mesmo 9×9 cheio, com as 10 cores, simulado para os três tipos de daltonismo.</p><div class="vis">${visoes.map(v=>`<figure class="v-${v}">${piso(f9,f9.s)}<figcaption><b>${VN[v]}</b></figcaption></figure>`).join('')}</div>`;
$('#icone').innerHTML=`<div class="logos">${LOGOS.map(([n,d,s],i)=>`<div><div class="g">${s}</div><h3 style="margin-top:12px">${i+1}. ${n}</h3><p>${d}</p><div class="p"><div style="width:48px">${s}</div><div style="width:32px">${s}</div><div style="width:24px">${s}</div></div></div>`).join('')}</div>`;
/* as cores de cada visão, nos dois temas */
{const sm=(c,v)=>paraHex(simular(deHex(c),v)),mx=(h,w,t)=>paraHex(deHex(h).map((x,i)=>x*(1-t)+w*t));let css='';for(const[t,p]of Object.entries(PALETA))for(const v of visoes){css+=(v==='normal'?`.${t}`:`.${t} .v-${v}`)+'{'+p.cores.map((c,k)=>{const cl=deHex(c).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4),Y=.2126*cl[0]+.7152*cl[1]+.0722*cl[2],ink=1.05/(Y+.05)>(Y+.05)/.056?'#FFFDF7':'#17130F',o=t==='claro'?paraHex(deHex(c).map((x,i)=>x*.48+deHex('#1C1408')[i]*.52)):mx(c,1,.12);
 return`--c${k}:${sm(c,v)};--a${k}:${sm(mx(c,1,.05),v)};--b${k}:${sm(mx(c,0,.05),v)};--o${k}:${sm(o,v)};--t${k}:${ink}`}).join(';')+'}'}const e=document.createElement('style');e.textContent=css;document.head.append(e)}
pintarTema();nova();abrir('jogar');
