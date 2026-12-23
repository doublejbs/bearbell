// 소개 사이트 생성기 (의존성 없음)
//   실행: node tools/BuildSite.mjs [출력 폴더]   (출력 폴더를 빼면 사이트를 덮어쓴다)
//   테스트: node --test tools/__tests__/
// index.html, 404.html, ko/, en/, ja/, sitemap.xml, llms.txt, assets/BellWorklet.js 를 덮어쓴다. 결과물도 함께 커밋하고 직접 고치지 않는다.
// privacy/, terms/ 와 나머지 assets/ 는 건드리지 않는다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { DEFAULT_LEVEL, LEVELS } from '../assets/BellPhysics.js';

// ── 자주 바꾸는 값 ─────────────────────────────────────────────

const APP_NAME = 'bearbell';
// App Store Connect 의 캠페인 링크에 나오는 pt 값. 비어 있으면 일반 링크를 쓰고, 넣으면 페이지별 ct 가 함께 붙는다.
const APP_STORE_PT = '';
// Search Console 소유 확인 값. 확인이 끝난 뒤에도 지우면 등록이 풀린다.
const GOOGLE_SITE_VERIFICATION = 'B004SkHgWppILkoPpboh837JbWhfPByRypk8U227iPw';
// 페이지를 고친 날 (사이트맵). 글의 날짜는 ARTICLES 의 published·modified 에 둔다.
const HOME_MODIFIED = '2026-12-23';
const TRY_MODIFIED = '2026-12-23';
const FAQ_SLUG = 'faq';
const FAQ_PUBLISHED = '2026-12-23';
const FAQ_MODIFIED = '2026-12-23';
// 손으로 쓴 두 페이지는 시행일을 적는다
const PRIVACY_MODIFIED = '2026-09-28';
const TERMS_MODIFIED = '2026-12-23';

const SITE_URL = 'https://doublejbs.github.io/bearbell/';
const APP_STORE_ID = '6819491691';
const PLAY_PACKAGE = 'com.doublejbs.bearbell';
const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;
const PLAY_URL = `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}`;
const X_ACCOUNT = 'bearbell_app';
const YOUTUBE_URL = 'https://www.youtube.com/@bearbellapp';
// 스토어에 등록된 이름 그대로 둔다 (앱 저장소의 docs/StoreListing.md). ja 이름 속의 말은 고유명으로만 쓰고 풀어 쓰지 않는다.
const STORE_NAMES = {
  ko: '곰방울 베어벨 bearbell - 등산 방울',
  en: 'Bear Bell - Rings as You Walk',
  ja: '熊鈴 bearbell - 振ると鳴る熊よけ鈴',
};
const SUPPORT_URL = 'https://github.com/doublejbs/bearbell/issues';
const OPERATOR = '마그마';
const OPERATOR_ALIASES = ['Magma', 'magmacorp'];
// 글의 날짜 줄에 쓰는 표기. privacy/index.html 의 운영자 표기와 같게 둔다.
const OPERATOR_LABELS = { ko: OPERATOR, en: `Magma (<span lang="ko">${OPERATOR}</span>)`, ja: 'マグマ（Magma）' };

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = process.argv[2] ? resolve(process.argv[2]) : ROOT;
const LANGS = ['ko', 'en', 'ja'];
const DEFAULT_LANG = 'en';
const LANG_NAMES = { ko: '한국어', en: 'English', ja: '日本語' };
const OG_LOCALES = { ko: 'ko_KR', en: 'en_US', ja: 'ja_JP' };
const APP_STORE_CT_MAX = 30;

// ── 글에 쓰는 출처 ─────────────────────────────────────────────

const SOURCES = {
  env: 'https://chubu.env.go.jp/topics_00172.html',
  nps: 'https://www.nps.gov/articles/hiking-in-bear-country.htm',
  glacier: 'https://www.nps.gov/glac/planyourvisit/bears.htm',
  yellowstone: 'https://www.nps.gov/yell/learn/visitor-compliance-bear-spray-hiking-group-size.htm',
  jope: 'https://conservationevidencejournal.com/individual-study/8101',
  jirisan: 'https://www.segye.com/newsView/20260507508420',
};

const cite = (key, label) => `<a href="${SOURCES[key]}">${label}</a>`;

// ── 소개 페이지 문구 ───────────────────────────────────────────

const HOME = {
  ko: {
    title: `곰방울 앱 ${APP_NAME} | 걸으면 울리는 등산용 방울`,
    desc: '폰을 흔들거나 걸으면 울리는 iPhone·Android용 곰방울 앱이에요. 산에서 사람이 있다는 걸 소리로 알려요. 무료로 받아 2분씩 체험할 수 있고, 광고와 구독이 없어요.',
    h1: ['걸으면 울리는', '곰방울 앱'],
    signWidth: 6.15,
    lede: `${APP_NAME}은 폰을 들고 걸으면 울리는 iPhone·Android용 곰방울 앱으로, 산에서 사람이 있다는 걸 알리려고 만들었어요.`,
    langLabel: '언어',
    bellLabel: '방울 울리기',
    shake: '흔들어 보기',
    shakeOn: '끄기',
    noSensor: '움직임 센서가 응답하지 않아요. 대신 곰을 눌러 보세요.',
    unsupported: '이 브라우저에서는 소리를 낼 수 없어요.',
    retry: '소리를 준비하지 못했어요. 다시 눌러 주세요.',
    tryLink: '방울 속 추가 부딪히는 모습 보기',
    shakeReady: '켜졌어요. 폰을 흔들어 보세요.',
    shakeDenied: '동작 접근을 허용하지 않아서 흔들기는 못 써요. 곰을 누르면 들려요.',
    ogAlt: `${APP_NAME} 곰 얼굴과 양옆으로 퍼지는 소리 물결`,
    paid: '평생 이용권',
    altOff: `꺼져 있는 ${APP_NAME} 무료 체험 화면. '폰을 흔들어 보세요'라는 안내와 켜기 버튼이 있어요`,
    altOn: `켜져 있는 ${APP_NAME} 평생 이용권 화면. 곰 주위로 소리 물결이 퍼지고 '흔들면 울려요'라고 표시돼요`,
    // 구조화 데이터(featureList)에만 쓴다. 검색에 등록된 문구라 바꾸지 않는다. true 는 평생 이용권 기능.
    features: [
      ['움직임에 맞춰 울려요'],
      ['울림 정도 3단계'],
      ['화면을 꺼도 울려요', true],
      ['잠금화면이나 알림에서 끄고 켜기', true],
      ['위치 권한도 계정도 필요 없어요'],
    ],
    paidNote: '무료로는 앱 화면을 켠 채 한 번에 2분씩 울리고, 평생 이용권이 있으면 화면을 꺼도 울리고 잠금화면이나 알림에서 끄고 켤 수 있어요.',
    notice: '곰을 쫓지는 못하고, 사람이 있다는 걸 알리는 보조 수단이에요.',
    readsTitle: '더 읽어 보기',
    faq: '자주 묻는 질문',
    privacy: '개인정보처리방침',
    terms: '이용약관',
    support: '문의',
  },
  en: {
    title: `Bear bell app ${APP_NAME} | Rings as you walk`,
    desc: 'A bear bell app for iPhone and Android. It rings when you walk or shake it, letting others on the trail know you are there. Free to try, with no ads or subscription.',
    h1: ['A bear bell app', 'for your phone'],
    signWidth: 6.6,
    lede: `${APP_NAME} is a bear bell app for iPhone and Android that rings as you walk with your phone, and I made it to let others on the trail know someone is there.`,
    langLabel: 'Language',
    bellLabel: 'Ring the bell',
    shake: 'Try shaking',
    shakeOn: 'Turn off',
    noSensor: 'No motion data is coming in. Tap the bear to hear it.',
    unsupported: 'This browser can’t play the bell.',
    retry: 'The sound didn’t start. Please try again.',
    tryLink: 'Watch the clapper hit the bell',
    shakeReady: 'It’s on. Give your phone a shake.',
    shakeDenied: 'Shaking needs motion access, which wasn’t allowed. Tapping the bear still works.',
    ogAlt: `The ${APP_NAME} bear face with sound waves on both sides`,
    paid: 'Lifetime unlock',
    altOff: `${APP_NAME} free trial, turned off, showing Shake your phone and the Turn on button`,
    altOn: `${APP_NAME} with the lifetime unlock, turned on, showing Shake to ring with sound waves around the bear`,
    features: [
      ['Rings with your movement'],
      ['Three ringing levels'],
      ['Rings with the screen off', true],
      ['On and off without opening the app', true],
      ['No location access, no account'],
    ],
    paidNote: 'The free version rings for 2 minutes at a time while the app is on screen, and the lifetime unlock adds ringing with the screen off and Lock Screen or notification controls.',
    notice: 'It’s an aid that lets others know a person is there, and it doesn’t repel bears.',
    readsTitle: 'Read more',
    faq: 'FAQ',
    privacy: 'Privacy policy',
    terms: 'Terms of use',
    support: 'Support',
  },
  ja: {
    title: `熊鈴アプリ ${APP_NAME}｜歩くと鳴る、振ると鳴る`,
    desc: 'スマホを振ったり、持って歩いたりすると鳴る、iPhone・Android 対応の熊鈴アプリです。山で人がいることを音で知らせます。無料で2分ずつ試せて、広告もサブスクもありません。',
    h1: ['歩くと鳴る', '熊鈴アプリ'],
    signWidth: 4.95,
    lede: `${APP_NAME} は、山で人がいることを知らせるために作った、スマホを持って歩くと鳴る iPhone・Android 対応の熊鈴アプリです。`,
    langLabel: '言語',
    bellLabel: '鈴を鳴らす',
    shake: '振ってみる',
    shakeOn: 'オフにする',
    noSensor: 'モーションセンサーの値を受け取れません。クマをタップして聞いてみてください。',
    unsupported: 'このブラウザでは音を出せません。',
    retry: '音を準備できませんでした。もう一度押してみてください。',
    tryLink: '振り子が壁に当たる様子を見る',
    shakeReady: 'オンになりました。スマホを振ってみてください。',
    shakeDenied: 'モーションへのアクセスが許可されていないため、振っても鳴りません。クマをタップしてみてください。',
    ogAlt: `${APP_NAME} のクマの顔と、左右に広がる音の波`,
    paid: '買い切り版',
    altOff: `オフの状態の ${APP_NAME} の無料体験画面。「スマホを振ってみてください」という案内と「オンにする」ボタンがあります`,
    altOn: `オンの状態の ${APP_NAME} の買い切り版の画面。クマのまわりに音の波が広がり「振ると鳴ります」と表示されています`,
    features: [
      ['動きに合わせて鳴ります'],
      ['鳴りやすさは3段階'],
      ['画面を消しても鳴ります', true],
      ['ロック画面や通知からオン・オフ', true],
      ['位置情報もアカウントも不要'],
    ],
    paidNote: '無料ではアプリの画面を表示している間、1回2分まで鳴り、買い切り版なら画面を消しても鳴って、ロック画面や通知からオン・オフできます。',
    notice: 'クマを追い払うものではなく、人がいることを知らせる補助手段です。',
    readsTitle: 'あわせて読みたい',
    faq: 'よくある質問',
    privacy: 'プライバシーポリシー',
    terms: '利用規約',
    support: 'サポート',
  },
};

// ── 체험 페이지 문구 ───────────────────────────────────────────

// appName 은 구조화 데이터에만 쓴다.
// levels 는 앱 문구(src/i18n/Translations.ts 의 sensitivity.labels)와 같게 둔다. 순서는 LEVELS(high, mid, low)와 같다.
const TRY = {
  ko: {
    title: `브라우저에서 울려 보는 곰방울 | ${APP_NAME}`,
    appName: `${APP_NAME}: 브라우저에서 울려 보는 곰방울`,
    desc: '설치 없이 울려 보는 곰방울이에요. 방울을 누르거나 끌거나 폰을 흔들면 속의 추가 벽에 부딪히고, 그 순간을 계산해 소리를 만들어요.',
    h1: ['흔들면 울려요'],
    signWidth: 6.15,
    lede: '<span class="touch-only">아래 버튼을 켜고 폰을 흔들거나, </span>방울을 누르거나 잡고 흔들어 보세요.',
    shakeDenied: '동작 접근을 허용하지 않아서 흔들기는 못 써요. 방울을 누르거나 끌면 울려요.',
    noSensor: '움직임 센서가 응답하지 않아요. 대신 방울을 누르거나 끌어 보세요.',
    levelTitle: '울림 정도',
    levels: ['짤랑짤랑', '딸랑', '조용히'],
    how: '녹음이 아니라 방울 속 추가 벽에 부딪히는 순간을 계산해 소리를 내고, 곰을 쫓는 도구는 아니에요.',
    paidNote: '앱 화면을 켜 두면 무료로 한 번에 2분씩 울리고, 화면이 꺼져도 울리기와 잠금화면이나 알림에서 끄기는 평생 이용권 기능이에요.',
    readLabel: '브라우저에서 방울 울려 보기',
  },
  en: {
    title: `Ring a bear bell in your browser | ${APP_NAME}`,
    appName: `${APP_NAME}: ring a bear bell in your browser`,
    desc: 'A bear bell you can ring without installing anything. Tap it, drag it or shake your phone. The page works out when the clapper hits the wall and makes the sound right then.',
    h1: ['Shake to ring'],
    signWidth: 5.95,
    lede: 'Tap the bell, or grab it and shake it<span class="touch-only">, or turn on the button below and shake your phone</span>.',
    shakeDenied: 'Shaking needs motion access, which wasn’t allowed. Tapping or dragging the bell still works.',
    noSensor: 'No motion data is coming in. Tap or drag the bell instead.',
    levelTitle: 'Ringing level',
    levels: ['Jingle', 'Ding', 'Quiet'],
    how: 'Each ring is worked out as the clapper hits the wall, not played from a recording, and it doesn’t repel bears.',
    paidNote: 'The free app rings for 2 minutes at a time while it’s on screen, and the lifetime unlock adds ringing with the screen off and Lock Screen or notification controls.',
    readLabel: 'Ring the bell in your browser',
  },
  ja: {
    title: `ブラウザで鳴らせる熊鈴｜${APP_NAME}`,
    appName: `${APP_NAME}：ブラウザで鳴らせる熊鈴`,
    desc: 'インストールなしで鳴らせる熊鈴です。鈴をタップしても、つかんで動かしても、スマホを振っても鳴ります。振り子が壁に当たる瞬間を計算して、その場で音を作ります。',
    h1: ['振ると鳴ります'],
    signWidth: 6.8,
    lede: '<span class="touch-only">下のボタンをオンにしてスマホを振るか、</span>鈴をタップしたり動かしたりしてみてください。',
    shakeDenied: 'モーションへのアクセスが許可されていないため、振っても鳴りません。鈴をタップするか、つかんで動かしてみてください。',
    noSensor: 'モーションセンサーの値を受け取れません。鈴をタップするか、つかんで動かしてみてください。',
    levelTitle: '鳴りやすさ',
    levels: ['チリンチリン', 'チリン', '静か'],
    how: '録音ではなく、振り子が壁に当たる瞬間を計算して音を出す鈴で、クマを追い払う道具ではありません。',
    paidNote: 'アプリの画面を表示している間は無料で1回2分まで鳴り、買い切り版なら画面を消しても鳴って、ロック画面や通知からオフにできます。',
    readLabel: 'ブラウザで鈴を鳴らしてみる',
  },
};

// ── 글 ─────────────────────────────────────────────────────────

