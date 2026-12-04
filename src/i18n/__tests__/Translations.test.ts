import { Sensitivity } from '../../../modules/bearbell-engine/src/Sensitivity';
import { AppLanguage } from '../AppLanguage';
import { TRANSLATIONS } from '../Translations';

const collectLeafPaths = (value: unknown, prefix = ''): string[] => {
  if (typeof value !== 'object' || value === null) {
    return [prefix];
  }

  return Object.entries(value).flatMap(([key, child]) =>
    collectLeafPaths(child, prefix ? `${prefix}.${key}` : key),
  );
};

const collectLeafValues = (value: unknown): unknown[] => {
  if (typeof value !== 'object' || value === null) {
    return [value];
  }

  return Object.values(value).flatMap(collectLeafValues);
};

describe('TRANSLATIONS', () => {
  const languages = Object.values(AppLanguage);

  it('모든 언어가 있다', () => {
    expect(Object.keys(TRANSLATIONS).sort()).toEqual([...languages].sort());
  });

  it('모든 언어가 같은 키 구조를 가진다', () => {
    const koreanPaths = collectLeafPaths(TRANSLATIONS[AppLanguage.Ko]).sort();

    languages.forEach((language) => {
      expect(collectLeafPaths(TRANSLATIONS[language]).sort()).toEqual(koreanPaths);
    });
  });

  it('빈 문자열이 없다 (함수 문구는 결과로 확인)', () => {
    languages.forEach((language) => {
      collectLeafValues(TRANSLATIONS[language]).forEach((value) => {
        if (typeof value === 'function') {
          expect(String(value('x')).trim()).not.toBe('');

          return;
        }

        expect(typeof value).toBe('string');
        expect(String(value).trim()).not.toBe('');
      });
    });
  });

  // 감도 라벨은 Dynamic Island compact 영역에도 보이므로 영어 'Jingle'(6자) 수준으로 짧게 둔다 (docs/Spec.md §10.1)
  it('모든 언어의 감도 라벨은 7자 이하이고 서로 다르다', () => {
    languages.forEach((language) => {
      const labels = Object.values(TRANSLATIONS[language].sensitivity.labels);

      labels.forEach((label) => {
        expect([...label].length).toBeLessThanOrEqual(7);
      });

      expect(new Set(labels).size).toBe(labels.length);
    });
  });

  it('한국어 문구는 기존 화면 문구와 같다', () => {
    const ko = TRANSLATIONS[AppLanguage.Ko];

    expect(ko.status.armedTitle).toBe('흔들면 울려요');
    expect(ko.status.pausedTitle).toBe('잠시 꺼둠');
    expect(ko.power.turnOn).toBe('켜기');
  });

  it('영어·일본어 대표 문구가 스펙과 같다', () => {
    const en = TRANSLATIONS[AppLanguage.En];
    const ja = TRANSLATIONS[AppLanguage.Ja];

    expect(en.status.armedTitle).toBe('Shake to ring');
    expect(ja.status.armedTitle).toBe('振ると鳴ります');
  });

  // 표시 이름만 '방울 소리'로 바꾸고 내부 값(high/mid/low)은 그대로 둔다 (docs/Spec.md §1.4, §10)
  describe('방울 소리 문구', () => {
    const BELL_SOUND_COPY = {
      [AppLanguage.Ko]: {
        title: '방울 소리',
        labels: {
          [Sensitivity.High]: '짤랑짤랑',
          [Sensitivity.Mid]: '딸랑',
          [Sensitivity.Low]: '조용히',
        },
        armedDetail: '딸랑 · 흔들면 울려요',
      },
      [AppLanguage.En]: {
        title: 'Bell sound',
        labels: {
          [Sensitivity.High]: 'Jingle',
          [Sensitivity.Mid]: 'Ding',
          [Sensitivity.Low]: 'Quiet',
        },
        armedDetail: 'Ding · Shake to ring',
      },
      [AppLanguage.Ja]: {
        title: '鈴の音',
        labels: {
          [Sensitivity.High]: 'チリンチリン',
          [Sensitivity.Mid]: 'チリン',
          [Sensitivity.Low]: '静か',
        },
        armedDetail: 'チリン · 振ると鳴ります',
      },
      [AppLanguage.ZhHant]: {
        title: '鈴聲',
        labels: {
          [Sensitivity.High]: '叮鈴叮鈴',
          [Sensitivity.Mid]: '叮鈴',
          [Sensitivity.Low]: '安靜',
        },
        armedDetail: '叮鈴 · 搖一搖就會響',
      },
      [AppLanguage.Sk]: {
        title: 'Zvuk zvončeka',
        labels: {
          [Sensitivity.High]: 'Cinkot',
          [Sensitivity.Mid]: 'Cink',
          [Sensitivity.Low]: 'Ticho',
        },
        armedDetail: 'Cink · Zatras a zazvoní',
      },
      [AppLanguage.Pl]: {
        title: 'Dźwięk dzwonka',
        labels: {
          [Sensitivity.High]: 'Głośno',
          [Sensitivity.Mid]: 'Średnio',
          [Sensitivity.Low]: 'Cicho',
        },
        armedDetail: 'Średnio · Potrząśnij, a zadzwoni',
      },
      [AppLanguage.Ro]: {
        title: 'Sunetul clopoțelului',
        labels: {
          [Sensitivity.High]: 'Tare',
          [Sensitivity.Mid]: 'Mediu',
          [Sensitivity.Low]: 'Încet',
        },
        armedDetail: 'Mediu · Scutură ca să sune',
      },
      [AppLanguage.Sl]: {
        title: 'Zvok zvončka',
        labels: {
          [Sensitivity.High]: 'Cin-cin',
          [Sensitivity.Mid]: 'Cin',
          [Sensitivity.Low]: 'Tiho',
        },
        armedDetail: 'Cin · Stresi, da zazvoni',
      },
      [AppLanguage.Hr]: {
        title: 'Zvuk zvonca',
        labels: {
          [Sensitivity.High]: 'Cin-cin',
          [Sensitivity.Mid]: 'Cin',
          [Sensitivity.Low]: 'Tiho',
        },
        armedDetail: 'Cin · Protresi da zazvoni',
      },
      [AppLanguage.It]: {
        title: 'Suono del campanello',
        labels: {
          [Sensitivity.High]: 'Forte',
          [Sensitivity.Mid]: 'Medio',
          [Sensitivity.Low]: 'Piano',
        },
        armedDetail: 'Medio · Scuoti per farlo suonare',
      },
    };

    it.each(Object.values(AppLanguage))('%s 섹션 제목과 세 라벨이 스펙과 같다', (language) => {
      const translation = TRANSLATIONS[language];
      const expected = BELL_SOUND_COPY[language];

      expect(translation.sensitivity.title).toBe(expected.title);
      expect(translation.sensitivity.labels).toEqual(expected.labels);
    });

    it.each(Object.values(AppLanguage))('%s Live Activity 켜짐 본문은 라벨 · 안내 문구다', (language) => {
      const translation = TRANSLATIONS[language];
      const expected = BELL_SOUND_COPY[language];

      expect(translation.liveActivity.armedDetail(expected.labels[Sensitivity.Mid])).toBe(
        expected.armedDetail,
      );
    });
  });

  // 체험·평생 이용권 문구 (docs/Spec.md §14.6)
  describe('체험·이용권 문구', () => {
    const TRIAL_COPY = {
      [AppLanguage.Ko]: {
        pausedTitle: '폰을 흔들어 보세요',
        pausedSubtitle: '켜고 흔들면 진짜 방울처럼 울려요 · 2분 무료 체험',
        armedSubtitle: '체험 중 · 1:59 남음',
        button: '평생 이용권 ₩1,100',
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
      [AppLanguage.En]: {
        pausedTitle: 'Give it a shake',
        pausedSubtitle: 'Turn it on and shake, it rings like a real bell · 2-minute free trial',
        armedSubtitle: 'Trial · 1:59 left',
        button: 'Lifetime unlock ₩1,100',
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
      [AppLanguage.Ja]: {
        pausedTitle: '振ってみてください',
        pausedSubtitle: 'オンにして振ると本物の鈴のように鳴ります · 2分間無料体験',
        armedSubtitle: '体験中 · 残り1:59',
        button: '買い切り版 ₩1,100',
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

    it.each([AppLanguage.Ko, AppLanguage.En, AppLanguage.Ja] as const)('%s 문구가 스펙과 같다', (language) => {
      const { trial, unlock } = TRANSLATIONS[language];
      const expected = TRIAL_COPY[language];

      expect(trial.pausedTitle).toBe(expected.pausedTitle);
      expect(trial.pausedSubtitle).toBe(expected.pausedSubtitle);
      expect(trial.armedSubtitle('1:59')).toBe(expected.armedSubtitle);
      expect(unlock.button('₩1,100')).toBe(expected.button);
      expect(unlock.buttonWithoutPrice).toBe(expected.buttonWithoutPrice);
      expect(unlock.sheetTitle).toBe(expected.sheetTitle);
      expect(unlock.featureBackground).toBe(expected.featureBackground);
      expect(unlock.featureLockScreen).toBe(expected.featureLockScreen);
      expect(unlock.featureNotification).toBe(expected.featureNotification);
      expect(unlock.featureOneTime).toBe(expected.featureOneTime);
      expect(unlock.restore).toBe(expected.restore);
      expect(unlock.later).toBe(expected.later);
      expect(unlock.pending).toBe(expected.pending);
      expect(unlock.failed).toBe(expected.failed);
      expect(unlock.nothingToRestore).toBe(expected.nothingToRestore);
    });

    it.each(Object.values(AppLanguage))('%s 남은 시간·가격 자리표시를 문구에 넣는다', (language) => {
      const { trial, unlock } = TRANSLATIONS[language];

      expect(trial.armedSubtitle('1:59')).toContain('1:59');
      expect(unlock.button('€0,99')).toContain('€0,99');
      expect(unlock.button('€0,99')).toContain(unlock.buttonWithoutPrice);
    });

    it.each(Object.values(AppLanguage))('%s 시트 두 번째 항목은 플랫폼별로 다르다', (language) => {
      const { unlock } = TRANSLATIONS[language];

      expect(unlock.featureLockScreen).not.toBe(unlock.featureNotification);
    });
  });
});
