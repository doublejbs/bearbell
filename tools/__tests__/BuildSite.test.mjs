// 생성 결과가 저장된 파일과 같은지, 체험 페이지가 규칙을 지키는지 본다
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE_URL = 'https://doublejbs.github.io/bearbell/';
const LANGS = ['ko', 'en', 'ja'];
const LEVEL_LABELS = {
  ko: ['짤랑짤랑', '딸랑', '조용히'],
  en: ['Jingle', 'Ding', 'Quiet'],
  ja: ['チリンチリン', 'チリン', '静か'],
};

// 유료 기능 두 가지와 '평생 이용권' 표시가 한 문단에 함께 있어야 한다
const PAID_WORDS = {
  ko: ['화면이 꺼져도 울리기', '잠금화면이나 알림에서 끄기', '평생 이용권', '2분'],
  en: ['ringing with the screen off', 'Lock Screen or notification', 'lifetime unlock', '2 minutes'],
  ja: ['画面を消しても', 'ロック画面や通知から', '買い切り版', '2分'],
};

// 홈은 말끝이 달라서 따로 둔다
const HOME_PAID_WORDS = {
  ...PAID_WORDS,
  ko: ['화면을 꺼도 울리고', '잠금화면이나 알림에서 끄고', '평생 이용권', '2분'],
};

const BEAR_NOTICES = {
  ko: /곰을 쫓(지는 못하고|는 도구는 아니에요)/,
  en: /doesn’t repel bears/,
  ja: /クマを追い払う(ものではなく|道具ではありません)/,
};

const getMain = (path) => read(path).match(/<main[\s\S]*<\/main>/)[0];

const getParagraphs = (path) =>
  [...getMain(path).matchAll(/<p(?: [^>]*)?>([\s\S]*?)<\/p>/g)].map(([, text]) => text.replace(/<[^>]+>/g, '')).filter(Boolean);

const output = mkdtempSync(join(tmpdir(), 'bearbell-site-'));

execFileSync(process.execPath, [join(ROOT, 'tools/BuildSite.mjs'), output]);
after(() => rmSync(output, { recursive: true }));

const listFiles = (directory) =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));

const read = (path) => readFileSync(join(ROOT, path), 'utf8');

const siteFiles = listFiles(ROOT)
  .map((path) => relative(ROOT, path))
  .filter((path) => /\.(html|js|css)$/.test(path) && !path.startsWith('tools/') && !path.startsWith('.'));

test('다시 생성해도 저장된 결과물과 차이가 없다', () => {
  const generated = listFiles(output).map((path) => relative(output, path));

  assert.ok(generated.includes('assets/BellWorklet.js'));
  LANGS.forEach((lang) => assert.ok(generated.includes(`${lang}/try/index.html`)));
  generated.forEach((path) => assert.equal(readFileSync(join(output, path), 'utf8'), read(path), path));
});

test('체험 페이지가 사이트맵·canonical·hreflang 규칙을 따른다', () => {
  const sitemap = read('sitemap.xml');

  LANGS.forEach((lang) => {
    const url = `${SITE_URL}${lang}/try/`;
    const html = read(`${lang}/try/index.html`);

    assert.ok(sitemap.includes(`<loc>${url}</loc>`));
    assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
    LANGS.forEach((code) => assert.ok(html.includes(`hreflang="${code}" href="${SITE_URL}${code}/try/"`)));
    assert.ok(html.includes(`hreflang="x-default" href="${SITE_URL}en/try/"`));

    const [, jsonLd] = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);

    assert.equal(JSON.parse(jsonLd).url, url);
  });
});

test('체험 페이지에 앱과 같은 3단계 이름, 유료 표시, 스토어 버튼이 있다', () => {
  LANGS.forEach((lang) => {
    const html = read(`${lang}/try/index.html`);

    LEVEL_LABELS[lang].forEach((label) => assert.ok(html.includes(label), label));
    ['high', 'mid', 'low'].forEach((level) => assert.ok(html.includes(`value="${level}"`)));

    const [, paidNote] = html.match(/<p class="paid-note">([^<]+)<\/p>/);

    PAID_WORDS[lang].forEach((word) => assert.ok(paidNote.includes(word), word));
    assert.ok(html.includes('utm_campaign%3Dtry&quot;') || html.includes('utm_campaign%3Dtry"'));
  });
});