const ARTICLE_UI = {
  ko: {
    published: (date) => `${date} 작성`,
    modified: (date) => `${date} 수정`,
    sources: '출처',
    ctaTitle: '소리부터 들어 보세요',
    ctaText: '무료로 받아 앱 화면을 켠 상태에서 한 번에 2분씩 울려 볼 수 있어요. 화면을 끄고 쓰려면 평생 이용권이 필요해요.',
    about: `곰방울 앱 ${APP_NAME} 소개`,
    aboutText: '울리는 방식과 무료 체험, 평생 이용권을 설명해요.',
  },
  en: {
    published: (date) => `Published ${date}`,
    modified: (date) => `Updated ${date}`,
    sources: 'Sources',
    ctaTitle: 'Hear it for yourself',
    ctaText: 'Download it free and ring it for 2 minutes at a time with the app on screen. Using it with the screen off requires the lifetime unlock.',
    about: `About the bear bell app ${APP_NAME}`,
    aboutText: 'How it rings, what is free and what the lifetime unlock adds.',
  },
  ja: {
    published: (date) => `${date}作成`,
    modified: (date) => `${date}更新`,
    sources: '出典',
    ctaTitle: 'まずは音を聞いてみてください',
    ctaText: '無料でダウンロードでき、アプリの画面を表示した状態で1回2分まで試せます。画面を消して使うには買い切り版が必要です。',
    about: `熊鈴アプリ ${APP_NAME} の紹介`,
    aboutText: '鳴る仕組みと、無料体験・買い切り版の内容を説明しています。',
  },
};

