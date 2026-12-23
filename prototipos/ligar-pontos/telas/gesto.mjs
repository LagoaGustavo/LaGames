// O gesto do dedo, sem tela: recebe casas e devolve os caminhos. Vira src/games/connect/gesto.ts.
// fase = {n, pares:[[a,b],…]}; caminhos = uma lista de casas por cor, sempre começando numa das duas peças ([] = nada).
export const vizinha=(n,a,b)=>{const d=Math.abs(a-b);return d===n||(d===1&&((a/n)|0)===((b/n)|0))};
export function pecas(f){const m=new Map();f.pares.forEach(([a,b],k)=>{m.set(a,k);m.set(b,k)});return m}
export const ligado=(f,k,c)=>c.length>1&&f.pares[k].includes(c[0])&&f.pares[k].includes(c.at(-1))&&c[0]!==c.at(-1);
export function donos(f,cs){const d=new Int8Array(f.n*f.n).fill(-1);f.pares.forEach(([a,b],k)=>{d[a]=k;d[b]=k});cs.forEach((c,k)=>c.forEach(i=>d[i]=k));return d}
export function situacao(f,cs){const d=donos(f,cs),vazias=[];d.forEach((k,i)=>{if(k<0)vazias.push(i)});const ligados=cs.filter((c,k)=>ligado(f,k,c)).length;
 return{cheias:f.n*f.n-vazias.length,vazias,ligados,pronto:!vazias.length&&ligados===f.pares.length,sobrou:!!vazias.length&&ligados===f.pares.length}}
const igual=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
export function comecar(f,cs,i,{bloquear=false}={}){const p=pecas(f);let k=p.get(i),t;
 if(k!==undefined){t=[i]}else{k=cs.findIndex(c=>c.includes(i));if(k<0)return null;t=cs[k].slice(0,cs[k].indexOf(i)+1)}
 return{f,p,base:cs,k,inicio:t,t:[...t],bloquear}}
/** Os caminhos vistos agora. Sai sempre da base: por isso recuar devolve sozinho o que o gesto cortou. */
export function atual(g){if(igual(g.t,g.inicio))return g.base;const no=new Set(g.t);
 return g.base.map((c,k)=>{if(k===g.k)return g.t.length>1?[...g.t]:[];if(!c.some(i=>no.has(i)))return c;
  const a=[];for(const i of c){if(no.has(i))break;a.push(i)}if(!ligado(g.f,k,c))return a.length>1?a:[];
  const b=[];for(let j=c.length-1;j>=0&&!no.has(c[j]);j--)b.push(c[j]);const m=b.length>a.length?b:a;return m.length>1?m:[]})}
const parede=(g,i)=>{const p=g.p.get(i);if(p!==undefined)return p!==g.k;return g.bloquear&&g.base.some((c,k)=>k!==g.k&&c.includes(i))};
function passo(g,i){const j=g.t.indexOf(i);if(j>=0){g.t.length=j+1;return true}
 if(ligado(g.f,g.k,g.t)||parede(g,i)||!vizinha(g.f.n,g.t.at(-1),i))return false;g.t.push(i);return true}
/** Atalho curto só por casas vazias, para o dedo que contornou uma parede. */
function atalho(g,alvo,max=3){const n=g.f.n,d=donos(g.f,g.base),no=new Set(g.t);let borda=[[g.t.at(-1)]];
 for(let v=0;v<max;v++){const nova=[];for(const c of borda)for(const x of[-n,1,n,-1]){const i=c.at(-1)+x;if(i<0||i>=n*n||!vizinha(n,c.at(-1),i)||c.includes(i)||no.has(i))continue;
   if(i===alvo&&!parede(g,i))return[...c.slice(1),i];if(d[i]<0)nova.push([...c,i])}borda=nova}return null}
/** As casas que a reta do dedo atravessa, sempre em ângulo reto. x e y em casas (0 a n). */
export function atravessa(n,x0,y0,x1,y1){const r=[];let cx=Math.floor(x0),cy=Math.floor(y0);const fx=Math.floor(x1),fy=Math.floor(y1),dx=x1-x0,dy=y1-y0,sx=Math.sign(dx),sy=Math.sign(dy);
 let tx=dx?((sx>0?cx+1:cx)-x0)/dx:9,ty=dy?((sy>0?cy+1:cy)-y0)/dy:9;for(let g=0;g<4*n&&(cx!==fx||cy!==fy);g++){if((tx<=ty&&cx!==fx)||cy===fy){cx+=sx;tx+=Math.abs(1/dx)}else{cy+=sy;ty+=Math.abs(1/dy)}
  if(cx>=0&&cy>=0&&cx<n&&cy<n)r.push(cy*n+cx)}return r}
/** Move o dedo até (x,y). Só troca de casa depois de passar `folga` da divisa. Devolve true se mudou. */
export function mover(g,x,y,folga=.12){const n=g.f.n;x=Math.min(n-.001,Math.max(0,x));y=Math.min(n-.001,Math.max(0,y));
 if(g.x===undefined){const i=g.t.at(-1);g.x=i%n+.5;g.y=((i/n)|0)+.5;g.casa=i}
 const cx=g.casa%n,cy=(g.casa/n)|0;if(x>cx-folga&&x<cx+1+folga&&y>cy-folga&&y<cy+1+folga)return false;
 // sai sempre de dentro da casa atual, para a reta não pular a divisa
 const lim=(v,c)=>Math.min(c+.999,Math.max(c+.001,v));const cam=atravessa(n,lim(g.x,cx),lim(g.y,cy),x,y);g.x=x;g.y=y;if(!cam.length)return false;
 const antes=g.t.join();let de=g.casa;const d=donos(g.f,g.base);
 for(let j=0;j<cam.length;j++){let i=cam[j];const s=cam[j+1];
  if(s!==undefined&&!vizinha(n,de,s)&&Math.abs(de%n-s%n)===1&&Math.abs(((de/n)|0)-((s/n)|0))===1){const o=de+s-i; // esquina: prefere o lado que não corta ninguém
   const ruim=q=>d[q]>=0&&d[q]!==g.k;if(ruim(i)&&!ruim(o))i=o}
  if(!passo(g,i)&&j===cam.length-1&&!ligado(g.f,g.k,g.t)&&!parede(g,i)){const a=atalho(g,i);if(a)a.forEach(q=>passo(g,q))}
  de=i}
 g.casa=cam.at(-1);return g.t.join()!==antes}
/** O celular interrompeu: recua até não cortar ninguém. */
export function interromper(g){const corta=()=>{const no=new Set(g.t);return g.base.some((c,k)=>k!==g.k&&c.some(i=>no.has(i)))};while(g.t.length>1&&corta())g.t.pop();return atual(g)}
/** Jogar só com toques: da ponta da cor k até a casa i, em linha reta livre. null = não dá. */
export function tocar(f,cs,k,de,i){const n=f.n,g=comecar(f,cs,de);if(!g||g.k!==k||de===i)return null;const dx=i%n-de%n,dy=((i/n)|0)-((de/n)|0);if(dx&&dy)return null;const p=dx?Math.sign(dx):n*Math.sign(dy),d=donos(f,cs);
 for(let c=de+p;;c+=p){if(d[c]>=0&&!(c===i&&g.p.get(c)===k&&!g.t.includes(c)))return null;if(!passo(g,c))return null;if(c===i)return atual(g)}}
