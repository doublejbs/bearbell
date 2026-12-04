import { Sensitivity } from '../../modules/bearbell-engine/src/Sensitivity';
import { AppLanguage } from './AppLanguage';

// 사용자에게 보이는 모든 JS 문구 — 모든 언어가 같은 키를 가지며 빈 문자열은 두지 않는다 (docs/Spec.md §10)
export type Translation = {
  status: {
    armedTitle: string;
    armedSubtitle: string;
    pausedTitle: string;
    pausedSubtitle: string;
  };
  power: {
    turnOn: string;
    turnOff: string;
  };
  sensitivity: {
    title: string;
    labels: Record<Sensitivity, string>;
  };
  bell: {
    accessibilityLabel: string;
  };
  notificationRationale: {
    title: string;
    message: string;
    continue: string;
  };
  liveActivity: {
    armedTitle: string;
    armedDetail: (sensitivityLabel: string) => string;
    offTitle: string;
    offDetail: string;
    staleTitle: string;
    staleDetail: string;
    compactOff: string;
    compactStale: string;
    stopLabel: string;
    startLabel: string;
  };
  // 미구매(체험) 상태의 메인 화면 문구 (docs/Spec.md §14.5)
  trial: {
    pausedTitle: string;
    pausedSubtitle: string;
    armedSubtitle: (remainingTime: string) => string;
  };
  // 평생 이용권 버튼·구매 안내 시트 문구 (docs/Spec.md §14.5, §14.6)
  unlock: {
    button: (price: string) => string;
    buttonWithoutPrice: string;
    sheetTitle: string;
    featureBackground: string;
    // 시트 두 번째 항목 — iOS 는 잠금화면(Live Activity), Android 는 알림에서 끄고 켠다
    featureLockScreen: string;
    featureNotification: string;
    featureOneTime: string;
    restore: string;
    later: string;
    pending: string;
    failed: string;
    nothingToRestore: string;
  };
};