// pair 가 같은 글은 언어만 다른 짝이다. 세 언어가 모두 있어야 하고, 짝이 없는 글에는 두지 않는다.
const ARTICLES = [
  {
    lang: 'ko',
    slug: 'bear-bell-effect',
    pair: 'effect',
    published: '2026-12-22',
    modified: '2026-12-23',
    headline: '곰방울 효과, 정말 있을까',
    desc: '곰방울이 정말 도움이 되는지 일본 환경성, 미국 국립공원관리청, 관찰 연구, 지리산의 곰 주의 종을 근거로 살펴봤어요. 앱 방울의 한계도 함께 적었어요.',
    sources: ['env', 'nps', 'glacier', 'yellowstone', 'jope', 'jirisan'],
    body: `
      <p class="lead">도움이 될 수는 있지만, 방울 하나만 믿고 걷기에는 근거가 부족해요. 곰방울은 곰을 쫓는 도구가 아니라, 사람이 있다는 걸 미리 알려 갑자기 마주치는 일을 줄이려고 써요. 관찰 연구에서는 방울을 단 쪽이 나았지만 방울 덕분이라고 단정할 수는 없고, 미국 국립공원관리청은 효과적인 경고 수단이 아니라고 봐요.</p>

      <h2>기관마다 의견이 달라요</h2>
      <p>일본 환경성의 ${cite('env', '주부 지역 사무소')}는 국립공원에서 야외 활동을 할 때 방울이나 라디오처럼 소리 나는 물건을 가지고 다니라고 권해요. 곰에게 사람이 다가간다는 걸 알리기 위해서예요.</p>
      <p>미국 국립공원관리청(NPS)은 반대예요. 곰이 방울 소리를 들었을 때는 이미 거리가 너무 가깝다고 보고, ${cite('nps', '소리쳐 부르기, 손뼉 치기, 대화하기')}가 더 낫다고 안내해요. ${cite('glacier', '글레이셔 국립공원')}도 방울로는 충분하지 않다고 해요.</p>
      <p>${cite('yellowstone', '옐로스톤 국립공원의 조사 글')}은 그 중간쯤이에요. 다가오는 사람을 알리는 데 조금 도움이 될 수는 있지만, 바람이 세거나 비가 많이 올 때, 급류 옆이나 울창한 숲에서는 갑작스러운 만남을 막는 데 효과적이지 않다고 봐요.</p>

      <h2>관찰 연구에서는 방울을 단 쪽이 나았어요</h2>
      <p>1980~1981년 미국의 한 국립공원에서 등산객이 회색곰을 만난 사례를 모은 ${cite('jope', '연구(Jope 1985)')}가 있어요. 150m 안에서 발견된 곰의 반응을 방울이 있을 때와 없을 때로 나눠 비교했어요.</p>
      <table>
        <caption>Jope 1985 관찰 결과</caption>
        <thead><tr><th scope="col">곰의 반응</th><th scope="col">방울 있음</th><th scope="col">방울 없음</th></tr></thead>
        <tbody>
          <tr><th scope="row">가만히 있던 곰 중 자리를 피한 비율</th><td>67%</td><td>26%</td></tr>
          <tr><th scope="row">사람에게 돌진</th><td>0%</td><td>14%</td></tr>
        </tbody>
      </table>
      <p>두 행은 기준이 달라요. 자리를 피한 비율은 처음에 가만히 있던 곰만 놓고 계산했고, 돌진한 비율에는 그런 조건이 없어요.</p>
      <p>숫자만 보면 차이가 크지만 방울 덕분이라고 단정할 수는 없어요. 조건을 맞춘 실험이 아니라 관찰 연구라서, 방울을 단 사람들이 걸은 길이나 인원, 행동이 달랐을 수 있어요. 회색곰을 관찰한 결과라 지리산의 반달가슴곰도 똑같이 반응한다고 말하기도 어려워요.</p>

      <h2>지리산에는 '곰 주의 종'이 있어요</h2>
      <p>국립공원공단은 지리산 종주 능선에 등산객이 직접 울리는 종을 설치했어요. ${cite('jirisan', '2026년 5월 보도')}에 따르면 전년도에 10곳에 두었고, 7월까지 12곳을 더 늘릴 계획이었어요. 이른 아침이나 저녁, 앞이 잘 보이지 않을 때, 주위에 사람이 없을 때 울리면 돼요.</p>
      <p>이 종의 목적도 사람의 위치를 알리는 거예요. 소리로 곰을 쫓아내는 용도가 아니에요.</p>

      <h2>방울을 달았다면 이렇게 걸으세요</h2>
      <ul>
        <li>방울이 울려도 일행과 이야기하고, 가끔 손뼉을 치거나 소리를 내세요.</li>
        <li>계곡 옆, 바람이 센 날, 앞이 안 보이는 모퉁이에서는 소리를 더 크게 내세요.</li>
        <li>혼자보다 여럿이 걷고, 정해진 탐방로로만 다니세요.</li>
        <li>곰을 만나면 먹이를 주거나 사진을 찍지 마세요. 뛰지 말고, 등을 보이지 않은 채 천천히 뒤로 물러나세요.</li>
      </ul>

      <h2>앱 방울은 어떨까요</h2>
      <p>앱 방울의 효과를 검증한 연구는 찾지 못했어요. 위에서 소개한 연구도 앱을 다룬 것이 아니에요.</p>
      <p>${APP_NAME} 앱은 폰의 움직임으로 추가 방울 벽에 부딪히는 순간을 계산해 소리를 내요. 사람이 있다는 걸 알리는 보조 수단일 뿐이고 안전을 보장하지 않아요. 실물 방울이나 곰 스프레이를 대신할 수도 없어요.</p>`,
  },
  {
    lang: 'ko',
    slug: 'bear-bell-app',
    pair: 'compare',
    published: '2026-12-23',
    modified: '2026-12-23',
    headline: '곰방울 앱과 진짜 곰방울, 무엇이 다를까',
    h1: '곰방울 앱과 진짜&nbsp;곰방울, 무엇이 다를까',
    desc: '곰방울 앱(베어벨 앱)은 진짜 곰방울과 무엇이 다를까요? 배터리, 통신, 끄고 켜는 방법, 대피소 예절을 비교하고 앱이 불리한 점도 적었어요.',
    sources: ['env', 'yellowstone', 'jirisan'],
    body: `
      <p class="lead">하나만 고른다면 배터리가 필요 없는 진짜 곰방울을 챙기세요. 베어벨 앱이라고도 하는 곰방울 앱은 진짜 방울에 소리를 하나 더하는 정도로 쓰세요. 둘 다 사람이 있다는 걸 알리는 용도이지 곰을 쫓는 도구가 아니에요.</p>

      <h2>곰방울 앱과 진짜 곰방울 비교</h2>
      <table class="compare">
        <thead><tr><th scope="col">항목</th><th scope="col">진짜 곰방울</th><th scope="col">곰방울 앱(${APP_NAME})</th></tr></thead>
        <tbody>
          <tr><th scope="row">울리는 방식</th><td>방울 속 추가 벽을 때림</td><td>폰의 움직임을 계산해 소리를 냄</td></tr>
          <tr><th scope="row">배터리</th><td>필요 없음</td><td>폰 배터리를 씀</td></tr>
          <tr><th scope="row">통신이 안 되는 곳</th><td>울림</td><td>울림. 내려받거나 구매할 때는 통신이 필요함</td></tr>
          <tr><th scope="row">끄고 켜기</th><td>소리를 막는 장치가 있으면 손으로 바로</td><td>앱 화면에서. 평생 이용권이 있으면 잠금화면이나 알림에서도</td></tr>
          <tr><th scope="row">화면이 꺼졌을 때</th><td>상관없음</td><td>평생 이용권이 있어야 울림</td></tr>
        </tbody>
      </table>

      <h2>앱은 폰 배터리를 써요</h2>
      <p>앱이 가장 불리한 부분이에요. 폰이 꺼지면 방울도 멈춰요. 산에서는 지도를 보거나 구조를 요청할 때도 폰이 필요하니, 방울 때문에 배터리를 다 쓰면 안 돼요.</p>
      <p>배터리가 얼마나 닳는지는 아직 재 보지 않았어요. 폰 기종과 쓰는 방법에 따라서도 달라요. 동네를 걸으며 먼저 켜 보고 얼마나 줄어드는지 확인하세요. 지리산 종주처럼 오래 걷는 날에는 보조 배터리도 챙기는 편이 좋아요.</p>

      <h2>통신이 끊겨도 울려요</h2>
      <p>${APP_NAME} 앱은 소리를 폰 안에서 바로 만들어요. 신호가 안 잡히는 골짜기에서도 울리고, 위치 정보도 쓰지 않아요. 앱을 내려받거나 평생 이용권을 살 때는 통신이 필요하니 집에서 미리 끝내고, 비행기 모드로 바꿔 소리가 나는지 들어 본 다음 출발하세요.</p>

      <h2>끄고 켜기</h2>
      <p>진짜 방울 중에는 자석이나 덮개로 소리를 막는 제품이 있어요. 그런 장치가 없으면 천으로 감싸거나 배낭 안에 넣어야 해요.</p>
      <p>앱은 화면의 버튼으로 끄고 켜요. 무료로 쓸 때는 앱 화면을 켜 둔 동안에만, 한 번에 2분까지 울려요. 화면이 꺼져도 울리게 하려면 평생 이용권이 필요해요.</p>

      <h2>대피소에서는 꺼 주세요</h2>
      <p>쉬는 사람에게는 방울 소리가 시끄러워요. 대피소에 도착하면 진짜 방울은 소리를 막거나 배낭에 넣고, 앱도 끄세요. 산으로 가는 버스나 기차 안에서도 마찬가지예요.</p>
      <p>${APP_NAME}의 울림 정도는 짤랑짤랑, 딸랑, 조용히로 나뉘어요. '조용히'는 덜 울리게 하는 설정이라 소리가 아예 안 나는 건 아니에요. 소리를 내면 안 되는 곳에서는 앱을 꺼야 해요. 다음 날 아침 대피소에서 멀어지면 다시 켜는 것도 잊지 마세요.</p>

      <h2>소리 크기는 직접 들어 보세요</h2>
      <p>앱 소리가 어디까지 들리는지도 재 보지 않았어요. 폰 기종, 음량, 폰을 넣은 주머니의 천에 따라 다르게 들려요. 산에서 넣고 다닐 자리에 폰을 넣고 걸으면서, 조금 떨어진 일행에게 들리는지 물어보세요.</p>
      <p>진짜 방울 소리도 묻힐 때가 있어요. ${cite('yellowstone', '옐로스톤 국립공원의 조사 글')}은 바람이 세거나 비가 많이 올 때, 급류 옆이나 울창한 숲에서는 방울이 갑작스러운 만남을 막는 데 효과적이지 않다고 봐요.</p>

      <h2>지리산에 간다면</h2>
      <ul>
        <li>방울이 울려도 일행과 이야기하고 가끔 손뼉을 치세요. ${cite('env', '일본 환경성의 주부 지역 사무소')}는 소리 나는 물건을 가지고 다니면서 주위를 살피고, 혼자 다니는 건 피하라고 권해요.</li>
        <li>종주 능선에는 국립공원공단이 설치한 ${cite('jirisan', '곰 주의 종')}이 있어요. 이른 아침이나 저녁, 앞이 잘 보이지 않을 때, 주위에 사람이 없을 때 울리세요.</li>
      </ul>
      <p>앱 방울의 효과를 검증한 연구는 찾지 못했어요. ${APP_NAME}은 안전을 보장하지 않고, 진짜 곰방울이나 곰 스프레이를 대신할 수도 없어요.</p>`,
  },
  {
    lang: 'ko',
    slug: 'bear-bell-manners',
    pair: 'etiquette',
    published: '2026-12-23',
    modified: '2026-12-23',
    headline: '곰방울, 언제 끄고 언제 울릴까',
    h1: '곰방울, 언제&nbsp;끄고 언제&nbsp;울릴까',
    desc: '곰방울이 시끄럽다는 말을 듣지 않으려면 어디서 꺼야 할까요? 진짜 방울의 소리를 막는 법, 앱을 끄는 법, 다시 울려야 하는 곳을 적었어요.',
    sources: ['env', 'yellowstone', 'jirisan'],
    body: `
      <p class="lead">대피소, 야영장, 버스에서는 곰방울을 꺼 주세요. 사람이 많은 탐방로 입구나 정상에서도 끄는 게 예의예요. 한적한 길로 들어서기 전에 다시 울리면 돼요. 곰방울은 사람이 있다는 걸 알리는 용도이지 곰을 쫓는 도구가 아니에요.</p>

      <h2>곰방울을 꺼야 하는 곳</h2>
      <ul>
        <li>대피소와 야영장. 일찍 자는 사람도 있고 낮에 쉬는 사람도 있어요. 도착하면 바로 끄고, 아침에도 숙소나 텐트에서 멀어질 때까지는 울리지 마세요.</li>
        <li>버스와 기차. 가만히 앉아 있어도 차가 흔들리거나 배낭을 옮길 때 울려요. 타기 전에 꺼 두세요.</li>
        <li>붐비는 탐방로 입구와 정상. 쉬는 사람이 많아서 방울 소리가 거슬리기 쉬워요. 이른 아침이라 사람이 드물고 근처에 쉬는 사람도 없다면 입구에서부터 울려도 괜찮아요.</li>
      </ul>
      <p>대피소나 국립공원에서 따로 안내하는 내용이 있으면 그 안내를 따르세요.</p>

      <h2>진짜 곰방울 소리를 막는 법</h2>
      <p>대피소에서 묵는 산행이 잦다면 소리를 막는 장치가 있는 방울이 편해요. 자석으로 추를 붙잡아 두거나 덮개를 씌우는 방식이라 배낭에 단 채로 끌 수 있어요.</p>
      <p>그런 장치가 없으면 추가 움직이지 않게 손수건으로 감싸세요. 그래도 소리가 나면 배낭에서 떼어 옷 사이에 넣어 두면 돼요. 배낭 바깥에 매달아 두면 걸을 때마다 울려요.</p>

      <h2>앱 방울을 끄는 법</h2>
      <p>곰방울 앱 ${APP_NAME}은 앱 화면의 버튼으로 꺼요. 이 버튼은 무료로도 쓸 수 있어요. 다만 앱 화면을 켜 둔 동안에만, 한 번에 2분까지 울려요.</p>
      <p>평생 이용권이 있으면 화면이 꺼져도 울려요. 이때는 앱을 열지 않고 iPhone은 잠금화면에서, Android는 알림에서 끄고 켤 수 있어요.</p>
      <p>울림 정도를 '조용히'로 바꿔도 소리가 완전히 사라지지는 않아요. 짤랑짤랑이나 딸랑보다 덜 울릴 뿐이에요. 대피소나 버스에서는 앱을 끄세요.</p>

      <h2>껐으면 다시 켜야 해요</h2>
      <p>꺼 둔 방울은 잊기 쉬워요. 대피소나 야영장에서 멀어지면 잠깐 멈춰서 방울이 울리는지 확인하세요. 앱은 켠 다음 폰을 가볍게 흔들어 소리가 나는지 들어 보면 돼요.</p>

      <h2>곰방울을 울려야 하는 곳</h2>
      <p>주위에 사람이 없는 산길에서는 마음 편히 울리세요. ${cite('env', '일본 환경성의 주부 지역 사무소')}는 국립공원에서 야외 활동을 할 때 방울이나 라디오처럼 소리 나는 물건을 가지고 다니라고 권해요. 사람이 다가간다는 걸 곰에게 알려서 갑자기 마주치지 않으려는 거예요.</p>
      <p>앞이 안 보이는 모퉁이나 수풀 사이를 지날 때는 목소리도 함께 내세요. 계곡 옆에서는 방울 소리가 물소리에 묻히기 쉬워요. ${cite('yellowstone', '옐로스톤 국립공원의 조사 글')}은 급류 옆이나 울창한 숲, 바람이 세거나 비가 많이 올 때는 방울이 갑작스러운 만남을 막는 데 효과적이지 않다고 봐요. 이런 곳에서는 손뼉을 치거나 일행과 조금 크게 이야기하며 지나가세요.</p>
      <p>지리산 종주 능선에는 국립공원공단이 설치한 ${cite('jirisan', '곰 주의 종')}도 있어요. 이른 아침이나 저녁, 앞이 잘 보이지 않을 때, 주위에 사람이 없을 때 울리는 종이에요.</p>
      <p>다른 등산객과 스쳐 지나갈 때는 방울을 잠깐 손으로 쥐어도 좋아요. 앞이 안 보이는 길이라면 쥐지 말고 그대로 울리세요.</p>

      <h2>방울만 믿지는 마세요</h2>
      <p>방울을 울려도 곰을 만날 수 있어요. 혼자 다니지 말고 정해진 탐방로로만 걸으세요. 진짜 방울과 앱이 어떻게 다른지는 <a href="../bear-bell-app/">곰방울 앱과 진짜 곰방울을 비교한 글</a>에 적었어요.</p>
      <p>앱 방울의 효과를 검증한 연구는 찾지 못했어요. 소리가 어디까지 들리는지, 배터리가 얼마나 닳는지도 재 보지 않았어요. ${APP_NAME}은 안전을 보장하지 않고, 진짜 곰방울이나 곰 스프레이를 대신할 수 없어요.</p>`,
  },
  {
    lang: 'ko',
    slug: 'jirisan-bear-bell',
    published: '2026-12-23',
    modified: '2026-12-23',
    headline: '지리산 갈 때 곰방울, 챙겨야 할까',
    desc: '지리산에 간다면 곰방울을 챙기는 편이 좋아요. 방울이 하는 일과 못 하는 일, 종주 능선에 있는 곰 주의 종, 곰방울 앱을 보조로 쓰는 법을 적었어요.',
    sources: ['env', 'yellowstone', 'jirisan'],
    body: `
      <p class="lead">네, 챙기세요. 배터리가 필요 없는 진짜 곰방울을 먼저 준비하고, 앱은 보조로 쓰면 돼요. 다만 곰방울은 사람이 있다는 걸 알리는 용도이지 곰을 쫓는 도구가 아니에요. 방울을 달았어도 일행과 이야기하며 걷고, 정해진 탐방로를 벗어나지 마세요.</p>

      <h2>지리산에서 방울이 하는 일</h2>
      <p>지리산에는 반달가슴곰이 살아요. 반달가슴곰은 사람을 경계해서 ${cite('jirisan', '보통 먼저 자리를 피해요')}. 그래도 서로 모르고 걷다가 가까이서 마주치면 사람도 곰도 놀라요. 방울은 그 전에 사람이 다가간다는 걸 소리로 알리려고 달아요.</p>
      <p>${cite('env', '일본 환경성의 주부 지역 사무소')}도 같은 이유로 국립공원에서 야외 활동을 할 때 방울이나 라디오처럼 소리 나는 물건을 가지고 다니라고 권해요. 반대로 방울로는 부족하다고 보는 기관도 있어요. 기관마다 다른 의견과 관찰 연구 결과는 <a href="../bear-bell-effect/">곰방울 효과를 살펴본 글</a>에 정리했어요.</p>

      <h2>종주 능선에는 곰 주의 종이 있어요</h2>
      <p>국립공원공단은 지리산 종주 능선에 등산객이 직접 울리는 종을 설치했어요. ${cite('jirisan', '2026년 5월 보도')}에 따르면 전년도에 10곳에 두었고, 7월까지 12곳을 더 늘릴 계획이었어요. 지금 몇 곳에 있는지는 확인하지 못했어요.</p>
      <p>종을 만나면 이른 아침이나 저녁, 앞이 잘 보이지 않을 때, 주위에 사람이 없을 때 울리세요. 이 종도 사람의 위치를 알리려고 둔 거예요. 종과 종 사이를 걸을 때는 울릴 것이 없으니 내 방울이 따로 있으면 좋아요.</p>

      <h2>방울 소리가 묻히는 구간</h2>
      <p>계곡을 따라 걸을 때는 방울 소리가 물소리에 묻히기 쉬워요. ${cite('yellowstone', '옐로스톤 국립공원의 조사 글')}은 급류 옆이나 울창한 숲, 바람이 세거나 비가 많이 올 때는 방울이 갑작스러운 만남을 막는 데 효과적이지 않다고 봐요. 이런 구간에서는 손뼉을 치거나 일행과 조금 크게 이야기하세요. 앞이 안 보이는 모퉁이를 돌기 전에도 소리를 한 번 내는 게 좋아요.</p>

      <h2>대피소에서는 꺼 주세요</h2>
      <p>종주하면서 대피소에 묵는다면 방울을 끌 방법도 미리 생각해 두세요. 소리를 막는 장치가 없는 방울은 손수건으로 감싸 배낭 안에 넣으면 돼요. 어디서 끄고 언제 다시 울리는지는 <a href="../bear-bell-manners/">곰방울을 끄는 곳과 울리는 곳</a>에 적었어요.</p>

      <h2>앱은 보조로 쓰세요</h2>
      <p>곰방울 앱 ${APP_NAME}은 폰의 움직임에 맞춰 방울 소리를 내요. 통신이 안 되는 곳에서도 울리지만 폰 배터리를 써요. 산에서는 지도를 보거나 구조를 요청할 때도 폰이 필요하니, 배터리가 줄면 앱부터 끄세요.</p>
      <p>무료로는 앱 화면을 켜 둔 동안에만, 한 번에 2분까지 울려요. 폰을 주머니에 넣고 화면이 꺼진 채로 울리려면 평생 이용권이 필요해요. 평생 이용권이 있으면 iPhone은 잠금화면에서, Android는 알림에서 끄고 켤 수도 있어요. 앱을 내려받고 구매하는 건 통신이 되는 집에서 미리 하세요.</p>
      <p>진짜 방울과 앱의 차이는 <a href="../bear-bell-app/">둘을 비교한 글</a>에서 볼 수 있어요.</p>

      <h2>곰을 만났다면</h2>
      <p>방울을 울려도 곰을 만날 수 있어요. 혼자 다니지 말고 여럿이 걸으세요. 곰을 만나면 먹이를 주거나 사진을 찍지 마세요. 뛰지 말고, 등을 보이지 않은 채 천천히 뒤로 물러나세요. 출발하기 전에 국립공원의 안내도 확인하세요.</p>
      <p>앱 방울의 효과를 검증한 연구는 찾지 못했어요. 소리가 어디까지 들리는지, 배터리가 얼마나 닳는지도 재 보지 않았어요. ${APP_NAME}은 안전을 보장하지 않고, 진짜 곰방울이나 곰 스프레이를 대신할 수 없어요.</p>`,
  },
  {
    lang: 'ja',
    slug: 'kumasuzu-app',
    pair: 'compare',
    published: '2026-12-22',
    modified: '2026-12-22',
    headline: '熊鈴アプリと本物の熊鈴の違い',
    desc: '熊鈴アプリと本物の熊鈴は何が違うのか。電池、圏外での動作、オン・オフのしやすさ、山小屋でのマナーに分けて、アプリの弱点も含めて整理しました。',
    sources: ['env', 'yellowstone'],
    body: `
      <p class="lead">熊鈴を持つなら、電池のいらない本物が基本です。ただし、鈴だけに頼らないでください。熊鈴アプリは、本物の鈴に加えて使う補助と考えてください。どちらも人がいることを知らせるもので、クマを追い払う道具ではありません。</p>

      <h2>違いのまとめ</h2>
      <table class="compare">
        <thead><tr><th scope="col">項目</th><th scope="col">本物の熊鈴</th><th scope="col">熊鈴アプリ（${APP_NAME}）</th></tr></thead>
        <tbody>
          <tr><th scope="row">鳴る仕組み</th><td>振り子が鈴の内側に当たる</td><td>スマホの動きから当たる瞬間を計算して音を出す</td></tr>
          <tr><th scope="row">電池</th><td>いらない</td><td>スマホの電池を使う</td></tr>
          <tr><th scope="row">圏外</th><td>鳴る</td><td>鳴る。ダウンロードと購入には通信が必要</td></tr>
          <tr><th scope="row">オン・オフ</th><td>消音機能付きなら手元で切り替え</td><td>アプリの画面で操作。買い切り版はロック画面や通知からも可能</td></tr>
          <tr><th scope="row">画面オフ</th><td>関係なし</td><td>買い切り版のみ対応</td></tr>
        </tbody>
      </table>

      <h2>電池：いちばん大きな違いです</h2>
      <p>本物の鈴は電池がなくても鳴ります。アプリはスマホの電池を使い、電池が切れれば音も止まります。スマホは地図や緊急時の連絡にも使うので、鈴のために使い切ってしまっては困ります。</p>
      <p>電池の減り方は測定していないため、ここに数字は書けません。機種や使い方でも変わります。近所の散歩などで一度試し、どのくらい減るか確かめてください。長い山行ではモバイルバッテリーもあると安心です。</p>

      <h2>通信が届かない場所：鳴らすのに通信は使いません</h2>
      <p>${APP_NAME} はスマホの中で音を計算しているので、鈴を鳴らすこと自体に通信は必要ありません。位置情報も使いません。</p>
      <p>ただし、アプリのダウンロードと買い切り版の購入には通信が必要です。家で済ませ、機内モードにして鳴るかどうか確かめてから出発してください。</p>

      <h2>オン・オフのしやすさ</h2>
      <p>本物の鈴には、磁石やカバーで音を止められるものがあります。消音機能がない鈴は、布で包んだりザックの中にしまったりする必要があります。</p>
      <p>アプリはボタンで止められます。買い切り版なら、iPhone はロック画面、Android は通知からオン・オフできるので、アプリを開く手間がありません。無料体験はアプリの画面を表示している間だけ、1回2分まで鳴ります。</p>

      <h2>山小屋や人の多い場所でのマナー</h2>
      <p>鈴の音は、休んでいる人には気になることがあります。山小屋やテント場に着いたら、本物の鈴は消音にするか外し、アプリはオフにしましょう。電車やバスの中でも同じです。</p>
      <p>${APP_NAME} の「静か」は鳴りにくくする設定で、消音ではありません。静かにしたい場所では必ずオフにしてください。出発するときに、オンに戻すのも忘れないようにしましょう。</p>

      <h2>音の大きさは自分の耳で確かめてください</h2>
      <p>音がどこまで届くかも測定していません。スマホの機種や音量設定、ポケットの布などで聞こえ方は変わります。実際に使う場所に入れて歩き、少し離れた人に聞こえるか確かめてください。</p>
      <p>本物の鈴も、どこでも聞こえるわけではありません。${cite('yellowstone', 'イエローストーン国立公園の調査記事')}では、強風や大雨のとき、急流のそばや深い森では、鈴は不意の遭遇を防ぐのに効果的ではないとされています。</p>

      <h2>どう使い分けるか</h2>
      <ul>
        <li>クマの生息地を歩くなら、まず本物の熊鈴を用意します。</li>
        <li>アプリは本物の鈴の代わりではなく、もう一つの音として足します。</li>
        <li>どちらを使うときも、声を出す、一人で歩かない、出没情報を確認するといった基本を続けます。${cite('env', '環境省の中部地方環境事務所')}も、音の鳴るものを携帯することとあわせて、周囲に気を配り、単独行動を避けるよう呼びかけています。</li>
      </ul>
      <p>アプリの鈴の効果を検証した研究は見つかりませんでした。アプリは安全を保証するものではなく、本物の熊鈴やクマ撃退スプレーの代わりにはなりません。</p>`,
  },
  {
    lang: 'ja',
    slug: 'kumasuzu-effect',
    pair: 'effect',
    published: '2026-12-22',
    modified: '2026-12-23',
    headline: '熊鈴に効果はある？分かっていることと限界',
    h1: '<span style="display:inline-block">熊鈴に効果はある？</span><span style="display:inline-block">分かっていることと限界</span>',
    desc: '熊鈴に効果はあるのか。携帯を勧める環境省の事務所、効果に否定的な米国の国立公園局、グリズリーの観察研究をもとに、熊鈴でできることと限界をまとめました。',
    sources: ['env', 'nps', 'glacier', 'yellowstone', 'jope', 'jirisan'],
    body: `
      <p class="lead">熊鈴は役に立つ可能性がありますが、鈴だけに頼れるほどの根拠は十分ではありません。これは人がいることを早めに知らせて、クマと突然出会うことを減らすための道具で、クマを追い払うものではありません。観察研究では差が見られましたが、鈴によるものとは断定できず、米国の国立公園局は効果的な警告にならないとしています。ほかの対策と組み合わせてください。</p>

      <h2>日本では携帯が勧められています</h2>
      <p>${cite('env', '環境省の中部地方環境事務所')}は、国立公園で活動する人に、鈴やラジオなど音の鳴るものを持つよう呼びかけています。出会いがしらを避けるため、人の接近をクマに知らせるのが目的です。周囲に気を配ることや、単独行動を避けることも一緒に挙げています。</p>

      <h2>米国の国立公園局は否定的です</h2>
      <p>米国の国立公園局（NPS）は、鈴の音がクマに届くころには距離が近すぎるとして、${cite('nps', '大きな声、手拍子、会話')}のほうが有効だと案内しています。${cite('glacier', 'グレイシャー国立公園')}も、鈴では不十分だという立場です。</p>
      <p>${cite('yellowstone', 'イエローストーン国立公園の調査記事')}は、接近を知らせるのに多少は役立つ可能性を認めています。そのうえで、次のような場所や天候では、不意の遭遇を防ぐ効果は期待しにくいとしています。</p>
      <ul>
        <li>風が強いとき</li>
        <li>雨が激しいとき</li>
        <li>急流のそば</li>
        <li>木が密に茂った森</li>
      </ul>

      <h2>観察研究では差が見られました</h2>
      <p>1980〜1981年に米国の国立公園で、登山者とグリズリーの遭遇を調べた${cite('jope', '研究（Jope 1985）')}があります。150m以内で見つかったクマの反応を、鈴の有無で比べています。</p>
      <table>
        <caption>Jope 1985 の観察結果</caption>
        <thead><tr><th scope="col">クマの反応</th><th scope="col">鈴あり</th><th scope="col">鈴なし</th></tr></thead>
        <tbody>
          <tr><th scope="row">止まっていたクマのうち、離れた割合</th><td>67%</td><td>26%</td></tr>
          <tr><th scope="row">人に突進した</th><td>0%</td><td>14%</td></tr>
        </tbody>
      </table>
      <p>2つの行は基準が異なります。離れた割合は最初に止まっていたクマだけを対象にしていますが、突進した割合にはその条件がありません。</p>
      <p>ただし、これは観察研究なので、差が鈴によるものだとは断定できません。鈴を付けた人は、歩いた場所や人数、行動も違っていた可能性があります。また、対象はグリズリーです。ツキノワグマなど日本のクマにそのまま当てはまるとは限りません。</p>

      <h2>韓国の智異山にも、位置を知らせる鐘があります</h2>
      <p>韓国の国立公園公団は、智異山（チリサン）の縦走路に登山者が鳴らす鐘を設置しています。${cite('jirisan', '2026年5月の報道')}によると、これも人の位置をクマに知らせるためのもので、音で追い払うためのものではありません。</p>

      <h2>鈴と一緒にしたいこと</h2>
      <ul>
        <li>会話をする、ときどき声を出す、手をたたく。</li>
        <li>沢のそばや風の強い日、見通しの悪い曲がり角では、音を大きめに出す。</li>
        <li>一人で歩かず、自治体やビジターセンターの出没情報を確認する。</li>
        <li>食べ物やごみを残さず持ち帰る。</li>
        <li>クマに出会ったら走らず、落ち着いてゆっくり後ずさりして距離をとる。</li>
      </ul>

      <h2>アプリの鈴の場合</h2>
      <p>アプリの鈴の効果を検証した研究は見つかりませんでした。上の研究もアプリを調べたものではありません。</p>
      <p>${APP_NAME} は、スマホの動きから鈴の振り子が壁に当たる瞬間を計算して音を出すアプリです。人がいることを知らせる補助手段であり、安全を保証するものではありません。本物の熊鈴やクマ撃退スプレーの代わりにもなりません。</p>`,
  },
  {
    lang: 'ja',
    slug: 'kumasuzu-urusai',
    pair: 'etiquette',
    published: '2026-12-23',
    modified: '2026-12-23',
    headline: '熊鈴がうるさいと言われない消音方法とマナー',
    h1: '<span style="display:inline-block">熊鈴がうるさいと</span><span style="display:inline-block">言われない</span><span style="display:inline-block">消音方法とマナー</span>',
    desc: '熊鈴がうるさいと思われないために、山小屋や電車で守りたいマナーと、本物の鈴を消音する方法、アプリの鈴をオフにする方法をまとめました。',
    sources: ['env', 'yellowstone'],
    body: `
      <p class="lead">山小屋、テント場、電車やバスの中では熊鈴を止めましょう。人の多い登山口や山頂でも、止めておくと周りの人の迷惑になりません。人の少ない山道に入る前に、また鳴らします。熊鈴は人がいることを知らせるもので、クマを追い払う道具ではありません。</p>

      <h2>熊鈴を止める場所とマナー</h2>
      <ul>
        <li>山小屋とテント場。早く寝る人や、昼間から休んでいる人がいます。着いたらすぐに止め、朝も小屋やテント場から離れるまでは鳴らさないようにします。</li>
        <li>電車とバス。座っていても、揺れやザックの上げ下ろしで鳴ります。乗る前に止めておきます。</li>
        <li>人の多い登山口や山頂。休憩している人が多く、鈴の音が気になりやすい場所です。人の少ない山道に入る前に、また鳴らします。早朝で人が少なく、近くで休んでいる人がいなければ、登山口から鳴らしてかまいません。</li>
      </ul>
      <p>行き先の山小屋や自治体から案内が出ている場合は、そちらに従ってください。</p>

      <h2>本物の熊鈴を消音する方法</h2>
      <p>よく行く山に山小屋があるなら、消音機能の付いた鈴が便利です。磁石で振り子を止めるものや、カバーをかぶせるものがあります。ザックに付けたまま手元で切り替えられます。</p>
      <p>消音機能がない鈴は、振り子が動かないようにハンカチや手ぬぐいで包みます。包んでも鳴るときは、ザックから外して、着替えなど柔らかいものの間にしまってください。外側にぶら下げたままだと、歩くたびに鳴ってしまいます。</p>

      <h2>アプリの鈴をオフにする方法</h2>
      <p>熊鈴アプリの ${APP_NAME} は、アプリの画面のボタンでオフにできます。このボタンは無料でも使えます。無料で鳴るのはアプリの画面を表示している間だけで、1回2分までです。</p>
      <p>買い切り版なら、画面を消したまま鳴らせます。iPhone はロック画面、Android は通知からもオン・オフできます。</p>
      <p>鳴りやすさは「チリンチリン」「チリン」「静か」の3段階です。「静か」は鳴りにくくする設定で、消音ではありません。山小屋や電車では「静か」にするのではなく、オフにしてください。</p>

      <h2>止めたあと、鳴らし忘れないために</h2>
      <p>消音した鈴は、そのまま忘れやすいものです。小屋やテント場から離れたところで一度立ち止まり、消音を解除して鳴るか確かめてください。アプリならオンにしてスマホを軽く振り、音が出ることを確かめます。</p>

      <h2>熊鈴を鳴らす場所</h2>
      <p>周りに人がいない山道では、遠慮せずに鳴らしましょう。${cite('env', '環境省の中部地方環境事務所')}は、国立公園で活動する人に、鈴やラジオなど音の鳴るものを持つよう呼びかけています。人の接近をクマに知らせて、出会い頭の遭遇を避けるためです。</p>
      <p>見通しの悪い曲がり角ややぶの間の道では、鈴に加えて声も出してください。沢沿いでは鈴の音が水音にかき消されます。${cite('yellowstone', 'イエローストーン国立公園の調査記事')}も、急流のそばや深い森、強風や大雨のときは、鈴は不意の遭遇を防ぐのに効果的ではないとしています。手をたたいたり、大きめの声で話したりしながら通ります。</p>
      <p>ほかの登山者とすれ違う間だけ手で鈴を押さえるのも、簡単な気づかいです。ただし、見通しの悪い場所では押さえず、そのまま鳴らしてください。</p>

      <h2>鈴だけに頼らないでください</h2>
      <p>熊鈴を鳴らしていても、クマに出会うことはあります。一人で歩かず、出かける前に自治体やビジターセンターの出没情報を確認してください。</p>
      <p>アプリの鈴については、効果を検証した研究が見つかりませんでした。音がどこまで届くかも、電池がどのくらい減るかも測定していません。${APP_NAME} は安全を保証するものではなく、本物の熊鈴やクマ撃退スプレーの代わりにはなりません。</p>`,
  },
  {
    lang: 'ja',
    slug: 'kumasuzu-tsukekata',
    published: '2026-12-23',
    modified: '2026-12-23',
    headline: '熊鈴の付け方と付ける位置',
    desc: '熊鈴はどこに付けると鳴りやすいのか。ザックのショルダーハーネス、横や下、腰ベルトの違いと、鳴らないときの直し方、アプリを使うときのスマホの位置をまとめました。',
    sources: ['env', 'yellowstone'],
    body: `
      <p class="lead">熊鈴は、ザックの外側の、歩くと揺れる位置にぶら下げます。手の届く場所なら、山小屋などですぐに止められます。どこに付けても、熊鈴は人がいることを知らせるもので、クマを追い払う道具ではありません。</p>

      <h2>熊鈴は揺れないと鳴りません</h2>
      <p>熊鈴は、中の振り子が内側に当たって鳴ります。鈴が揺れなければ振り子も動きません。カラビナやひもで外側に付け、鈴の下と周りを少し空けておきます。</p>
      <p>ひもが長すぎると、木の枝や岩に引っかかることがあります。付けたら軽く引いて、外れないことも確かめてください。</p>

      <h2>付ける位置ごとの違い</h2>
      <ul>
        <li>ショルダーハーネス。胸の前なので手が届き、止めるのも鳴らすのも簡単です。体に当たって揺れにくいときは、付ける高さを変えてみてください。耳に近いので、音が気になる人もいます。</li>
        <li>ザックの横や下。周りに当たるものが少なければ、よく揺れます。ただし、背負ったままでは手が届きにくく、止めるにはザックを下ろすことになります。</li>
        <li>腰ベルト。手が届きやすい位置です。腕や上着の裾が当たると揺れが止まるので、少し横にずらして調整します。</li>
      </ul>
      <p>どの位置がいちばん効果的かは測定していません。歩き方やザックの形でも変わるので、実際に背負って歩き、鳴り方と止めやすさで選んでください。</p>

      <h2>付けたのに鳴らないとき</h2>
      <p>まず、鈴が体やザックに密着していないか見てください。ザックのポケットや雨ぶたの中に入れた鈴も、揺れる余裕がなく、音もこもります。外側に出して、ぶら下がる形に付け直します。消音機能付きの鈴なら、消音のままになっていないかも確かめましょう。</p>
      <p>ゆっくり歩いているときや立ち止まっているときは、揺れが小さいので鳴りにくくなります。急な登りでゆっくり歩くときや、人のいない場所で立ち止まるときは、手で鈴を鳴らしたり、声を出したりして補ってください。</p>

      <h2>アプリを使うときのスマホの位置</h2>
      <p>熊鈴アプリの ${APP_NAME} は、スマホの動きから振り子が当たる瞬間を計算して音を出します。本物の鈴と同じで、よく揺れる場所に入れるほど鳴りやすくなります。体にぴったり付くポケットで鳴りにくいときは、歩くと揺れるポケットやサコッシュに移してみてください。落とさないよう、口の閉まるところに入れてください。</p>
      <p>鳴りやすさは「チリンチリン」「チリン」「静か」の3段階です。揺れの小さい場所に入れるなら「チリンチリン」、鳴りすぎるなら「チリン」や「静か」に変えて合わせます。</p>
      <p>ポケットに入れて画面を消したまま鳴らすには、買い切り版が必要です。買い切り版では、iPhone はロック画面、Android は通知からもオン・オフできます。無料ではアプリの画面を表示している間だけ、1回2分まで鳴ります。</p>
      <p>布に包まれると音が小さく聞こえることがあります。音がどこまで届くかは測定していないので、入れる場所を決めたら、少し離れた人に聞こえるか確かめてください。</p>

      <h2>止める場所も決めておきます</h2>
      <p>山小屋やテント場、電車やバスの中では鈴を止めます。消音のしかたと、また鳴らすタイミングは<a href="../kumasuzu-urusai/">熊鈴の消音方法とマナー</a>にまとめています。</p>

      <h2>付け方を工夫しても限界はあります</h2>
      <p>${cite('env', '環境省の中部地方環境事務所')}は、鈴やラジオなど音の鳴るものを持つことに加えて、周囲に気を配り、単独行動を避けるよう呼びかけています。${cite('yellowstone', 'イエローストーン国立公園の調査記事')}では、急流のそばや深い森、強風や大雨のときは、鈴は不意の遭遇を防ぐのに効果的ではないとされています。こうした場所では、声や手拍子も使ってください。</p>
      <p>アプリの鈴の効果を検証した研究は見つかりませんでした。${APP_NAME} は安全を保証するものではなく、本物の熊鈴やクマ撃退スプレーの代わりにはなりません。</p>`,
  },
  {
    lang: 'ja',
    slug: 'sansai-kumasuzu',
    published: '2026-12-23',
    modified: '2026-12-23',
    headline: '山菜採り・きのこ狩りで熊鈴を使うときに',
    h1: '<span style="display:inline-block">山菜採り・</span><span style="display:inline-block">きのこ狩りで</span><span style="display:inline-block">熊鈴を使うときに</span>',
    desc: '山菜採りやきのこ狩りでは、しゃがんで手を動かしている間、熊鈴があまり鳴りません。手で鳴らす、声を出す、ラジオを使うなど、鈴が止まっている間の補い方をまとめました。',
    sources: ['env', 'yellowstone'],
    body: `
      <p class="lead">山菜採りやきのこ狩りにも熊鈴は持っていきましょう。ただし、しゃがんで採っている間は鈴が揺れず、あまり鳴りません。ときどき手で鳴らし、声も出してください。熊鈴は人がいることを知らせるもので、クマを追い払う道具ではありません。</p>

      <h2>登山のときと違うところ</h2>
      <p>登山道を歩いていれば、鈴は一歩ごとに揺れて鳴ります。山菜採りやきのこ狩りでは、登山道を外れて斜面ややぶに入り、同じ場所に長くとどまります。体をかがめているので鈴は動かず、周りからは人の姿も見えにくくなります。</p>
      <p>足元や木の根元ばかり見ていると、周囲への注意も薄れます。${cite('env', '環境省の中部地方環境事務所')}は、国立公園で活動する人に、鈴やラジオなど音の鳴るものを持つことに加えて、周囲に気を配り、単独行動を避けるよう呼びかけています。採るのに夢中になりやすい山菜採りでも、意識しておきたいことです。</p>

      <h2>採っている間は、手で鳴らす</h2>
      <p>鈴は手の届くところに付けておき、場所を移るたび、そして採っている途中にもときどき手で揺らします。そのとき顔を上げて、周りを見回してください。</p>
      <p>声も使えます。同行者がいれば、離れすぎないようにして声をかけ合います。やぶに入る前や、見通しの悪い斜面を回り込む前には、手をたたくか大きめの声を出してから進みます。</p>

      <h2>ラジオは動かなくても鳴ります</h2>
      <p>ラジオなら、しゃがんでいても音が続きます。鈴が止まりやすい作業の間を補うのに向いています。ただし、音量を上げすぎると周りの物音に気づきにくくなります。電池も出かける前に確かめておきましょう。</p>

      <h2>沢沿いや風の強い日は音が届きにくい</h2>
      <p>沢の近くでは、鈴の音が水音にかき消されます。${cite('yellowstone', 'イエローストーン国立公園の調査記事')}では、急流のそばや深い森、強風や大雨のときは、鈴は不意の遭遇を防ぐのに効果的ではないとされています。こうした場所や天候のときは、鈴を鳴らしているから大丈夫だと思わないでください。</p>

      <h2>熊鈴を付ける位置</h2>
      <p>移動中によく揺れて、しゃがんだままでも手が届く位置だと扱いやすくなります。やぶの中では枝に引っかかりやすいので、ひもは短めにします。位置ごとの違いは<a href="../kumasuzu-tsukekata/">熊鈴の付け方と付ける位置</a>にまとめています。</p>

      <h2>アプリの鈴も、止まっていると鳴りません</h2>
      <p>熊鈴アプリの ${APP_NAME} は、スマホの動きに合わせて音を出します。本物の鈴と同じように、しゃがんでスマホが動かない間は鳴りません。鳴らしたいときは、スマホを手に取って振ってください。</p>
      <p>鳴りやすさは「チリンチリン」「チリン」「静か」の3段階です。動きの小さい作業では「チリンチリン」にすると、少しの揺れでも鳴りやすくなります。</p>
      <p>ポケットに入れて画面を消したまま鳴らすには、買い切り版が必要です。買い切り版なら、iPhone はロック画面、Android は通知からもオン・オフできます。無料ではアプリの画面を表示している間だけ、1回2分まで鳴ります。音は通信がなくても鳴りますが、スマホの電池を使います。緊急時の連絡に使う分は残しておいてください。</p>

      <h2>出かける前と帰るとき</h2>
      <ul>
        <li>採ってよい場所かどうかを、事前に自治体や管理者に確認します。</li>
        <li>自治体の出没情報を確認し、出没が伝えられている場所には入らないようにします。</li>
        <li>行き先と帰る時刻を家族などに伝えておきます。</li>
        <li>食べ物やごみは残さず持ち帰ります。</li>
        <li>クマに出会ったら走らず、落ち着いてゆっくり後ずさりして距離をとります。</li>
      </ul>
      <p>鈴やラジオを鳴らしていても、クマに出会うことはあります。アプリの鈴の効果を検証した研究は見つかりませんでした。音がどこまで届くかも測定していません。${APP_NAME} は安全を保証するものではなく、本物の熊鈴やクマ撃退スプレーの代わりにはなりません。</p>`,
  },
  {
    lang: 'en',
    slug: 'do-bear-bells-work',
    pair: 'effect',
    published: '2026-12-22',
    modified: '2026-12-23',
    headline: 'Do bear bells work?',
    desc: 'The U.S. National Park Service says bear bells don’t effectively warn bears. See what it advises instead, what one study found, and where bells fall short.',
    sources: ['nps', 'glacier', 'yellowstone', 'jope', 'env', 'jirisan'],
    body: `
      <p class="lead">According to the U.S. National Park Service, not well enough. It says ${cite('nps', 'bear bells do not effectively warn bears')} because a bear won’t hear them until you are already too close. It recommends yelling, clapping and talking instead. One observational study did find that bears moved away more often from hikers with bells, but it can’t show that the bells were the reason.</p>

      <h2>What U.S. parks say</h2>
      <p>${cite('glacier', 'Glacier National Park')} takes the same view. It considers bells inadequate and tells hikers to call out and clap at regular intervals. It also recommends hiking in a group and carrying bear spray where you can reach it.</p>
      <p>A ${cite('yellowstone', 'Yellowstone survey article')} is slightly more open. It says bells may offer some benefit in alerting bears to approaching hikers, but they are generally not considered effective at preventing surprise encounters in:</p>
      <ul>
        <li>strong wind</li>
        <li>heavy rain</li>
        <li>places near rushing water</li>
        <li>dense forest</li>
      </ul>

      <h2>What one field study found</h2>
      <p>${cite('jope', 'Jope (1985)')} looked at encounters between hikers and grizzly bears in a U.S. national park in 1980 and 1981. The study compared how bears within 150 meters reacted to hikers with and without bells.</p>
      <table>
        <caption>Observations from Jope 1985</caption>
        <thead><tr><th scope="col">Bear’s reaction</th><th scope="col">With bells</th><th scope="col">Without bells</th></tr></thead>
        <tbody>
          <tr><th scope="row">Of bears that were still, moved away</th><td>67%</td><td>26%</td></tr>
          <tr><th scope="row">Charged</th><td>0%</td><td>14%</td></tr>
        </tbody>
      </table>
      <p>The two rows use different bases: the first counts only bears that were still at first, while the second has no such condition.</p>
      <p>The gap looks large, but this was an observational study, not a controlled experiment. Hikers who wore bells may also have chosen different trails, walked in different group sizes or behaved differently. The bears were grizzlies too, so the result may not carry over to other species.</p>

      <h2>Advice differs by country</h2>
      <p>In Japan, a ${cite('env', 'regional office of the Ministry of the Environment')} advises people in national parks to carry something that makes noise, such as a bell or radio, so that bears know someone is approaching. In South Korea, the Korea National Park Service has installed ${cite('jirisan', 'bells along a ridge trail in Jirisan')} for hikers to ring. They are there to signal where people are, not to scare bears away.</p>
      <p>Follow the guidance for the place you are visiting.</p>

      <h2>If you carry a bell, don’t rely on it</h2>
      <ul>
        <li>Keep talking, and call out and clap at regular intervals.</li>
        <li>Make more noise near streams, on windy days and before blind corners.</li>
        <li>Hike in a group.</li>
        <li>Carry bear spray where it is recommended, keep it within reach and know how to use it.</li>
        <li>If you see a bear, don’t run. Back away slowly.</li>
      </ul>

      <h2>What about a bell app?</h2>
      <p>We have not found any study that tested whether a bell app works, and the study above was not about apps. The National Park Service’s concerns about bells are a good reason not to depend on one.</p>
      <p>${APP_NAME} is a phone app that uses motion to work out when a clapper would hit the wall of a bell, and plays the sound at that moment. It is an aid for letting others know a person is there. It does not repel bears or guarantee your safety, and it does not replace a physical bell or bear spray.</p>`,
  },
  {
    lang: 'en',
    slug: 'bear-bell-app',
    pair: 'compare',
    published: '2026-12-23',
    modified: '2026-12-23',
    headline: 'Bear bell app vs. real bear bell',
    desc: 'A bear bell app runs on your phone’s battery. A real bell needs none. See how they compare on signal, muting and loudness, and what U.S. parks advise.',
    sources: ['nps', 'glacier', 'yellowstone'],
    body: `
      <p class="lead">If you want a bell, get a real one. It has no battery to run out. Use a bear bell app as a second sound, not a replacement. Either one only lets others know a person is there, and neither repels bears. In U.S. national parks, your voice should do most of the work.</p>

      <h2>Bear bell app and real bell compared</h2>
      <table class="compare">
        <thead><tr><th scope="col">Feature</th><th scope="col">Real bear bell</th><th scope="col">Bear bell app (${APP_NAME})</th></tr></thead>
        <tbody>
          <tr><th scope="row">How it rings</th><td>A clapper hits the inside of the bell</td><td>Plays a sound timed to your phone’s motion</td></tr>
          <tr><th scope="row">Battery</th><td>None</td><td>Uses your phone’s</td></tr>
          <tr><th scope="row">No signal</th><td>Rings</td><td>Rings. Downloading and buying need a connection</td></tr>
          <tr><th scope="row">On and off</th><td>By hand, if it has a silencer</td><td>In the app. With the lifetime unlock, also from the Lock Screen or notification</td></tr>
          <tr><th scope="row">Screen off</th><td>Makes no difference</td><td>Rings only with the lifetime unlock</td></tr>
        </tbody>
      </table>

      <h2>Battery is the app’s weak spot</h2>
      <p>When your phone dies, the app goes quiet. You may also need that phone for maps or an emergency call, so don’t let a bell drain it.</p>
      <p>We haven’t measured how much battery ${APP_NAME} uses. It will vary with your phone and how you use it. Try it on a walk near home and watch the battery level. For a long day out, bring a power bank.</p>

      <h2>It rings without a signal</h2>
      <p>You may lose cell service on the trail. ${APP_NAME} makes its sound on the phone itself, so it keeps ringing with no service, and it doesn’t use your location. Downloading the app and buying the lifetime unlock do need a connection. Do both at home, then switch to airplane mode and check that it still rings.</p>

      <h2>Turning it off and on</h2>
      <p>Some real bells have a magnet or a cover that silences them. If yours doesn’t, wrap it in a cloth or put it inside your pack.</p>
      <p>The app has a button on its main screen. The free version rings while the app is on screen, for up to 2 minutes at a time. Ringing with the screen off takes the lifetime unlock.</p>

      <h2>When to turn it off</h2>
      <p>A bell that is useful on an empty trail gets old fast at a campground. Silence it when you reach camp, on a park shuttle, or anywhere people have come to rest.</p>
      <p>${APP_NAME} has three ringing levels: Jingle, Ding and Quiet. Quiet makes the bell ring less easily, but it is not a mute, so turn the app off when you need silence. Remember to turn it back on once you’re well away from camp.</p>

      <h2>Can anyone hear it?</h2>
      <p>We haven’t measured how far the sound carries either. Your phone model, the volume and the fabric of your pocket all change it. Put the phone where you plan to carry it, start walking, and ask a friend a little way off whether they can hear it.</p>
      <p>Real bells get drowned out too. A ${cite('yellowstone', 'Yellowstone survey article')} says bells are generally not considered effective at preventing surprise encounters in strong wind, heavy rain or dense forest, or near rushing water.</p>

      <h2>What U.S. parks want you to do</h2>
      <p>The National Park Service says ${cite('nps', 'bear bells do not effectively warn bears')}, because a bear won’t hear them until you are already too close. That is a good reason not to depend on a real bell or an app.</p>
      <ul>
        <li>Talk as you walk. ${cite('glacier', 'Glacier National Park')} tells hikers to call out and clap at regular intervals.</li>
        <li>Hike in a group.</li>
        <li>Where bear spray is recommended, carry it within reach and know how to use it.</li>
      </ul>
      <p>We have not found any study that tested whether a bell app works. ${APP_NAME} does not guarantee your safety, and it does not replace a real bell or bear spray.</p>`,
  },
  {
    lang: 'en',
    slug: 'bear-bell-etiquette',
    pair: 'etiquette',
    published: '2026-12-23',
    modified: '2026-12-23',
    headline: 'Bear bell etiquette: when to ring it and silence it',
    h1: 'Bear bell etiquette: <span style="display:inline-block">when to ring it and silence it</span>',
    desc: 'Bear bells can be annoying at a campground or on a shuttle. Here is where to silence one, how to do it with a real bell or an app, and when to ring it again.',
    sources: ['nps', 'glacier', 'yellowstone'],
    body: `
      <p class="lead">Silence your bear bell at campgrounds, on shuttles, and at crowded trailheads and summits. Start it again before you head onto a quieter stretch of trail. A bell only lets others know a person is there, and it doesn’t repel bears, so keep using your voice as well.</p>

      <h2>Where to silence a bear bell</h2>
      <p>A bell rings with every step, and the people around you can’t turn it off. That is why some hikers find bear bells annoying. These are the places where it matters most:</p>
      <ul>
        <li>Campgrounds. Some people go to bed early and others nap in the afternoon. Silence the bell when you arrive, and in the morning wait until you’re well away from the tents.</li>
        <li>Shuttles and buses. Even when you sit still, the bell rings each time the bus sways or you move your pack. Silence it before you board.</li>
        <li>Crowded trailheads and summits. People stop here to rest, and a bell is hard to ignore. If it’s early, few people are around and nobody is resting nearby, it’s fine to start ringing at the trailhead.</li>
      </ul>
      <p>If the park or campground has posted its own instructions, follow those.</p>

      <h2>How to silence a real bell</h2>
      <p>If you often camp, a bell with a built-in silencer saves you trouble. Some use a magnet to hold the clapper and others have a cover, so the bell can stay on your pack.</p>
      <p>Without one, wrap the bell in a bandana so the clapper can’t move. If it still rings, take it off and pack it between soft clothes. Left hanging on the outside, it will ring as you walk.</p>

      <h2>How to turn off a bell app</h2>
      <p>${APP_NAME}, our bear bell app, turns off with a button in the app, and that button works in the free version too. The free version rings only while the app is on screen, for up to 2 minutes at a time.</p>
      <p>With the lifetime unlock, it also rings with the screen off. You can then turn it on and off from the Lock Screen on iPhone or from the notification on Android.</p>
      <p>The ringing level called Quiet is not a mute. It rings less easily than Jingle or Ding, but it still rings. At a campground or on a shuttle, turn the app off.</p>

      <h2>Don’t forget to start it again</h2>
      <p>A silenced bell is easy to forget. Once you’re well away from camp, stop for a moment and check that it rings. With the app, turn it on and give your phone a light shake until you hear it.</p>

      <h2>Where to make noise</h2>
      <p>On an empty stretch of trail, there is nobody to bother, so let it ring. Don’t leave the job to the bell, though. The National Park Service says ${cite('nps', 'bear bells do not effectively warn bears')} and recommends yelling, clapping and talking. ${cite('glacier', 'Glacier National Park')} tells hikers to call out and clap at regular intervals.</p>
      <p>Use your voice before blind corners and in thick brush. Beside a stream, the water can drown out a bell. A ${cite('yellowstone', 'Yellowstone survey article')} says bells are generally not considered effective at preventing surprise encounters near rushing water, in dense forest, or in strong wind or heavy rain.</p>
      <p>When you pass other hikers, you can hold the bell still for a moment. If you can’t see far ahead, let it ring.</p>

      <h2>What a bell can’t do</h2>
      <p>You can still meet a bear with a bell ringing. Hike in a group, and where bear spray is recommended, carry it within reach. For what the research says, read <a href="../do-bear-bells-work/">Do bear bells work?</a></p>
      <p>We have not found any study that tested whether a bell app works. We also haven’t measured how far the sound of ${APP_NAME} carries or how much battery it uses. The app does not guarantee your safety, and it does not replace a real bell or bear spray.</p>`,
  },
  {
    lang: 'en',
    slug: 'bear-bell-vs-bear-spray',
    published: '2026-12-23',
    modified: '2026-12-23',
    headline: 'Bear bell vs. bear spray: they do different jobs',
    h1: 'Bear bell vs. bear&nbsp;spray: <span style="display:inline-block">they do different jobs</span>',
    desc: 'A bear bell makes noise before you meet a bear. Bear spray is for a bear that comes at you. See what U.S. parks say about each and which to pack first.',
    sources: ['nps', 'glacier', 'yellowstone'],
    body: `
      <p class="lead">If you can bring only one and the park recommends bear spray, bring the spray. A bell can’t stand in for it. A bell only lets others know a person is there, and it doesn’t repel bears. Bear spray is for a bear that is coming at you. For the noise, your own voice is a better choice than a bell.</p>

      <h2>A bell is for before you meet a bear</h2>
      <p>People carry a bell to avoid surprising a bear at close range. The idea is that the bear hears someone coming and has time to move off.</p>
      <p>U.S. parks doubt that a bell does this well. The National Park Service says ${cite('nps', 'bear bells do not effectively warn bears')}, because a bear won’t hear them until you are already too close. A ${cite('yellowstone', 'Yellowstone survey article')} says bells may offer some benefit, but it adds that they are generally not considered effective at preventing surprise encounters in strong wind, heavy rain or dense forest, or near rushing water.</p>

      <h2>Bear spray is for a bear that comes at you</h2>
      <p>Spray does nothing to let a bear know you are coming. It is there in case the noise didn’t work and a bear approaches or charges. If a bear is just nearby, back away slowly instead.</p>
      <p>${cite('glacier', 'Glacier National Park')} recommends carrying bear spray where you can reach it. A can at the bottom of your pack won’t help if you need it quickly.</p>
      <p>We make a bell app, not bear spray, so we won’t try to teach you how to use it here. Follow the instructions from the park and on the can, and learn them before you start hiking. Check with the park whether spray is recommended and allowed there, because advice differs from place to place.</p>

      <h2>Your voice comes before either one</h2>
      <p>The National Park Service recommends yelling, clapping and talking instead of relying on a bell. Glacier tells hikers to call out and clap at regular intervals, and to hike in a group. None of that needs any gear.</p>
      <p>Make more noise near streams and on windy days, when a bell is easy to miss, and before blind corners, where a bear can’t see you coming.</p>

      <h2>What to pack</h2>
      <ul>
        <li>Where the park recommends bear spray, carry it within reach and know how to use it.</li>
        <li>Add a bell if you like having one, but keep talking and clapping. Silence it at campgrounds and on shuttles. We wrote more about that in <a href="../bear-bell-etiquette/">Bear bell etiquette</a>.</li>
        <li>If you see a bear, don’t run. Back away slowly.</li>
      </ul>

      <h2>Where a bell app fits</h2>
      <p>A bell app belongs on the bell side of this comparison, with the same limits. ${APP_NAME} is our app. It plays a bell sound timed to your phone’s motion, and it uses your phone’s battery. The free version rings while the app is on screen, for up to 2 minutes at a time. The lifetime unlock adds ringing with the screen off, plus controls on the Lock Screen (iPhone) or in the notification (Android). If you are choosing between the app and a real bell, <a href="../bear-bell-app/">see how they compare</a>.</p>
      <p>We have not found any study that tested whether a bell app works. We also haven’t measured how far the sound carries. ${APP_NAME} does not guarantee your safety, and it does not replace a real bell or bear spray.</p>`,
  },
];

