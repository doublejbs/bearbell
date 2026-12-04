# 스토어 등록 정보

App Store Connect · Google Play Console에 입력할 값. 1.0.3부터 앱은 무료이고, 2분 무료 체험 뒤 비소모성 인앱 결제 '평생 이용권'(한국 ₩3,300)으로 제한을 푼다(docs/Spec.md §14).

> **플랫폼 언급 금지** — App Store 메타데이터(설명·부제·프로모션 텍스트·키워드)에 Android 등 타 플랫폼을 언급하면 App Review 가이드라인 2.3.10(Accurate Metadata)으로 반려된다(2026-10-08, 1.0.0 (3) 심사에서 실제 반려). 설명은 두 스토어에 같은 문안을 쓰므로 iPhone/Android 같은 플랫폼 이름 없이 작성한다.

## 공통

| 항목 | 값 |
|---|---|
| 판매자 | 마그마 (Apple Developer 팀 `SUZ336H4W3`) |
| 번들 ID / 패키지 | `com.doublejbs.bearbell` (위젯 확장 `com.doublejbs.bearbell.widgets`) |
| App Store Connect Apple ID | `6819491691` |
| SKU (App Store) | `bearbell-ios-001` |
| 기본 언어 | 한국어 (추가: 영어, 일본어 / 1.0.3: 繁體中文, Slovenčina, Polski, Română, Slovenščina, Hrvatski, Italiano) |
| 카테고리 | 건강 및 피트니스 (보조: 유틸리티) |
| 가격 | ₩3,300 (2026-12-04 변경). App Store 자동 환산 $1.99 · ¥300 · €1.99 · £1.99, Google Play 환율 일괄 적용 $2.49 · ¥440 · €2.79 · £2.29 (세금 포함 표시가) |
| 개인정보처리방침 URL | https://doublejbs.github.io/bearbell/privacy/ |
| 지원 URL | https://github.com/doublejbs/bearbell/issues |
| 저작권 | 2026 마그마 |
| 연령 등급 | 4+ / 전체이용가 (폭력·성인·도박·사용자 생성 콘텐츠 없음) |
| 데이터 수집 | 수집하지 않음 (App Store "데이터를 수집하지 않음", Play 데이터 보안 "수집·공유 없음") |
| 광고 | 없음 |
| 암호화 | 표준 암호화 외 사용 없음 (수출 규정 면제) |

## 한국어

- **앱 이름** (30자): `bearbell - 곰방울`
- **부제** (App Store, 30자): `흔들면 울리는 산행용 곰방울`
- **짧은 설명** (Play, 80자): `주머니 속에서 걸을 때마다 울리는 곰방울. 화면을 꺼도 흔들림을 감지해 소리를 내요.`
- **프로모션 텍스트** (App Store, 170자): `산에서 야생동물과 마주치지 않도록, 걸음마다 방울 소리로 사람이 있음을 알려요. 잠금화면에서 바로 끄고 켤 수 있어요.`
- **키워드** (App Store, 100자): `베어벨,곰벨,지리산,반달곰,반달가슴곰,곰종,등산,산행,방울,곰,멧돼지,야생동물,트레킹,캠핑,종소리,하이킹,숲,둘레길,국립공원`
  - 1.0.2: 앱 이름에 있는 '곰방울'은 빼고 지리산·반달곰 검색어를 넣었다. 'bearbell'을 한글로 치는 사람을 위해 '베어벨', '곰벨'도 넣었다.
- **다음 App Store 버전 변경안** (2026-10-30 확정, 다음 업데이트 때 반영)
  - 앱 이름: `곰방울 bearbell - 베어벨·곰벨` (21자)
  - 부제: `걸음마다 울리는 산행용 곰·멧돼지 방울` (21자)
  - 키워드: `곰퇴치,멧돼지퇴치,곰출몰,반달곰,반달가슴곰,지리산,덕유산,곰종,등산,등산앱,등산용품,야생동물,트레킹,백패킹,둘레길,국립공원,혼산,야간산행,종소리,숲,설악산,산악회` (90자)
  - 이유: 출시 후 16일(10-13~10-28) 노출 1,833 → 페이지 조회 185 → 다운로드 6. 검색 노출이 적어 검색어를 늘린다. '베어벨'·'곰벨'은 키워드 칸보다 비중이 큰 앱 이름으로 옮겼다. 부제의 '흔들면'은 "흔들면 소리 나는 앱과 다르다"는 홍보 메시지와 어긋나 '걸음마다'로 바꿨다. 이름·부제에 들어간 곰방울·bearbell·베어벨·곰벨·산행·곰·멧돼지·방울은 키워드에서 뺐다. '곰퇴치'는 효과를 과장하지 않도록 보이는 이름·부제에는 쓰지 않고 키워드에만 둔다.
  - Google Play 제목은 1.0.3 심사가 끝난 뒤 따로 정한다.