const KO: Translation = {
  status: {
    armedTitle: '흔들면 울려요',
    armedSubtitle: '걸을 때 주머니나 가방에 넣어두세요',
    pausedTitle: '잠시 꺼둠',
    pausedSubtitle: '조용히 해야 할 땐 꺼두세요',
  },
  power: {
    turnOn: '켜기',
    turnOff: '끄기',
  },
  sensitivity: {
    title: '방울 소리',
    labels: {
      [Sensitivity.High]: '짤랑짤랑',
      [Sensitivity.Mid]: '딸랑',
      [Sensitivity.Low]: '조용히',
    },
  },
  bell: {
    accessibilityLabel: '방울 울리기',
  },
  notificationRationale: {
    title: '켜짐 상태를 알림으로 보여드려요',
    message:
      '주머니 속에서도 bearbell이 켜져 있는지 알림으로 확인하고, 알림을 눌러 바로 돌아올 수 있어요. 허용하지 않아도 방울은 울려요.',
    continue: '계속',
  },
  liveActivity: {
    armedTitle: 'bearbell 켜짐',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · 흔들면 울려요`,
    offTitle: 'bearbell 꺼짐',
    offDetail: '버튼을 눌러 다시 켤 수 있어요',
    staleTitle: 'bearbell 상태 확인 필요',
    staleDetail: '앱을 열어 켜짐 상태를 확인하세요',
    compactOff: '꺼짐',
    compactStale: '확인',
    stopLabel: '끄기',
    startLabel: '켜기',
  },
  trial: {
    pausedTitle: '폰을 흔들어 보세요',
    pausedSubtitle: '켜고 흔들면 진짜 방울처럼 울려요 · 2분 무료 체험',
    armedSubtitle: (remainingTime) => `체험 중 · ${remainingTime} 남음`,
  },
  unlock: {
    button: (price) => `평생 이용권 ${price}`,
    buttonWithoutPrice: '평생 이용권',
    sheetTitle: '산에서 계속 쓰려면',
    featureBackground: '화면을 꺼도, 주머니 속에서도 울려요',
    featureLockScreen: '잠금화면에서 바로 끄고 켜요',
    featureNotification: '알림에서 바로 끄고 켜요',
    featureOneTime: '한 번 구매로 계속 사용해요',
    restore: '구매 복원',
    later: '나중에',
    pending: '결제가 승인되면 이용권이 적용돼요',
    failed: '구매하지 못했어요. 잠시 후 다시 시도해 주세요',
    nothingToRestore: '복원할 구매 내역이 없어요',
  },
};

const EN: Translation = {
  status: {
    armedTitle: 'Shake to ring',
    armedSubtitle: 'Keep it in your pocket or bag while you walk',
    pausedTitle: 'Paused',
    pausedSubtitle: 'Turn it off when you need quiet',
  },
  power: {
    turnOn: 'Turn on',
    turnOff: 'Turn off',
  },
  sensitivity: {
    title: 'Bell sound',
    labels: {
      [Sensitivity.High]: 'Jingle',
      [Sensitivity.Mid]: 'Ding',
      [Sensitivity.Low]: 'Quiet',
    },
  },
  bell: {
    accessibilityLabel: 'Ring the bell',
  },
  notificationRationale: {
    title: 'See when bearbell is on',
    message:
      "A notification shows that bearbell is on, even in your pocket, and tapping it brings you back. The bell rings even if you don't allow it.",
    continue: 'Continue',
  },
  liveActivity: {
    armedTitle: 'bearbell on',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · Shake to ring`,
    offTitle: 'bearbell off',
    offDetail: 'Tap the button to turn it back on',
    staleTitle: 'Check bearbell',
    staleDetail: "Open the app to confirm it's on",
    compactOff: 'Off',
    compactStale: 'Check',
    stopLabel: 'Turn off',
    startLabel: 'Turn on',
  },
  trial: {
    pausedTitle: 'Give it a shake',
    pausedSubtitle: 'Turn it on and shake, it rings like a real bell · 2-minute free trial',
    armedSubtitle: (remainingTime) => `Trial · ${remainingTime} left`,
  },
  unlock: {
    button: (price) => `Lifetime unlock ${price}`,
    buttonWithoutPrice: 'Lifetime unlock',
    sheetTitle: 'Keep it ringing on the trail',
    featureBackground: 'Rings with the screen off, right in your pocket',
    featureLockScreen: 'Turn it on or off from the Lock Screen',
    featureNotification: 'Turn it on or off from the notification',
    featureOneTime: 'Pay once, use it for good',
    restore: 'Restore purchase',
    later: 'Not now',
    pending: 'Your unlock will apply once payment is approved',
    failed: "Couldn't complete the purchase. Please try again later",
    nothingToRestore: 'No purchase to restore',
  },
};