// ── 질문과 답 ──────────────────────────────────────────────────

// 질문은 세 언어가 같은 내용을 같은 순서로 둔다. 답의 첫 문장이 결론이고, 기존 글에 있는 사실만 쓴다.
// facts 는 '한눈에 보기' 목록이고, 스토어와 체험 페이지 링크는 renderFaq 가 뒤에 붙인다.
const FAQS = {
  ko: {
    headline: '곰방울 앱, 자주 묻는 질문',
    desc: '스마트폰으로 곰방울을 대신할 수 있는지, 배터리와 소리 크기는 어떤지, 전파가 안 터져도 울리는지, 무료로 어디까지 쓸 수 있는지 답했어요.',
    sources: ['env', 'nps'],
    questions: [
      {
        question: 'iPhone과 Android에서 쓸 수 있는 곰방울 앱이 있나요?',
        answers: [
          `네, ${APP_NAME}이 있어요. App Store와 Google Play에 '${STORE_NAMES.ko}'이라는 이름으로 올라와 있어요. 폰이 움직이면 울려서 사람이 있다는 걸 알리지만, 곰을 쫓지는 못하고 안전을 보장하지도 않아요.`,
        ],
      },
      {
        question: '스마트폰으로 곰방울을 대신할 수 있나요?',
        answers: [
          `아니요, ${APP_NAME}은 보조 수단일 뿐이라 안전을 보장하지 않고, 진짜 곰방울이나 곰 스프레이를 대신할 수도 없어요. 배터리가 필요 없는 진짜 곰방울과 공원의 안내가 먼저예요. 앱도 진짜 방울도 사람이 있다는 걸 알리는 용도이지 곰을 쫓는 도구가 아니에요.`,
          '앱과 진짜 방울의 차이는 <a href="../bear-bell-app/">둘을 비교한 글</a>에 적었어요.',
        ],
      },
      {
        question: '곰방울은 효과가 있나요?',
        answers: [
          `도움이 될 수는 있지만, 방울 하나만 믿고 걷기에는 근거가 부족해요. ${cite('env', '일본 환경성의 주부 지역 사무소')}는 국립공원에서 야외 활동을 할 때 방울이나 라디오처럼 소리 나는 물건을 가지고 다니라고 권해요. 반대로 미국 국립공원관리청은 곰이 방울 소리를 들었을 때는 이미 거리가 너무 가깝다고 보고, ${cite('nps', '소리쳐 부르기, 손뼉 치기, 대화하기')}가 더 낫다고 안내해요.`,
          '앱 방울의 효과를 검증한 연구는 찾지 못했고, 관찰 연구 결과는 <a href="../bear-bell-effect/">곰방울 효과를 살펴본 글</a>에 정리했어요.',
        ],
      },
      {
        question: '소리는 얼마나 큰가요?',
        answers: [
          `${APP_NAME} 소리가 얼마나 큰지는 재 보지 않아서 숫자로 말할 수 없어요. 폰 기종, 음량, 폰을 넣은 주머니의 천에 따라 다르게 들려요. 산에서 넣고 다닐 자리에 폰을 넣고 걸으면서, 조금 떨어진 일행에게 들리는지 물어보세요.`,
          '울림 정도는 짤랑짤랑, 딸랑, 조용히 3단계이고, 얼마나 쉽게 울리는지를 정해요.',
        ],
      },
      {
        question: '배터리는 얼마나 쓰나요?',
        answers: [
          `${APP_NAME}이 배터리를 얼마나 쓰는지는 아직 재 보지 않았어요. 폰 기종과 쓰는 방법에 따라서도 다르니, 동네를 걸으며 먼저 켜 보고 확인하세요.`,
          '폰이 꺼지면 방울도 멈춰요. 오래 걷는 날에는 보조 배터리를 챙기고, 배터리가 줄면 앱부터 끄세요.',
        ],
      },
      {
        question: '전파가 안 터지는 산에서도 울리나요?',
        answers: [
          `네, ${APP_NAME}은 소리를 폰 안에서 바로 만들어서 통신이 안 되는 곳에서도 울려요. 앱을 내려받거나 평생 이용권을 살 때는 통신이 필요하니 집에서 미리 끝내세요. 비행기 모드로 바꿔 소리가 나는지 들어 본 다음 출발하면 돼요.`,
        ],
      },
      {
        question: '무료로 어디까지 쓸 수 있나요?',
        answers: [
          `${APP_NAME}은 무료로 쓰면 앱 화면을 켜 둔 동안에만, 한 번에 2분까지 울려요. 평생 이용권을 사면 시간 제한이 없어지고, 화면을 꺼도 울리고, iPhone은 잠금화면에서, Android는 알림에서 끄고 켤 수 있어요.`,
          '평생 이용권은 한 번만 결제하면 되고, 구독과 광고는 없어요. 가격은 결제하기 전에 스토어에 표시돼요.',
        ],
      },
      {
        question: '위치나 개인정보를 수집하나요?',
        answers: [
          `아니요, ${APP_NAME}은 개인정보를 수집하지 않고 위치 정보도 쓰지 않아요. 계정도 필요 없어요. 움직임 센서 값은 방울을 울리려고 폰 안에서만 쓰고, 저장하거나 보내지 않아요. 자세한 내용은 <a href="../../privacy/#ko">개인정보처리방침</a>에 있어요.`,
        ],
      },
      {
        question: '산장이나 사람 많은 곳에서는 어떻게 하나요?',
        answers: [
          `대피소와 야영장, 버스, 붐비는 탐방로 입구와 정상에서는 방울을 꺼 주세요. ${APP_NAME}의 '조용히'는 덜 울리게 하는 설정이라 소리가 아예 안 나는 건 아니니 앱을 꺼야 해요. 한적한 길로 들어서기 전에 다시 켜는 것도 잊지 마세요.`,
          '진짜 방울의 소리를 막는 법은 <a href="../bear-bell-manners/">곰방울을 끄는 곳과 울리는 곳</a>에 적었어요.',
        ],
      },
    ],
    factsTitle: '한눈에 보기',
    facts: [
      `앱: ${APP_NAME} (스토어 이름: ${STORE_NAMES.ko})`,
      '가격: 앱은 무료로 받고, 평생 이용권은 한 번만 결제해요. 구독과 광고는 없고, 가격은 스토어에 표시돼요.',
      '무료 체험: 앱 화면을 켜 둔 동안 한 번에 2분',
      '평생 이용권: 시간 제한 없이 울리기, 화면을 꺼도 울리기, 잠금화면이나 알림에서 끄고 켜기',
      `울림 정도: ${TRY.ko.levels.join(', ')} 3단계`,
      '지원 기기: iPhone(iOS 16.4 이상), Android 7 이상. 평생 이용권의 잠금화면 버튼은 iOS 17부터 쓸 수 있어요.',
      '데이터 수집: 없음. 위치 권한도 계정도 필요 없어요.',
    ],
    storesLabel: '받을 곳: ',
    tryLabel: '설치 없이 들어 보기: ',
  },
  en: {
    headline: 'Bear bell app: questions and answers',
    desc: 'Can a phone replace a bear bell? Short answers on that, loudness, battery, using it with no signal, what is free, and what data the app collects.',
    sources: ['nps', 'jope'],
    questions: [
      {
        question: 'Is there a bear bell app for iPhone and Android?',
        answers: [
          `Yes, ${APP_NAME} is one. It is listed on the App Store and Google Play as ${STORE_NAMES.en}. It rings when the phone moves, to let others know a person is there, and it doesn’t repel bears or guarantee safety.`,
        ],
      },
      {
        question: 'Can a phone replace a bear bell?',
        answers: [
          `No, ${APP_NAME} does not guarantee your safety, and it does not replace a real bell or bear spray. Use it only as a second sound alongside a real bell, which has no battery to run out, and put the park’s own guidance first. The app and a real bell only let others know a person is there, and neither repels bears.`,
          'We compared the two in <a href="../bear-bell-app/">Bear bell app vs. real bear bell</a>.',
        ],
      },
      {
        question: 'Do bear bells work?',
        answers: [
          `Not well enough to rely on. The U.S. National Park Service says ${cite('nps', 'bear bells do not effectively warn bears')}, because a bear won’t hear them until you are already too close, and it recommends yelling, clapping and talking instead. ${cite('jope', 'One observational study')} did find that bears moved away more often from hikers with bells, but it can’t show that the bells were the reason.`,
          'We have not found any study that tested whether a bell app works, and there is more on the evidence in <a href="../do-bear-bells-work/">Do bear bells work?</a>',
        ],
      },
      {
        question: 'How loud is it?',
        answers: [
          `We haven’t measured how loud ${APP_NAME} is, so we can’t give you a number. Your phone model, the volume and the fabric of your pocket all change how it sounds. Put the phone where you plan to carry it, start walking, and ask a friend a little way off whether they can hear it.`,
          'The three ringing levels, Jingle, Ding and Quiet, change how easily it rings.',
        ],
      },
      {
        question: 'Does it drain the battery?',
        answers: [
          `${APP_NAME} uses your phone’s battery, but we haven’t measured how much. It will vary with your phone and how you use it, so try it on a walk near home and watch the battery level.`,
          'When your phone dies, the bell stops too. For a long day out, bring a power bank, and keep enough charge for maps or an emergency call.',
        ],
      },
      {
        question: 'Does it work without a signal?',
        answers: [
          `Yes. ${APP_NAME} makes its sound on the phone itself, so it keeps ringing with no service. Downloading the app and buying the lifetime unlock do need a connection. Do both at home, then switch to airplane mode and check that it still rings.`,
        ],
      },
      {
        question: 'What is free and what is paid?',
        answers: [
          `The free version of ${APP_NAME} rings while the app is on screen, for up to 2 minutes at a time. The lifetime unlock removes the time limit, rings with the screen off, and lets you turn the bell on and off from the Lock Screen on iPhone or the notification on Android.`,
          'The lifetime unlock is a one-time purchase. There is no subscription and there are no ads, and the store shows the price before you buy.',
        ],
      },
      {
        question: 'Does it collect location or personal data?',
        answers: [
          `No, ${APP_NAME} doesn’t collect personal data or use your location. There is no account to create. Motion sensor readings are used only on your phone to ring the bell, and they are never saved or sent. The <a href="../../privacy/#en">privacy policy</a> has the details.`,
        ],
      },
      {
        question: 'What about huts and crowded trails?',
        answers: [
          'Turn the bell off at huts and campgrounds, on shuttles, and at crowded trailheads and summits. The ringing level called Quiet is not a mute, so turn the app off when you need silence. Remember to turn it back on before you head onto a quieter stretch of trail.',
          'For silencing a real bell, see <a href="../bear-bell-etiquette/">Bear bell etiquette</a>.',
        ],
      },
    ],
    factsTitle: 'At a glance',
    facts: [
      `App: ${APP_NAME} (store name: ${STORE_NAMES.en})`,
      'Price: free to download, with a one-time lifetime unlock. No subscription and no ads. The store shows the price.',
      'Free trial: 2 minutes at a time while the app is on screen',
      'Lifetime unlock: no time limit, ringing with the screen off, and Lock Screen or notification controls',
      `Ringing levels: ${TRY.en.levels.join(', ')}`,
      'Devices: iPhone (iOS 16.4 or later) and Android 7 or later. The Lock Screen button in the lifetime unlock needs iOS 17 or later.',
      'Data collected: none. No location access and no account.',
    ],
    storesLabel: 'Get it on: ',
    tryLabel: 'Hear it without installing: ',
  },
  ja: {
    headline: '熊鈴アプリのよくある質問',
    desc: 'スマホは熊鈴の代わりになるのか。音の大きさ、電池、圏外での動作、無料で使える範囲、個人情報の扱いについて、短く答えます。',
    sources: ['env', 'nps'],
    questions: [
      {
        question: 'iPhone と Android で使える熊鈴アプリはありますか？',
        answers: [
          `はい、${APP_NAME} があります。App Store と Google Play に「${STORE_NAMES.ja}」という名前で掲載されています。スマホが動くと鳴って人がいることを知らせますが、クマを追い払うものではなく、安全を保証するものでもありません。`,
        ],
      },
      {
        question: 'スマホは熊鈴の代わりになりますか？',
        answers: [
          `いいえ、${APP_NAME} は補助手段で、安全を保証するものではなく、本物の熊鈴やクマ撃退スプレーの代わりにはなりません。まず電池のいらない本物の熊鈴を用意し、公園や自治体の案内に従ってください。アプリも本物の鈴も人がいることを知らせるもので、クマを追い払う道具ではありません。`,
          '詳しい違いは<a href="../kumasuzu-app/">熊鈴アプリと本物の熊鈴の違い</a>にまとめています。',
        ],
      },
      {
        question: '熊鈴に効果はありますか？',
        answers: [
          `役に立つ可能性はありますが、鈴だけに頼れるほどの根拠は十分ではありません。${cite('env', '環境省の中部地方環境事務所')}は、国立公園で活動する人に、鈴やラジオなど音の鳴るものを持つよう呼びかけています。一方、米国の国立公園局は、鈴の音がクマに届くころには距離が近すぎるとして、${cite('nps', '大きな声、手拍子、会話')}のほうが有効だと案内しています。`,
          'アプリの鈴の効果を検証した研究は見つからず、観察研究の結果は<a href="../kumasuzu-effect/">熊鈴の効果を調べた記事</a>で紹介しています。',
        ],
      },
      {
        question: '音はどのくらい大きいですか？',
        answers: [
          `${APP_NAME} の音の大きさは測定していないため、数字ではお答えできません。スマホの機種や音量設定、ポケットの布などで聞こえ方は変わります。実際に使う場所に入れて歩き、少し離れた人に聞こえるか確かめてください。`,
          '鳴りやすさは「チリンチリン」「チリン」「静か」の3段階から選べます。',
        ],
      },
      {
        question: '電池はどのくらい減りますか？',
        answers: [
          `${APP_NAME} を使ったときの電池の減り方は測定していません。機種や使い方でも変わるので、近所の散歩などで一度試し、どのくらい減るか確かめてください。`,
          '電池が切れると音も止まります。長い山行ではモバイルバッテリーを用意し、緊急時の連絡に使う分は残しておいてください。',
        ],
      },
      {
        question: '圏外でも鳴りますか？',
        answers: [
          `はい、${APP_NAME} はスマホの中で音を作るので、圏外でも鳴ります。ただし、アプリのダウンロードと買い切り版の購入には通信が必要です。家で済ませ、機内モードにして鳴るかどうか確かめてから出発してください。`,
        ],
      },
      {
        question: '無料でどこまで使えますか？',
        answers: [
          `無料の ${APP_NAME} は、アプリの画面を表示している間だけ、1回2分まで鳴ります。買い切り版なら時間制限がなくなり、画面を消しても鳴って、iPhone はロック画面、Android は通知からオン・オフできます。`,
          '買い切り版の支払いは一度だけで、サブスクも広告もありません。価格は購入前にストアに表示されます。',
        ],
      },
      {
        question: '位置情報や個人情報を集めますか？',
        answers: [
          `いいえ、${APP_NAME} は個人情報を集めず、位置情報も使いません。アカウントも不要です。モーションセンサーの値は鈴を鳴らすためにスマホの中だけで使い、保存も送信もしません。詳しくは<a href="../../privacy/#ja">プライバシーポリシー</a>をご覧ください。`,
        ],
      },
      {
        question: '山小屋や人の多い場所ではどうしますか？',
        answers: [
          `山小屋やテント場、電車やバスの中、人の多い登山口や山頂では鈴を止めましょう。${APP_NAME} の「静か」は鳴りにくくする設定で、消音ではないため、アプリをオフにしてください。人の少ない山道に入る前に、オンに戻すのも忘れないようにしましょう。`,
          '本物の鈴を消音する方法は<a href="../kumasuzu-urusai/">熊鈴の消音方法とマナー</a>にまとめています。',
        ],
      },
    ],
    factsTitle: 'ひと目でわかるまとめ',
    facts: [
      `アプリ：${APP_NAME}（ストアでの名前：${STORE_NAMES.ja}）`,
      '価格：アプリは無料でダウンロードでき、買い切り版の支払いは一度だけです。サブスクも広告もなく、価格はストアに表示されます。',
      '無料体験：アプリの画面を表示している間、1回2分まで',
      '買い切り版：時間制限なし、画面を消しても鳴る、ロック画面や通知からオン・オフ',
      `鳴りやすさ：${TRY.ja.levels.join('、')}の3段階`,
      '対応機種：iPhone（iOS 16.4 以降）、Android 7 以降。買い切り版のロック画面のボタンは iOS 17 以降で使えます。',
      'データの収集：なし。位置情報もアカウントも不要です。',
    ],
    storesLabel: 'ダウンロード：',
    tryLabel: 'インストールせずに聞く：',
  },
};

