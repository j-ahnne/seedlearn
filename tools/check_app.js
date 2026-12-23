#!/usr/bin/env node
/* SeeD Learn 자동 점검. 고치기 전과 뒤의 index.html 을 같은 방법으로 열어 본다.
   쓰는 법:  NODE_PATH=$(npm root -g) node check_app.js <index.html> [--before <옛 index.html>] [--out <폴더>]
   나오는 것: 오류, 밖으로 나가는 요청, 첫 화면 그림(휴대폰, 태블릿, 노트북), 저장 이름, 파일 크기, 고치기 전과 달라진 넓이 */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const file = path.resolve(process.argv[2] || 'index.html'), before = arg('--before', ''), out = path.resolve(arg('--out', 'check')); fs.mkdirSync(out, { recursive: true });
const SIZES = [['휴대폰', 390, 844, true], ['태블릿', 820, 1180, true], ['노트북', 1366, 768, false]];
const OK_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];   // 지금 앱이 쓰는 곳. 글꼴을 파일에 넣으면 비운다
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(p => fs.existsSync(p));
const keysOf = t => [...new Set([...t.matchAll(/localStorage\.(?:get|set|remove)Item\(\s*['"`]([^'"`]+)/g)].map(m => m[1]))].sort();
const serve = f => new Promise(r => { const s = http.createServer((q, a) => { if (q.url === '/' || q.url.startsWith('/?')) { a.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); fs.createReadStream(f).pipe(a); } else { a.writeHead(404); a.end(); } }); s.listen(0, '127.0.0.1', () => r([s, 'http://127.0.0.1:' + s.address().port + '/'])); });
async function look(browser, f, tag) {
  const [srv, url] = await serve(f), res = {};
  for (const [name, width, height, touch] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, locale: 'ko-KR' }), page = await ctx.newPage(), errs = [], hosts = new Set(); let t0 = Date.now();
    page.on('pageerror', e => errs.push(String(e.message).slice(0, 200)));
    page.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load resource|WebGL|GPU/i.test(m.text())) errs.push('기록: ' + m.text().slice(0, 200)); });
    page.on('request', q => { const h = new URL(q.url()).hostname; if (h && h !== '127.0.0.1' && !q.url().startsWith('data:') && !q.url().startsWith('blob:')) hosts.add(h); });
    await page.goto(url, { waitUntil: 'load', timeout: 60000 }); const ms = Date.now() - t0; await page.waitForTimeout(2500);
    const info = await page.evaluate(() => { const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && s.visibility !== 'hidden' && s.display !== 'none'; }; const bt = [...document.querySelectorAll('button,a[href],input,select,[role=button]')].filter(vis);
      return { title: document.title, letters: (document.body.innerText || '').replace(/\s/g, '').length, side: document.documentElement.scrollWidth - innerWidth, buttons: bt.length, small: bt.filter(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 44; }).length, noName: bt.filter(e => !(e.innerText || e.value || e.getAttribute('aria-label') || e.title || (e.querySelector('img[alt]') || {}).alt || '').trim()).length }; });
    const shot = path.join(out, `${tag}-${name}.png`); await page.screenshot({ path: shot }); res[name] = { '여는 데 걸린 시간(ms)': ms, '오류': [...new Set(errs)], '밖으로 나간 곳': [...hosts], '첫 화면 글자': info.letters, '옆으로 넘침(px)': Math.max(0, info.side), '누르는 곳': info.buttons, '44px보다 작은 곳': info.small, '이름 없는 단추': info.noName, shot }; await ctx.close();
  }
  srv.close(); return res;
}
async function diff(browser, a, b) {   // 두 그림에서 달라진 점의 비율
  const p = await browser.newPage(), u = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
  const r = await p.evaluate(async ([x, y]) => { const load = s => new Promise(k => { const i = new Image(); i.onload = () => k(i); i.src = s; }); const [i, j] = [await load(x), await load(y)]; const w = Math.min(i.width, j.width), h = Math.min(i.height, j.height), g = im => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.drawImage(im, 0, 0); return q.getImageData(0, 0, w, h).data; }; const d = g(i), e = g(j); let n = 0; for (let k = 0; k < d.length; k += 4) if (Math.abs(d[k] - e[k]) + Math.abs(d[k + 1] - e[k + 1]) + Math.abs(d[k + 2] - e[k + 2]) > 48) n++; return n / (w * h); }, [u(a), u(b)]); await p.close(); return Math.round(r * 1000) / 10;
}
(async () => {
  const text = fs.readFileSync(file, 'utf8'), browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox', '--disable-background-networking', '--no-first-run', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), now = await look(browser, file, '뒤'), stop = [], see = [];
  for (const [k, v] of Object.entries(now)) { if (v['오류'].length) stop.push(`${k}: 화면 오류 ${v['오류'].length}개 (${v['오류'][0]})`); if (v['첫 화면 글자'] < 10) stop.push(`${k}: 첫 화면이 비어 있음`); if (v['옆으로 넘침(px)'] > 1) see.push(`${k}: 화면이 옆으로 ${v['옆으로 넘침(px)']}px 넘침`); const ex = v['밖으로 나간 곳'].filter(h => !OK_HOSTS.includes(h)); if (ex.length) stop.push(`${k}: 새로 밖으로 나가는 요청 ${ex.join(', ')}`); }
  const r = { 파일: file, '크기(MB)': Math.round(text.length / 1e4) / 100, '저장 이름': keysOf(text), 화면: now };
  if (before) {
    const old = fs.readFileSync(before, 'utf8'), was = await look(browser, path.resolve(before), '앞'), gone = keysOf(old).filter(k => !keysOf(text).includes(k)); if (gone.length) stop.push('학생 기록을 담던 저장 이름이 사라짐: ' + gone.join(', '));
    r['고치기 전 크기(MB)'] = Math.round(old.length / 1e4) / 100; r['달라진 넓이(%)'] = {}; for (const k of Object.keys(now)) { r['달라진 넓이(%)'][k] = await diff(browser, was[k].shot, now[k].shot); for (const n of ['44px보다 작은 곳', '이름 없는 단추']) if (now[k][n] > was[k][n]) see.push(`${k}: ${n}이 ${was[k][n]}곳에서 ${now[k][n]}곳으로 늘어남`); if (was[k]['오류'].length && now[k]['오류'].length <= was[k]['오류'].length) see.push(`${k}: 이 오류는 고치기 전에도 있었음`); }
  }
  await browser.close(); r['멈춰야 할 것'] = stop; r['살필 것'] = [...new Set(see)]; r['통과'] = !stop.length; fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify(r, null, 1)); console.log(JSON.stringify(r, null, 1)); process.exit(stop.length ? 1 : 0);
})().catch(e => { console.error('점검을 끝내지 못했습니다: ' + e.message); process.exit(2); });