- **설명**:

```
bearbell은 폰을 흔들면 곰방울 소리가 나는 앱이에요.
주머니나 가방에 넣고 걸으면 걸음마다 방울이 울려, 산속 야생동물에게 사람이 있다는 걸 알려 줍니다.

■ 화면을 꺼도 울려요
잠금 상태, 주머니 속에서도 흔들림을 감지해 방울을 울립니다.

■ 방울 소리 고르기
짤랑짤랑 · 딸랑 · 조용히 세 가지로, 걸음과 넣어 두는 위치에 맞게 울리는 정도를 고를 수 있어요.

■ 잠금화면에서 바로 끄고 켜기
앱을 열지 않아도 잠금화면에서 바로 끄고 켤 수 있어요.
대피소나 조용히 해야 할 곳에서 폰을 꺼내 잠금만 풀면 돼요.

■ 직접 만든 방울 소리
실제 놋쇠 방울처럼 맑게 울리는 소리를 직접 합성했어요.

■ 개인정보를 수집하지 않아요
계정, 광고, 분석 기능이 없고 어떤 데이터도 전송하지 않습니다.

※ bearbell은 야생동물과의 마주침을 줄이는 데 도움을 주는 보조 도구이며, 안전을 보장하지 않습니다. 산행 시에는 현지 안내와 안전 수칙을 따라 주세요.
※ 켜 두는 동안 배터리를 추가로 사용합니다.
```

## English

- **App name**: `bearbell - Bear Bell`
- **Subtitle**: `A bear bell for every step`
- **Short description** (Play): `A bear bell that rings with every step, even in your pocket with the screen off.`
- **Promotional text**: `Let wildlife know you're coming. bearbell rings with every step on the trail, and you can turn it on or off right from the Lock Screen.`
- **Keywords**: `bear bell,hiking,trail,bell,bear,wildlife,trekking,camping,safety,outdoor,walking,forest`
  - 1.0.3 키워드 후보: `hiking,grizzly,Rockies,Japan,safety,wildlife,trail,Yellowstone,Alaska,camping,backpacking,trek,Banff`
    - 현재 키워드의 'bear bell'·'bell'·'bear'는 앱 이름·부제와 겹쳐 낭비라 뺐다. 'bear'와 조합되는 grizzly·safety(→ bear safety)·Rockies·Yellowstone·Alaska·Banff와, 일본 산행 수요를 겨냥한 Japan(→ hiking Japan, bear bell Japan)을 넣었다.
- **Description**:

```
bearbell turns your phone into a bear bell.
Keep it in your pocket or bag and it rings with every step, letting wildlife know a person is nearby.

- Works with the screen off
It detects shaking and rings even when your phone is locked and in your pocket.

- Choose your bell sound
Pick Jingle, Ding or Quiet to set how readily the bell rings for your stride and where you carry your phone.

- Turn it on or off from the Lock Screen
Stop or start the bell right from the Lock Screen. No need to open the app when you need quiet.

- An original bell sound
A clear, brass-like bell tone synthesized just for bearbell.

- No data collected
No accounts, ads or analytics. Nothing is sent anywhere.

Note: bearbell is an aid that may help reduce wildlife encounters. It does not guarantee your safety. Always follow local guidance and safety rules on the trail.
Note: Keeping bearbell on uses additional battery.
```

## 日本語

- **アプリ名**: `bearbell - 熊鈴`
- **サブタイトル**: `歩くたびに鳴る登山用の熊鈴`
- **短い説明** (Play): `ポケットの中でも、画面を消しても、歩くたびに鳴る熊鈴アプリ。`
- **プロモーションテキスト**: `2025年度、クマ出没は過去最多。登山・山菜採り・きのこ狩りに、歩くたびに鳴る熊鈴をスマホで。ロック画面からすぐオン・オフ。`
- **キーワード**: `クマ鈴,くますず,熊よけ,クマよけ,クマ対策,熊対策,クマ出没,山菜採り,きのこ狩り,渓流釣り,ハイキング,山歩き,山登り,トレッキング,キャンプ,釣り,クマ,熊,鈴`
  - 1.0.2: 앱 이름·부제에 이미 있는 '熊鈴'·'登山'은 빼고, 곰 사고가 많은 산나물·버섯·계류 낚시 검색어를 넣었다.
- **説明**:

```
bearbell は、スマホを振ると熊鈴の音が鳴るアプリです。
ポケットやバッグに入れて歩くと、一歩ごとに鈴が鳴り、山の野生動物に人の存在を知らせます。

■ 画面を消しても鳴ります
ロック中やポケットの中でも揺れを検知して鈴を鳴らします。

■ 鈴の音を選べる
「チリンチリン」「チリン」「静か」の3種類から、歩き方や持ち方に合わせて鈴の鳴りやすさを選べます。

■ ロック画面からすぐにオン・オフ
アプリを開かなくても、ロック画面からすぐに鈴を止めたり鳴らしたりできます。
山小屋など静かにしたい場所でも、アプリを開く必要はありません。

■ オリジナルの鈴の音
真鍮の鈴のように澄んで響く音を、独自に合成しました。

■ データを収集しません
アカウント、広告、分析機能はなく、データを送信しません。

※ bearbell は野生動物との遭遇を減らすための補助ツールであり、安全を保証するものではありません。登山の際は現地の案内と安全ルールに従ってください。
※ オンにしている間はバッテリーを追加で消費します。
```

## 繁體中文 (zh-Hant · 台灣) — 1.0.2

> 키워드 전략: 이름·부제에 있는 '熊鈴'·'登山'은 빼고, 대만에서 쓰는 산행어(爬山·健行·郊山·步道)와 대만흑곰(台灣黑熊·黑熊), 고산·국립공원 지명(百岳·玉山·雪山·合歡山·太魯閣·雪霸)을 넣었다. 중국어는 한 글자 검색도 있어 '熊'·'鈴'을 끝에 붙였다.

- **App 名稱** (30자): `bearbell - 熊鈴`
- **副標題** (App Store, 30자): `每一步都會響的登山熊鈴`
- **簡短說明** (Play, 80자): `放在口袋裡、關掉螢幕也照樣響，走一步響一聲的熊鈴 App。`
- **宣傳文字** (App Store, 170자): `走進台灣山林，讓黑熊和野生動物知道有人經過。爬山、健行時放進口袋或背包，每走一步鈴鐺就會響，在鎖定畫面就能直接開啟或關閉。`
- **關鍵字** (App Store, 100자): `台灣黑熊,黑熊,防熊,熊出沒,爬山,健行,百岳,玉山,雪山,合歡山,山林,步道,郊山,野生動物,鈴鐺,鈴聲,露營,戶外,森林,國家公園,山屋,溯溪,徒步,太魯閣,雪霸,高山,驅熊,避熊,山徑,熊,鈴`
- **描述**:

```
bearbell 是一款搖一搖就會發出熊鈴聲的 App。
放進口袋或背包走路，每走一步鈴鐺就會響，讓山林裡的野生動物知道附近有人。

■ 關掉螢幕也會響
即使手機已鎖定、放在口袋裡，也能偵測搖晃並讓鈴鐺響起。

■ 選擇鈴聲
可從「叮鈴叮鈴」「叮鈴」「安靜」三種中，依照走路方式和手機放的位置，選擇鈴鐺響起的靈敏程度。

■ 在鎖定畫面直接開啟或關閉
不用打開 App，就能在鎖定畫面直接讓鈴鐺停止或重新響起。
在山屋等需要安靜的地方，也不必打開 App。

■ 原創鈴聲
特別為 bearbell 合成、像黃銅鈴鐺一樣清亮的聲音。

■ 不收集任何資料
沒有帳號、廣告或分析功能，不會傳送任何資料。

※ bearbell 是幫助減少與野生動物相遇的輔助工具，並不保證安全。登山時請遵守當地的指示與安全規範。
※ 開啟期間會額外消耗電量。
```

## Slovenčina (sk) — 1.0.2

> 키워드 전략: 슬로바키아어는 격변화가 많아 이름의 'medveďa'와 다른 꼴(medveď·medvede)을 따로 넣었다. 'Nízke'·'Fatra'는 'Tatry'와 조합돼 Nízke Tatry·Malá/Veľká Fatra 검색에 걸리게 했고, 버섯 채집(huby)도 넣었다.

- **Názov aplikácie** (30자): `bearbell - Zvonček na medveďa`
- **Podtitul** (App Store, 30자): `Zvoní pri každom kroku na túre`
- **Krátky popis** (Play, 80자): `Zvonček na medveďa, ktorý zvoní pri každom kroku, aj vo vrecku.`
- **Propagačný text** (App Store, 170자): `Daj zveri vedieť, že prichádzaš. bearbell zvoní pri každom kroku na túre v Tatrách aj inde a zapneš či vypneš ho priamo zo zamknutej obrazovky.`
- **Kľúčové slová** (App Store, 100자): `medveď,medvede,Tatry,Nízke,Fatra,turistika,hory,les,zver,divá,príroda,trek,chodník,zvonec,huby,túra`
- **Popis**:

