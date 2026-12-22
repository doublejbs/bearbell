// 소개 사이트 생성기 (의존성 없음)
//   실행: node tools/BuildSite.mjs [출력 폴더]   (출력 폴더를 빼면 사이트를 덮어쓴다)
//   테스트: node --test tools/__tests__/
// index.html, ko/, en/, ja/, sitemap.xml, assets/BellWorklet.js 를 덮어쓴다. 결과물도 함께 커밋하고 직접 고치지 않는다.
// privacy/ 와 나머지 assets/ 는 건드리지 않는다.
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
// 소개 페이지를 고친 날 (사이트맵). 글의 날짜는 ARTICLES 의 published·modified 에 둔다.
const HOME_MODIFIED = '2026-12-22';
const TRY_MODIFIED = '2026-12-22';

const SITE_URL = 'https://doublejbs.github.io/bearbell/';
const APP_STORE_ID = '6819491691';
const PLAY_PACKAGE = 'com.doublejbs.bearbell';
const SUPPORT_URL = 'https://github.com/doublejbs/bearbell/issues';
const OPERATOR = '마그마';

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
    desc: '폰을 흔들거나 걸으면 울리는 곰방울 앱이에요. 산에서 사람이 있다는 걸 소리로 알려요. 무료로 받아 2분씩 체험할 수 있고, 광고와 구독이 없어요.',
    h1: `걸으면 울리는 곰방울 앱 ${APP_NAME}`,
    lede: '폰을 흔들거나 들고 걸으면 방울이 울려요. 산에서 사람이 있다는 걸 소리로 알리는 앱이에요.',
    trial: '무료 다운로드 · 앱 화면을 켠 상태에서 한 번에 2분 무료 체험',
    langLabel: '언어',
    bellLabel: '방울 울리기',
    hint: '곰을 눌러 소리를 들어보세요',
    shake: '흔들어 보기',
    shakeOn: '끄기',
    noSensor: '움직임 센서 값이 들어오지 않아요. 곰을 눌러서 들어 보세요.',
    unsupported: '이 브라우저에서는 소리를 낼 수 없어요.',
    retry: '소리를 준비하지 못했어요. 다시 눌러 주세요.',
    tryLink: '방울 속 추가 움직이는 모습 보기',
    shakeReady: '폰을 흔들면 방울이 울려요.',
    shakeDenied: '동작 접근이 허용되지 않았어요. 곰을 눌러서도 들을 수 있어요.',
    ogAlt: `${APP_NAME} 곰 얼굴과 양옆으로 퍼지는 소리 물결`,
    paid: '평생 이용권',
    howTitle: '사용 방법',
    steps: [
      ['켜고 흔들어 보기', '앱을 열고 방울을 켠 다음 폰을 흔들어 보세요. 화면을 켠 상태에서 한 번에 2분까지 무료로 울려요.'],
      ['주머니에 넣기', '평생 이용권이 있으면 화면을 끄고 주머니나 가방에 넣어도 울려요.', true],
      ['걷기', '걸으면 폰이 흔들려 방울이 울려요. 가까이에 사람이 있다는 걸 소리로 알려요.'],
    ],
    altOff: `꺼져 있는 ${APP_NAME} 무료 체험 화면. '폰을 흔들어 보세요'라는 안내와 켜기 버튼이 있어요`,
    altOn: `켜져 있는 ${APP_NAME} 평생 이용권 화면. 곰 주위로 소리 물결이 퍼지고 '흔들면 울려요'라고 표시돼요`,
    shotsNote: '왼쪽은 무료 체험, 오른쪽은 평생 이용권 화면이에요. 일부 문구는 다를 수 있어요.',
    featTitle: '기능',
    features: [
      ['움직임에 맞춰 울려요', '폰의 움직임으로 추가 방울 벽에 부딪히는 순간을 계산해 소리를 내요. 세게 흔들면 크게, 살살 흔들면 작게 울려요.'],
      ['울림 정도 3단계', '짤랑짤랑, 딸랑, 조용히 중에서 고르세요. 걸음걸이와 폰을 넣어 두는 위치에 맞게 얼마나 쉽게 울릴지 정할 수 있어요.'],
      ['화면을 꺼도 울려요', '폰을 잠그고 주머니에 넣어도 걸음에 맞춰 계속 울려요.', true],
      ['잠금화면이나 알림에서 끄고 켜기', 'iPhone은 잠금화면, Android는 알림에서 끄고 켜요. 대피소처럼 조용해야 하는 곳에서 앱을 열지 않아도 돼요.', true],
      ['위치 권한도 계정도 필요 없어요', '광고와 구독이 없고 데이터를 수집하지 않아요.'],
    ],
    plansTitle: '무료 체험과 평생 이용권',
    freeTitle: '무료',
    freeText: '앱 화면을 켠 상태에서 한 번에 2분 동안 울려요. 흔들어 보면서 소리와 울림 정도를 확인해 보세요.',
    paidTitle: '평생 이용권',
    paidText: '한 번 결제하면 시간 제한 없이 쓸 수 있어요. 화면을 끄고 주머니에 넣어도 울리고, 잠금화면(iPhone)이나 알림(Android)에서 끄고 켤 수 있어요.',
    noteTitle: '산에 가기 전에 알아 두세요',
    notes: [
      '이 앱은 곰을 쫓는 도구가 아니에요. 사람이 있다는 걸 알리는 보조 수단이고 안전을 보장하지 않아요. 실물 방울이나 곰 스프레이를 대신할 수도 없어요.',
      '앱 방울의 효과를 검증한 연구는 찾지 못했어요. 산행할 때는 현지 안내와 안전 수칙을 먼저 따라 주세요.',
    ],
    readsTitle: '더 읽어 보기',
    privacy: '개인정보처리방침',
    support: '문의',
  },
  en: {
    title: `Bear bell app ${APP_NAME} | Rings as you walk`,
    desc: 'A bear bell app for your phone. It rings when you walk or shake it, letting others on the trail know you are there. Free to try, with no ads or subscription.',
    h1: `Bear bell app ${APP_NAME}: it rings as you walk`,
    lede: 'Shake your phone or walk with it and the bell rings, so the sound tells others that a person is nearby.',
    trial: 'Free download · Try it free for 2 minutes at a time with the app on screen',
    langLabel: 'Language',
    bellLabel: 'Ring the bell',
    hint: 'Tap the bear to hear it',
    shake: 'Try shaking',
    shakeOn: 'Turn off',
    noSensor: 'No motion data is coming in. Tap the bear to hear it.',
    unsupported: 'This browser can’t play the bell.',
    retry: 'The sound didn’t start. Please try again.',
    tryLink: 'See the clapper move inside the bell',
    shakeReady: 'Shake your phone to ring the bell.',
    shakeDenied: 'Motion access wasn’t allowed, but you can still tap the bear.',
    ogAlt: `The ${APP_NAME} bear face with sound waves on both sides`,
    paid: 'Lifetime unlock',
    howTitle: 'How it works',
    steps: [
      ['Turn it on and shake', 'Open the app, turn the bell on and give your phone a shake. It rings free for up to 2 minutes at a time while the app is on screen.'],
      ['Put it in your pocket', 'With the lifetime unlock, it keeps ringing in a pocket or bag with the screen off.', true],
      ['Walk', 'Walking moves the phone and rings the bell, a sign that someone is nearby.'],
    ],
    altOff: `${APP_NAME} free trial, turned off, showing Shake your phone and the Turn on button`,
    altOn: `${APP_NAME} with the lifetime unlock, turned on, showing Shake to ring with sound waves around the bear`,
    shotsNote: 'Left: free trial. Right: lifetime unlock. Some wording may differ.',
    featTitle: 'What it does',
    features: [
      ['Rings with your movement', 'The app uses your phone’s motion to work out when a clapper would hit the wall of a bell, and plays the sound at that moment. Shake harder and it rings louder.'],
      ['Three ringing levels', 'Choose Jingle, Ding or Quiet to set how easily the bell rings for your stride and where you carry your phone.'],
      ['Rings with the screen off', 'Lock your phone, put it in your pocket and it keeps ringing as you move.', true],
      ['On and off without opening the app', 'Use the Lock Screen on iPhone or the notification on Android when you need quiet, such as in a mountain hut.', true],
      ['No location access, no account', 'There are no ads or subscriptions, and the app collects no data.'],
    ],
    plansTitle: 'Free trial and lifetime unlock',
    freeTitle: 'Free',
    freeText: 'The bell rings for 2 minutes at a time while the app is on screen. Shake it and see how it sounds and how easily it rings.',
    paidTitle: 'Lifetime unlock',
    paidText: 'Pay once and the time limit is gone. The bell keeps ringing in your pocket with the screen off, and you can turn it on or off from the Lock Screen (iPhone) or the notification (Android).',
    noteTitle: 'Before you head out',
    notes: [
      'This app does not repel bears. It is an aid that lets others know a person is there, and it does not guarantee your safety. It does not replace a physical bell or bear spray.',
      'We have not found any study that tested whether a bell app works. Follow local guidance and safety rules first.',
    ],
    readsTitle: 'Read more',
    privacy: 'Privacy policy',
    support: 'Support',
  },
  ja: {
    title: `熊鈴アプリ ${APP_NAME}｜歩くと鳴る、振ると鳴る`,
    desc: 'スマホを振ったり、持って歩いたりすると鳴る熊鈴アプリです。山で人がいることを音で知らせます。無料で2分ずつ試せて、広告もサブスクもありません。',
    h1: `歩くと鳴る熊鈴アプリ ${APP_NAME}`,
    lede: 'スマホを振ったり、持って歩いたりすると鈴が鳴ります。山で人がいることを音で知らせるアプリです。',
    trial: '無料ダウンロード・アプリの画面を表示した状態で1回2分の無料体験',
    langLabel: '言語',
    bellLabel: '鈴を鳴らす',
    hint: 'クマをタップすると音を聞けます',
    shake: '振ってみる',
    shakeOn: 'オフにする',
    noSensor: 'モーションセンサーの値を受け取れません。クマをタップして聞いてみてください。',
    unsupported: 'このブラウザでは音を出せません。',
    retry: '音を準備できませんでした。もう一度押してみてください。',
    tryLink: '鈴の中の振り子が動く様子を見る',
    shakeReady: 'スマホを振ると鈴が鳴ります。',
    shakeDenied: 'モーションへのアクセスが許可されませんでした。クマをタップしても音を聞けます。',
    ogAlt: `${APP_NAME} のクマの顔と、左右に広がる音の波`,
    paid: '買い切り版',
    howTitle: '使い方',
    steps: [
      ['オンにして振ってみる', 'アプリを開いて鈴をオンにし、スマホを振ってみてください。画面を表示した状態で、1回2分まで無料で鳴ります。'],
      ['ポケットに入れる', '買い切り版なら、画面を消してポケットやバッグに入れても鳴ります。', true],
      ['歩く', '歩くとスマホが揺れて鈴が鳴り、近くに人がいることを音で知らせます。'],
    ],
    altOff: `オフの状態の ${APP_NAME} の無料体験画面。「スマホを振ってみてください」という案内と「オンにする」ボタンがあります`,
    altOn: `オンの状態の ${APP_NAME} の買い切り版の画面。クマのまわりに音の波が広がり「振ると鳴ります」と表示されています`,
    shotsNote: '左は無料体験、右は買い切り版の画面です。一部の文言は異なる場合があります。',
    featTitle: '特長',
    features: [
      ['動きに合わせて鳴ります', 'スマホの動きから、鈴の中の振り子が壁に当たる瞬間を計算して音を出します。強く振れば大きく、軽く振れば小さく鳴ります。'],
      ['鳴りやすさは3段階', 'チリンチリン、チリン、静かの3段階です。歩き方やスマホを入れる場所に合わせて選べます。'],
      ['画面を消しても鳴ります', 'ロックしてポケットに入れたままでも、動きに合わせて鳴り続けます。', true],
      ['ロック画面や通知からオン・オフ', 'iPhone はロック画面、Android は通知から操作できます。山小屋など静かにしたい場所で、アプリを開く必要がありません。', true],
      ['位置情報もアカウントも不要', '広告もサブスクもなく、データを収集しません。'],
    ],
    plansTitle: '無料体験と買い切り版',
    freeTitle: '無料',
    freeText: 'アプリの画面を表示した状態で、1回2分まで鳴ります。実際に振って、音と鳴りやすさを確かめてみてください。',
    paidTitle: '買い切り版',
    paidText: '一度の購入で、時間の制限なく使えます。画面を消してポケットに入れても鳴り、ロック画面（iPhone）や通知（Android）からオン・オフできます。',
    noteTitle: '山へ行く前に',
    notes: [
      'このアプリはクマを追い払う道具ではありません。人がいることを知らせる補助手段であり、安全を保証するものではありません。本物の熊鈴やクマ撃退スプレーの代わりにもなりません。',
      'アプリの鈴の効果を検証した研究は見つかりませんでした。登山の際は、現地の案内と安全ルールを優先してください。',
    ],
    readsTitle: 'あわせて読みたい',
    privacy: 'プライバシーポリシー',
    support: 'サポート',
  },
};