test('홈과 체험의 설명은 소제목 없이 세 문장이고 유료 표시와 곰 고지가 들어 있다', () => {
  LANGS.forEach((lang) => {
    [
      [`${lang}/index.html`, HOME_PAID_WORDS],
      [`${lang}/try/index.html`, PAID_WORDS],
    ].forEach(([path, paidWords]) => {
      const paragraphs = getParagraphs(path);

      assert.equal(paragraphs.length, 3, path);
      paragraphs.forEach((text) => assert.match(text, /^[^.。!?]+[.。]$/, path));
      assert.doesNotMatch(getMain(path), /<h[2-6]|<figcaption/, path);
      assert.ok(paragraphs.some((text) => paidWords[lang].every((word) => text.includes(word))), path);
      assert.ok(paragraphs.some((text) => BEAR_NOTICES[lang].test(text)), path);
    });
  });
});

test('소리를 못 내는 때의 안내가 미지원과 일시 실패로 나뉘어 있다', () => {
  LANGS.forEach((lang) => {
    [`${lang}/index.html`, `${lang}/try/index.html`].forEach((path) => {
      const [, unsupported] = read(path).match(/data-unsupported="([^"]+)"/);
      const [, retry] = read(path).match(/data-retry="([^"]+)"/);

      assert.notEqual(unsupported, retry);
    });
  });
});

const css = read('assets/Site.css');
const getColor = (name) => css.match(new RegExp(`--${name}:#([0-9A-F]{6})`))[1];

const getLuminance = (hex) => {
  const [red, green, blue] = [0, 2, 4]
    .map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

const getContrast = (first, second) => {
  const [light, dark] = [getLuminance(getColor(first)), getLuminance(getColor(second))].sort((a, b) => b - a);

  return (light + 0.05) / (dark + 0.05);
};

test('선택한 울림 정도의 배경이 주변과 3:1 이상 구별된다', () => {
  const [, background, text] = css.match(/\.levels input:checked \+ span\{background:var\(--(\w+)\);color:var\(--(\w+)\)/);
  const [, track] = css.match(/\.levels div\{[^}]*background:var\(--(\w+)\)/);

  assert.ok(getContrast(background, track) >= 3);
  assert.ok(getContrast(background, text) >= 4.5);
});

test('표지판과 종이 위의 글자가 4.5:1 이상 구별되고 색은 셋뿐이다', () => {
  assert.ok(getContrast('black', 'yellow') >= 4.5);
  assert.ok(getContrast('black', 'white') >= 4.5);
  assert.deepEqual(new Set(css.match(/#[0-9A-Fa-f]{3,8}\b/g)), new Set(['#FFC800', '#000000', '#FFFFFF']));
});

test('홈과 글에서 체험 페이지로 이어진다', () => {
  LANGS.forEach((lang) => assert.ok(read(`${lang}/index.html`).includes('href="try/"')));

  const articles = siteFiles.filter((path) => /^(ko|en|ja)\/(?!try\/)[^/]+\/index\.html$/.test(path));

  assert.equal(articles.length, 4);
  articles.forEach((path) => assert.ok(read(path).includes('href="../try/"'), path));
});

test('페이지가 가리키는 사이트 안의 파일이 모두 있다', () => {
  siteFiles
    .filter((path) => path.endsWith('.html'))
    .forEach((path) => {
      const links = [...read(path).matchAll(/(?:href|src)="([^"]+)"/g)].map(([, link]) => link).filter((link) => !/^(https?:|#)/.test(link));

      links.forEach((link) => {
        const target = join(ROOT, dirname(path), link.split('#')[0]);

        assert.ok(existsSync(target.endsWith('/') ? join(target, 'index.html') : target), `${path} → ${link}`);
      });
    });
});

test('녹음 파일을 쓰지 않는다', () => {
  siteFiles.forEach((path) => assert.doesNotMatch(read(path), /bell\.(m4a|wav)|<audio/, path));
  assert.equal(existsSync(join(ROOT, 'assets/bell.m4a')), false);
  assert.equal(existsSync(join(ROOT, 'assets/bell.wav')), false);
});

test('외부 스크립트가 없고 체험 페이지에 금지한 문구가 없다', () => {
  siteFiles
    .filter((path) => path.endsWith('.html'))
    .forEach((path) => assert.doesNotMatch(read(path), /<script[^>]+src="https?:/, path));

  LANGS.forEach((lang) => assert.doesNotMatch(read(`${lang}/try/index.html`), /소리 3종|[₩¥$€]\s?\d|\d\s?(원|円)|—/));
});
