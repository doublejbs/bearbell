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

// 질문은 세 언어가 같은 내용을 같은 순서로 둔다
const FAQ_QUESTIONS = {
  ko: [
    'iPhone과 Android에서 쓸 수 있는 곰방울 앱이 있나요?',
    '스마트폰으로 곰방울을 대신할 수 있나요?',
    '곰방울은 효과가 있나요?',
    '소리는 얼마나 큰가요?',
    '배터리는 얼마나 쓰나요?',
    '전파가 안 터지는 산에서도 울리나요?',
    '무료로 어디까지 쓸 수 있나요?',
    '위치나 개인정보를 수집하나요?',
    '산장이나 사람 많은 곳에서는 어떻게 하나요?',
  ],
  en: [
    'Is there a bear bell app for iPhone and Android?',
    'Can a phone replace a bear bell?',
    'Do bear bells work?',
    'How loud is it?',
    'Does it drain the battery?',
    'Does it work without a signal?',
    'What is free and what is paid?',
    'Does it collect location or personal data?',
    'What about huts and crowded trails?',
  ],
  ja: [
    'iPhone と Android で使える熊鈴アプリはありますか？',
    'スマホは熊鈴の代わりになりますか？',
    '熊鈴に効果はありますか？',
    '音はどのくらい大きいですか？',
    '電池はどのくらい減りますか？',
    '圏外でも鳴りますか？',
    '無料でどこまで使えますか？',
    '位置情報や個人情報を集めますか？',
    '山小屋や人の多い場所ではどうしますか？',
  ],
};

// 재지 않은 소리 크기의 단위와, 울림 정도 3단계를 소리 종류로 잘못 적은 말
const FAQ_BANNED = /dB|데시벨|デシベル|소리 3종|3種類の音|three sounds/;

const FAQ_LABELS = { ko: '자주 묻는 질문', en: 'FAQ', ja: 'よくある質問' };

const FAQ_PAGES = LANGS.map((lang) => ({ path: `${lang}/faq/`, lang, ...SEARCH_RULES[lang] }));

// 곰 고지·유료 표시·출처 규칙을 똑같이 지킬 페이지
const RULED_PAGES = [...SEARCH_ARTICLES, ...FAQ_PAGES];

// 홈 3 + 체험 3 + 글 13 + 질문과 답 3 + 개인정보 1 + 약관 1
const SITEMAP_COUNT = 24;

// 스토어에 등록된 이름 (앱 저장소의 docs/StoreListing.md)
const STORE_NAMES = {
  ko: '곰방울 베어벨 bearbell - 등산 방울',
  en: 'Bear Bell - Rings as You Walk',
  ja: '熊鈴 bearbell - 振ると鳴る熊よけ鈴',
};

// 날짜 줄의 발행자 표기. 개인정보처리방침의 운영자 표기와 같다
const BYLINE_NAMES = { ko: '마그마', en: 'Magma (마그마)', ja: 'マグマ（Magma）' };
const BYLINE_GAPS = { ko: ', ', en: ', ', ja: '、' };

const OG_LOCALES = { ko: 'ko_KR', en: 'en_US', ja: 'ja_JP' };

const APP_ID = `${SITE_URL}#app`;

const APP_LINKS = [
  'https://apps.apple.com/app/id6819491691',
  'https://play.google.com/store/apps/details?id=com.doublejbs.bearbell',
  'https://x.com/bearbell_app',
  'https://www.youtube.com/@bearbellapp',
];

// 세 언어가 같은 내용을 다루는 글
const PAIRED_ARTICLES = [
  { ko: 'bear-bell-effect', en: 'do-bear-bells-work', ja: 'kumasuzu-effect' },
  { ko: 'bear-bell-app', en: 'bear-bell-app', ja: 'kumasuzu-app' },
  { ko: 'bear-bell-manners', en: 'bear-bell-etiquette', ja: 'kumasuzu-urusai' },
];

const UNPAIRED_ARTICLE_COUNT = 4;

const TERMS_PATH = 'terms/index.html';
const NOT_FOUND_PATH = '404.html';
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

