// Usage: node render_video.js stills t1 t2 ...   |   node render_video.js video [workers]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const TL = JSON.parse(fs.readFileSync('build/timeline.json', 'utf8'));
const SRC = fs.readFileSync('render.js', 'utf8');
const HTML = `<!DOCTYPE html><html><body style="margin:0;background:#000"><canvas id="c" width="1280" height="720"></canvas></body></html>`;

async function page(browser) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await p.setContent(HTML);
  await p.addScriptTag({ content: SRC });
  await p.evaluate(async tl => { await document.fonts.load('900 76px "Inter Display"'); await document.fonts.load('600 20px "JetBrains Mono"'); await document.fonts.load('800 44px "JetBrains Mono"'); init(tl); }, TL);
  return p;
}
const grab = (p, f) => p.evaluate(f => { renderFrame(f); return document.getElementById('c').toDataURL('image/jpeg', 0.93); }, f);

(async () => {
  const mode = process.argv[2];
  const browser = await chromium.launch();
  if (mode === 'stills') {
    const p = await page(browser);
    fs.mkdirSync('build/stills', { recursive: true });
    for (const ts of process.argv.slice(3)) {
      const f = Math.round(parseFloat(ts) * TL.fps);
      const d = await grab(p, f);
      fs.writeFileSync(`build/stills/t${ts}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
    }
  } else {
    const workers = parseInt(process.argv[3] || '4');
    const total = Math.ceil(TL.total * TL.fps);
    const per = Math.ceil(total / workers);
    fs.mkdirSync('build/seg', { recursive: true });
    const t0 = Date.now();
    await Promise.all([...Array(workers).keys()].map(async w => {
      const p = await page(browser);
      const a = w * per, b = Math.min(total, a + per);
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(TL.fps), '-c:v', 'mjpeg', '-i', '-',
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', `build/seg/s${w}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = a; f < b; f++) {
        const d = await grab(p, f);
        if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
        if (w === 0 && f % 240 === 0) console.log(`frame ${f}/${b}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      }
      ff.stdin.end();
      await new Promise(r => ff.on('close', r));
    }));
    fs.writeFileSync('build/seg/list.txt', [...Array(workers).keys()].map(w => `file 's${w}.mp4'`).join('\n'));
    console.log('done', ((Date.now() - t0) / 1000).toFixed(0), 's');
  }
  await browser.close();
})();