const JA: Translation = {
  status: {
    armedTitle: '振ると鳴ります',
    armedSubtitle: '歩くときはポケットやバッグに入れてください',
    pausedTitle: '一時停止中',
    pausedSubtitle: '静かにしたいときはオフに',
  },
  power: {
    turnOn: 'オンにする',
    turnOff: 'オフにする',
  },
  sensitivity: {
    title: '鈴の音',
    labels: {
      [Sensitivity.High]: 'チリンチリン',
      [Sensitivity.Mid]: 'チリン',
      [Sensitivity.Low]: '静か',
    },
  },
  bell: {
    accessibilityLabel: '鈴を鳴らす',
  },
  notificationRationale: {
    title: 'オン状態を通知でお知らせします',
    message:
      'ポケットの中でも bearbell がオンか通知で確認でき、タップするとすぐアプリに戻れます。許可しなくても鈴は鳴ります。',
    continue: '続ける',
  },
  liveActivity: {
    armedTitle: 'bearbell オン',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · 振ると鳴ります`,
    offTitle: 'bearbell オフ',
    offDetail: 'ボタンを押すと再びオンにできます',
    staleTitle: 'bearbell の状態を確認',
    staleDetail: 'アプリを開いてオンか確認してください',
    compactOff: 'オフ',
    compactStale: '確認',
    stopLabel: 'オフ',
    startLabel: 'オン',
  },
  trial: {
    pausedTitle: '振ってみてください',
    pausedSubtitle: 'オンにして振ると本物の鈴のように鳴ります · 2分間無料体験',
    armedSubtitle: (remainingTime) => `体験中 · 残り${remainingTime}`,
  },
  unlock: {
    button: (price) => `買い切り版 ${price}`,
    buttonWithoutPrice: '買い切り版',
    sheetTitle: '山で使い続けるには',
    featureBackground: '画面を消しても、ポケットの中でも鳴ります',
    featureLockScreen: 'ロック画面からすぐオン・オフ',
    featureNotification: '通知からすぐオン・オフ',
    featureOneTime: '一度の購入でずっと使えます',
    restore: '購入を復元',
    later: 'あとで',
    pending: '支払いが承認されると適用されます',
    failed: '購入できませんでした。しばらくしてからもう一度お試しください',
    nothingToRestore: '復元できる購入履歴がありません',
  },
};

const ZH_HANT: Translation = {
  status: {
    armedTitle: '搖一搖就會響',
    armedSubtitle: '走路時放進口袋或背包',
    pausedTitle: '暫停中',
    pausedSubtitle: '需要安靜時請關閉',
  },
  power: {
    turnOn: '開啟',
    turnOff: '關閉',
  },
  sensitivity: {
    title: '鈴聲',
    labels: {
      [Sensitivity.High]: '叮鈴叮鈴',
      [Sensitivity.Mid]: '叮鈴',
      [Sensitivity.Low]: '安靜',
    },
  },
  bell: {
    accessibilityLabel: '搖響鈴鐺',
  },
  notificationRationale: {
    title: '用通知顯示開啟狀態',
    message:
      '即使放在口袋裡，也能透過通知確認 bearbell 是否開啟，點一下通知就能回到 App。不允許通知，鈴鐺也照樣會響。',
    continue: '繼續',
  },
  liveActivity: {
    armedTitle: 'bearbell 已開啟',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · 搖一搖就會響`,
    offTitle: 'bearbell 已關閉',
    offDetail: '點一下按鈕即可重新開啟',
    staleTitle: '確認 bearbell 狀態',
    staleDetail: '請打開 App 確認是否已開啟',
    compactOff: '關閉',
    compactStale: '確認',
    stopLabel: '關閉',
    startLabel: '開啟',
  },
  trial: {
    pausedTitle: '搖搖看',
    pausedSubtitle: '開啟後搖一搖，就會像真的鈴鐺一樣響 · 2 分鐘免費試用',
    armedSubtitle: (remainingTime) => `試用中 · 剩餘 ${remainingTime}`,
  },
  unlock: {
    button: (price) => `永久使用權 ${price}`,
    buttonWithoutPrice: '永久使用權',
    sheetTitle: '想在山上繼續使用',
    featureBackground: '關掉螢幕、放進口袋也會響',
    featureLockScreen: '在鎖定畫面直接開關',
    featureNotification: '在通知直接開關',
    featureOneTime: '購買一次，永久使用',
    restore: '恢復購買',
    later: '以後再說',
    pending: '付款核准後即會套用使用權',
    failed: '無法完成購買，請稍後再試',
    nothingToRestore: '沒有可恢復的購買項目',
  },
};