const stripTags = (html, gap = '') => html.replace(/<[^>]+>/g, gap);

const getMain = (path) => read(path).match(/<main[\s\S]*<\/main>/)[0];

const getParagraphs = (path) =>
  [...getMain(path).matchAll(/<p(?: [^>]*)?>([\s\S]*?)<\/p>/g)].map(([, text]) => stripTags(text)).filter(Boolean);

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
    .map((text) => stripTags(text, ' '));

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

test('검색어에 맞춘 글과 질문 페이지는 파일이 있고 사이트맵에 주소가 있다', () => {
  const sitemap = read('sitemap.xml');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);

  assert.equal(urls.length, SITEMAP_COUNT);
  assert.equal(new Set(urls).size, SITEMAP_COUNT);

  RULED_PAGES.forEach(({ path }) => {
    assert.ok(existsSync(join(ROOT, path, 'index.html')), path);
    assert.ok(sitemap.includes(`<loc>${SITE_URL}${path}</loc>`), path);
  });
});

test('검색어에 맞춘 글과 질문 페이지 본문에 곰 고지와 유료 표시가 있다', () => {
  RULED_PAGES.forEach(({ path, notice, paid }) => {
    const text = stripTags(getArticle(`${path}index.html`));

    assert.match(text, notice, path);
    assert.ok(text.includes(paid), path);
  });
});

test('검색어에 맞춘 글과 질문 페이지에서 화면이 꺼진 때를 말하는 곳마다 유료 표시가 함께 있다', () => {
  RULED_PAGES.forEach(({ path, paid, screenOff }) => {
    const statements = getStatements(getArticle(`${path}index.html`)).filter((text) => screenOff.test(text));

    assert.ok(statements.length > 0, path);
    statements.forEach((text) => assert.ok(text.includes(paid), `${path} → ${text}`));
  });
});

test('검색어에 맞춘 글과 질문 페이지에 무료 시간이 있고 잠금화면·알림을 말하는 문단마다 유료 표시가 있다', () => {
  RULED_PAGES.forEach(({ path, paid, remote, limit }) => {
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

    assert.equal(stripTags(h1).replaceAll('&nbsp;', ' '), title, path);
  });
});

// 제목·설명·첫 문단을 다듬은 글. 제목을 바꾼 글은 예전 제목이 다른 페이지의 링크 문구에 남기 쉽다
const REFINED_ARTICLES = [
  { path: 'ko/bear-bell-effect/', headline: '곰방울 효과, 정말 있을까' },
  { path: 'ja/kumasuzu-effect/', headline: '熊鈴に効果はある？分かっていることと限界', oldHeadline: '熊鈴の効果と限界' },
  { path: 'en/bear-bell-vs-bear-spray/', headline: 'Bear bell vs. bear spray: they do different jobs', oldHeadline: 'Bear bell or bear spray: they do different jobs' },
  { path: 'en/do-bear-bells-work/', headline: 'Do bear bells work?' },
  {
    path: 'en/bear-bell-etiquette/',
    headline: 'Bear bell etiquette: when to ring it and silence it',
    oldHeadline: 'Bear bell etiquette: when to ring it and when to silence it',
  },
];

