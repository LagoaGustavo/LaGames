// Contas de cor: OKLCH → sRGB, contraste WCAG, daltonismo (Machado 2009, total) e distância CIEDE2000.
export const deHex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
export const paraHex=c=>'#'+c.map(v=>Math.round(Math.min(1,Math.max(0,v))*255).toString(16).padStart(2,'0')).join('').toUpperCase();
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,gam=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
export function deOklch(L,C,h){const a=C*Math.cos(h*Math.PI/180),b=C*Math.sin(h*Math.PI/180),l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;
 return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]}
export const cabe=l=>l.every(v=>v>=-.0005&&v<=1.0005);
export const deLin=l=>l.map(v=>gam(Math.min(1,Math.max(0,v))));
export const luz=c=>{const[r,g,b]=c.map(lin);return .2126*r+.7152*g+.0722*b};
export const contraste=(a,b)=>{const x=luz(a),y=luz(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const M={normal:null,protanopia:[.152286,1.052583,-.204868,.114503,.786281,.099216,-.003882,-.048116,1.051998],deuteranopia:[.367322,.860646,-.227968,.280085,.672501,.047413,-.01182,.04294,.968881],tritanopia:[1.255528,-.076749,-.178779,-.078411,.930809,.147602,.004733,.691367,.3039]};
export const visoes=Object.keys(M);
export function simular(c,v){const m=M[v];if(!m)return c;const[r,g,b]=c.map(lin);return deLin([0,3,6].map(i=>m[i]*r+m[i+1]*g+m[i+2]*b))}
export function lab(c){const[r,g,b]=c.map(lin),f=t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116;
 const x=f((.4124564*r+.3575761*g+.1804375*b)/.95047),y=f(.2126729*r+.7151522*g+.072175*b),z=f((.0193339*r+.119192*g+.9503041*b)/1.08883);return[116*y-16,500*(x-y),200*(y-z)]}
export function de2000([L1,a1,b1],[L2,a2,b2]){const R=Math.PI/180,C1=Math.hypot(a1,b1),C2=Math.hypot(a2,b2),c7=((C1+C2)/2)**7,G=.5*(1-Math.sqrt(c7/(c7+25**7))),p1=a1*(1+G),p2=a2*(1+G),K1=Math.hypot(p1,b1),K2=Math.hypot(p2,b2);
 const h=(b,a)=>{if(!a&&!b)return 0;const t=Math.atan2(b,a)/R;return t<0?t+360:t},h1=h(b1,p1),h2=h(b2,p2),dL=L2-L1,dC=K2-K1;let dh=h2-h1;if(K1*K2===0)dh=0;else if(dh>180)dh-=360;else if(dh<-180)dh+=360;
 const dH=2*Math.sqrt(K1*K2)*Math.sin(dh/2*R),Lm=(L1+L2)/2,Cm=(K1+K2)/2;let hm=h1+h2;if(K1*K2!==0)hm=Math.abs(h1-h2)<=180?hm/2:(hm<360?hm+360:hm-360)/2;
 const T=1-.17*Math.cos((hm-30)*R)+.24*Math.cos(2*hm*R)+.32*Math.cos((3*hm+6)*R)-.2*Math.cos((4*hm-63)*R),Sl=1+.015*(Lm-50)**2/Math.sqrt(20+(Lm-50)**2),Sc=1+.045*Cm,Sh=1+.015*Cm*T,k7=Cm**7,Rt=-2*Math.sqrt(k7/(k7+25**7))*Math.sin(60*Math.exp(-(((hm-275)/25)**2))*R);
 return Math.sqrt((dL/Sl)**2+(dC/Sc)**2+(dH/Sh)**2+Rt*dC/Sc*dH/Sh)}
/** Mistura simples em sRGB: q de 0 a 1. */
export const misturar=(h,com,q)=>{const a=deHex(h),b=deHex(com);return paraHex(a.map((v,i)=>v*(1-q)+b[i]*q))};