```
bearbell premení telefón na zvonček na medveďa.
Nos ho vo vrecku alebo v batohu a pri každom kroku zazvoní, aby divá zver vedela, že je nablízku človek.

- Zvoní aj pri vypnutej obrazovke
Zachytí otrasy a zazvoní, aj keď je telefón zamknutý vo vrecku.

- Vyber si zvuk zvončeka
Cinkot, Cink alebo Ticho – podľa chôdze a toho, kde telefón nosíš, nastavíš, ako ľahko zvonček zazvoní.

- Zapnutie a vypnutie zo zamknutej obrazovky
Zvonček zastavíš alebo znova spustíš priamo zo zamknutej obrazovky. Keď potrebuješ ticho, nemusíš otvárať aplikáciu.

- Vlastný zvuk zvončeka
Jasný tón ako z mosadzného zvončeka, syntetizovaný špeciálne pre bearbell.

- Nezbiera žiadne údaje
Žiadne účty, reklamy ani analytika. Nič sa nikam neodosiela.

Poznámka: bearbell je pomôcka, ktorá môže pomôcť znížiť počet stretnutí s divou zverou. Nezaručuje tvoju bezpečnosť. Na túre vždy dodržiavaj miestne pokyny a bezpečnostné pravidlá.
Poznámka: Kým je bearbell zapnutý, spotrebúva viac batérie.
```

## Polski (pl) — 1.0.2

> 키워드 전략: 'bearbell - Dzwonek na niedźwiedzie'는 35자라 이름에 못 넣어, 이름 '…Dzwonek na szlak' + 부제 '…na niedźwiedzie…'로 나눠 'dzwonek na niedźwiedzie' 검색이 이름·부제 조합으로 걸리게 했다. 키워드는 단수형 'niedźwiedź', 곰이 나오는 산지(Bieszczady·Tatry·Beskidy), 버섯 채집(grzyby)을 넣었다.

- **Nazwa aplikacji** (30자): `bearbell - Dzwonek na szlak`
- **Podtytuł** (App Store, 30자): `Dzwoni na niedźwiedzie co krok`
- **Krótki opis** (Play, 80자): `Dzwonek na niedźwiedzie, który dzwoni z każdym krokiem, nawet w kieszeni.`
- **Tekst promocyjny** (App Store, 170자): `Daj znać zwierzętom, że idziesz. bearbell dzwoni z każdym krokiem na szlaku w Bieszczadach czy Tatrach, a włączysz go i wyłączysz prosto z ekranu blokady.`
- **Słowa kluczowe** (App Store, 100자): `niedźwiedź,miś,Bieszczady,Tatry,Beskidy,góry,turystyka,trekking,wędrówka,las,zwierzęta,dzikie,grzyby`
- **Opis**:

```
bearbell zamienia telefon w dzwonek na niedźwiedzie.
Trzymaj go w kieszeni lub plecaku, a zadzwoni z każdym krokiem, dając znać dzikim zwierzętom, że w pobliżu jest człowiek.

- Działa przy wyłączonym ekranie
Wykrywa wstrząsy i dzwoni, nawet gdy telefon jest zablokowany i schowany w kieszeni.

- Wybierz dźwięk dzwonka
Głośno, Średnio lub Cicho – dopasuj, jak łatwo dzwonek dzwoni, do swojego kroku i miejsca, w którym nosisz telefon.

- Włączanie i wyłączanie z ekranu blokady
Zatrzymaj lub uruchom dzwonek prosto z ekranu blokady. Gdy potrzebujesz ciszy, nie musisz otwierać aplikacji.

- Własny dźwięk dzwonka
Czysty dźwięk jak z mosiężnego dzwonka, zsyntetyzowany specjalnie dla bearbell.

- Żadnego zbierania danych
Bez kont, reklam i analityki. Nic nie jest nigdzie wysyłane.

Uwaga: bearbell to pomoc, która może zmniejszyć ryzyko spotkania z dzikimi zwierzętami. Nie gwarantuje bezpieczeństwa. Na szlaku zawsze stosuj się do lokalnych wskazówek i zasad bezpieczeństwa.
Uwaga: Włączony bearbell zużywa dodatkowo baterię.
```

## Română (ro) — 1.0.2

> 키워드 전략: 이름의 'urs'와 함께 복수형 'urși', 카르파티아와 곰이 자주 나오는 산(Bucegi·Făgăraș), 산행어 단·복수(drumeție·drumeții·traseu)를 넣었다. 'animale'+'sălbatice'는 따로 넣어 'animale sălbatice' 조합 검색에 걸리게 했다.

- **Numele aplicației** (30자): `bearbell - Clopoțel pentru urs`
- **Subtitlu** (App Store, 30자): `Sună la fiecare pas pe munte`
- **Descriere scurtă** (Play, 80자): `Clopoțel pentru urs care sună la fiecare pas, chiar și în buzunar.`
- **Text promoțional** (App Store, 170자): `Anunță animalele sălbatice că vii. bearbell sună la fiecare pas pe traseu, în Carpați sau oriunde, și îl pornești sau oprești direct de pe ecranul de blocare.`
- **Cuvinte cheie** (App Store, 100자): `urs,urși,Carpați,Bucegi,Făgăraș,drumeție,drumeții,traseu,hiking,pădure,animale,sălbatice,clopot,trek`
- **Descriere**:

```
bearbell îți transformă telefonul într-un clopoțel pentru urs.
Ține-l în buzunar sau în rucsac și va suna la fiecare pas, ca animalele sălbatice să știe că e un om prin apropiere.

- Sună și cu ecranul stins
Detectează mișcarea și sună chiar și când telefonul e blocat, în buzunar.

- Alege sunetul clopoțelului
Tare, Mediu sau Încet – alegi cât de ușor sună clopoțelul, după pasul tău și locul unde ții telefonul.

- Pornești și oprești de pe ecranul de blocare
Oprește sau pornește clopoțelul direct de pe ecranul de blocare. Când ai nevoie de liniște, nu trebuie să deschizi aplicația.

- Un sunet de clopoțel original
Un sunet clar, ca de clopoțel de alamă, sintetizat special pentru bearbell.

- Nu colectează date
Fără conturi, reclame sau analize. Nimic nu este trimis nicăieri.

Notă: bearbell este un ajutor care poate reduce întâlnirile cu animalele sălbatice. Nu îți garantează siguranța. Pe munte respectă întotdeauna indicațiile locale și regulile de siguranță.
Notă: Cât timp este pornit, bearbell consumă baterie suplimentară.
```

## Slovenščina (sl) — 1.0.2

> 키워드 전략: 이름의 'medveda'와 다른 꼴(medved·medvedi), 곰 서식지 지명(Kočevje·Kočevski Rog·Snežnik), 슬로베니아 산행어(pohodništvo·hribi·planinarjenje), 버섯 채집(gobe)을 넣었다. 'Kočevski'+'Rog'는 조합 검색용으로 나눴다.

- **Ime aplikacije** (30자): `bearbell - Zvonček za medveda`
- **Podnaslov** (App Store, 30자): `Zvoni ob vsakem koraku v gorah`
- **Kratek opis** (Play, 80자): `Zvonček za medveda, ki zazvoni ob vsakem koraku, tudi v žepu.`
- **Promocijsko besedilo** (App Store, 170자): `Naj divje živali vedo, da prihajaš. bearbell zazvoni ob vsakem koraku v hribih in gozdovih, vklopiš in izklopiš pa ga kar z zaklenjenega zaslona.`
- **Ključne besede** (App Store, 100자): `medved,medvedi,Kočevje,Kočevski,Rog,Snežnik,pohodništvo,hribi,planinarjenje,gozd,divjad,narava,gobe`
- **Opis**:

```
bearbell spremeni telefon v zvonček za medveda.
Imej ga v žepu ali nahrbtniku in ob vsakem koraku zazvoni, da divje živali vedo, da je v bližini človek.

- Zvoni tudi z izklopljenim zaslonom
Zazna tresenje in zazvoni, tudi ko je telefon zaklenjen v žepu.

- Izberi zvok zvončka
Cin-cin, Cin ali Tiho – glede na hojo in to, kje nosiš telefon, nastaviš, kako hitro zvonček zazvoni.

- Vklop in izklop z zaklenjenega zaslona
Zvonček ustaviš ali znova vklopiš kar z zaklenjenega zaslona. Ko potrebuješ tišino, ti aplikacije ni treba odpreti.

- Lasten zvok zvončka
Čist zven, kot pri medeninastem zvončku, sintetiziran posebej za bearbell.

- Ne zbira podatkov
Brez računov, oglasov in analitike. Nič se ne pošilja nikamor.

Opomba: bearbell je pripomoček, ki lahko pomaga zmanjšati srečanja z divjimi živalmi. Ne zagotavlja tvoje varnosti. V hribih vedno upoštevaj lokalna navodila in varnostna pravila.
Opomba: Ko je bearbell vklopljen, porabi dodatno baterijo.
```

## Hrvatski (hr) — 1.0.2

> 키워드 전략: 이름의 'medvjeda'와 다른 꼴(medvjed·medvjedi), 곰 서식지(Gorski kotar·Velebit·Risnjak·Lika), 산행어(planinarenje·planina·staza), 버섯 채집(gljive)을 넣었다. 'Gorski kotar'는 지명이라 붙여 썼다.

- **Naziv aplikacije** (30자): `bearbell - Zvonce za medvjeda`
- **Podnaslov** (App Store, 30자): `Zvoni sa svakim korakom u gori`
- **Kratki opis** (Play, 80자): `Zvonce za medvjeda koje zvoni sa svakim korakom, čak i u džepu.`
- **Promotivni tekst** (App Store, 170자): `Neka divlje životinje znaju da dolaziš. bearbell zvoni sa svakim korakom na planinarskoj stazi, a uključuješ ga i isključuješ izravno sa zaključanog zaslona.`
- **Ključne riječi** (App Store, 100자): `medvjed,medvjedi,Gorski kotar,Velebit,Risnjak,Lika,planinarenje,planina,staza,šuma,divljač,gljive`
- **Opis**:

```
bearbell pretvara tvoj telefon u zvonce za medvjeda.
Drži ga u džepu ili ruksaku i zazvonit će sa svakim korakom, kako bi divlje životinje znale da je čovjek u blizini.

- Zvoni i kad je zaslon ugašen
Prepoznaje protresanje i zvoni čak i kad je telefon zaključan u džepu.

- Odaberi zvuk zvonca
Cin-cin, Cin ili Tiho – prema svom hodu i mjestu gdje nosiš telefon odaberi koliko lako zvonce zazvoni.

- Uključivanje i isključivanje sa zaključanog zaslona
Zaustavi ili ponovno pokreni zvonce izravno sa zaključanog zaslona. Kad ti treba tišina, ne moraš otvarati aplikaciju.

- Vlastiti zvuk zvonca
Jasan zvuk poput mjedenog zvonca, sintetiziran posebno za bearbell.

- Ne prikuplja podatke
Bez računa, oglasa i analitike. Ništa se nikamo ne šalje.

Napomena: bearbell je pomagalo koje može smanjiti susrete s divljim životinjama. Ne jamči tvoju sigurnost. U planini se uvijek pridržavaj lokalnih uputa i sigurnosnih pravila.
Napomena: Dok je uključen, bearbell troši dodatnu bateriju.
```

## Italiano (it) — 1.0.2

> 키워드 전략: 이름의 'antiorso'는 한 단어라 'orso'·'orsi'를 따로 넣었고(→ 'campanello orso' 조합 검색), 곰이 나오는 지역(Trentino·Abruzzo·Dolomiti), 산행어(escursionismo·trekking·sentiero), 소방울(campanaccio), 버섯 채집(funghi)을 넣었다.

- **Nome dell'app** (30자): `bearbell - Campanello antiorso`
- **Sottotitolo** (App Store, 30자): `Suona a ogni passo in montagna`
- **Descrizione breve** (Play, 80자): `Il campanello antiorso che suona a ogni passo, anche in tasca a schermo spento.`
- **Testo promozionale** (App Store, 170자): `Fai sapere agli animali selvatici che arrivi. bearbell suona a ogni passo sul sentiero, dalle Dolomiti all'Abruzzo, e si accende o spegne dalla schermata di blocco.`
- **Parole chiave** (App Store, 100자): `orso,orsi,Trentino,Abruzzo,Dolomiti,escursionismo,trekking,sentiero,campanaccio,bosco,funghi,fauna`
- **Descrizione**:

```
bearbell trasforma il telefono in un campanello antiorso.
Tienilo in tasca o nello zaino: suona a ogni passo e fa sapere agli animali selvatici che c'è una persona nelle vicinanze.

- Funziona a schermo spento
Rileva i movimenti e suona anche quando il telefono è bloccato in tasca.

- Scegli il suono del campanello
Forte, Medio o Piano: scegli quanto facilmente suona il campanello in base al tuo passo e a dove tieni il telefono.

- Accendi e spegni dalla schermata di blocco
Ferma o fai ripartire il campanello direttamente dalla schermata di blocco. Quando serve silenzio, non devi aprire l'app.

- Un suono originale
Un suono limpido, come quello di un campanello d'ottone, sintetizzato apposta per bearbell.

- Nessun dato raccolto
Niente account, pubblicità o analisi. Nessun dato viene inviato.

Nota: bearbell è un aiuto che può ridurre gli incontri con la fauna selvatica. Non garantisce la tua sicurezza. Segui sempre le indicazioni locali e le regole di sicurezza sul sentiero.
Nota: Tenere bearbell acceso consuma più batteria.
```

## 1.0.3 무료 체험 안내 단락