const SK: Translation = {
  status: {
    armedTitle: 'Zatras a zazvoní',
    armedSubtitle: 'Pri chôdzi ho nos vo vrecku alebo v batohu',
    pausedTitle: 'Pozastavené',
    pausedSubtitle: 'Vypni ho, keď potrebuješ ticho',
  },
  power: {
    turnOn: 'Zapnúť',
    turnOff: 'Vypnúť',
  },
  sensitivity: {
    title: 'Zvuk zvončeka',
    labels: {
      [Sensitivity.High]: 'Cinkot',
      [Sensitivity.Mid]: 'Cink',
      [Sensitivity.Low]: 'Ticho',
    },
  },
  bell: {
    accessibilityLabel: 'Zazvoniť zvončekom',
  },
  notificationRationale: {
    title: 'Uvidíš, kedy je bearbell zapnutý',
    message:
      'Upozornenie ukáže, že bearbell je zapnutý, aj keď máš telefón vo vrecku, a ťuknutím naň sa vrátiš do aplikácie. Zvonček zvoní, aj keď upozornenia nepovolíš.',
    continue: 'Pokračovať',
  },
  liveActivity: {
    armedTitle: 'bearbell zapnutý',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · Zatras a zazvoní`,
    offTitle: 'bearbell vypnutý',
    offDetail: 'Ťuknutím na tlačidlo ho znova zapneš',
    staleTitle: 'Skontroluj bearbell',
    staleDetail: 'Otvor aplikáciu a over, či je zapnutý',
    compactOff: 'Vypnuté',
    compactStale: 'Overiť',
    stopLabel: 'Vypnúť',
    startLabel: 'Zapnúť',
  },
  trial: {
    pausedTitle: 'Skús ním zatriasť',
    pausedSubtitle: 'Zapni ho a zatras, zazvoní ako skutočný zvonček · 2 minúty zadarmo',
    armedSubtitle: (remainingTime) => `Skúška · zostáva ${remainingTime}`,
  },
  unlock: {
    button: (price) => `Doživotný prístup ${price}`,
    buttonWithoutPrice: 'Doživotný prístup',
    sheetTitle: 'Aby zvonil aj na túre',
    featureBackground: 'Zvoní aj pri vypnutej obrazovke, priamo vo vrecku',
    featureLockScreen: 'Zapni alebo vypni ho zo zamknutej obrazovky',
    featureNotification: 'Zapni alebo vypni ho z upozornenia',
    featureOneTime: 'Zaplať raz a používaj navždy',
    restore: 'Obnoviť nákup',
    later: 'Teraz nie',
    pending: 'Prístup sa použije po schválení platby',
    failed: 'Nákup sa nepodaril. Skús to znova neskôr',
    nothingToRestore: 'Nie je čo obnoviť',
  },
};

const PL: Translation = {
  status: {
    armedTitle: 'Potrząśnij, a zadzwoni',
    armedSubtitle: 'Podczas marszu trzymaj go w kieszeni lub plecaku',
    pausedTitle: 'Wstrzymano',
    pausedSubtitle: 'Wyłącz, gdy potrzebujesz ciszy',
  },
  power: {
    turnOn: 'Włącz',
    turnOff: 'Wyłącz',
  },
  sensitivity: {
    title: 'Dźwięk dzwonka',
    labels: {
      [Sensitivity.High]: 'Głośno',
      [Sensitivity.Mid]: 'Średnio',
      [Sensitivity.Low]: 'Cicho',
    },
  },
  bell: {
    accessibilityLabel: 'Zadzwoń dzwonkiem',
  },
  notificationRationale: {
    title: 'Zobacz, kiedy bearbell jest włączony',
    message:
      'Powiadomienie pokazuje, że bearbell jest włączony, nawet gdy telefon jest w kieszeni, a dotknięcie powiadomienia przeniesie cię z powrotem do aplikacji. Dzwonek dzwoni, nawet jeśli nie zezwolisz na powiadomienia.',
    continue: 'Dalej',
  },
  liveActivity: {
    armedTitle: 'bearbell włączony',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · Potrząśnij, a zadzwoni`,
    offTitle: 'bearbell wyłączony',
    offDetail: 'Dotknij przycisku, aby włączyć ponownie',
    staleTitle: 'Sprawdź bearbell',
    staleDetail: 'Otwórz aplikację i sprawdź, czy jest włączony',
    compactOff: 'Wył.',
    compactStale: 'Sprawdź',
    stopLabel: 'Wyłącz',
    startLabel: 'Włącz',
  },
  trial: {
    pausedTitle: 'Potrząśnij nim',
    pausedSubtitle: 'Włącz i potrząśnij, zadzwoni jak prawdziwy dzwonek · 2 minuty za darmo',
    armedSubtitle: (remainingTime) => `Wersja próbna · zostało ${remainingTime}`,
  },
  unlock: {
    button: (price) => `Dostęp dożywotni ${price}`,
    buttonWithoutPrice: 'Dostęp dożywotni',
    sheetTitle: 'Niech dzwoni też na szlaku',
    featureBackground: 'Dzwoni przy wyłączonym ekranie, nawet w kieszeni',
    featureLockScreen: 'Włączaj i wyłączaj z ekranu blokady',
    featureNotification: 'Włączaj i wyłączaj z powiadomienia',
    featureOneTime: 'Zapłać raz, korzystaj zawsze',
    restore: 'Przywróć zakup',
    later: 'Nie teraz',
    pending: 'Dostęp zostanie przyznany po zatwierdzeniu płatności',
    failed: 'Nie udało się dokonać zakupu. Spróbuj ponownie później',
    nothingToRestore: 'Brak zakupu do przywrócenia',
  },
};

