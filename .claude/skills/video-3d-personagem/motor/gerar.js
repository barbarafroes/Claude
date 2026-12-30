#!/usr/bin/env node
// uso: node gerar.js <situacao.js> <pintado|realista|ps1> <teste [tempos...] | video | som>
// variáveis: SAIDA (pasta de saída), FPS, N (navegadores em paralelo), AMOSTRAS (só realista), CAM (câmera provisória em JSON)
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process'), crypto = require('crypto');
const [, , sitArg, est, modo, ...resto] = process.argv;
if (!sitArg || !['pintado', 'realista', 'ps1'].includes(est) || !['teste', 'video', 'som'].includes(modo)) { console.error('uso: node gerar.js <situacao.js> <pintado|realista|ps1> <teste [tempos...] | video | som>'); process.exit(2); }
const sitPath = path.resolve(sitArg), nome = path.basename(sitPath, '.js'), saida = path.resolve(process.env.SAIDA || 'saida-3d'); if (!fs.existsSync(sitPath)) { console.error('situação não encontrada: ' + sitPath); process.exit(2); } fs.mkdirSync(saida, { recursive: true });
// dependências: instaladas uma vez em um cache, fora da skill
const cache = process.env.VIDEO3D_CACHE || path.join(os.homedir(), '.cache', 'video-3d-personagem'), nm = path.join(cache, 'node_modules');
const temDeps = () => ['three', 'esbuild', 'd3-delaunay'].every(p => fs.existsSync(path.join(nm, p)));
if (!temDeps()) { console.log('instalando dependências em ' + cache); fs.mkdirSync(cache, { recursive: true }); fs.copyFileSync(path.join(__dirname, 'package.json'), path.join(cache, 'package.json')); cp.execSync('npm install --no-audit --no-fund', { cwd: cache, stdio: 'inherit' }); }
const es = require(path.join(nm, 'esbuild'));
const plug = { name: 'situacao', setup: b => b.onResolve({ filter: /^situacao$/ }, () => ({ path: sitPath })) };
const build = (o) => es.buildSync ? es.build({ bundle: true, write: false, nodePaths: [nm], plugins: [plug], logLevel: 'error', ...o }) : null;
const lista = async () => { const r = await build({ stdin: { contents: "import SIT from 'situacao';import{eventos}from './eventos.js';import{gerarSons}from './sons.js';module.exports={SIT,EV:eventos(SIT),gerarSons}", resolveDir: __dirname }, format: 'cjs', platform: 'node' }); const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require); return m.exports; };
(async () => {
  const { SIT, EV, gerarSons } = await lista(), D = SIT.duracao || 12; if (D % 6 && !SIT.corpo && est !== 'ps1') throw new Error('duracao precisa ser múltiplo de 6 s para o loop fechar');
  const wav = path.join(saida, nome + '.wav'); if (modo !== 'teste') { fs.writeFileSync(wav, gerarSons(EV, D, SIT.sons || {})); console.log('som: ' + wav); if (modo === 'som') return; }
  const r = await build({ entryPoints: [path.join(__dirname, est === 'ps1' ? 'ps1.js' : 'cena.js')], minify: true, format: 'iife', define: { __CLIMA__: JSON.stringify(process.env.CLIMA || '') } });
  const html = fs.readFileSync(path.join(__dirname, 'modelo.html'), 'utf8').replace('/*ESTILO*/', est).replace('/*BUNDLE*/', () => r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')); const pag = path.join(saida, `${nome}-${est}.html`); fs.writeFileSync(pag + process.pid, html); fs.renameSync(pag + process.pid, pag);
  const FPS = +(process.env.FPS || (est === 'realista' ? 30 : 15)), am = process.env.AMOSTRAS || '', N = +(process.env.N || (modo === 'video' ? Math.max(1, Math.min(4, os.cpus().length)) : 1));
  const chave = crypto.createHash('md5').update(html + FPS + am + (process.env.CAM || '')).digest('hex').slice(0, 8), out = modo === 'video' ? path.join(saida, 'quadros', `${nome}-${est}-${chave}`) : saida; fs.mkdirSync(out, { recursive: true });
  const ts = modo === 'video' ? Array.from({ length: Math.round(D * FPS) }, (_, i) => i / FPS) : (resto.length ? resto : ['1', '6.2', '8.7']).map(Number);
  const arq = i => modo === 'video' ? path.join(out, `f${String(i).padStart(4, '0')}.png`) : path.join(out, `${nome}-${est}-${String(ts[i]).replace('.', '_')}s.png`);
  const falta = ts.map((_, i) => i).filter(i => modo !== 'video' || !fs.existsSync(arq(i)));   // vídeo interrompido continua de onde parou
  let pw; for (const m of ['playwright', path.join(nm, 'playwright')]) try { pw = require(m); break; } catch { } if (!pw) throw new Error(`falta o Playwright: rode "npm install playwright && npx playwright install chromium" em ${cache}`);
  let feitos = 0, erro = null; const t0 = Date.now(), fila = [...falta];
  await Promise.all(Array.from({ length: Math.min(N, falta.length) }, async () => {
    const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
    p.on('pageerror', e => { erro = e.message; }); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 600)));
    try {
      await p.goto('file://' + pag + (am ? '?n=' + am : '') + '#export'); await p.waitForFunction('window.__ready', null, { timeout: 90000 }).catch(e => { throw new Error('a cena não carregou: ' + (erro || e.message)); });
      if (process.env.CAM) await p.evaluate(c => window.__cam(...c), JSON.parse(process.env.CAM));
      while (fila.length) { const i = fila.shift(), d = await p.evaluate(t => window.__render(t), ts[i]); fs.writeFileSync(arq(i) + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(arq(i) + '.tmp', arq(i)); feitos++; if (modo === 'teste') console.log(arq(i)); else if (feitos % 20 === 0) console.log(`${feitos}/${falta.length} quadros, faltam ~${Math.ceil((Date.now() - t0) / feitos * (falta.length - feitos) / 60000)} min`); }
    } finally { await b.close(); }
  }));
  if (modo === 'video') { const mp4 = path.join(saida, `${nome}-${est}.mp4`); cp.execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', FPS, '-i', path.join(out, 'f%04d.png'), '-i', wav, '-vf', 'scale=1080:1920:flags=lanczos,fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4], { stdio: 'inherit' }); console.log('vídeo: ' + mp4); }
})().catch(e => { console.error('ERRO ' + e.message); process.exit(1); });
