// uso: node gerar.js <pasta com node_modules> <still|video> <estilo> [tempos...]
const path=require('path'),fs=require('fs'),cp=require('child_process');const nm=path.resolve(process.argv[2]),mode=process.argv[3],est=process.argv[4],root=path.join(__dirname,'..');
const {chromium}=require('playwright');const es=require(nm+'/node_modules/esbuild');
const FPS=+(process.env.FPS||15);
(async()=>{const r=es.buildSync({entryPoints:[path.join(__dirname,'cena.js')],bundle:true,minify:true,write:false,format:'iife',nodePaths:[nm+'/node_modules']});
const html=fs.readFileSync(path.join(__dirname,'modelo.html'),'utf8').replace('/*BUNDLE*/',()=>r.outputFiles[0].text.replace(/<\/script/g,'<\\/script'));const alvo=path.join(root,'index.html');if(!fs.existsSync(alvo)||fs.readFileSync(alvo,'utf8')!==html){fs.writeFileSync(alvo+process.pid,html);fs.renameSync(alvo+process.pid,alvo);}
const out=path.join(nm,'frames'+est);fs.mkdirSync(out,{recursive:true});
const ts=mode==='video'?Array.from({length:12*FPS},(_,i)=>i/FPS):process.argv.slice(5).map(Number);const N=mode==='video'?+(process.env.N||2):1;
const abre=()=>chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await Promise.all(Array.from({length:N},async(_,w)=>{const b=await abre();const p=await b.newPage();p.on('pageerror',e=>console.log('ERRO',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,600)));
await p.goto('file://'+path.join(root,'index.html')+'?estilo='+est+'#export');await p.waitForFunction('window.__ready',null,{timeout:90000});
if(process.env.CAM)await p.evaluate(c=>window.__cam(...c),JSON.parse(process.env.CAM));
for(let i=w;i<ts.length;i+=N){if(mode==='video'&&process.env.CONTINUA&&fs.existsSync(path.join(out,`f${String(i).padStart(4,'0')}.png`)))continue;const d=await p.evaluate(t=>window.__render(t),ts[i]);fs.writeFileSync(path.join(out,mode==='video'?`f${String(i).padStart(4,'0')}.png`:`${process.env.NOME||'s'}${i}.png`),Buffer.from(d.split(',')[1],'base64'))}await b.close()}))})().catch(e=>{console.error(e);process.exit(1)})