const RO: Translation = {
  status: {
    armedTitle: 'Scutură ca să sune',
    armedSubtitle: 'Ține-l în buzunar sau în rucsac când mergi',
    pausedTitle: 'În pauză',
    pausedSubtitle: 'Oprește-l când ai nevoie de liniște',
  },
  power: {
    turnOn: 'Pornește',
    turnOff: 'Oprește',
  },
  sensitivity: {
    title: 'Sunetul clopoțelului',
    labels: {
      [Sensitivity.High]: 'Tare',
      [Sensitivity.Mid]: 'Mediu',
      [Sensitivity.Low]: 'Încet',
    },
  },
  bell: {
    accessibilityLabel: 'Sună clopoțelul',
  },
  notificationRationale: {
    title: 'Vezi când bearbell este pornit',
    message:
      'O notificare îți arată că bearbell este pornit, chiar și în buzunar, iar dacă o atingi revii în aplicație. Clopoțelul sună chiar dacă nu permiți notificările.',
    continue: 'Continuă',
  },
  liveActivity: {
    armedTitle: 'bearbell pornit',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · Scutură ca să sune`,
    offTitle: 'bearbell oprit',
    offDetail: 'Atinge butonul ca să-l pornești din nou',
    staleTitle: 'Verifică bearbell',
    staleDetail: 'Deschide aplicația ca să confirmi că e pornit',
    compactOff: 'Oprit',
    compactStale: 'Verifică',
    stopLabel: 'Oprește',
    startLabel: 'Pornește',
  },
  trial: {
    pausedTitle: 'Scutură-l',
    pausedSubtitle: 'Pornește-l și scutură-l, sună ca un clopoțel adevărat · 2 minute gratuit',
    armedSubtitle: (remainingTime) => `Probă · mai sunt ${remainingTime}`,
  },
  unlock: {
    button: (price) => `Acces pe viață ${price}`,
    buttonWithoutPrice: 'Acces pe viață',
    sheetTitle: 'Ca să sune și pe traseu',
    featureBackground: 'Sună cu ecranul stins, chiar și în buzunar',
    featureLockScreen: 'Pornește-l sau oprește-l din ecranul de blocare',
    featureNotification: 'Pornește-l sau oprește-l din notificare',
    featureOneTime: 'Plătești o dată, îl folosești mereu',
    restore: 'Restabilește achiziția',
    later: 'Nu acum',
    pending: 'Accesul se activează după aprobarea plății',
    failed: 'Achiziția nu a reușit. Încearcă din nou mai târziu',
    nothingToRestore: 'Nu există nicio achiziție de restabilit',
  },
};

const SL: Translation = {
  status: {
    armedTitle: 'Stresi, da zazvoni',
    armedSubtitle: 'Med hojo ga imej v žepu ali nahrbtniku',
    pausedTitle: 'Zaustavljeno',
    pausedSubtitle: 'Izklopi ga, ko potrebuješ tišino',
  },
  power: {
    turnOn: 'Vklopi',
    turnOff: 'Izklopi',
  },
  sensitivity: {
    title: 'Zvok zvončka',
    labels: {
      [Sensitivity.High]: 'Cin-cin',
      [Sensitivity.Mid]: 'Cin',
      [Sensitivity.Low]: 'Tiho',
    },
  },
  bell: {
    accessibilityLabel: 'Zazvoni z zvončkom',
  },
  notificationRationale: {
    title: 'Poglej, kdaj je bearbell vklopljen',
    message:
      'Obvestilo pokaže, da je bearbell vklopljen, tudi ko je telefon v žepu, z dotikom pa se vrneš v aplikacijo. Zvonček zvoni, tudi če obvestil ne dovoliš.',
    continue: 'Nadaljuj',
  },
  liveActivity: {
    armedTitle: 'bearbell vklopljen',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · Stresi, da zazvoni`,
    offTitle: 'bearbell izklopljen',
    offDetail: 'Dotakni se gumba, da ga znova vklopiš',
    staleTitle: 'Preveri bearbell',
    staleDetail: 'Odpri aplikacijo in preveri, ali je vklopljen',
    compactOff: 'Izklop',
    compactStale: 'Preveri',
    stopLabel: 'Izklopi',
    startLabel: 'Vklopi',
  },
  trial: {
    pausedTitle: 'Stresi ga',
    pausedSubtitle: 'Vklopi ga in stresi, zazvoni kot pravi zvonček · 2 minuti brezplačno',
    armedSubtitle: (remainingTime) => `Preizkus · še ${remainingTime}`,
  },
  unlock: {
    button: (price) => `Trajni dostop ${price}`,
    buttonWithoutPrice: 'Trajni dostop',
    sheetTitle: 'Da zvoni tudi na poti',
    featureBackground: 'Zvoni tudi z ugasnjenim zaslonom, kar v žepu',
    featureLockScreen: 'Vklopi ali izklopi ga z zaklenjenega zaslona',
    featureNotification: 'Vklopi ali izklopi ga iz obvestila',
    featureOneTime: 'Plačaj enkrat, uporabljaj za vedno',
    restore: 'Obnovi nakup',
    later: 'Ne zdaj',
    pending: 'Dostop bo omogočen, ko bo plačilo odobreno',
    failed: 'Nakup ni uspel. Poskusi znova pozneje',
    nothingToRestore: 'Ni nakupa za obnovitev',
  },
};

