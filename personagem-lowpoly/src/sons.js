// sons dela trabalhando, sem música, sincronizados com eventos.json. uso: node sons.js saida.wav
const fs=require('fs'),EV=require('./eventos.json'),SR=44100,D=12,N=SR*D,b=new Float32Array(N);let s=5;const r=()=>(s=(s*16807)%2147483647)/1073741823.5-1;
const put=(t,d,f)=>{const o=Math.round(t*SR);for(let i=0;i<d*SR;i++)b[(o+i+N)%N]+=f(i/SR)};
const res=(fq,q)=>{const w=2*Math.PI*fq/SR,a=Math.sin(w)/(2*q),c=Math.cos(w);let x1=0,x2=0,y1=0,y2=0;return x=>{const y=(a*(x-x2)+2*c*y1-(1-a)*y2)/(1+a);x2=x1;x1=x;y2=y1;y1=y;return y}};
// tecla: batida grave do plástico + estalo agudo + retorno mais fraco
const tecla=(t,k,esp)=>{const v=.8+.2*r(),p=(esp?.62:1)*(1+.05*(k-1.5)+.04*r());for(const[dt,g]of[[0,1],[.075+.012*r(),.34]]){const c=res(2600*p,1.6),m=res(980*p,3),l=res(330*p,4);put(t+dt,.09,x=>{const n=r()*Math.exp(-x*210)+r()*.25*Math.exp(-x*70);return(c(n)*1.1+m(n)*1.5+l(n)*2.6)*v*g*Math.min(1,x*3000)})}};
EV.teclas.forEach(e=>tecla(...e));
EV.cliques.forEach(t=>{for(const[dt,g,f]of[[0,1,3400],[.085,.7,4100]]){const c=res(f,5),m=res(1500,4);put(t+dt,.03,x=>{const n=r()*Math.exp(-x*420);return(c(n)*2+m(n)*1.4)*g})}});
// mouse deslizando no pad e movimento na cadeira
for(let t=0;t<D;t+=1.5){if(t>4.6&&t<7)continue;const c=res(1800,.8);put(t+.35,.5,x=>c(r())*Math.sin(x/.5*Math.PI)**2*.018)}
EV.cadeira.forEach((t,i)=>{const c=res(700,.7);put(t,.4,x=>c(r())*Math.sin(x/.4*Math.PI)**2*.07);const q=res(i?620:540,14);let ph=0;put(t+.08,.26,x=>{ph+=(i?70:58)*(1+x*1.5)/SR;return q((ph%1)<.12?1:0)*Math.sin(x/.26*Math.PI)*.10})});
// ventoinha do PC bem baixinha (filtro aquecido para o loop não estalar)
const nz=Float32Array.from({length:N},r);let y=0;for(let p=0;p<2;p++)for(let i=0;i<N;i++){y+=.02*(nz[i]-y);if(p)b[i]+=y*.05+Math.sin(2*Math.PI*120*i/SR)*.0016}
let m=0;b.forEach(v=>m=Math.max(m,Math.abs(v)));const o=Buffer.alloc(44+N*2);o.write('RIFF');o.writeUInt32LE(36+N*2,4);o.write('WAVEfmt ',8);o.writeUInt32LE(16,16);o.writeUInt16LE(1,20);o.writeUInt16LE(1,22);o.writeUInt32LE(SR,24);o.writeUInt32LE(SR*2,28);o.writeUInt16LE(2,32);o.writeUInt16LE(16,34);o.write('data',36);o.writeUInt32LE(N*2,40);b.forEach((v,i)=>o.writeInt16LE(Math.round(v/m*.75*32767),44+i*2));fs.writeFileSync(process.argv[2],o);
