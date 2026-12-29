// uso: node gerar.js <pasta com node_modules> <still|video> [tempos...]
const path=require('path'),fs=require('fs'),cp=require('child_process');const nm=path.resolve(process.argv[2]),mode=process.argv[3],root=path.join(__dirname,'..');
const {chromium}=require('playwright');const es=require(nm+'/node_modules/esbuild');
(async()=>{const r=es.buildSync({entryPoints:[path.join(__dirname,'cena.js')],bundle:true,minify:true,write:false,format:'iife',nodePaths:[nm+'/node_modules']});
const html=fs.readFileSync(path.join(__dirname,'modelo.html'),'utf8').replace('/*BUNDLE*/',()=>r.outputFiles[0].text.replace(/<\/script/g,'<\\/script'));fs.writeFileSync(path.join(root,'index.html'),html);
const out=path.join(nm,'frames');fs.mkdirSync(out,{recursive:true});
const ts=mode==='video'?Array.from({length:180},(_,i)=>i/15):process.argv.slice(4).map(Number);const N=mode==='video'?4:1;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await Promise.all(Array.from({length:N},async(_,w)=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERRO',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,600)));
await p.goto('file://'+path.join(root,'index.html')+'#export');await p.waitForFunction('window.__ready',null,{timeout:20000});
for(let i=w;i<ts.length;i+=N){const d=await p.evaluate(t=>window.__render(t),ts[i]);fs.writeFileSync(path.join(out,mode==='video'?`f${String(i).padStart(4,'0')}.png`:`s${i}.png`),Buffer.from(d.split(',')[1],'base64'))}}));
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
