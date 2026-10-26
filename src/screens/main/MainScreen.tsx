import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import useTranslation from '../../i18n/useTranslation';
import { COLORS } from '../../theme/Colors';
import { FONTS } from '../../theme/Fonts';
import BearBellView from './BearBellView';
import { formatRemainingTime } from './FormatRemainingTime';
import PowerButtonView from './PowerButtonView';
import SensitivitySelectorView from './SensitivitySelectorView';
import StatusTextView from './StatusTextView';
import UnlockButtonView from './UnlockButtonView';
import UnlockSheetView from './UnlockSheetView';
import useMainScreenState from './useMainScreenState';
import useUnlockState from './useUnlockState';

const MIN_PADDING_TOP = 64;
const MIN_PADDING_BOTTOM = 40;
const SAFE_AREA_EXTRA = 16;

const MainScreen = () => {
  const insets = useSafeAreaInsets();
  const translation = useTranslation();
  const {
    entitlement,
    isTrial,
    displayPrice,
    isSheetVisible,
    isProcessing,
    message,
    handleOpenSheet,
    handleCloseSheet,
    handlePurchase,
    handleRestore,
  } = useUnlockState();
  // 이용 상태 훅과 메인 상태 훅은 화면에서 조합한다 (docs/Spec.md §14.5)
  const {
    isArmed,
    isToggling,
    sensitivity,
    ringToken,
    trialRemainingSeconds,
    handleToggle,
    handleSelectSensitivity,
    handleRing,
  } = useMainScreenState({ entitlement, onRequestUnlockSheet: handleOpenSheet });

  const safeAreaPadding = {
    paddingTop: Math.max(MIN_PADDING_TOP, insets.top + SAFE_AREA_EXTRA),
    paddingBottom: Math.max(MIN_PADDING_BOTTOM, insets.bottom + SAFE_AREA_EXTRA),
  };

  const { status, trial, unlock } = translation;
  const pausedTitle = isTrial ? trial.pausedTitle : status.pausedTitle;
  const pausedSub = isTrial ? trial.pausedSubtitle : status.pausedSubtitle;
  // 체험 중 부제는 남은 시간 카운트다운이다 (docs/Spec.md §14.5)
  // JS 가 시작 시각을 모르는 실행(복원·환불 후 계속 실행)은 §1.3 켜짐 문구를 쓴다
  const armedSub =
    trialRemainingSeconds === null
      ? status.armedSubtitle
      : trial.armedSubtitle(formatRemainingTime(trialRemainingSeconds));
  const statusTitle = isArmed ? status.armedTitle : pausedTitle;
  const statusSub = isArmed ? armedSub : pausedSub;
  const powerLabel = isArmed ? translation.power.turnOff : translation.power.turnOn;
  // 가격을 못 불러오면 가격 없이 표시한다 (docs/Spec.md §14.5)
  const unlockLabel = displayPrice === null ? unlock.buttonWithoutPrice : unlock.button(displayPrice);

  return (
    <View style={[styles.container, safeAreaPadding]}>
      <StatusBar style="dark" />
      <Text style={styles.title}>bearbell</Text>
      <View style={styles.middle}>
        <BearBellView
          isArmed={isArmed}
          ringToken={ringToken}
          accessibilityLabel={translation.bell.accessibilityLabel}
          onPress={handleRing}
        />
        <StatusTextView title={statusTitle} sub={statusSub} />
      </View>
      <SensitivitySelectorView
        value={sensitivity}
        title={translation.sensitivity.title}
        labels={translation.sensitivity.labels}
        onSelect={handleSelectSensitivity}
      />
      <View style={styles.bottom}>
        <PowerButtonView
          isArmed={isArmed}
          isDisabled={isToggling}
          label={powerLabel}
          onPress={handleToggle}
        />
        {isTrial && <UnlockButtonView label={unlockLabel} onPress={handleOpenSheet} />}
      </View>
      <UnlockSheetView
        isVisible={isSheetVisible}
        isProcessing={isProcessing}
        purchaseLabel={unlockLabel}
        message={message}
        copy={unlock}
        bottomInset={insets.bottom}
        onPurchase={handlePurchase}
        onRestore={handleRestore}
        onClose={handleCloseSheet}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 28,
    paddingHorizontal: 24,
    backgroundColor: COLORS.background,
  },
  title: {
    fontFamily: FONTS.titleBold,
    fontSize: 30,
    letterSpacing: -0.5,
    color: COLORS.ink,
    textAlign: 'center',
  },
  middle: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 28,
  },
  bottom: {
    gap: 12,
  },
});

export default MainScreen;