// AI 검색이 읽는 요약(llms.txt). 페이지 목록은 renderLlmsTxt 가 붙인다.
const LLMS_SUMMARY = `${APP_NAME} is a bear bell app for iPhone and Android. It plays a bell sound timed to the phone’s motion, to let others know a person is there. It is an aid only: it doesn’t repel bears, it does not guarantee safety, and it does not replace a real bell or bear spray. Follow the guidance of the park or local authority.`;

const LLMS_LANG_NAMES = { ko: 'Korean', en: 'English', ja: 'Japanese' };

const LLMS_FACTS = [
  ...FAQS.en.facts,
  `Store name in other languages: ${STORE_NAMES.ko} (${LLMS_LANG_NAMES.ko}), ${STORE_NAMES.ja} (${LLMS_LANG_NAMES.ja})`,
  'Signal: rings without a connection. Downloading the app and buying the lifetime unlock need one.',
  'Not measured: how far the sound carries and how much battery it uses.',
  'Evidence: we have not found any study that tested whether a bell app works.',
];

const SOURCE_LABELS = {
  ko: {
    env: '일본 환경성 주부 지역 사무소, 국립공원 야외 활동 주의 안내 (일본어)',
    nps: '미국 국립공원관리청, Hiking in Bear Country (영어)',
    glacier: '글레이셔 국립공원, Bears (영어)',
    yellowstone: '옐로스톤 국립공원, 곰 스프레이와 산행 인원 조사 (영어)',
    jope: 'Conservation Evidence, Jope (1985) 연구 요약 (영어)',
    jirisan: '세계일보, 지리산 곰 주의 종 추가 설치 (2026년 5월 7일)',
  },
  en: {
    env: 'Ministry of the Environment, Japan, Chubu regional office: notice for national park visitors (Japanese)',
    nps: 'U.S. National Park Service: Hiking in Bear Country',
    glacier: 'Glacier National Park: Bears',
    yellowstone: 'Yellowstone National Park: visitor compliance with bear spray and group size recommendations',
    jope: 'Conservation Evidence: summary of Jope (1985)',
    jirisan: 'Segye Ilbo: more bear notice bells for Jirisan, May 7, 2026 (Korean)',
  },
  ja: {
    env: '環境省 中部環境局（中部地方環境事務所）：国立公園内でのアウトドア活動の注意喚起',
    nps: '米国国立公園局：Hiking in Bear Country（英語）',
    glacier: 'グレイシャー国立公園：Bears（英語）',
    yellowstone: 'イエローストーン国立公園：クマ撃退スプレーの携帯と人数に関する調査（英語）',
    jope: 'Conservation Evidence：Jope (1985) の要約（英語）',
    jirisan: '世界日報（韓国）：智異山の鐘の追加設置、2026年5月7日（韓国語）',
  },
};

