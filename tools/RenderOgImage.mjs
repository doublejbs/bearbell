// 공유 미리보기 그림(assets/og.png, 1200×630)을 만든다. 홈의 곰 그림을 그대로 가져와 노란 안내판에 얹고 브라우저로 찍는다.
//   실행: node tools/BuildSite.mjs && node tools/RenderOgImage.mjs "<크롬 실행 파일>" [출력 파일]
//   예:   node tools/RenderOgImage.mjs "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
// 글씨는 Google Fonts 의 Overpass 라서 인터넷 연결이 필요하다.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FONT_WAIT_MS = 8000;

const [, , browser, target = join(ROOT, 'assets/og.png')] = process.argv;

if (!browser) {
  throw new Error('크롬 실행 파일 경로를 첫 번째 인자로 넣어 주세요');
}

const [bear] = readFileSync(join(ROOT, 'en/index.html'), 'utf8').match(/<svg viewBox="-10 60 300 200"[\s\S]*?<\/svg>/);

const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Overpass:wght@900&display=block">
<style>
*{box-sizing:border-box}
body{margin:0;width:1200px;height:630px;background:#FFFFFF;color:#000000;font:900 100px/1 Overpass,sans-serif}
.post{position:absolute;left:584px;top:560px;width:32px;height:70px;background:#000000}
.plate{position:absolute;left:70px;top:34px;width:1060px;height:540px;padding:16px;border-radius:44px;background:#FFC800}
.face-plate{display:flex;align-items:center;gap:22px;height:100%;padding:0 34px 0 26px;border:18px solid #000000;border-radius:30px}
svg{flex:none;width:520px;height:auto;overflow:visible}
p{margin:0;font-size:104px;letter-spacing:-.035em}
</style>
<div class="post"></div>
<div class="plate"><div class="face-plate">${bear}<p>bearbell</p></div></div>
</html>`;

const folder = mkdtempSync(join(tmpdir(), 'bearbell-og-'));
const page = join(folder, 'og.html');

try {
  writeFileSync(page, html);

  execFileSync(browser, [
    '--headless=new',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--window-size=1200,630',
    `--virtual-time-budget=${FONT_WAIT_MS}`,
    `--user-data-dir=${join(folder, 'profile')}`,
    `--screenshot=${resolve(target)}`,
    pathToFileURL(page).href,
  ], { stdio: 'ignore' });
} finally {
  rmSync(folder, { recursive: true, force: true });
}

console.log(resolve(target));