// ── 체험 페이지 문구 ───────────────────────────────────────────

// levels 는 앱 문구(src/i18n/Translations.ts 의 sensitivity.labels)와 같게 둔다. 순서는 LEVELS(high, mid, low)와 같다.
const TRY = {
  ko: {
    title: `브라우저에서 울려 보는 곰방울 | ${APP_NAME}`,
    desc: '설치하지 않고 방울을 울려 보세요. 방울을 누르거나 끌거나 폰을 흔들면, 추가 벽에 부딪히는 순간을 계산해 소리를 내요.',
    h1: '방울을 울려 보세요',
    lede: '방울을 누르거나, 잡고 빠르게 흔들어 보세요.',
    ledeTouch: '‘흔들어 보기’를 누르고 폰을 흔들어도 돼요.',
    shakeDenied: '동작 접근이 허용되지 않았어요. 방울을 누르거나 끌어서도 울릴 수 있어요.',
    noSensor: '움직임 센서 값이 들어오지 않아요. 방울을 누르거나 끌어 보세요.',
    levelTitle: '울림 정도',
    levels: ['짤랑짤랑', '딸랑', '조용히'],
    howTitle: '소리가 나는 원리',
    how: [
      '폰이나 손의 움직임을 가속도로 바꿔 방울 속 추의 움직임을 계산해요. 추는 1초에 네 번쯤 흔들리는 진자처럼 움직여서, 방울이 갑자기 움직이면 뒤처졌다가 벽에 부딪혀요.',
      '추가 벽에 닿으면 튕겨 나와요. 이때 부딪힌 속도가 소리의 세기를 정해요. 빠르게 부딪히면 크고 밝게, 느리게 부딪히면 작게 울리고, 아주 느리면 소리가 나지 않아요.',
      '녹음을 재생하지 않아요. 부딪힐 때마다 높이가 다른 다섯 가지 울림을 더해 소리를 만들어요. 높은 울림은 빨리 사라지고 낮은 울림은 오래 남아요.',
      '울림 정도를 바꾸면 추와 벽 사이의 간격, 추가 잦아드는 빠르기, 튕기는 정도가 달라져요.',
    ],
    appTitle: '앱과 다른 점',
    limit: '브라우저 센서는 앱보다 느리고 화면이 켜져 있어야 해서, 앱과 느낌이 조금 다를 수 있어요.',
    sensor: '센서 값은 소리를 계산하는 데만 쓰고, 저장하거나 기기 밖으로 보내지 않아요.',
    paidFeatures: [
      ['화면이 꺼져도 울리기', '앱에서는 화면을 끄고 주머니나 가방에 넣어도 걸음에 맞춰 울려요.'],
      ['잠금화면이나 알림에서 끄기', 'iPhone은 잠금화면, Android는 알림에서 앱을 열지 않고 끄고 켜요.'],
    ],
    ctaTitle: '앱으로 산에서 써 보세요',
    readLabel: '브라우저에서 방울 울려 보기',
  },
  en: {
    title: `Ring a bear bell in your browser | ${APP_NAME}`,
    desc: 'Try the bell without installing anything. Tap it, drag it or shake your phone, and the page works out when the clapper hits the wall and makes the sound.',
    h1: 'Ring the bell',
    lede: 'Tap the bell, or grab it and shake it quickly.',
    ledeTouch: 'You can also tap Try shaking and shake your phone.',
    shakeDenied: 'Motion access wasn’t allowed, but you can still tap or drag the bell.',
    noSensor: 'No motion data is coming in. Try tapping or dragging the bell.',
    levelTitle: 'Ringing level',
    levels: ['Jingle', 'Ding', 'Quiet'],
    howTitle: 'How the sound is made',
    how: [
      'The page turns the movement of your phone or your hand into acceleration and works out how the clapper inside the bell moves. The clapper behaves like a pendulum that swings about four times a second, so when the bell moves suddenly it lags behind and hits the wall.',
      'When the clapper reaches the wall, it bounces off. The speed of that impact sets the sound. A fast hit is loud and bright, a slow one is soft, and a very slow one makes no sound.',
      'No recording is played. Each hit adds energy to five tones of different pitch. The high ones fade quickly and the low ones ring on.',
      'Changing the ringing level changes the gap between the clapper and the wall, how fast the clapper settles and how much it bounces.',
    ],
    appTitle: 'How the app differs',
    limit: 'Browser sensors are slower than the app’s and only work while the screen is on, so it may feel a little different from the app.',
    sensor: 'Sensor readings are used only to work out the sound. They are not saved and never leave your device.',
    paidFeatures: [
      ['Ringing with the screen off', 'In the app, the bell keeps ringing as you walk with your phone locked in a pocket or bag.'],
      ['Turning it off from the Lock Screen or notification', 'Turn the bell on or off without opening the app, from the Lock Screen on iPhone or the notification on Android.'],
    ],
    ctaTitle: 'Take it on the trail',
    readLabel: 'Ring the bell in your browser',
  },
  ja: {
    title: `ブラウザで鳴らせる熊鈴｜${APP_NAME}`,
    desc: 'インストールせずに鈴を鳴らせます。鈴をタップしたり、つかんで動かしたり、スマホを振ったりすると、振り子が壁に当たる瞬間を計算して音を出します。',
    h1: '鈴を鳴らしてみましょう',
    lede: '鈴をタップするか、つかんで素早く振ってください。',
    ledeTouch: '「振ってみる」をタップしてスマホを振っても鳴ります。',
    shakeDenied: 'モーションへのアクセスが許可されませんでした。鈴をタップしたり、つかんで動かしたりしても鳴らせます。',
    noSensor: 'モーションセンサーの値を受け取れません。鈴をタップするか、つかんで動かしてみてください。',
    levelTitle: '鳴りやすさ',
    levels: ['チリンチリン', 'チリン', '静か'],
    howTitle: '音が鳴るしくみ',
    how: [
      'スマホや手の動きを加速度に変えて、鈴の中の振り子の動きを計算します。振り子は1秒に4回ほど揺れる動きをするので、鈴が急に動くと遅れてついていき、壁に当たります。',
      '振り子は壁に当たると跳ね返ります。このときの速さで音の強さが決まります。速く当たると大きく明るい音、ゆっくり当たると小さな音になり、ごくゆっくり当たったときは鳴りません。',
      '録音は再生していません。当たるたびに、高さの違う5つの響きを足し合わせて音を作ります。高い響きは早く消え、低い響きは長く残ります。',
      '鳴りやすさを変えると、振り子と壁の間隔、揺れが収まる速さ、跳ね返り方が変わります。',
    ],
    appTitle: 'アプリとの違い',
    limit: 'ブラウザのセンサーの更新はアプリより遅く、画面がついている間しか使えないため、アプリとは鳴り方が少し違うことがあります。',
    sensor: 'センサーの値は音の計算にだけ使い、保存したり端末の外に送ったりしません。',
    paidFeatures: [
      ['画面を消しても鳴る', 'アプリなら、画面を消してポケットやバッグに入れても、歩く動きに合わせて鳴ります。'],
      ['ロック画面や通知からオフにする', 'iPhone はロック画面、Android は通知から、アプリを開かずにオン・オフできます。'],
    ],
    ctaTitle: 'アプリで山へ',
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

const ARTICLES = [
  {
    lang: 'ko',
    slug: 'bear-bell-effect',
    published: '2026-12-22',
    modified: '2026-12-22',
    headline: '곰방울 효과, 정말 있을까',
    desc: '곰방울이 정말 도움이 되는지 일본 환경성, 미국 국립공원관리청, 관찰 연구, 지리산의 곰 주의 종을 근거로 살펴봤어요. 앱 방울의 한계도 함께 적었어요.',
    sources: ['env', 'nps', 'glacier', 'yellowstone', 'jope', 'jirisan'],
    body: `
      <p class="lead">곰방울은 곰을 쫓는 도구가 아니에요. 사람이 있다는 걸 미리 알려 갑자기 마주치는 일을 줄이려고 써요. 도움이 될 수 있다는 관찰 연구가 있지만, 미국 국립공원관리청은 효과적인 경고 수단이 아니라고 봐요. 방울 하나만 믿고 걷기에는 근거가 부족해요.</p>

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
    lang: 'ja',
    slug: 'kumasuzu-app',
    published: '2026-12-22',
    modified: '2026-12-22',
    headline: '熊鈴アプリと本物の熊鈴の違い',
    desc: '熊鈴アプリと本物の熊鈴は何が違うのか。電池、圏外での動作、オン・オフのしやすさ、山小屋でのマナーに分けて、アプリの弱点も含めて整理しました。',
    sources: ['env', 'yellowstone'],
    body: `
      <p class="lead">熊鈴を持つなら、電池のいらない本物が基本です。ただし、鈴だけに頼らないでください。熊鈴アプリは、本物の鈴に加えて使う補助と考えてください。どちらも人がいることを知らせるもので、クマを追い払う道具ではありません。</p>

      <h2>違いのまとめ</h2>
      <table>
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
    published: '2026-12-22',
    modified: '2026-12-22',
    headline: '熊鈴の効果と限界',
    desc: '熊鈴に効果はあるのか。携帯を勧める環境省の事務所、効果に否定的な米国の国立公園局、グリズリーの観察研究をもとに、熊鈴でできることと限界をまとめました。',
    sources: ['env', 'nps', 'glacier', 'yellowstone', 'jope', 'jirisan'],
    body: `
      <p class="lead">熊鈴は、人がいることを早めに知らせて、クマと突然出会うことを減らすための道具です。クマを追い払うものではありません。役に立つ可能性を示す観察研究はありますが、米国の国立公園局は効果的な警告にならないとしています。鈴だけに頼らず、ほかの対策と組み合わせてください。</p>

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
    lang: 'en',
    slug: 'do-bear-bells-work',
    published: '2026-12-22',
    modified: '2026-12-22',
    headline: 'Do bear bells work?',
    desc: 'The U.S. National Park Service says bear bells are not an effective warning. Here is what it recommends instead, what one field study found, and where bells fall short.',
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
const articleUrl = (article) => `${homeUrl(article.lang)}${article.slug}/`;

const appStoreUrl = (campaign) => {
  const base = `https://apps.apple.com/app/id${APP_STORE_ID}`;

  if (!APP_STORE_PT) {
    return base;
  }

  if (campaign.length > APP_STORE_CT_MAX) {
    throw new Error(`App Store 캠페인 이름이 ${APP_STORE_CT_MAX}자를 넘어요: ${campaign}`);
  }

  return `${base}?pt=${encodeURIComponent(APP_STORE_PT)}&ct=${encodeURIComponent(campaign)}&mt=8`;
};

const playUrl = (campaign) => {
  const referrer = `utm_source=web&utm_medium=landing&utm_campaign=${campaign}`;

  return `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}&referrer=${encodeURIComponent(referrer)}`;
};

const renderStores = (campaign) => `<div class="stores">
      <a class="store" data-store="ios" href="${esc(appStoreUrl(campaign))}"><b>App Store</b></a>
      <a class="store" data-store="android" href="${esc(playUrl(campaign))}"><b>Google Play</b></a>
    </div>`;

const renderFonts = (lang) => {
  const families = ['Gowun+Batang:wght@700'];

  if (lang === 'ja') {
    families.push('Shippori+Mincho+B1:wght@700', 'Zen+Kaku+Gothic+New:wght@400;500');
  } else {
    families.push('IBM+Plex+Sans+KR:wght@400;500;600');
  }

  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((family) => `family=${family}`).join('&amp;')}&amp;display=swap">`;
};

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
<meta name="theme-color" content="#F2EDE1">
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
${renderFonts(lang)}
<link rel="stylesheet" href="${base}assets/Site.css">
${extra}
</head>`;

// 세 언어가 짝을 이루는 페이지의 hreflang
const renderAlternates = (lang, getUrl) => [
  ...LANGS.map((code) => `<link rel="alternate" hreflang="${code}" href="${getUrl(code)}">`),
  `<link rel="alternate" hreflang="x-default" href="${getUrl(DEFAULT_LANG)}">`,
  ...LANGS.filter((code) => code !== lang).map((code) => `<meta property="og:locale:alternate" content="${OG_LOCALES[code]}">`),
].join('\n');

// pairedPath: 언어를 바꿔도 같은 페이지로 가는 경로. 짝이 없는 글은 비워서 홈으로 보낸다.
const renderHeader = ({ lang, base, isHome = false, pairedPath = '' }) => {
  const items = LANGS.map((code) => {
    const current = code === lang ? ` aria-current="${isHome || pairedPath ? 'page' : 'true'}"` : '';

    return `      <li><a href="${base}${code}/${pairedPath}" hreflang="${code}" lang="${code}"${current}>${LANG_NAMES[code]}</a></li>`;
  });

  const brand = isHome ? '' : `\n  <a class="brand" href="${base}${lang}/">${APP_NAME}</a>`;

  return `<header class="wrap top">${brand}
  <nav aria-label="${HOME[lang].langLabel}">
    <ul class="langs">
${items.join('\n')}
    </ul>
  </nav>
</header>`;
};

const renderFooter = ({ lang, base }) => `<footer>
  <div class="wrap">
    <a href="${base}privacy/#${lang}">${HOME[lang].privacy}</a>
    <a href="${SUPPORT_URL}">${HOME[lang].support}</a>
    <span class="copy">© 2026 ${OPERATOR}</span>
  </div>
</footer>`;

const renderReads = (links) => `<ul class="reads">
${links.map(({ href, label, text }) => `        <li><a href="${href}">${label}</a><p>${text}</p></li>`).join('\n')}
      </ul>`;

const PUBLISHER = { '@type': 'Organization', name: OPERATOR, url: SITE_URL };

// ── 소개 페이지 ────────────────────────────────────────────────

const BEAR_SVG = `<svg viewBox="-10 60 300 200" width="300" height="200" aria-hidden="true" focusable="false">
        <g class="waves" fill="none" stroke="#B8862B" stroke-width="3" stroke-linecap="round">
          <path d="M34 130 Q16 170 34 210"/>
          <path d="M14 118 Q-8 170 14 222"/>
          <path d="M246 130 Q264 170 246 210"/>
          <path d="M266 118 Q288 170 266 222"/>
        </g>
        <g class="face">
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
        </g>
      </svg>`;

// HOME[lang].features 와 같은 순서
const FEATURE_ICONS = [
  '<path d="M14 3.5v2"/><path d="M8 19.5V13a6 6 0 0 1 12 0v6.5l2 2.5H6z"/><path d="M11.5 22a2.5 2.5 0 0 0 5 0"/>',
  '<path d="M4 8h20M4 14h20M4 20h20"/><circle cx="9" cy="8" r="2.4" fill="#F2EDE1"/><circle cx="17" cy="14" r="2.4" fill="#F2EDE1"/><circle cx="12" cy="20" r="2.4" fill="#F2EDE1"/>',
  '<rect x="7" y="2.5" width="14" height="23" rx="3"/><path d="M12 5.5h4"/><path d="M16.5 12.2a3.6 3.6 0 1 1-4.3 4.3 3 3 0 0 0 4.3-4.3z"/>',
  '<rect x="5.5" y="12" width="17" height="13" rx="2.5"/><path d="M9.5 12V8.5a4.5 4.5 0 0 1 9 0V12"/><path d="M14 17.2v3"/>',
  '<path d="M14 3 5 6.5v6.8c0 5.4 3.8 9.6 9 11.7 5.2-2.1 9-6.3 9-11.7V6.5z"/><path d="m10 14 3 3 5.5-5.5"/>',
];

const renderHeading = (t, title, isPaid) => `<h3>${title}${isPaid ? ` <span class="paid">${t.paid}</span>` : ''}</h3>`;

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
    '@type': 'MobileApplication',
    name: APP_NAME,
    description: t.desc,
    url,
    inLanguage: lang,
    operatingSystem: 'iOS, Android',
    applicationCategory: 'HealthApplication',
    image: `${SITE_URL}assets/icon-512.png`,
    screenshot: ['off', 'on'].map((state) => `${SITE_URL}assets/shots/${lang}-${state}.jpg`),
    installUrl: [appStoreUrl(campaign), playUrl(campaign)],
    featureList: t.features.map(([title, , isPaid]) => (isPaid ? `${title} (${t.paid})` : title)),
    publisher: PUBLISHER,
  });

  const steps = t.steps.map(([title, text, isPaid]) => `          <li>${renderHeading(t, title, isPaid)}<p>${text}</p></li>`);

  const features = t.features.map(([title, text, isPaid], index) => `        <li>
          <svg viewBox="0 0 28 28" aria-hidden="true">${FEATURE_ICONS[index]}</svg>
          ${renderHeading(t, title, isPaid)}
          <p>${text}</p>
        </li>`);

  const reads = ARTICLES.filter((article) => article.lang === lang).map((article) => ({
    href: `${article.slug}/`,
    label: article.headline,
    text: article.desc,
  }));

  return `${renderHead({ lang, base, title: t.title, desc: t.desc, url, canonical: url, ogType: 'website', ogAlt: t.ogAlt, extra: `${alternates}\n${jsonLd}\n<noscript><style>.hint{display:none}</style></noscript>` })}
<body>
${renderHeader({ lang, base, isHome: true })}

<main>
  <section class="wrap hero" aria-labelledby="title">
    <p class="wordmark">${APP_NAME}</p>

    <button class="bell" id="bell" type="button" disabled aria-label="${t.bellLabel}">
      ${BEAR_SVG}
    </button>

    <div class="hint" id="controls">
      <span>${t.hint}</span>
      ${renderShakeButton(t)}
    </div>
    ${renderStatus(t)}
    <p class="try-link"><a href="try/">${t.tryLink}</a></p>

    <h1 id="title" class="tagline">${t.h1}</h1>
    <p class="lede">${t.lede}</p>

    ${renderStores(campaign)}
    <p class="trial">${t.trial}</p>
  </section>

  <section class="band" aria-labelledby="how-title">
    <div class="wrap how">
      <div>
        <h2 id="how-title">${t.howTitle}</h2>
        <ol class="trail">
${steps.join('\n')}
        </ol>
      </div>
      <div>
        <div class="shots">
          <img src="${base}assets/shots/${lang}-off.jpg" width="660" height="1298" loading="lazy" decoding="async" alt="${esc(t.altOff)}">
          <img src="${base}assets/shots/${lang}-on.jpg" width="660" height="1298" loading="lazy" decoding="async" alt="${esc(t.altOn)}">
        </div>
        <p class="shots-note">${t.shotsNote}</p>
      </div>
    </div>
  </section>

  <section class="band" aria-labelledby="feat-title">
    <div class="wrap">
      <h2 id="feat-title">${t.featTitle}</h2>
      <ul class="features">
${features.join('\n')}
      </ul>
    </div>
  </section>

  <section class="band" aria-labelledby="plans-title">
    <div class="wrap">
      <h2 id="plans-title">${t.plansTitle}</h2>
      <div class="plans">
        <div><h3>${t.freeTitle}</h3><p>${t.freeText}</p></div>
        <div><h3>${t.paidTitle}</h3><p>${t.paidText}</p></div>
      </div>
    </div>
  </section>

  <section class="band" aria-labelledby="note-title">
    <div class="wrap">
      <h2 id="note-title">${t.noteTitle}</h2>
${t.notes.map((note) => `      <p class="plain">${note}</p>`).join('\n')}
    </div>
  </section>

  <section class="band" aria-labelledby="reads-title">
    <div class="wrap">
      <h2 id="reads-title">${t.readsTitle}</h2>
      ${renderReads(reads)}
    </div>
  </section>
</main>

${renderFooter({ lang, base })}

<script type="module" src="${base}assets/Site.js"></script>
</body>
</html>
`;
};

// ── 체험 페이지 ────────────────────────────────────────────────

// 추(clapper)·줄(cord)·방울(swing)의 위치와 추의 크기는 assets/Site.js 가 계산 결과로 바꾼다
const BELL_SVG = `<svg viewBox="-10 60 300 200" width="300" height="200" aria-hidden="true" focusable="false">
        <g class="waves" fill="none" stroke="#B8862B" stroke-width="3" stroke-linecap="round">
          <path d="M34 130 Q16 170 34 210"/>
          <path d="M14 118 Q-8 170 14 222"/>
          <path d="M246 130 Q264 170 246 210"/>
          <path d="M266 118 Q288 170 266 222"/>
        </g>
        <g id="swing">
          <circle cx="140" cy="80" r="11" fill="none" stroke="#3A352F" stroke-width="6"/>
          <circle cx="140" cy="172" r="82" fill="#B8862B"/>
          <circle cx="140" cy="172" r="64" fill="#F2EDE1"/>
          <line id="cord" x1="140" y1="108" x2="140" y2="172" stroke="#8C7458" stroke-width="3" stroke-linecap="round"/>
          <circle id="clapper" cx="140" cy="172" r="30" fill="#3A352F"/>
        </g>
      </svg>`;

const renderTry = (lang) => {
  const t = { ...HOME[lang], ...TRY[lang] };
  const base = '../../';
  const url = tryUrl(lang);

  const jsonLd = renderJsonLd({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: t.h1,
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

  const paidFeatures = t.paidFeatures.map(([title, text]) => `        <div>${renderHeading(t, title, true)}<p>${text}</p></div>`);

  const reads = [
    { href: '../', label: ARTICLE_UI[lang].about, text: ARTICLE_UI[lang].aboutText },
    ...ARTICLES.filter((article) => article.lang === lang).map((article) => ({
      href: `../${article.slug}/`,
      label: article.headline,
      text: article.desc,
    })),
  ];

  return `${renderHead({ lang, base, title: t.title, desc: t.desc, url, canonical: url, ogType: 'website', ogAlt: t.ogAlt, extra: `${renderAlternates(lang, tryUrl)}\n${jsonLd}\n<noscript><style>#controls,#guide{display:none}</style></noscript>` })}
<body>
${renderHeader({ lang, base, pairedPath: 'try/' })}

<main>
  <section class="wrap hero try" aria-labelledby="title">
    <h1 id="title" class="tagline">${t.h1}</h1>
    <p class="lede" id="guide">${t.lede} <span class="touch-only">${t.ledeTouch}</span></p>

    <button class="bell" id="bell" type="button" disabled aria-label="${t.bellLabel}">
      ${BELL_SVG}
    </button>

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
  </section>

  <section class="band" aria-labelledby="how-title">
    <div class="wrap">
      <h2 id="how-title">${t.howTitle}</h2>
${t.how.map((text) => `      <p class="plain">${text}</p>`).join('\n')}
    </div>
  </section>

  <section class="band" aria-labelledby="app-title">
    <div class="wrap">
      <h2 id="app-title">${t.appTitle}</h2>
      <p class="plain">${t.limit}</p>
      <p class="plain">${t.sensor}</p>
      <div class="plans try-paid">
${paidFeatures.join('\n')}
      </div>
      <p class="plain">${t.notes[0]}</p>
    </div>
  </section>

  <section class="cta" aria-labelledby="cta-title">
    <div class="wrap">
      <h2 id="cta-title">${t.ctaTitle}</h2>
      <p class="plain">${ARTICLE_UI[lang].ctaText}</p>
      ${renderStores('try')}
    </div>
  </section>

  <section class="band" aria-labelledby="reads-title">
    <div class="wrap">
      <h2 id="reads-title">${t.readsTitle}</h2>
      ${renderReads(reads)}
    </div>
  </section>
</main>

${renderFooter({ lang, base })}

<script type="module" src="${base}assets/Site.js"></script>
</body>
</html>
`;
};

// ── 글 페이지 ──────────────────────────────────────────────────

const formatDate = (lang, date) => new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date));

const renderDates = ({ lang, published, modified }) => {
  const ui = ARTICLE_UI[lang];
  const dates = [`<time datetime="${published}">${ui.published(formatDate(lang, published))}</time>`];

  if (modified !== published) {
    dates.push(`<time datetime="${modified}">${ui.modified(formatDate(lang, modified))}</time>`);
  }

  return dates.join(' · ');
};

const renderArticle = (article) => {
  const { lang, slug, published, modified, headline, desc, sources, body } = article;
  const ui = ARTICLE_UI[lang];
  const base = '../../';
  const url = articleUrl(article);

  const jsonLd = renderJsonLd({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline,
    description: desc,
    inLanguage: lang,
    datePublished: published,
    dateModified: modified,
    mainEntityOfPage: url,
    image: `${SITE_URL}assets/og.png`,
    author: PUBLISHER,
    publisher: PUBLISHER,
    citation: sources.map((key) => SOURCES[key]),
  });

  const reads = [
    { href: '../', label: ui.about, text: ui.aboutText },
    { href: '../try/', label: TRY[lang].readLabel, text: TRY[lang].desc },
    ...ARTICLES.filter((other) => other.lang === lang && other.slug !== slug).map((other) => ({
      href: `../${other.slug}/`,
      label: other.headline,
      text: other.desc,
    })),
  ];

  return `${renderHead({ lang, base, title: `${headline} | ${APP_NAME}`, desc, url, canonical: url, ogType: 'article', ogAlt: HOME[lang].ogAlt, extra: jsonLd })}
<body>
${renderHeader({ lang, base })}

<main>
  <article class="wrap article">
      <h1>${headline}</h1>
      <p class="date">${renderDates({ lang, published, modified })}</p>
${body}

      <h2>${ui.sources}</h2>
      <ul class="sources">
${sources.map((key) => `        <li>${cite(key, SOURCE_LABELS[lang][key])}</li>`).join('\n')}
      </ul>
  </article>

  <section class="cta" aria-labelledby="cta-title">
    <div class="wrap">
      <h2 id="cta-title">${ui.ctaTitle}</h2>
      <p class="plain">${ui.ctaText}</p>
      ${renderStores(`${lang}-${slug}`)}
    </div>
  </section>

  <section class="band" aria-labelledby="reads-title">
    <div class="wrap">
      <h2 id="reads-title">${HOME[lang].readsTitle}</h2>
      ${renderReads(reads)}
    </div>
  </section>
</main>

${renderFooter({ lang, base })}
</body>
</html>
`;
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
<main class="wrap hero">
  <h1 class="wordmark">${APP_NAME}</h1>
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

const renderSitemap = () => {
  const pages = [
    ...LANGS.map((lang) => ({ url: homeUrl(lang), modified: HOME_MODIFIED })),
    ...LANGS.map((lang) => ({ url: tryUrl(lang), modified: TRY_MODIFIED })),
    ...ARTICLES.map((article) => ({ url: articleUrl(article), modified: article.modified })),
  ];

  const dated = pages.map(({ url, modified }) => `  <url><loc>${url}</loc><lastmod>${modified}</lastmod></url>`);

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${dated.join('\n')}
  <url><loc>${SITE_URL}privacy/</loc></url>
</urlset>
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
LANGS.forEach((lang) => write(`${lang}/index.html`, renderHome(lang)));
LANGS.forEach((lang) => write(`${lang}/try/index.html`, renderTry(lang)));
ARTICLES.forEach((article) => write(`${article.lang}/${article.slug}/index.html`, renderArticle(article)));
write('sitemap.xml', renderSitemap());
write('assets/BellWorklet.js', renderWorklet());
