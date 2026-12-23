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
const DEFAULT_LANG = 'en';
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

// 검색어에 맞춰 더한 글이 지킬 것. 곰 고지는 '사람이 있다는 걸 알린다'와 '곰을 쫓지 않는다'가 한 문장에 있어야 한다
const SEARCH_RULES = {
  ko: {
    notice: /사람이 있다는 걸 알리[^.]*곰을 쫓는 도구가 아니에요/,
    paid: '평생 이용권',
    screenOff: /화면이 꺼|화면을 [끄꺼]/,
    remote: /잠금화면|알림/,
    limit: '2분',
  },
  en: {
    notice: /know a person is there[^.]*(?:neither repels|doesn’t repel) bears/,
    paid: 'lifetime unlock',
    screenOff: /screen(?:\s+(?:is|turns|goes))?\s+off/i,
    remote: /Lock Screen|notification/i,
    limit: '2 minutes',
  },
  ja: {
    notice: /人がいることを知らせる[^。]*クマを追い払う道具ではありません/,
    paid: '買い切り版',
    screenOff: /画面を消し|画面が消え|画面オフ/,
    remote: /ロック画面|通知/,
    limit: '2分',
  },
};

const SEARCH_ARTICLES = [
  'ko/bear-bell-app/',
  'en/bear-bell-app/',
  'ja/kumasuzu-urusai/',
  'ja/kumasuzu-tsukekata/',
  'ko/bear-bell-manners/',
  'en/bear-bell-etiquette/',
  'en/bear-bell-vs-bear-spray/',
  'ja/sansai-kumasuzu/',
  'ko/jirisan-bear-bell/',
].map((path) => ({ path, ...SEARCH_RULES[path.split('/')[0]] }));

// 홈 3 + 체험 3 + 글 13 + 개인정보 1 + 약관 1
const SITEMAP_COUNT = 21;

const TERMS_PATH = 'terms/index.html';
const TERMS_LABELS = { ko: '이용약관', en: 'Terms of use', ja: '利用規約' };

// 세 언어의 항목은 같은 내용을 같은 순서로 둔다
const TERMS_HEADINGS = {
  ko: ['bearbell 소개', '안전 장비가 아닙니다', '무료 체험과 평생 이용권', '결제와 환불', '앱 이용', '책임', '변경, 준거법, 문의'],
  en: [
    'About bearbell',
    'Not a safety device',
    'Free trial and lifetime unlock',
    'Payment and refunds',
    'Using the app',
    'Liability',
    'Changes, law, and contact',
  ],
  ja: [
    'bearbell について',
    '安全装備ではありません',
    '無料体験と買い切り版',
    '支払いと返金',
    'アプリの利用',
    '責任',
    '変更・準拠法・お問い合わせ',
  ],
};

const SAFETY_NOTICES = {
  ko: /안전 장비가 아닙니다/,
  en: /not a safety device/i,
  ja: /安全装備ではありません/,
};

const PRICE =
  /[₩¥￥$€]\s?[\d０-９]|(?:USD|KRW|JPY)\s?\d|[\d０-９][\d０-９,.，．]*\s?(?:(?:천|만|千|万)?\s?(?:원|円)|(?:won|yen|USD|KRW|JPY)\b)/i;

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

// 글 본문만 본다. 아래에 자동으로 붙는 앱 안내에도 유료 표시가 있어서 페이지 전체로 보면 빠져도 모른다
const getArticle = (path) => read(path).match(/<article>[\s\S]*<\/article>/)[0];

const getDescription = (path) => read(path).match(/<meta name="description" content="([^"]*)">/)[1];

const getLinks = (html) => [...html.matchAll(/href="(https?:[^"]+)"/g)].map(([, url]) => url);

// 문단이나 표의 한 행
const getBlocks = (html) => html.split(/<\/(?:tr|li|p|h\d)>/);