// ── 공통 조각 ──────────────────────────────────────────────────

const esc = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const homeUrl = (lang) => `${SITE_URL}${lang}/`;
const tryUrl = (lang) => `${homeUrl(lang)}try/`;
const faqUrl = (lang) => `${homeUrl(lang)}${FAQ_SLUG}/`;
const articleUrl = (article) => `${homeUrl(article.lang)}${article.slug}/`;

const appStoreUrl = (campaign) => {
  if (!APP_STORE_PT) {
    return APP_STORE_URL;
  }

  if (campaign.length > APP_STORE_CT_MAX) {
    throw new Error(`App Store 캠페인 이름이 ${APP_STORE_CT_MAX}자를 넘어요: ${campaign}`);
  }

  return `${APP_STORE_URL}?pt=${encodeURIComponent(APP_STORE_PT)}&ct=${encodeURIComponent(campaign)}&mt=8`;
};

const playUrl = (campaign) => {
  const referrer = `utm_source=web&utm_medium=landing&utm_campaign=${campaign}`;

  return `${PLAY_URL}&referrer=${encodeURIComponent(referrer)}`;
};

const renderStores = (campaign) => `<div class="stores">
      <a class="store" data-store="ios" href="${esc(appStoreUrl(campaign))}"><b>App Store</b></a>
      <a class="store" data-store="android" href="${esc(playUrl(campaign))}"><b>Google Play</b></a>
    </div>`;

