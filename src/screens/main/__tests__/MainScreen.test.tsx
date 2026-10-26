import { act, render, screen, userEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import * as Engine from '../../../engine/BearbellEngine';
import MainScreen from '../MainScreen';

jest.mock('../../../engine/BearbellEngine', () => ({
  startEngine: jest.fn(() => Promise.resolve()),
  stopEngine: jest.fn(() => Promise.resolve()),
  setEngineSensitivity: jest.fn(),
  ringBell: jest.fn(),
  addRunningChangeListener: jest.fn(() => ({ remove: jest.fn() })),
  getEntitlement: jest.fn(() => 'unlocked'),
  refreshEntitlement: jest.fn(() => Promise.resolve('unlocked')),
  getUnlockProduct: jest.fn(() => Promise.resolve({ displayPrice: '₩1,100' })),
  purchaseUnlock: jest.fn(() => Promise.resolve('cancelled')),
  restorePurchases: jest.fn(() => Promise.resolve('trial')),
  addEntitlementChangeListener: jest.fn(() => ({ remove: jest.fn() })),
}));

jest.mock('../../../liveActivity/LiveActivityController', () => ({
  startLiveActivity: jest.fn(() => Promise.resolve()),
  updateLiveActivity: jest.fn(() => Promise.resolve()),
  setLiveActivityArmed: jest.fn(() => Promise.resolve()),
  endLiveActivities: jest.fn(() => Promise.resolve()),
}));

// 1초 단위 카운트다운은 useTrialCountdown 테스트에서 가짜 타이머로 확인하고, 화면 테스트는 남은 시간을 고정한다
let mockTrialRemainingSeconds: number | null = null;

jest.mock('../useTrialCountdown', () => ({
  __esModule: true,
  default: () => ({
    remainingSeconds: mockTrialRemainingSeconds,
    startCountdown: jest.fn(),
    resetCountdown: jest.fn(),
  }),
}));

let mockLanguageCode = 'ko';

jest.mock('expo-localization', () => ({
  getLocales: () => [{ languageCode: mockLanguageCode }],
  useLocales: () => [{ languageCode: mockLanguageCode }],
}));

const mockedEngine = Engine as jest.Mocked<typeof Engine>;

const SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const renderScreen = () =>
  render(
    <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
      <MainScreen />
    </SafeAreaProvider>,
  );

const setPlatformOS = (os: typeof Platform.OS) => {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
};

describe('MainScreen', () => {
  const originalOS = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    mockLanguageCode = 'ko';
    mockTrialRemainingSeconds = null;
    mockedEngine.getEntitlement.mockReturnValue('unlocked' as never);
    mockedEngine.refreshEntitlement.mockResolvedValue('unlocked' as never);
    mockedEngine.getUnlockProduct.mockResolvedValue({ displayPrice: '₩1,100' });
  });

  afterAll(() => {
    setPlatformOS(originalOS);
  });

  it('타이틀, 꺼짐 상태 문구, 감도 3칸, 켜기 버튼을 렌더한다', async () => {
    await renderScreen();

    expect(screen.getByText('bearbell')).toBeOnTheScreen();
    expect(screen.getByText('잠시 꺼둠')).toBeOnTheScreen();
    expect(screen.getByText('조용히 해야 할 땐 꺼두세요')).toBeOnTheScreen();
    expect(screen.getByText('방울 소리')).toBeOnTheScreen();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: '딸랑' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '짤랑짤랑' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: '켜기' })).toBeOnTheScreen();
  });

  it('켜기를 누르면 켜짐 상태 문구와 끄기 버튼으로 바뀐다', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(screen.getByRole('button', { name: '켜기' }));

    expect(await screen.findByText('흔들면 울려요')).toBeOnTheScreen();
    expect(screen.getByText('걸을 때 주머니나 가방에 넣어두세요')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: '끄기' })).toBeSelected();
    expect(mockedEngine.startEngine).toHaveBeenCalledWith('mid');
  });

  it('감도 칸을 누르면 선택이 바뀐다', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(screen.getByRole('radio', { name: '조용히' }));

    expect(screen.getByRole('radio', { name: '조용히' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '딸랑' })).not.toBeChecked();
    expect(mockedEngine.setEngineSensitivity).toHaveBeenCalledWith('low');
  });

  it('곰을 탭하면 종을 한 번 울린다', async () => {
    const user = userEvent.setup();
    await renderScreen();

    await user.press(screen.getByRole('button', { name: '방울 울리기' }));

    expect(mockedEngine.ringBell).toHaveBeenCalledTimes(1);
  });

  it('기기 언어가 영어면 영어로 표시한다', async () => {
    mockLanguageCode = 'en';
    await renderScreen();

    expect(screen.getByText('bearbell')).toBeOnTheScreen();
    expect(screen.getByText('Paused')).toBeOnTheScreen();
    expect(screen.getByText('Bell sound')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'Ding' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'Turn on' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ring the bell' })).toBeOnTheScreen();
  });

  it('기기 언어가 일본어면 일본어로 표시한다', async () => {
    mockLanguageCode = 'ja';
    await renderScreen();

    expect(screen.getByText('一時停止中')).toBeOnTheScreen();
    expect(screen.getByText('鈴の音')).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: 'チリン' })).toBeChecked();
    expect(screen.getByRole('button', { name: 'オンにする' })).toBeOnTheScreen();
  });

  it('Unlocked 면 이용권 버튼과 체험 문구를 보여주지 않는다', async () => {
    await renderScreen();
    await act(async () => {});

    expect(screen.queryByText(/평생 이용권/)).not.toBeOnTheScreen();
    expect(screen.queryByText('폰을 흔들어 보세요')).not.toBeOnTheScreen();
  });

  describe('체험(Trial)', () => {
    beforeEach(() => {
      mockedEngine.getEntitlement.mockReturnValue('trial' as never);
      mockedEngine.refreshEntitlement.mockResolvedValue('trial' as never);
    });

    it('꺼짐이면 체험 문구와 가격이 붙은 이용권 버튼을 보여준다', async () => {
      await renderScreen();

      expect(screen.getByText('폰을 흔들어 보세요')).toBeOnTheScreen();
      expect(screen.getByText('켜고 흔들면 진짜 방울처럼 울려요 · 2분 무료 체험')).toBeOnTheScreen();
      expect(
        await screen.findByRole('button', { name: '평생 이용권 ₩1,100' }),
      ).toBeOnTheScreen();
    });

    it('가격을 못 불러오면 가격 없이 이용권 버튼을 보여준다', async () => {
      mockedEngine.getUnlockProduct.mockResolvedValue(null);
      await renderScreen();
      await act(async () => {});

      expect(screen.getByRole('button', { name: '평생 이용권' })).toBeOnTheScreen();
    });

    it('앱에서 켠 체험은 남은 시간을 m:ss 로 표시한다', async () => {
      mockTrialRemainingSeconds = 119;

      const user = userEvent.setup();

      await renderScreen();
      await user.press(screen.getByRole('button', { name: '켜기' }));

      expect(await screen.findByText('체험 중 · 1:59 남음')).toBeOnTheScreen();
      expect(screen.getByText('흔들면 울려요')).toBeOnTheScreen();
    });

    it('남은 시간을 모르는 켜짐(복원·환불)은 기본 켜짐 문구를 보여준다', async () => {
      const user = userEvent.setup();

      await renderScreen();
      await user.press(screen.getByRole('button', { name: '켜기' }));

      expect(await screen.findByText('걸을 때 주머니나 가방에 넣어두세요')).toBeOnTheScreen();
      expect(screen.queryByText(/체험 중/)).not.toBeOnTheScreen();
    });

    it('iOS 에서 이용권 버튼을 누르면 잠금화면 문구가 담긴 구매 시트를 띄운다', async () => {
      setPlatformOS('ios');

      const user = userEvent.setup();

      await renderScreen();
      await user.press(await screen.findByRole('button', { name: '평생 이용권 ₩1,100' }));

      expect(screen.getByText('산에서 계속 쓰려면')).toBeOnTheScreen();
      expect(screen.getByText('화면을 꺼도, 주머니 속에서도 울려요')).toBeOnTheScreen();
      expect(screen.getByText('잠금화면에서 바로 끄고 켜요')).toBeOnTheScreen();
      expect(screen.getByText('한 번 구매로 계속 사용해요')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: '구매 복원' })).toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: '구매 복원' }));

      expect(mockedEngine.restorePurchases).toHaveBeenCalledTimes(1);
      expect(await screen.findByText('복원할 구매 내역이 없어요')).toBeOnTheScreen();

      await user.press(screen.getByRole('button', { name: '나중에' }));

      expect(screen.queryByText('산에서 계속 쓰려면')).not.toBeOnTheScreen();
    });

    it('Android 구매 시트는 잠금화면 대신 알림 문구를 쓴다', async () => {
      setPlatformOS('android');

      const user = userEvent.setup();

      await renderScreen();
      await user.press(await screen.findByRole('button', { name: '평생 이용권 ₩1,100' }));

      expect(screen.getByText('알림에서 바로 끄고 켜요')).toBeOnTheScreen();
      expect(screen.queryByText('잠금화면에서 바로 끄고 켜요')).not.toBeOnTheScreen();
    });

    it('시트의 주 버튼을 누르면 구매를 시작한다', async () => {
      setPlatformOS('ios');

      const user = userEvent.setup();

      await renderScreen();
      await user.press(await screen.findByRole('button', { name: '평생 이용권 ₩1,100' }));

      const purchaseButtons = screen.getAllByRole('button', { name: '평생 이용권 ₩1,100' });

      await user.press(purchaseButtons[purchaseButtons.length - 1]);

      expect(mockedEngine.purchaseUnlock).toHaveBeenCalledTimes(1);
    });

    it('구매 응답이 오지 않아도 나중에 버튼으로 시트를 닫을 수 있다', async () => {
      setPlatformOS('ios');
      mockedEngine.purchaseUnlock.mockReturnValue(new Promise(() => {}));

      const user = userEvent.setup();

      await renderScreen();
      await user.press(await screen.findByRole('button', { name: '평생 이용권 ₩1,100' }));

      const purchaseButtons = screen.getAllByRole('button', { name: '평생 이용권 ₩1,100' });

      await user.press(purchaseButtons[purchaseButtons.length - 1]);
      await user.press(screen.getByRole('button', { name: '나중에' }));

      expect(screen.queryByText('산에서 계속 쓰려면')).not.toBeOnTheScreen();
    });

    it('영어면 체험 문구도 영어로 표시한다', async () => {
      mockLanguageCode = 'en';
      await renderScreen();

      expect(screen.getByText('Give it a shake')).toBeOnTheScreen();
      expect(
        await screen.findByRole('button', { name: 'Lifetime unlock ₩1,100' }),
      ).toBeOnTheScreen();
    });
  });
});
