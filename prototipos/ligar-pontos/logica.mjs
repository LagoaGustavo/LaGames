// O "cérebro": resolve por dedução, sem chute. Trabalha com as LIGAÇÕES entre casas vizinhas
// (0 = não sei, 1 = tem fio, 2 = não tem). Regras básicas:
//  R1 toda casa precisa de 2 ligações (ponta: 1); sobrou só o necessário → é fio; já tem todas → o resto não é.
//  R2 fio não junta cores diferentes nem fecha laço.
//  R3 as duas pontas de cada cor têm de se alcançar por casas abertas, e nenhuma região pode ficar sem cor.
// Antecipação: supor uma ligação e seguir R1–R3; se der contradição, é o contrário.
import{vizinhas}from'./base.mjs';
export class Logica{
 constructor(L,A){const n=L*A;this.L=L;this.A=A;this.n=n;this.lig=[];this.de=[];for(let i=0;i<n;i++)this.de.push([]);
  for(let i=0;i<n;i++){if(i%L<L-1)this.nova(i,i+1);if(i+L<n)this.nova(i,i+L)}
  this.m=this.lig.length;this.v=new Uint8Array(this.m);this.falta=new Int8Array(n);this.livre=new Int8Array(n);this.oth=new Int16Array(n);this.cor=new Int8Array(n);
  this.fila=new Int32Array(n*64);this.trilha=[];this.marca=new Int32Array(n);this.vez=0;this.pilha=new Int32Array(n);this.passos=0}
 nova(a,b){const e=this.lig.length;this.lig.push([a,b]);this.de[a].push(e);this.de[b].push(e)}
 iniciar(pares){this.v.fill(0);this.cor.fill(0);this.trilha.length=0;this.K=pares.length;for(let i=0;i<this.n;i++){this.falta[i]=2;this.livre[i]=this.de[i].length;this.oth[i]=i}
  pares.forEach(([a,b],k)=>{for(const i of[a,b]){this.falta[i]=1;this.oth[i]=-1;this.cor[i]=k+1}});this.duv=this.m;
  this.qi=this.qf=0;for(let i=0;i<this.n;i++)this.fila[this.qf++]=i;return this.propagar()}
 sim(e){const[a,b]=this.lig[e],{oth,cor,falta,livre}=this,A=oth[a],B=oth[b],ca=cor[a],cb=cor[b];
  if(falta[a]<1||falta[b]<1||(ca&&cb&&ca!==cb)||A===b)return false;
  this.trilha.push(e,A,B,A>=0?oth[A]:0,B>=0?oth[B]:0,A>=0?cor[A]:0,B>=0?cor[B]:0,1);
  this.v[e]=1;this.duv--;falta[a]--;falta[b]--;livre[a]--;livre[b]--;const c=ca||cb;if(A>=0){oth[A]=B;cor[A]=c}if(B>=0){oth[B]=A;cor[B]=c}
  this.passos++;this.poe(a);this.poe(b);if(A>=0)this.poe(A);if(B>=0)this.poe(B);return true}
 nao(e){const[a,b]=this.lig[e];this.v[e]=2;this.duv--;this.livre[a]--;this.livre[b]--;this.trilha.push(e,0,0,0,0,0,0,2);this.poe(a);this.poe(b);return this.livre[a]>=this.falta[a]&&this.livre[b]>=this.falta[b]}
 poe(i){this.fila[this.qf++]=i;if(this.qf>=this.fila.length){this.fila.copyWithin(0,this.qi,this.qf);this.qf-=this.qi;this.qi=0}}
 desfazer(ate){const t=this.trilha,{oth,cor,falta,livre}=this;while(t.length>ate){const k=t.length-8,e=t[k],[a,b]=this.lig[e];this.v[e]=0;this.duv++;livre[a]++;livre[b]++;
   if(t[k+7]===1){const A=t[k+1],B=t[k+2];falta[a]++;falta[b]++;if(B>=0){oth[B]=t[k+4];cor[B]=t[k+6]}if(A>=0){oth[A]=t[k+3];cor[A]=t[k+5]}}t.length=k}}
 locais(){const{v,de,lig,falta,livre,oth,cor}=this;while(this.qi<this.qf){const i=this.fila[this.qi++],f=falta[i];if(livre[i]<f)return false;if(!livre[i])continue;
   for(const e of de[i]){if(v[e])continue;if(falta[i]===0){if(!this.nao(e))return false;continue}
    const[a,b]=lig[e];if((cor[a]&&cor[b]&&cor[a]!==cor[b])||oth[a]===b){if(!this.nao(e))return false}}
   if(falta[i]>0&&livre[i]===falta[i])for(const e of de[i])if(!v[e]&&!this.sim(e))return false;
   if(livre[i]<falta[i])return false}
  this.qi=this.qf=0;return true}
 regioes(){ // R3
  const{v,de,lig,falta,cor,pilha,marca}=this;const lado=new Int32Array(this.K+1);let r=0;const base=this.vez;
  for(let s=0;s<this.n;s++){if(falta[s]<1||marca[s]>base)continue;r=++this.vez;let q=0,tem=false;pilha[q++]=s;marca[s]=r;const vistas=[];
   while(q){const i=pilha[--q],c=cor[i];if(c){lado[c]=lado[c]===r?-r:r;vistas.push(c)}else{const o=this.oth[i];if(o>=0&&marca[o]<=base){marca[o]=r;pilha[q++]=o}}for(const e of de[i])if(!v[e]){const o=lig[e][0]===i?lig[e][1]:lig[e][0];if(marca[o]<=base&&falta[o]>0){marca[o]=r;pilha[q++]=o}}}
   for(const c of vistas)if(lado[c]!==-r)return false;if(!vistas.length)return false}
  return true}
 propagar(){return this.locais()&&this.regioes()}
 testar(e,val){this.qi=this.qf=0;const t=this.trilha.length;this.passos=0;const ok=(val===1?this.sim(e):this.nao(e))&&this.propagar();const p=this.passos;this.desfazer(t);this.qi=this.qf=0;return ok?0:Math.max(1,p)}
 // Antecipação até fechar. medir=true: a cada vez usa a refutação mais CURTA (como uma pessoa) e anota o tamanho dela.
 antecipar({medir=false,teto=Infinity}={}){const notas=[];for(;;){if(!this.duv)return{ok:true,notas};let melhor=null,mudou=false;
   for(let e=0;e<this.m;e++){if(this.v[e])continue;const[a,b]=this.lig[e];
    for(const val of[1,2]){const p=this.testar(e,val);if(!p||p>teto)continue;
     if(!medir){if(!((val===1?this.nao(e):this.sim(e))&&this.propagar()))return{ok:false,erro:true,notas};mudou=true;break}
     if(!melhor||p<melhor.p)melhor={p,e,val}}}
   if(medir&&melhor){const{e,val,p}=melhor;notas.push(p);if(!((val===1?this.nao(e):this.sim(e))&&this.propagar()))return{ok:false,erro:true,notas};mudou=true}
   if(!mudou)return{ok:false,notas}}}
}