// 언어마다 굵은 고딕 한 벌. ko 는 간판·안내판에 흔한 네모꼴 고딕, en 은 미국 도로 표지 글자를 따른 Overpass, ja 는 획이 곧고 굵은 M PLUS 1p.
const FONT_FAMILIES = { ko: 'Gothic+A1', en: 'Overpass', ja: 'M+PLUS+1p' };

const renderFonts = (lang) => `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${FONT_FAMILIES[lang]}:wght@400;700;900&amp;display=swap">`;

const renderJsonLd = (data) => `<script type="application/ld+json">
${JSON.stringify(data, null, 2).replaceAll('<', '\\u003c')}
</script>`;

const renderHead = ({ lang, base, title, desc, url, canonical, ogType, ogAlt, extra = '' }) => `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="apple-itunes-app" content="app-id=${APP_STORE_ID}">
<meta name="theme-color" content="#FFFFFF">
<meta name="color-scheme" content="light">
<link rel="canonical" href="${canonical}">
<link rel="icon" type="image/png" sizes="48x48" href="${base}favicon.png">
<link rel="icon" type="image/png" sizes="192x192" href="${base}assets/icon-192.png">
<link rel="apple-touch-icon" href="${base}assets/icon-192.png">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${APP_NAME}">
<meta property="og:locale" content="${OG_LOCALES[lang]}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE_URL}assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@${X_ACCOUNT}">
${renderFonts(lang)}
<link rel="stylesheet" href="${base}assets/Site.css">
${extra}
</head>`;

const BEAR_FACE = `        <g class="face">
          <circle cx="82" cy="98" r="28" fill="#3A352F"/>
          <circle cx="198" cy="98" r="28" fill="#3A352F"/>
          <path d="M140 68 C 86 68 54 106 54 156 C 54 210 90 248 140 250 C 190 248 226 210 226 156 C 226 106 194 68 140 68 Z" fill="#3A352F"/>
          <circle cx="112" cy="144" r="8" fill="#050505"/>
          <circle cx="168" cy="144" r="8" fill="#050505"/>
          <circle cx="114.5" cy="141.5" r="2.4" fill="#E9DFC8"/>
          <circle cx="170.5" cy="141.5" r="2.4" fill="#E9DFC8"/>
          <ellipse cx="140" cy="190" rx="32" ry="26" fill="#8C7458"/>
          <path d="M127 180 C 127 172 153 172 153 180 C 153 188 146 193 140 194 C 134 193 127 188 127 180 Z" fill="#0A0A0A"/>
          <path d="M140 194 L140 206" stroke="#0A0A0A" stroke-width="3.5" stroke-linecap="round"/>
        </g>`;

const BRAND_BEAR = `<svg viewBox="50 66 180 188" width="36" height="38" aria-hidden="true" focusable="false">
${BEAR_FACE}
      </svg>`;

// 세 언어가 짝을 이루는 페이지의 hreflang
const renderAlternates = (lang, getUrl) => [
  ...LANGS.map((code) => `<link rel="alternate" hreflang="${code}" href="${getUrl(code)}">`),
  `<link rel="alternate" hreflang="x-default" href="${getUrl(DEFAULT_LANG)}">`,
  ...LANGS.filter((code) => code !== lang).map((code) => `<meta property="og:locale:alternate" content="${OG_LOCALES[code]}">`),
].join('\n');

// getPairedPath: 언어를 바꿔도 같은 페이지로 가는 경로를 언어별로 준다. 짝이 없는 글은 비워서 홈으로 보낸다.
// 큰 안내판이 없는 글과 질문 페이지에서는 사이트 이름을 작은 판에 적는다.
const renderHeader = ({ lang, base, isHome = false, getPairedPath = null, hasSign = true }) => {
  const isPaired = isHome || Boolean(getPairedPath);

  const items = LANGS.map((code) => {
    const path = getPairedPath ? getPairedPath(code) : '';
    const current = code === lang ? ` aria-current="${isPaired ? 'page' : 'true'}"` : '';

    return `      <li><a href="${base}${code}/${path}" hreflang="${code}" lang="${code}"${current}>${LANG_NAMES[code]}</a></li>`;
  });

  const link = `<a class="brand" href="${base}${lang}/">${APP_NAME}</a>`;
  const plate = `<a class="brand brand-plate" href="${base}${lang}/">${BRAND_BEAR}<span>${APP_NAME}</span></a>`;
  const linked = hasSign ? link : plate;

  return `<header class="top">
  ${isHome ? `<span class="brand">${APP_NAME}</span>` : linked}
  <nav aria-label="${HOME[lang].langLabel}">
    <ul class="langs">
${items.join('\n')}
    </ul>
  </nav>
</header>`;
};

// 질문 페이지는 언어 폴더 안에 있어서, 체험 페이지처럼 같은 언어 폴더를 기준으로 잇는다
const renderFooter = ({ lang, base }) => `<footer>
  <div>
    <a href="${base.slice('../'.length)}${FAQ_SLUG}/">${HOME[lang].faq}</a>
    <a href="${base}privacy/#${lang}">${HOME[lang].privacy}</a>
    <a href="${base}terms/#${lang}">${HOME[lang].terms}</a>
    <a href="${SUPPORT_URL}">${HOME[lang].support}</a>
    <span>© 2026 ${OPERATOR}</span>
  </div>
</footer>`;

const renderReads = (links) => `<ul class="reads">
${links.map(({ href, label, text }) => `        <li><a href="${href}">${label}</a>${text ? `<p>${text}</p>` : ''}</li>`).join('\n')}
      </ul>`;

// 일본어는 띄어 쓰지 않으므로 줄을 빈칸 없이 잇는다
const joinTitle = (lang, lines) => lines.join(lang === 'ja' ? '' : ' ');

// 기둥에 달린 안내판. 글씨가 판의 폭을 채우도록 width 에 가장 긴 줄의 폭(em)을 준다.
const renderSign = ({ lang, lines, width, picture }) => `<div class="signpost">
    <div class="plate">
      <div class="face-plate">
        <h1 id="title" class="sign-title" style="--sign-width:${width}">${joinTitle(lang, lines.map((line) => `<span>${line}</span>`))}</h1>
        ${picture}
      </div>
    </div>
  </div>`;

const PUBLISHER = {
  '@type': 'Organization',
  name: OPERATOR,
  alternateName: OPERATOR_ALIASES,
  url: SITE_URL,
  logo: `${SITE_URL}assets/icon-512.png`,
};

// 구조화 데이터에서 앱을 하나로 묶는다. 홈은 APP_ENTITY 를 그대로 담고, 나머지 페이지는 @id 로 가리킨다.
const APP_REFERENCE = { '@id': `${SITE_URL}#app` };

const APP_ENTITY = {
  ...APP_REFERENCE,
  '@type': 'MobileApplication',
  name: APP_NAME,
  alternateName: [STORE_NAMES.en, STORE_NAMES.ko, STORE_NAMES.ja],
  sameAs: [APP_STORE_URL, PLAY_URL, `https://x.com/${X_ACCOUNT}`, YOUTUBE_URL],
};

// ── 소개 페이지 ────────────────────────────────────────────────

const BEAR_SVG = `<svg viewBox="-10 60 300 200" width="300" height="200" aria-hidden="true" focusable="false">
        <g class="waves" fill="none" stroke="#000000" stroke-width="7" stroke-linecap="round">
          <path d="M34 130 Q16 170 34 210"/>
          <path d="M14 118 Q-8 170 14 222"/>
          <path d="M246 130 Q264 170 246 210"/>
          <path d="M266 118 Q288 170 266 222"/>
        </g>
${BEAR_FACE}
      </svg>`;

const renderShakeButton = (t) =>
  `<button class="shake" id="shake" type="button" hidden data-off="${t.shake}" data-on="${t.shakeOn}">${t.shake}</button>`;

const renderStatus = (t) =>
  `<p class="status" id="status" role="status" aria-live="polite" data-ready="${t.shakeReady}" data-denied="${t.shakeDenied}" data-nosensor="${t.noSensor}" data-unsupported="${t.unsupported}" data-retry="${t.retry}"></p>`;

const renderHome = (lang) => {
  const t = HOME[lang];
  const base = '../';
  const url = homeUrl(lang);
  const campaign = `${lang}-home`;

  const alternates = renderAlternates(lang, homeUrl);

  const jsonLd = renderJsonLd({
    '@context': 'https://schema.org',
    ...APP_ENTITY,
    description: t.desc,
    url,
    inLanguage: lang,
    operatingSystem: 'iOS, Android',
    applicationCategory: 'HealthApplication',
    image: `${SITE_URL}assets/icon-512.png`,
    screenshot: ['off', 'on'].map((state) => `${SITE_URL}assets/shots/${lang}-${state}.jpg`),
    installUrl: [appStoreUrl(campaign), playUrl(campaign)],
    featureList: t.features.map(([title, isPaid]) => (isPaid ? `${title} (${t.paid})` : title)),
    publisher: PUBLISHER,
  });

  const reads = [
    { href: 'try/', label: t.tryLink },
    { href: `${FAQ_SLUG}/`, label: FAQS[lang].headline },
    ...ARTICLES.filter((article) => article.lang === lang).map((article) => ({
      href: `${article.slug}/`,
      label: article.headline,
    })),
  ];

  return `${renderHead({ lang, base, title: t.title, desc: t.desc, url, canonical: url, ogType: 'website', ogAlt: t.ogAlt, extra: `${alternates}\n${jsonLd}` })}
<body>
${renderHeader({ lang, base, isHome: true })}

<main class="roadside">
  ${renderSign({
    lang,
    lines: t.h1,
    width: t.signWidth,
    picture: `<button class="bell" id="bell" type="button" disabled aria-label="${t.bellLabel}">
      ${BEAR_SVG}
        </button>`,
  })}

  <div class="path">
    <p class="lede">${t.lede}</p>
    <p>${t.paidNote}</p>
    <p>${t.notice}</p>
    <div id="controls">
      ${renderShakeButton(t)}
    </div>
    ${renderStatus(t)}
    ${renderStores(campaign)}
    <div class="shots">
      <img src="${base}assets/shots/${lang}-off.jpg" width="660" height="1298" loading="lazy" decoding="async" alt="${esc(t.altOff)}">
      <img src="${base}assets/shots/${lang}-on.jpg" width="660" height="1298" loading="lazy" decoding="async" alt="${esc(t.altOn)}">
    </div>
    ${renderReads(reads)}
  </div>
</main>

${renderFooter({ lang, base })}

<script type="module" src="${base}assets/Site.js"></script>
</body>
</html>
`;
};

// ── 체험 페이지 ────────────────────────────────────────────────

// 추(clapper)·줄(cord)·방울(swing)의 위치와 추의 크기는 assets/Site.js 가 계산 결과로 바꾼다.
// 방울 둘레의 노란 테는 끌려 나온 방울이 판의 글씨나 테두리와 겹쳐도 모양이 뭉개지지 않게 한다.
const BELL_SVG = `<svg viewBox="-10 40 300 236" width="300" height="236" aria-hidden="true" focusable="false">
        <g class="waves" fill="none" stroke="#000000" stroke-width="7" stroke-linecap="round">
          <path d="M34 130 Q16 170 34 210"/>
          <path d="M14 118 Q-8 170 14 222"/>
          <path d="M246 130 Q264 170 246 210"/>
          <path d="M266 118 Q288 170 266 222"/>
        </g>
        <g id="swing" fill="none" stroke="#000000">
          <path d="M125 96 V78 a15 15 0 0 1 30 0 V96" stroke="#FFC800" stroke-width="26"/>
          <path d="M140 88 C88 88 62 122 61 172 C60 214 48 232 28 244 V256 H252 V244 C232 232 220 214 219 172 C218 122 192 88 140 88 Z" stroke="#FFC800" stroke-width="16"/>
          <path d="M125 96 V78 a15 15 0 0 1 30 0 V96" stroke-width="10"/>
          <path d="M140 88 C88 88 62 122 61 172 C60 214 48 232 28 244 V256 H252 V244 C232 232 220 214 219 172 C218 122 192 88 140 88 Z" fill="#000000" stroke="none"/>
          <circle cx="140" cy="172" r="64" fill="#FFC800" stroke="none"/>
          <line id="cord" x1="140" y1="104" x2="140" y2="172" stroke-width="6"/>
          <circle id="clapper" cx="140" cy="172" r="30" fill="#000000" stroke="none"/>
        </g>
      </svg>`;