const COMPARE_ARTICLES = ['en/bear-bell-app/', 'ja/kumasuzu-app/', 'ko/bear-bell-app/'];

// 표는 한 줄, 나머지는 한 문장씩 나눈다
const getStatements = (html) =>
  getBlocks(html)
    .flatMap((block) => (block.includes('<td') ? [block] : block.split(/[.。]/)))
    .map((text) => text.replace(/<[^>]+>/g, ' '));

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

const articleFiles = siteFiles.filter((path) => /^(ko|en|ja)\/(?!try\/)[^/]+\/index\.html$/.test(path));

test('검색어에 맞춘 글의 파일이 있고 사이트맵에 주소가 있다', () => {
  const sitemap = read('sitemap.xml');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);

  assert.equal(urls.length, SITEMAP_COUNT);
  assert.equal(new Set(urls).size, SITEMAP_COUNT);

  SEARCH_ARTICLES.forEach(({ path }) => {
    assert.ok(existsSync(join(ROOT, path, 'index.html')), path);
    assert.ok(sitemap.includes(`<loc>${SITE_URL}${path}</loc>`), path);
  });
});

test('검색어에 맞춘 글 본문에 곰 고지와 유료 표시가 있다', () => {
  SEARCH_ARTICLES.forEach(({ path, notice, paid }) => {
    const text = getArticle(`${path}index.html`).replace(/<[^>]+>/g, '');

    assert.match(text, notice, path);
    assert.ok(text.includes(paid), path);
  });
});

test('검색어에 맞춘 글에서 화면이 꺼진 때를 말하는 곳마다 유료 표시가 함께 있다', () => {
  SEARCH_ARTICLES.forEach(({ path, paid, screenOff }) => {
    const statements = getStatements(getArticle(`${path}index.html`)).filter((text) => screenOff.test(text));

    assert.ok(statements.length > 0, path);
    statements.forEach((text) => assert.ok(text.includes(paid), `${path} → ${text}`));
  });
});

test('검색어에 맞춘 글에 무료 시간이 있고 잠금화면·알림을 말하는 문단마다 유료 표시가 있다', () => {
  SEARCH_ARTICLES.forEach(({ path, paid, remote, limit }) => {
    const html = getArticle(`${path}index.html`);
    const blocks = getBlocks(html).filter((block) => remote.test(block));

    assert.ok(html.includes(limit), path);
    assert.ok(blocks.length > 0, path);
    blocks.forEach((block) => assert.ok(block.includes(paid), `${path} → ${block}`));
  });
});

test('글의 h1 은 줄바꿈만 다듬고 글자는 제목과 같다', () => {
  articleFiles.forEach((path) => {
    const html = read(path);
    const [, h1] = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    const [, title] = html.match(/<title>([\s\S]*?) \| bearbell<\/title>/);

    assert.equal(h1.replace(/<[^>]+>/g, '').replaceAll('&nbsp;', ' '), title, path);
  });
});

test('비교 표 모양은 앱과 진짜 방울을 비교한 표 3개에만 쓴다', () => {
  const tables = siteFiles
    .filter((path) => path.endsWith('.html'))
    .flatMap((path) => [...read(path).matchAll(/class="[^"]*\bcompare\b[^"]*"/g)].map(() => path));

  assert.deepEqual(tables.sort(), COMPARE_ARTICLES.map((path) => `${path}index.html`));
  tables.forEach((path) => assert.match(read(path), /<table class="compare">/, path));
});

test('모든 글의 본문과 설명에 가격이 없다', () => {
  ['₩3,300', '$2.99', '3,300원', '３００円', '3300 won', '300 yen', 'USD 3', '3 USD'].forEach((price) => assert.match(price, PRICE));

  SEARCH_ARTICLES.forEach(({ path }) => assert.ok(articleFiles.includes(`${path}index.html`), path));
  articleFiles.forEach((path) => {
    assert.doesNotMatch(getArticle(path), PRICE, path);
    assert.doesNotMatch(getDescription(path), PRICE, path);
  });
});

