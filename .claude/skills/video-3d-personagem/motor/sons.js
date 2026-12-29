// sons dela trabalhando, sem música, sincronizados com os eventos. sit.sons = { teclado, cliques, cadeira, ventoinha, ambiente: 'chuva' | 'vento' | 'grilos' }
export function gerarSons(EV, D, op = {}) {
const SR=44100,N=Math.round(SR*D),b=new Float32Array(N);let s=5;const r=()=>(s=(s*16807)%2147483647)/1073741823.5-1;
const put=(t,d,f)=>{const o=Math.round(t*SR);for(let i=0;i<d*SR;i++)b[(o+i+N)%N]+=f(i/SR)};
const res=(fq,q)=>{const w=2*Math.PI*fq/SR,a=Math.sin(w)/(2*q),c=Math.cos(w);let x1=0,x2=0,y1=0,y2=0;return x=>{const y=(a*(x-x2)+2*c*y1-(1-a)*y2)/(1+a);x2=x1;x1=x;y2=y1;y1=y;return y}};
const tecla=(t,k,esp)=>{const v=.8+.2*r(),p=(esp?.62:1)*(1+.05*(k-1.5)+.04*r());for(const[dt,g]of[[0,1],[.075+.012*r(),.34]]){const c=res(2600*p,1.6),m=res(980*p,3),l=res(330*p,4);put(t+dt,.09,x=>{const n=r()*Math.exp(-x*210)+r()*.25*Math.exp(-x*70);return(c(n)*1.1+m(n)*1.5+l(n)*2.6)*v*g*Math.min(1,x*3000)})}};
if(op.teclado!==false)EV.teclas.forEach(e=>tecla(...e));
if(op.cliques!==false)EV.cliques.forEach(t=>{for(const[dt,g,f]of[[0,1,3400],[.085,.7,4100]]){const c=res(f,5),m=res(1500,4);put(t+dt,.03,x=>{const n=r()*Math.exp(-x*420);return(c(n)*2+m(n)*1.4)*g})}});
const [c0,c1]=EV.cadeira.length>1?EV.cadeira:[1e9,1e9];
if(op.cliques!==false)for(let t=0;t<D;t+=1.5){if(t>c0-.6&&t<c1)continue;const c=res(1800,.8);put(t+.35,.5,x=>c(r())*Math.sin(x/.5*Math.PI)**2*.018)}
if(op.cadeira!==false)EV.cadeira.forEach((t,i)=>{const c=res(700,.7);put(t,.4,x=>c(r())*Math.sin(x/.4*Math.PI)**2*.07);const q=res(i?620:540,14);let ph=0;put(t+.08,.26,x=>{ph+=(i?70:58)*(1+x*1.5)/SR;return q((ph%1)<.12?1:0)*Math.sin(x/.26*Math.PI)*.10})});
const nz=Float32Array.from({length:N},r);let y=0;
if(op.ventoinha!==false)for(let p=0;p<2;p++)for(let i=0;i<N;i++){y+=.02*(nz[i]-y);if(p)b[i]+=y*.05+Math.sin(2*Math.PI*120*i/SR)*.0016}
const A=op.ambiente;
if(A==='chuva'){const h=res(5200,.5),l=res(900,.5);for(let p=0;p<2;p++)for(let i=0;i<N;i++){const v=h(nz[i])*.06+l(nz[i])*.035;if(p)b[i]+=v}for(let i=0;i<D*26;i++){const c=res(1800+2600*Math.abs(r()),6);put(Math.abs(r())*D,.03,x=>c(r()*Math.exp(-x*260))*.22)}}
if(A==='vento'){const l=res(420,.6);for(let p=0;p<2;p++)for(let i=0;i<N;i++){const v=l(nz[i])*(.05+.04*Math.sin(2*Math.PI*2*i/N)+.02*Math.sin(2*Math.PI*5*i/N));if(p)b[i]+=v}}
if(A==='grilos')for(let t=.1;t<D-.4;t+=.62)for(let k=0;k<3;k++)put(t+k*.05,.035,x=>Math.sin(2*Math.PI*4400*x)*Math.sin(x/.035*Math.PI)*.035);
// efeitos de filme: [tipo, início, ...]. Todos graves e abafados
const lp=f=>{const w=2*Math.PI*f/SR,a=Math.sin(w)/1.414,c=Math.cos(w);let x1=0,x2=0,y1=0,y2=0;return x=>{const y=((1-c)*(x/2+x1+x2/2)+2*c*y1-(1-a)*y2)/(1+a);x2=x1;x1=x;y2=y1;y1=y;return y}},env=(x,d,a,z)=>Math.min(1,x/a,(d-x)/z),TP=2*Math.PI;
const FX={
gole:t=>{const l=lp(500);let ph=0;put(t,.16,x=>{ph+=(230-560*x)/SR;return .5*(Math.sin(TP*ph)*.30+l(r())*.16)*Math.sin(x/.16*Math.PI)**2});let q=0;put(t+.13,.09,x=>{q+=(130+500*x)/SR;return Math.sin(TP*q)*.08*Math.sin(x/.09*Math.PI)**2})},
amassa:(t,d)=>{for(let i=0;i<46;i++){const u=Math.abs(r())**.8*d,f=420+Math.abs(r())*900,c=res(f,3),v=.25+.75*Math.abs(r());put(t+u,.06,x=>c(r()*Math.exp(-x*120))*v*1.5)}const l=lp(700);put(t,d,x=>l(r())*.12*Math.sin(x/d*Math.PI))},
lata:(t,v)=>{for(const[f,g,k]of[[310,.5,26],[545,.4,34],[860,.18,48]])put(t,.22,x=>Math.sin(TP*f*x)*Math.exp(-x*k)*g*v*Math.min(1,x*900)*.55);const l=lp(900);put(t,.05,x=>l(r())*Math.exp(-x*90)*v*.8)},
baque:(t,v)=>{const l=lp(420);put(t,.14,x=>(Math.sin(TP*105*x)*.5+l(r())*.7)*Math.exp(-x*38)*v*Math.min(1,x*700))},
passo:(t,k)=>{const l=lp(k?620:540);put(t,.16,x=>(Math.sin(TP*(k?88:80)*x)*.42+l(r())*.55)*Math.exp(-x*36)*Math.min(1,x*500)*.8);const m=lp(900);put(t+.05,.1,x=>m(r())*.07*Math.sin(x/.1*Math.PI))},
pano:(t,d)=>{const l=lp(850);put(t,d,x=>l(r())*.09*Math.sin(x/d*Math.PI)**2)},
porta:t=>{FX.baque(t+.04,.55);const l=lp(520);put(t,.5,x=>l(r())*.16*Math.sin(x/.5*Math.PI)**2)},
bip:t=>{for(const[d,f]of[[0,440],[.15,554]])put(t+d,.14,x=>(Math.sin(TP*f*x)+.15*Math.sin(TP*2*f*x))*env(x,.14,.012,.06)*.13)},
abre:t=>{FX.lata(t,.35);const l=lp(1500);put(t+.03,.45,x=>l(r())*.22*Math.exp(-x*8)*Math.min(1,x*200))},
cadeira:t=>{FX.baque(t,.45);const l=lp(600);put(t,.45,x=>l(r())*.14*Math.sin(x/.45*Math.PI)**2)},
sala:(a,z)=>{const l=lp(240);put(a,z-a,x=>l(r())*.07*env(x,z-a,.03,.03))},
loja:(a,z)=>{const l=lp(320);put(a,z-a,x=>(l(r())*.09+Math.sin(TP*60*x)*.018+Math.sin(TP*120*x)*.014)*env(x,z-a,.05,.05))},
motor:(a,z,f0,f1)=>{const d=z-a,l=lp(420),w=lp(260);let ph=0;put(a,d,x=>{const k=x/d;ph+=(f0+(f1-f0)*k*(2-k)+1.5*Math.sin(x*7))/SR;const q=TP*ph;return((Math.sin(q)*.30+Math.sin(q*2+.6)*.20+Math.sin(q*3)*.09+Math.sin(q*.5)*.16)*(1+.18*Math.sin(q*.25))*.62+l(r())*.13*(1+Math.sin(q*.5))+w(r())*.32)*env(x,d,.08,.08)*.36})}};
(op.efeitos||[]).forEach(([k,...a])=>{if(!FX[k])throw new Error('efeito de som desconhecido: '+k);FX[k](...a)});
if(op.corte){for(let q=0;q<2;q++){const l=lp(op.corte);for(let i=N-4000;i<N;i++)l(b[i]);for(let i=0;i<N;i++)b[i]=l(b[i])}}
let m=0;b.forEach(v=>m=Math.max(m,Math.abs(v)));m=m||1;const o=Buffer.alloc(44+N*2);o.write('RIFF');o.writeUInt32LE(36+N*2,4);o.write('WAVEfmt ',8);o.writeUInt32LE(16,16);o.writeUInt16LE(1,20);o.writeUInt16LE(1,22);o.writeUInt32LE(SR,24);o.writeUInt32LE(SR*2,28);o.writeUInt16LE(2,32);o.writeUInt16LE(16,34);o.write('data',36);o.writeUInt32LE(N*2,40);b.forEach((v,i)=>o.writeInt16LE(Math.round(v/m*.75*32767),44+i*2));return o;
}