const HR: Translation = {
  status: {
    armedTitle: 'Protresi da zazvoni',
    armedSubtitle: 'Dok hodaš, drži ga u džepu ili ruksaku',
    pausedTitle: 'Pauzirano',
    pausedSubtitle: 'Isključi ga kad ti treba tišina',
  },
  power: {
    turnOn: 'Uključi',
    turnOff: 'Isključi',
  },
  sensitivity: {
    title: 'Zvuk zvonca',
    labels: {
      [Sensitivity.High]: 'Cin-cin',
      [Sensitivity.Mid]: 'Cin',
      [Sensitivity.Low]: 'Tiho',
    },
  },
  bell: {
    accessibilityLabel: 'Zazvoni zvoncem',
  },
  notificationRationale: {
    title: 'Vidi kad je bearbell uključen',
    message:
      'Obavijest pokazuje da je bearbell uključen, čak i u džepu, a dodirom na nju vraćaš se u aplikaciju. Zvonce zvoni i ako ne dopustiš obavijesti.',
    continue: 'Nastavi',
  },
  liveActivity: {
    armedTitle: 'bearbell uključen',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · Protresi da zazvoni`,
    offTitle: 'bearbell isključen',
    offDetail: 'Dodirni gumb da ga ponovno uključiš',
    staleTitle: 'Provjeri bearbell',
    staleDetail: 'Otvori aplikaciju i provjeri je li uključen',
    compactOff: 'Ugašeno',
    compactStale: 'Provjeri',
    stopLabel: 'Isključi',
    startLabel: 'Uključi',
  },
  trial: {
    pausedTitle: 'Protresi ga',
    pausedSubtitle: 'Uključi ga i protresi, zazvonit će kao pravo zvonce · 2 minute besplatno',
    armedSubtitle: (remainingTime) => `Probno · još ${remainingTime}`,
  },
  unlock: {
    button: (price) => `Doživotni pristup ${price}`,
    buttonWithoutPrice: 'Doživotni pristup',
    sheetTitle: 'Da zvoni i na planinarenju',
    featureBackground: 'Zvoni i s ugašenim zaslonom, ravno u džepu',
    featureLockScreen: 'Uključi ili isključi ga sa zaključanog zaslona',
    featureNotification: 'Uključi ili isključi ga iz obavijesti',
    featureOneTime: 'Plati jednom, koristi zauvijek',
    restore: 'Vrati kupnju',
    later: 'Ne sada',
    pending: 'Pristup će se primijeniti nakon odobrenja plaćanja',
    failed: 'Kupnja nije uspjela. Pokušaj ponovno kasnije',
    nothingToRestore: 'Nema kupnje za vraćanje',
  },
};

const IT: Translation = {
  status: {
    armedTitle: 'Scuoti per farlo suonare',
    armedSubtitle: 'Tienilo in tasca o nello zaino mentre cammini',
    pausedTitle: 'In pausa',
    pausedSubtitle: 'Spegnilo quando serve silenzio',
  },
  power: {
    turnOn: 'Accendi',
    turnOff: 'Spegni',
  },
  sensitivity: {
    title: 'Suono del campanello',
    labels: {
      [Sensitivity.High]: 'Forte',
      [Sensitivity.Mid]: 'Medio',
      [Sensitivity.Low]: 'Piano',
    },
  },
  bell: {
    accessibilityLabel: 'Suona il campanello',
  },
  notificationRationale: {
    title: 'Sai sempre quando bearbell è attivo',
    message:
      "Una notifica ti mostra che bearbell è attivo, anche in tasca, e toccandola torni subito all'app. Il campanello suona anche se non consenti le notifiche.",
    continue: 'Continua',
  },
  liveActivity: {
    armedTitle: 'bearbell attivo',
    armedDetail: (sensitivityLabel) => `${sensitivityLabel} · Scuoti per farlo suonare`,
    offTitle: 'bearbell spento',
    offDetail: 'Tocca il pulsante per riaccenderlo',
    staleTitle: 'Controlla bearbell',
    staleDetail: "Apri l'app per verificare che sia attivo",
    compactOff: 'Spento',
    compactStale: 'Verifica',
    stopLabel: 'Spegni',
    startLabel: 'Accendi',
  },
  trial: {
    pausedTitle: 'Prova a scuoterlo',
    pausedSubtitle:
      'Accendilo e scuotilo, suona come un vero campanello · 2 minuti di prova gratis',
    armedSubtitle: (remainingTime) => `Prova · mancano ${remainingTime}`,
  },
  unlock: {
    button: (price) => `Accesso a vita ${price}`,
    buttonWithoutPrice: 'Accesso a vita',
    sheetTitle: 'Per usarlo anche sui sentieri',
    featureBackground: 'Suona anche a schermo spento, in tasca',
    featureLockScreen: 'Accendilo o spegnilo dalla schermata di blocco',
    featureNotification: 'Accendilo o spegnilo dalla notifica',
    featureOneTime: 'Paghi una volta, lo usi per sempre',
    restore: 'Ripristina acquisto',
    later: 'Non ora',
    pending: "L'accesso si attiva appena il pagamento è approvato",
    failed: "Impossibile completare l'acquisto. Riprova più tardi",
    nothingToRestore: 'Nessun acquisto da ripristinare',
  },
};

export const TRANSLATIONS: Record<AppLanguage, Translation> = {
  [AppLanguage.Ko]: KO,
  [AppLanguage.En]: EN,
  [AppLanguage.Ja]: JA,
  [AppLanguage.ZhHant]: ZH_HANT,
  [AppLanguage.Sk]: SK,
  [AppLanguage.Pl]: PL,
  [AppLanguage.Ro]: RO,
  [AppLanguage.Sl]: SL,
  [AppLanguage.Hr]: HR,
  [AppLanguage.It]: IT,
};