App Store 가이드라인 2.3.2(인앱 결제가 필요한 기능 명시)에 맞춰 1.0.3부터 각 언어 설명의 면책 문구(※) 바로 앞에 아래 단락을 넣었다. 업데이트 문구(What's New)와 Play 출시 노트도 같은 내용이다.

- **App Store** — 잠금화면 끄고 켜기를 이용권 기능으로 적고, 유료 시절 구매자 안내 문장을 붙인다.
- **Google Play** — '잠금화면에서 끄고 켜기'를 '알림에서 끄고 켜기'로 바꾸고, Play에서는 유료로 판 적이 없으므로 기존 구매자 문장은 넣지 않는다.

| 언어 | 제목 | App Store 본문 |
|---|---|---|
| ko | ■ 무료 체험과 평생 이용권 | 앱 화면을 켜 둔 동안 한 번에 2분까지 무료로 울려 볼 수 있어요. 화면을 끄거나 주머니에 넣어도 계속 울리는 기능과 잠금화면에서 끄고 켜기는 평생 이용권(한 번 구매)으로 쓸 수 있어요. 이전에 앱을 구매하신 분은 추가 결제 없이 모두 쓸 수 있어요. |
| en-US | ■ Free trial and Lifetime unlock | Try the bell free for up to 2 minutes at a time while the app is on screen. Ringing with the screen off or in your pocket, plus turning it on and off from the Lock Screen, comes with the one-time Lifetime unlock. If you bought the app before, everything stays unlocked at no extra cost. |
| ja | ■ 無料体験と買い切り版 | アプリの画面を表示している間、1回につき2分まで無料で鳴らせます。画面を消しても、ポケットの中でも鳴り続ける機能と、ロック画面からのオン・オフは買い切り版（1回の購入）で使えます。以前にアプリを購入した方は、追加料金なしですべて使えます。 |
| zh-Hant | ■ 免費試用與永久使用權 | 開著 App 畫面時，每次可免費響鈴最多 2 分鐘。關掉螢幕或放進口袋也持續響鈴，以及在鎖定畫面開關，需購買永久使用權（一次購買）。先前已購買 App 的使用者，無需額外付費即可使用全部功能。 |
| sk | ■ Bezplatná skúška a doživotný prístup | Kým je aplikácia na obrazovke, môžete zvonček skúšať zadarmo až 2 minúty naraz. Zvonenie pri vypnutej obrazovke alebo vo vrecku a zapínanie či vypínanie zo zamknutej obrazovky získate s jednorazovým doživotným prístupom. Ak ste si aplikáciu kúpili predtým, všetko máte odomknuté bez príplatku. |
| pl | ■ Darmowa wersja próbna i dostęp dożywotni | Gdy aplikacja jest na ekranie, możesz za darmo używać dzwonka do 2 minut naraz. Dzwonienie przy wyłączonym ekranie lub w kieszeni oraz włączanie i wyłączanie z ekranu blokady daje jednorazowy zakup dostępu dożywotniego. Jeśli kupiłeś aplikację wcześniej, wszystko masz odblokowane bez dopłat. |
| ro | ■ Probă gratuită și acces pe viață | Cât timp aplicația este pe ecran, poți folosi clopoțelul gratuit până la 2 minute o dată. Sunetul cu ecranul stins sau în buzunar și pornirea/oprirea de pe ecranul de blocare vin cu achiziția unică Acces pe viață. Dacă ai cumpărat aplicația înainte, ai totul deblocat fără costuri suplimentare. |
| sl-SI | ■ Brezplačni preizkus in trajni dostop | Ko je aplikacija na zaslonu, lahko zvonček brezplačno uporabljate do 2 minuti naenkrat. Zvonjenje z ugasnjenim zaslonom ali v žepu ter vklop in izklop z zaklenjenega zaslona dobite z enkratnim nakupom trajnega dostopa. Če ste aplikacijo kupili že prej, imate vse odklenjeno brez doplačila. |
| hr | ■ Besplatna proba i doživotni pristup | Dok je aplikacija na zaslonu, zvonce možete besplatno koristiti do 2 minute odjednom. Zvonjenje s ugašenim zaslonom ili u džepu te uključivanje i isključivanje sa zaključanog zaslona dobivate jednokratnom kupnjom doživotnog pristupa. Ako ste aplikaciju kupili ranije, sve vam je otključano bez doplate. |
| it | ■ Prova gratuita e accesso a vita | Mentre l'app è sullo schermo puoi usare il campanello gratis fino a 2 minuti alla volta. Il suono a schermo spento o in tasca e l'accensione e lo spegnimento dalla schermata di blocco sono inclusi nell'acquisto unico Accesso a vita. Se hai già acquistato l'app, hai tutto sbloccato senza costi aggiuntivi. |

## Google Play

Play Console 기본 스토어 등록정보는 위 언어별 문안을 그대로 쓰되, 아래만 다르다. 입력용 전체 문안(10개 언어)은 `~/.aside/u/0/store/play/listing.json`에 있다.

| 항목 | Play 값 | App Store와 차이 |
|---|---|---|
| 앱 이름 (30자) | 각 언어의 App Store 앱 이름 그대로 | 없음 |
| 간단한 설명 (80자) | 각 언어의 "짧은 설명 (Play)" 그대로 | App Store 부제·프로모션 텍스트·키워드는 Play에 없음 |
| 자세한 설명 (4000자) | 각 언어의 설명에서 잠금화면 섹션만 교체 | 아래 참고 |

- **잠금화면 → 알림** — Android 앱에는 잠금화면 Live Activity·Dynamic Island가 없고, 켜 두는 동안 상시 알림에 끄기/켜기 액션 버튼이 붙는다. 그래서 "잠금화면에서 바로 끄고 켜기" 섹션을 "알림에서 바로 끄고 켜기"로 바꾸고, 버튼 이름은 `modules/bearbell-engine/android/src/main/res/values*/strings.xml`의 `bearbell_action_turn_off`/`bearbell_action_turn_on` 문구(끄기/켜기, Turn off/Turn on, オフ/オン, 關閉/開啟, Vypnúť/Zapnúť, Wyłącz/Włącz, Oprește/Pornește, Izklopi/Vklopi, Isključi/Uključi, Spegni/Accendi)를 그대로 쓴다.
  - 예(한국어): `■ 알림에서 바로 끄고 켜기` / `켜 두는 동안 알림이 표시돼요. 앱을 열지 않아도 알림의 '끄기' 버튼으로 바로 멈추고, '켜기'를 누르면 다시 울려요.`
- **플랫폼 이름 없음** — iPhone/iOS/App Store 언급은 원래 없으며 Play 문안에도 넣지 않는다. 면책 문구(안전 미보장·배터리 추가 사용)는 그대로 둔다.
- **Play 정책** — 제목에 이모티콘·대문자 강조·가격/할인·"최고/1위" 표현을 넣지 않고, 설명에 키워드 나열을 하지 않는다. App Store 키워드 목록은 Play에 옮기지 않는다.
- **언어 (Play Console "언어 추가")** — 한국어 – ko-KR(기본), 영어(미국) – en-US, 일본어 – ja-JP, 중국어(번체) – zh-TW, 슬로바키아어 – sk, 폴란드어 – pl-PL, 루마니아어 – ro, 슬로베니아어 – sl, 크로아티아어 – hr, 이탈리아어 – it-IT.

## 심사 메모 (App Review / Play 포그라운드 서비스 신고)

**App Store — Notes for Review (영어)**

```
bearbell is a bear bell for hikers. Its core feature is ringing a bell sound in the background while the phone is locked in a pocket, triggered by walking motion (accelerometer).
To do this, while the user has turned bearbell on, the app keeps an audio session active (UIBackgroundModes: audio) and plays the bell sound whenever shaking is detected. When the user turns it off, the audio session is released and the app no longer runs in the background.
How to test: tap "Turn on", lock the phone, and shake it — the bell rings. The Live Activity on the Lock Screen can turn it off and on.
The app bundle includes a WidgetKit extension (com.doublejbs.bearbell.widgets). It exists only to render the Live Activity (Lock Screen banner and Dynamic Island). The app does not offer any Home Screen or Lock Screen widgets, so nothing appears in the widget gallery — this is expected.
No account is required. No data is collected.
```

**App Store — 2.1 Information Needed 답변 (2026-10-08 심사, "위젯 확장을 추가할 수 없었다" 질의)**

위젯 확장(`com.doublejbs.bearbell.widgets`)은 `expo-widgets` 플러그인이 Live Activity를 표시하기 위해 항상 생성하는 타깃이며, `app.json`의 `widgets: []`이므로 홈 화면·잠금화면 위젯은 하나도 정의되어 있지 않다. 위젯 갤러리에 아무것도 나오지 않는 것이 정상 동작이다. App Store Connect 심사 메시지에 아래를 그대로 답변한다.

```
Thank you for the review.

No — bearbell does not offer any Home Screen or Lock Screen widgets, so there is nothing to add from the widget gallery. This is expected behavior, not a bug.

The app bundle does contain a WidgetKit extension (com.doublejbs.bearbell.widgets), but it exists solely to render the app's Live Activity. Live Activities are implemented with ActivityKit and must be hosted in a WidgetKit extension; that is the only reason the extension is present. It declares no WidgetKit widget configurations.

What the extension actually provides:
- When the user turns bearbell on, a Live Activity appears on the Lock Screen (and in the Dynamic Island on supported iPhones) showing that the bell is active, the selected sensitivity, and an elapsed-time counter.
- The Live Activity has a button to turn the bell off, and once off, a button to turn it back on, so the user does not need to unlock the phone and open the app.
- When the user turns the bell off from the Live Activity, it switches to an "off" state with a button to turn it back on. Turning it off inside the app ends the Live Activity, and it is also dismissed when the app is quit.

How to see it: open bearbell, tap "Turn on", then lock the device. The Live Activity is shown on the Lock Screen, and its button is interactive on iOS 17 and later. We verified this on an iPhone 15 Pro. The app is distributed as iPhone-only (supportsTablet is off), so on iPad it runs in iPhone compatibility mode.

We have also revised the App Store description to remove the Android references noted under Guideline 2.3.10.
```

**Google Play — 포그라운드 서비스 신고 (mediaPlayback)**

```
The foreground service plays the bear bell sound, which is the app's core feature: while the user has turned bearbell on, it listens to the accelerometer and plays the bell sound each time walking motion is detected, including while the screen is off and the phone is in a pocket. The user starts and stops it explicitly (in the app or from the notification). The service does not run when bearbell is off.
```
