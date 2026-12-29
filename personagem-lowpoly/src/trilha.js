// trilha original sintetizada: 120 bpm, 12 s, em loop. uso: node trilha.js saida.wav
const fs=require('fs'),SR=44100,D=12,N=SR*D,b=new Float32Array(N);let s=3;const r=()=>(s=(s*16807)%2147483647)/1073741823.5-1;
const put=(t,d,f)=>{const o=Math.round(t*SR);for(let i=0;i<d*SR;i++)b[(o+i)%N]+=f(i/SR,i)};const hz=m=>440*2**((m-69)/12),tri=x=>2*Math.abs(2*(x-Math.floor(x+.5)))-1,sq=x=>x%1<.5?1:-1;
for(let q=0;q<24;q++){const t=q*.5;put(t,.22,x=>Math.sin(2*Math.PI*(48*x+9*(1-Math.exp(-x*28))))*Math.exp(-x*15)*.75);
 if(q%2)put(t,.16,x=>r()*Math.exp(-x*26)*.2);let p=0;put(t+.25,.05,x=>{const n=r(),h=n-p;p=n;return h*Math.exp(-x*80)*.13});}
const ch=[[57,60,64,67],[53,57,60,64],[50,53,57,60],[55,59,62,65],[57,60,64,67],[52,56,59,62]];
ch.forEach((c,i)=>{const t=i*2;c.forEach(m=>put(t,2.1,x=>tri(hz(m)*x*(1+.0015*Math.sin(x*30)))*Math.min(1,x*30)*Math.exp(-x*1.7)*.07));
 [0,.75,1.25].forEach(o=>put(t+o,.4,x=>tri(hz(c[0]-24+12)*x)*Math.exp(-x*6)*.26));
 [0,2,1,3,2,3,1,2].forEach((k,j)=>{if((i*3+j)%4!==3)put(t+j*.25,.16,x=>Math.round(sq(hz(c[k]+12)*x)*Math.exp(-x*16)*7)/7*.045)});});
// teclas (plano geral e detalhe da tela) e cliques do mouse
for(let k=0;k<72;k++){const t=k/6;if((t>5&&t<7.4)||(k*7)%5==0)continue;put(t+(r()*.02+.02),.03,x=>r()*Math.exp(-x*190)*.16+Math.sin(x*2*Math.PI*1900)*Math.exp(-x*260)*.06)}
let m=0;b.forEach(v=>m=Math.max(m,Math.abs(v)));const o=Buffer.alloc(44+N*2);o.write('RIFF');o.writeUInt32LE(36+N*2,4);o.write('WAVEfmt ',8);o.writeUInt32LE(16,16);o.writeUInt16LE(1,20);o.writeUInt16LE(1,22);o.writeUInt32LE(SR,24);o.writeUInt32LE(SR*2,28);o.writeUInt16LE(2,32);o.writeUInt16LE(16,34);o.write('data',36);o.writeUInt32LE(N*2,40);b.forEach((v,i)=>o.writeInt16LE(Math.round(v/m*.8*32767),44+i*2));fs.writeFileSync(process.argv[2],o);