test('검색어에 맞춘 글의 출처 링크가 모두 SOURCES 에 있다', () => {
  const [, block] = read('tools/BuildSite.mjs').match(/const SOURCES = \{([\s\S]*?)\n\};/);
  const sources = [...block.matchAll(/'(https:[^']+)'/g)].map(([, url]) => url);

  SEARCH_ARTICLES.forEach(({ path }) => {
    const html = getArticle(`${path}index.html`);
    const [, list] = html.match(/<ul class="sources">([\s\S]*?)<\/ul>/);

    assert.ok(getLinks(list).length > 0, path);
    getLinks(html).forEach((url) => assert.ok(sources.includes(url), `${path} → ${url}`));

    // 본문에서 인용한 곳과 끝의 출처 목록이 서로 맞아야 한다
    assert.deepEqual(new Set(getLinks(html.replace(list, ''))), new Set(getLinks(list)), path);
  });
});

const getTermsSection = (lang) => {
  // 페이지가 영어라서 ko·ja 에는 lang 이 있어야 한다
  const attributes = lang === DEFAULT_LANG ? `id="${lang}"` : `id="${lang}" lang="${lang}"`;
  const section = read(TERMS_PATH).match(new RegExp(`<section ${attributes}>[\\s\\S]*?</section>`));

  assert.ok(section, lang);

  return section[0];
};

const getHeadings = (html) => [...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map(([, text]) => text);

test('약관에 세 언어가 있고 언어마다 항목 7개가 같은 순서로 있다', () => {
  LANGS.forEach((lang) => {
    const section = getTermsSection(lang);

    assert.deepEqual(getHeadings(section), TERMS_HEADINGS[lang], lang);
    assert.equal([...section.matchAll(/<h3>[^<]+<\/h3>\s*<p>/g)].length, TERMS_HEADINGS[lang].length, lang);
  });
});

test('약관에 안전 장비가 아니라는 항목이 세 언어로 있다', () => {
  LANGS.forEach((lang) => {
    assert.ok(getHeadings(getTermsSection(lang)).some((text) => SAFETY_NOTICES[lang].test(text)), lang);
  });
});

test('약관에 이용권 이름과 무료 시간이 있다', () => {
  const freeLimits = { ko: '2분', en: 'two minutes', ja: '2分' };

  LANGS.forEach((lang) => {
    const section = getTermsSection(lang);

    assert.ok(section.includes(SEARCH_RULES[lang].paid), lang);
    assert.ok(section.includes(freeLimits[lang]), lang);
  });
});

test('약관에 가격이 없다', () => {
  assert.doesNotMatch(getMain(TERMS_PATH), PRICE);
});

test('홈·체험·글의 바닥글에서 같은 언어의 약관으로 이어진다', () => {
  const pages = [...LANGS.flatMap((lang) => [`${lang}/index.html`, `${lang}/try/index.html`]), ...articleFiles];

  pages.forEach((path) => {
    const lang = path.split('/')[0];
    const [footer] = read(path).match(/<footer>[\s\S]*<\/footer>/);
    const link = footer.match(/<a href="([^"]*terms\/)#(\w+)">([^<]+)<\/a>/);

    assert.ok(link, path);

    const [, href, hash, label] = link;

    assert.equal(hash, lang, path);
    assert.equal(label, TERMS_LABELS[lang], path);
    assert.equal(join(dirname(path), href, 'index.html'), TERMS_PATH, path);
  });
});

test('사이트맵에 약관 주소가 있다', () => {
  assert.ok(read('sitemap.xml').includes(`<loc>${SITE_URL}terms/</loc>`));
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

  LANGS.forEach((lang) => assert.ok(articleFiles.some((path) => path.startsWith(`${lang}/`)), lang));
  articleFiles.forEach((path) => assert.ok(read(path).includes('href="../try/"'), path));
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