test('다듬은 글의 제목과 수정일이 맞고 예전 제목이 어디에도 남지 않는다', () => {
  const texts = [...siteFiles.filter((path) => path.endsWith('.html')), 'llms.txt'].map((path) => ({ path, text: stripTags(read(path)).replaceAll('&nbsp;', ' ') }));

  REFINED_ARTICLES.forEach(({ path, headline, oldHeadline }) => {
    const jsonLd = getJsonLd(`${path}index.html`);

    assert.equal(jsonLd.headline, headline, path);
    assert.equal(jsonLd.dateModified, '2026-12-23', path);
    assert.ok(read('sitemap.xml').includes(`<loc>${SITE_URL}${path}</loc><lastmod>2026-12-23</lastmod>`), path);

    if (oldHeadline) {
      texts.forEach(({ path: page, text }) => assert.ok(!text.includes(oldHeadline), `${page} → ${oldHeadline}`));
    }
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

  RULED_PAGES.forEach(({ path }) => assert.ok(articleFiles.includes(`${path}index.html`), path));
  articleFiles.forEach((path) => {
    assert.doesNotMatch(getArticle(path), PRICE, path);
    assert.doesNotMatch(getDescription(path), PRICE, path);
  });
});

test('검색어에 맞춘 글과 질문 페이지의 출처 링크가 모두 SOURCES 에 있다', () => {
  const [, block] = read('tools/BuildSite.mjs').match(/const SOURCES = \{([\s\S]*?)\n\};/);
  const sources = [...block.matchAll(/'(https:[^']+)'/g)].map(([, url]) => url);

  RULED_PAGES.forEach(({ path }) => {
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

test('홈·체험·글·질문 페이지의 바닥글에서 같은 언어의 약관으로 이어진다', () => {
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

const getSection = (path, id) => read(path).match(new RegExp(`<section aria-labelledby="${id}">[\\s\\S]*?</section>`))[0];

const getAnswers = (path) =>
  getArticle(path)
    .split('<h2>')
    .slice(1)
    .map((block) => ({
      question: block.match(/^([^<]+)<\/h2>/)[1],
      paragraphs: [...block.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(([, text]) => stripTags(text)),
    }))
    .filter(({ paragraphs }) => paragraphs.length > 0);

const getJsonLd = (path) => JSON.parse(read(path).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

test('홈의 첫 문단에 앱 이름과 기종이 있다', () => {
  LANGS.forEach((lang) => {
    const [first] = getParagraphs(`${lang}/index.html`);

    ['bearbell', 'iPhone', 'Android'].forEach((word) => assert.ok(first.includes(word), `${lang} → ${word}`));
    ['iPhone', 'Android'].forEach((word) => assert.ok(getDescription(`${lang}/index.html`).includes(word), `${lang} → ${word}`));
  });
});

const homeFiles = LANGS.map((lang) => `${lang}/index.html`);
const tryFiles = LANGS.map((lang) => `${lang}/try/index.html`);

test('모든 페이지의 구조화 데이터가 올바른 JSON 이고 가격·평점이 없다', () => {
  siteFiles
    .filter((path) => path.endsWith('.html'))
    .forEach((path) => {
      const blocks = [...read(path).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];

      blocks.forEach(([, text]) => {
        assert.doesNotThrow(() => JSON.parse(text), path);
        assert.doesNotMatch(text, /"(?:offers|aggregateRating|review)"/, path);
      });
    });

  [...homeFiles, ...tryFiles, ...articleFiles].forEach((path) => assert.ok(getJsonLd(path)['@type'], path));
});

test('홈의 구조화 데이터가 앱을 하나로 묶고 나머지 페이지가 그 앱을 가리킨다', () => {
  homeFiles.forEach((path) => {
    const jsonLd = getJsonLd(path);

    assert.equal(jsonLd['@type'], 'MobileApplication', path);
    assert.equal(jsonLd['@id'], APP_ID, path);
    assert.equal(jsonLd.name, 'bearbell', path);
    assert.deepEqual([...jsonLd.alternateName].sort(), Object.values(STORE_NAMES).sort(), path);
    assert.deepEqual(jsonLd.sameAs, APP_LINKS, path);
  });

  [...tryFiles, ...articleFiles].forEach((path) => assert.deepEqual(getJsonLd(path).about, { '@id': APP_ID }, path));
  tryFiles.forEach((path) => assert.ok(getJsonLd(path).name.includes('bearbell'), path));
});

test('발행자에 로고와 다른 이름이 있고 글·질문 페이지의 날짜 줄에 언어별 이름이 나온다', () => {
  [...homeFiles, ...tryFiles, ...articleFiles].forEach((path) => {
    const { publisher } = getJsonLd(path);

    assert.equal(publisher.logo, `${SITE_URL}assets/icon-512.png`, path);
    assert.equal(publisher.name, '마그마', path);
    assert.deepEqual(publisher.alternateName, ['Magma', 'magmacorp'], path);
  });

  articleFiles.forEach((path) => {
    const [, byline] = getArticle(path).match(/<p class="small">([\s\S]*?)<\/p>/);

    const lang = path.split('/')[0];

    assert.ok(stripTags(byline).startsWith(`${BYLINE_NAMES[lang]}${BYLINE_GAPS[lang]}`), path);
  });
});

test('질문 페이지와 llms.txt 에 스토어 이름이 있다', () => {
  const text = read('llms.txt');

  FAQ_PAGES.forEach(({ path, lang }) => {
    const [first] = getAnswers(`${path}index.html`);

    assert.ok(first.paragraphs.join(' ').includes(STORE_NAMES[lang]), path);
    assert.ok(getSection(`${path}index.html`, 'facts-title').includes(STORE_NAMES[lang]), path);
    assert.ok(text.includes(STORE_NAMES[lang]), lang);
  });
});

test('홈·체험·글의 더 읽기에 같은 언어의 질문 페이지가 있고 질문 페이지에는 없다', () => {
  [...homeFiles, ...tryFiles, ...articleFiles].forEach((path) => {
    const lang = path.split('/')[0];
    const faqPath = `${lang}/faq/index.html`;
    const [, list] = read(path).match(/<ul class="reads">([\s\S]*?)<\/ul>/);
    const targets = [...list.matchAll(/href="([^"]+)"/g)].map(([, href]) => join(dirname(path), href, 'index.html'));

    assert.equal(targets.filter((target) => target === faqPath).length, path === faqPath ? 0 : 1, path);
  });
});

const getAlternates = (path) =>
  Object.fromEntries([...read(path).matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)].map(([, code, url]) => [code, url]));

const getLocaleAlternates = (path) =>
  [...read(path).matchAll(/<meta property="og:locale:alternate" content="([^"]+)">/g)].map(([, locale]) => locale);

test('짝을 이루는 글은 서로를 가리키고 언어 메뉴도 짝 글로 간다', () => {
  PAIRED_ARTICLES.forEach((slugs) => {
    const urls = Object.fromEntries(LANGS.map((lang) => [lang, `${SITE_URL}${lang}/${slugs[lang]}/`]));

    LANGS.forEach((lang) => {
      const path = `${lang}/${slugs[lang]}/index.html`;
      const [menu] = read(path).match(/<ul class="langs">[\s\S]*?<\/ul>/);

      assert.deepEqual(getAlternates(path), { ...urls, 'x-default': urls[DEFAULT_LANG] }, path);
      assert.deepEqual(getLocaleAlternates(path), LANGS.filter((code) => code !== lang).map((code) => OG_LOCALES[code]), path);
      LANGS.forEach((code) => assert.ok(menu.includes(`<a href="../../${code}/${slugs[code]}/" hreflang="${code}"`), `${path} → ${code}`));
    });
  });
});

test('짝이 없는 글에는 hreflang 이 없고 언어 메뉴가 홈으로 간다', () => {
  const paired = PAIRED_ARTICLES.flatMap((slugs) => LANGS.map((lang) => `${lang}/${slugs[lang]}/index.html`));
  const unpaired = articleFiles.filter((path) => !paired.includes(path) && !path.includes('/faq/'));

  assert.equal(unpaired.length, UNPAIRED_ARTICLE_COUNT);
  unpaired.forEach((path) => {
    assert.deepEqual(getAlternates(path), {}, path);
    assert.deepEqual(getLocaleAlternates(path), [], path);
    LANGS.forEach((code) => assert.ok(read(path).includes(`<a href="../../${code}/" hreflang="${code}"`), path));
  });
});

test('개인정보·약관 페이지에 설명·canonical·아이콘·og 태그가 있다', () => {
  ['privacy/', 'terms/'].forEach((path) => {
    const html = read(`${path}index.html`);
    const description = getDescription(`${path}index.html`);
    const [, title] = html.match(/<title>([^<]+)<\/title>/);

    assert.match(description, /^[^.]+\.$/, path);
    assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map(([, url]) => url), [`${SITE_URL}${path}`], path);
    assert.ok(html.includes('<meta name="twitter:site" content="@bearbell_app">'), path);
    assert.ok(html.includes('href="../favicon.png"'), path);
    assert.ok(html.includes(`<meta property="og:title" content="${title}">`), path);
    assert.ok(html.includes(`<meta property="og:description" content="${description}">`), path);
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}${path}">`), path);
    assert.ok(html.includes(`<meta property="og:image" content="${SITE_URL}assets/og.png">`), path);
  });
});

test('404 페이지는 색인하지 않고 세 언어 홈으로 가며 주소가 모두 절대주소다', () => {
  const html = read(NOT_FOUND_PATH);
  const links = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(([, link]) => link);

  assert.ok(html.includes('<meta name="robots" content="noindex">'));
  assert.doesNotMatch(html, /rel="canonical"/);
  // 없는 주소의 깊이를 알 수 없어서 상대주소를 쓰면 깨진다
  links.forEach((link) => assert.match(link, /^https:\/\//));
  LANGS.forEach((lang) => assert.ok(links.includes(`${SITE_URL}${lang}/`), lang));
  assert.equal(getParagraphs(NOT_FOUND_PATH).length, 1);
});

test('사이트맵의 모든 주소에 수정일이 있고 404 페이지가 없다', () => {
  const sitemap = read('sitemap.xml');
  const dates = Object.fromEntries([...sitemap.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod><\/url>/g)].map(([, url, date]) => [url, date]));

  assert.equal(Object.keys(dates).length, SITEMAP_COUNT);
  assert.doesNotMatch(sitemap, /404/);
  LANGS.forEach((lang) => ['', 'try/'].forEach((path) => assert.equal(dates[`${SITE_URL}${lang}/${path}`], '2026-12-23', `${lang}/${path}`)));
  assert.equal(dates[`${SITE_URL}privacy/`], '2026-09-28');
  assert.equal(dates[`${SITE_URL}terms/`], '2026-12-23');
  articleFiles.forEach((path) => assert.equal(dates[`${SITE_URL}${path.replace('index.html', '')}`], getJsonLd(path).dateModified, path));
});

test('생성한 페이지에 X 계정이 적혀 있다', () => {
  [...homeFiles, ...tryFiles, ...articleFiles].forEach((path) => assert.ok(read(path).includes('<meta name="twitter:site" content="@bearbell_app">'), path));
});

test('질문 페이지에 질문 9개가 정한 순서로 있고 답은 문단 1~2개다', () => {
  FAQ_PAGES.forEach(({ path, lang }) => {
    const answers = getAnswers(`${path}index.html`);

    assert.deepEqual(answers.map(({ question }) => question), FAQ_QUESTIONS[lang], path);
    answers.forEach(({ question, paragraphs }) => assert.ok(paragraphs.length <= 2, `${path} → ${question}`));
  });
});

test('질문 페이지의 구조화 데이터가 본문의 질문·답과 글자까지 같다', () => {
  FAQ_PAGES.forEach(({ path, lang }) => {
    const jsonLd = getJsonLd(`${path}index.html`);
    const joiner = lang === 'ja' ? '' : ' ';

    assert.equal(jsonLd['@type'], 'FAQPage', path);
    assert.equal(jsonLd.url, `${SITE_URL}${path}`, path);
    assert.deepEqual(
      jsonLd.mainEntity.map((item) => [item['@type'], item.name, item.acceptedAnswer['@type'], item.acceptedAnswer.text]),
      getAnswers(`${path}index.html`).map(({ question, paragraphs }) => ['Question', question, 'Answer', paragraphs.join(joiner)]),
      path,
    );
  });
});

test('질문 페이지가 canonical·hreflang 규칙을 따르고 언어를 바꿔도 질문 페이지로 간다', () => {
  FAQ_PAGES.forEach(({ path }) => {
    const html = read(`${path}index.html`);

    assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${path}">`), path);
    LANGS.forEach((code) => {
      assert.ok(html.includes(`hreflang="${code}" href="${SITE_URL}${code}/faq/"`), path);
      assert.ok(html.includes(`<a href="../../${code}/faq/" hreflang="${code}"`), path);
    });
    assert.ok(html.includes(`hreflang="x-default" href="${SITE_URL}${DEFAULT_LANG}/faq/"`), path);
    assert.ok(html.includes('class="brand brand-plate"'), path);
  });
});

test('질문 페이지의 답과 한눈에 보기에 링크 말고 다른 태그나 엔티티가 없다', () => {
  // 답은 JSON-LD 에, 한눈에 보기는 llms.txt 에 글자 그대로 들어간다
  FAQ_PAGES.forEach(({ path }) => {
    const answers = [...getArticle(`${path}index.html`).matchAll(/<p>([\s\S]*?)<\/p>/g)];
    const facts = [...getSection(`${path}index.html`, 'facts-title').matchAll(/<li>([\s\S]*?)<\/li>/g)];

    assert.ok(answers.length > 0 && facts.length > 0, path);
    [...answers, ...facts].forEach(([, html]) => assert.doesNotMatch(html.replace(/<a href="[^"]*">|<\/a>/g, ''), /[&<]/, path));
  });

  assert.doesNotMatch(read('llms.txt').replace(/\]\([^)]*\)/g, ']'), /[&<]/);
});

test('질문 페이지와 llms.txt 에 소리 크기 단위나 소리 종류를 세는 말이 없다', () => {
  FAQ_PAGES.forEach(({ path }) => assert.doesNotMatch(read(`${path}index.html`), FAQ_BANNED, path));
  assert.doesNotMatch(read('llms.txt'), FAQ_BANNED);
});

test('한눈에 보기에 울림 정도·스토어·체험 링크가 있고 유료 표시 규칙을 지키며 가격이 없다', () => {
  FAQ_PAGES.forEach(({ path, lang, paid, screenOff, remote, limit }) => {
    const section = getSection(`${path}index.html`, 'facts-title');
    const paidBlocks = getBlocks(section).filter((block) => screenOff.test(block) || remote.test(block));

    LEVEL_LABELS[lang].forEach((label) => assert.ok(section.includes(label), `${path} → ${label}`));
    assert.ok(section.includes(limit), path);
    assert.ok(section.includes('href="https://apps.apple.com/'), path);
    assert.ok(section.includes('href="https://play.google.com/'), path);
    assert.ok(section.includes('href="../try/"'), path);
    assert.ok(paidBlocks.length > 0, path);
    paidBlocks.forEach((block) => assert.ok(block.toLowerCase().includes(paid), `${path} → ${block}`));
    assert.doesNotMatch(getMain(`${path}index.html`), PRICE, path);
  });
});

test('홈·체험·글·질문 페이지의 바닥글에서 같은 언어의 질문 페이지로 이어진다', () => {
  const pages = [...LANGS.flatMap((lang) => [`${lang}/index.html`, `${lang}/try/index.html`]), ...articleFiles];

  pages.forEach((path) => {
    const lang = path.split('/')[0];
    const [footer] = read(path).match(/<footer>[\s\S]*<\/footer>/);
    const link = footer.match(/<a href="([^"]*faq\/)">([^<]+)<\/a>/);

    assert.ok(link, path);
    assert.equal(link[2], FAQ_LABELS[lang], path);
    assert.equal(join(dirname(path), link[1], 'index.html'), `${lang}/faq/index.html`, path);
    assert.ok(existsSync(join(ROOT, dirname(path), link[1], 'index.html')), path);
  });
});

test('llms.txt 의 사이트 주소가 사이트맵과 같고 한계·유료 표시가 있으며 가격이 없다', () => {
  const text = read('llms.txt');
  const urls = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
  const linked = [...text.matchAll(/\]\(([^)]+)\)/g)].map(([, url]) => url).filter((url) => url.startsWith(SITE_URL));
  const { paid, screenOff, remote } = SEARCH_RULES.en;
  const paidLines = text.split('\n').filter((line) => screenOff.test(line) || remote.test(line));

  assert.match(text, /^# bearbell\n\n> /);
  assert.match(text, BEAR_NOTICES.en);
  assert.deepEqual(linked.sort(), urls.sort());
  assert.doesNotMatch(text, PRICE);
  assert.ok(paidLines.length > 0);
  paidLines.forEach((line) => assert.ok(line.toLowerCase().includes(paid), line));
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