const renderTry = (lang) => {
  const t = { ...HOME[lang], ...TRY[lang] };
  const base = '../../';
  const url = tryUrl(lang);

  const jsonLd = renderJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: t.appName,
    about: APP_REFERENCE,
    description: t.desc,
    url,
    inLanguage: lang,
    applicationCategory: 'MultimediaApplication',
    browserRequirements: 'Web Audio API, AudioWorklet',
    isAccessibleForFree: true,
    image: `${SITE_URL}assets/og.png`,
    publisher: PUBLISHER,
  });

  const levels = Object.keys(LEVELS).map((value, index) => {
    const checked = value === DEFAULT_LEVEL ? ' checked' : '';

    return `          <label><input type="radio" name="level" value="${value}"${checked}><span>${t.levels[index]}</span></label>`;
  });

  const reads = [
    { href: '../', label: ARTICLE_UI[lang].about },
    { href: `../${FAQ_SLUG}/`, label: FAQS[lang].headline },
    ...ARTICLES.filter((article) => article.lang === lang).map((article) => ({
      href: `../${article.slug}/`,
      label: article.headline,
    })),
  ];

  return `${renderHead({ lang, base, title: t.title, desc: t.desc, url, canonical: url, ogType: 'website', ogAlt: t.ogAlt, extra: `${renderAlternates(lang, tryUrl)}\n${jsonLd}\n<noscript><style>#controls,#guide{display:none}</style></noscript>` })}
<body>
${renderHeader({ lang, base, getPairedPath: () => 'try/' })}

<main class="roadside try">
  ${renderSign({
    lang,
    lines: t.h1,
    width: t.signWidth,
    picture: `<button class="bell" id="bell" type="button" disabled aria-label="${t.bellLabel}">
      ${BELL_SVG}
        </button>`,
  })}

  <div class="path">
    <p class="lede" id="guide">${t.lede}</p>
    <div id="controls">
      ${renderShakeButton(t)}
      <fieldset class="levels">
        <legend>${t.levelTitle}</legend>
        <div>
${levels.join('\n')}
        </div>
      </fieldset>
    </div>
    ${renderStatus(t)}
    <p>${t.how}</p>
    <p class="paid-note">${t.paidNote}</p>
    ${renderStores('try')}
    ${renderReads(reads)}
  </div>
</main>

${renderFooter({ lang, base })}

<script type="module" src="${base}assets/Site.js"></script>
</body>
</html>
`;
};

// ── 글 페이지 ──────────────────────────────────────────────────

const formatDate = (lang, date) => new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));

const renderByline = ({ lang, published, modified }) => {
  const ui = ARTICLE_UI[lang];
  const items = [`<time datetime="${published}">${ui.published(formatDate(lang, published))}</time>`];

  if (modified !== published) {
    items.push(`<time datetime="${modified}">${ui.modified(formatDate(lang, modified))}</time>`);
  }

  return `${OPERATOR_LABELS[lang]}${lang === 'ja' ? '、' : ', '}${items.join(', ')}`;
};

// 글과 질문 페이지가 함께 쓰는 뼈대. getPairedPath 는 세 언어가 짝을 이루는 페이지에만 준다.
const renderReading = ({ page, url, extra, getPairedPath = null, facts = '' }) => {
  // h1 은 줄바꿈을 다듬을 때만 따로 둔다
  const { lang, slug, published, modified, headline, h1 = headline, desc, sources, body } = page;
  const ui = ARTICLE_UI[lang];
  const base = '../../';

  const reads = [
    { href: '../', label: ui.about, text: ui.aboutText },
    { href: '../try/', label: TRY[lang].readLabel, text: TRY[lang].desc },
    ...(slug === FAQ_SLUG ? [] : [{ href: `../${FAQ_SLUG}/`, label: FAQS[lang].headline, text: FAQS[lang].desc }]),
    ...ARTICLES.filter((other) => other.lang === lang && other.slug !== slug).map((other) => ({
      href: `../${other.slug}/`,
      label: other.headline,
      text: other.desc,
    })),
  ];

  return `${renderHead({ lang, base, title: `${headline} | ${APP_NAME}`, desc, url, canonical: url, ogType: 'article', ogAlt: HOME[lang].ogAlt, extra })}
<body class="reading">
${renderHeader({ lang, base, getPairedPath, hasSign: false })}

<main>
  <article>
      <h1 class="headline">${h1}</h1>
      <p class="small">${renderByline({ lang, published, modified })}</p>
${body}

      <h2>${ui.sources}</h2>
      <ul class="sources">
${sources.map((key) => `        <li>${cite(key, SOURCE_LABELS[lang][key])}</li>`).join('\n')}
      </ul>
  </article>
${facts}
  <section aria-labelledby="cta-title">
    <h2 id="cta-title">${ui.ctaTitle}</h2>
    <p>${ui.ctaText}</p>
    ${renderStores(`${lang}-${slug}`)}
  </section>

  <section aria-labelledby="reads-title">
    <h2 id="reads-title">${HOME[lang].readsTitle}</h2>
    ${renderReads(reads)}
  </section>
</main>

${renderFooter({ lang, base })}
</body>
</html>
`;
};

// 글과 질문 페이지의 구조화 데이터가 함께 갖는 값. mainEntityOfPage 는 글에만 있고, 비어 있으면 결과에서 빠진다.
const getReadingData = ({ lang, desc, published, modified, sources, mainEntityOfPage }) => ({
  description: desc,
  inLanguage: lang,
  datePublished: published,
  dateModified: modified,
  mainEntityOfPage,
  about: APP_REFERENCE,
  image: `${SITE_URL}assets/og.png`,
  author: PUBLISHER,
  publisher: PUBLISHER,
  citation: sources.map((key) => SOURCES[key]),
});

// 짝 글은 언어마다 꼭 하나여야 hreflang 이 서로 맞는다
const getPaired = (pair, lang) => {
  const matches = ARTICLES.filter((article) => article.pair === pair && article.lang === lang);

  if (matches.length !== 1) {
    throw new Error(`짝 글은 언어마다 하나여야 해요: pair ${pair}, 언어 ${lang}, ${matches.length}개`);
  }

  return matches[0];
};

const renderArticle = (article) => {
  const url = articleUrl(article);

  const jsonLd = renderJsonLd({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.headline,
    ...getReadingData({ ...article, mainEntityOfPage: url }),
  });

  if (!article.pair) {
    return renderReading({ page: article, url, extra: jsonLd });
  }

  const alternates = renderAlternates(article.lang, (lang) => articleUrl(getPaired(article.pair, lang)));

  return renderReading({ page: article, url, extra: `${alternates}\n${jsonLd}`, getPairedPath: (lang) => `${getPaired(article.pair, lang).slug}/` });
};

// ── 질문과 답 페이지 ───────────────────────────────────────────

const stripTags = (html) => html.replace(/<[^>]+>/g, '');

const renderFaq = (lang) => {
  const faq = FAQS[lang];
  const url = faqUrl(lang);
  const campaign = `${lang}-${FAQ_SLUG}`;

  const body = faq.questions
    .map(({ question, answers }) => `
      <h2>${question}</h2>
${answers.map((answer) => `      <p>${answer}</p>`).join('\n')}`)
    .join('\n');

  const page = { ...faq, lang, slug: FAQ_SLUG, published: FAQ_PUBLISHED, modified: FAQ_MODIFIED, body };

  const jsonLd = renderJsonLd({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    name: faq.headline,
    url,
    ...getReadingData(page),
    mainEntity: faq.questions.map(({ question, answers }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: joinTitle(lang, answers.map(stripTags)) },
    })),
  });

  const items = [
    ...faq.facts,
    `${faq.storesLabel}<a href="${esc(appStoreUrl(campaign))}">App Store</a>, <a href="${esc(playUrl(campaign))}">Google Play</a>`,
    `${faq.tryLabel}<a href="../try/">${TRY[lang].readLabel}</a>`,
  ];

  const facts = `
  <section aria-labelledby="facts-title">
    <h2 id="facts-title">${faq.factsTitle}</h2>
    <ul>
${items.map((item) => `      <li>${item}</li>`).join('\n')}
    </ul>
  </section>
`;

  return renderReading({ page, url, extra: `${renderAlternates(lang, faqUrl)}\n${jsonLd}`, getPairedPath: () => `${FAQ_SLUG}/`, facts });
};

// ── 루트: 언어 페이지로 보낸다 ─────────────────────────────────

// 루트의 canonical 은 x-default 인 /en/ 이다. 검색 결과에는 언어 페이지만 나오게 하려는 것이라 사이트맵에도 넣지 않는다.
const renderRoot = () => {
  const t = HOME[DEFAULT_LANG];

  const verification = `<meta name="google-site-verification" content="${GOOGLE_SITE_VERIFICATION}">`;

  const redirect = `<script>
(() => {
  const LANGS = ${JSON.stringify(LANGS)};
  const params = new URLSearchParams(location.search);
  const requested = params.get('lang');
  const preferred = (navigator.languages || [navigator.language || '']).map((tag) => tag.toLowerCase().slice(0, 2));
  const lang = LANGS.includes(requested) ? requested : preferred.find((code) => LANGS.includes(code)) || '${DEFAULT_LANG}';

  params.delete('lang');

  const query = params.toString();

  location.replace(\`./\${lang}/\${query ? \`?\${query}\` : ''}\${location.hash}\`);
})();
</script>`;

  const choices = LANGS.map((code) => `      <li><a class="store" href="./${code}/" hreflang="${code}" lang="${code}"><b>${LANG_NAMES[code]}</b></a></li>`);

  return `${renderHead({ lang: DEFAULT_LANG, base: './', title: t.title, desc: t.desc, url: homeUrl(DEFAULT_LANG), canonical: homeUrl(DEFAULT_LANG), ogType: 'website', ogAlt: t.ogAlt, extra: `${verification}\n${redirect}` })}
<body>
<main class="crossroads">
  ${renderSign({ lang: DEFAULT_LANG, lines: [APP_NAME], width: 3.75, picture: `<div class="bell">${BEAR_SVG}</div>` })}
  <nav aria-label="Language">
    <ul class="choose">
${choices.join('\n')}
    </ul>
  </nav>
</main>
</body>
</html>
`;
};

// ── 404: 없는 주소 ─────────────────────────────────────────────

// GitHub Pages 가 깊이와 상관없이 모든 없는 주소에 이 파일을 보여 주므로 주소를 모두 절대주소로 쓴다.
const renderNotFound = () => {
  const choices = LANGS.map((code) => `      <li><a class="store" href="${homeUrl(code)}" hreflang="${code}" lang="${code}"><b>${LANG_NAMES[code]}</b></a></li>`);

  return `<!doctype html>
<html lang="${DEFAULT_LANG}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found | ${APP_NAME}</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#FFFFFF">
<link rel="icon" type="image/png" sizes="48x48" href="${SITE_URL}favicon.png">
${renderFonts(DEFAULT_LANG)}
<link rel="stylesheet" href="${SITE_URL}assets/Site.css">
</head>
<body>
<main class="crossroads">
  ${renderSign({ lang: DEFAULT_LANG, lines: ['Page', 'not found'], width: 4.6, picture: `<div class="bell">${BEAR_SVG}</div>` })}
  <p>Choose a language to go to the home page.</p>
  <nav aria-label="Language">
    <ul class="choose">
${choices.join('\n')}
    </ul>
  </nav>
</main>
</body>
</html>
`;
};

// ── 사이트맵 ───────────────────────────────────────────────────

const renderSitemap = () => {
  const pages = [
    ...LANGS.map((lang) => ({ url: homeUrl(lang), modified: HOME_MODIFIED })),
    ...LANGS.map((lang) => ({ url: tryUrl(lang), modified: TRY_MODIFIED })),
    ...ARTICLES.map((article) => ({ url: articleUrl(article), modified: article.modified })),
    ...LANGS.map((lang) => ({ url: faqUrl(lang), modified: FAQ_MODIFIED })),
    { url: `${SITE_URL}privacy/`, modified: PRIVACY_MODIFIED },
    { url: `${SITE_URL}terms/`, modified: TERMS_MODIFIED },
  ];

  const dated = pages.map(({ url, modified }) => `  <url><loc>${url}</loc><lastmod>${modified}</lastmod></url>`);

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${dated.join('\n')}
</urlset>
`;
};

// ── llms.txt ───────────────────────────────────────────────────

const renderLlmsTxt = () => {
  const renderLink = ({ title, url, desc }) => `- [${title}](${url})${desc ? `: ${desc}` : ''}`;

  const sections = LANGS.map((lang) => {
    const links = [
      { title: HOME[lang].title, url: homeUrl(lang), desc: HOME[lang].desc },
      { title: TRY[lang].title, url: tryUrl(lang), desc: TRY[lang].desc },
      { title: FAQS[lang].headline, url: faqUrl(lang), desc: FAQS[lang].desc },
      ...ARTICLES.filter((article) => article.lang === lang).map((article) => ({
        title: article.headline,
        url: articleUrl(article),
        desc: article.desc,
      })),
    ];

    return `## Pages in ${LLMS_LANG_NAMES[lang]}

${links.map(renderLink).join('\n')}
`;
  });

  const policies = [
    { title: HOME.en.privacy, url: `${SITE_URL}privacy/` },
    { title: HOME.en.terms, url: `${SITE_URL}terms/` },
  ];

  return `# ${APP_NAME}

> ${LLMS_SUMMARY}

## Facts

${[...LLMS_FACTS.map((fact) => `- ${fact}`), `- Download: [App Store](${appStoreUrl('llms')}), [Google Play](${playUrl('llms')})`].join('\n')}

${sections.join('\n')}
## Policies (English, Korean, Japanese)

${policies.map(renderLink).join('\n')}
`;
};

// ── 워클릿 ─────────────────────────────────────────────────────

// AudioWorklet 안의 import 를 지원하지 않는 브라우저가 있어, 합성 코드를 베끼지 않고 BellPhysics.js 에서 export 만 떼어 이어 붙인다.
const renderWorklet = () => {
  const physics = readFileSync(join(ROOT, 'assets/BellPhysics.js'), 'utf8').replaceAll(/^export (?=const |class )/gm, '');
  const processor = readFileSync(join(ROOT, 'tools/BellWorkletProcessor.js'), 'utf8');

  if (/^(import|export)\b/m.test(physics)) {
    throw new Error('assets/BellPhysics.js 에는 import 와 `export const`·`export class` 밖의 export 를 쓸 수 없어요');
  }

  return `// tools/BuildSite.mjs 가 assets/BellPhysics.js 와 tools/BellWorkletProcessor.js 로 만든 파일. 직접 고치지 않는다.\n\n${physics}\n${processor}`;
};

// ── 쓰기 ───────────────────────────────────────────────────────

const write = (path, content) => {
  const target = join(OUTPUT, path);

  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  console.log(path);
};

write('index.html', renderRoot());
write('404.html', renderNotFound());
LANGS.forEach((lang) => write(`${lang}/index.html`, renderHome(lang)));
LANGS.forEach((lang) => write(`${lang}/try/index.html`, renderTry(lang)));
ARTICLES.forEach((article) => write(`${article.lang}/${article.slug}/index.html`, renderArticle(article)));
LANGS.forEach((lang) => write(`${lang}/${FAQ_SLUG}/index.html`, renderFaq(lang)));
write('sitemap.xml', renderSitemap());
write('llms.txt', renderLlmsTxt());
write('assets/BellWorklet.js', renderWorklet());
