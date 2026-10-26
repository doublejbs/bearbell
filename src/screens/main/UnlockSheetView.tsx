import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { type Translation } from '../../i18n/Translations';
import { COLORS } from '../../theme/Colors';
import { FONTS } from '../../theme/Fonts';
import { UnlockMessage } from './UnlockMessage';

type Props = {
  isVisible: boolean;
  isProcessing: boolean;
  purchaseLabel: string;
  message: UnlockMessage | null;
  copy: Translation['unlock'];
  bottomInset: number;
  onPurchase: () => void;
  onRestore: () => void;
  onClose: () => void;
};

const MIN_PADDING_BOTTOM = 24;
const SAFE_AREA_EXTRA = 16;

const getMessageText = (message: UnlockMessage, copy: Translation['unlock']) => {
  const messageTexts: Record<UnlockMessage, string> = {
    [UnlockMessage.Pending]: copy.pending,
    [UnlockMessage.Failed]: copy.failed,
    [UnlockMessage.NothingToRestore]: copy.nothingToRestore,
  };

  return messageTexts[message];
};

// 구매 안내 시트 — 아래에서 올라오며, 처리 중에는 구매·복원 버튼만 막는다 (docs/Spec.md §14.5)
// 닫기(나중에·배경·뒤로)는 스토어 응답이 오지 않아도 시트를 닫을 수 있게 항상 허용한다
const UnlockSheetView = ({
  isVisible,
  isProcessing,
  purchaseLabel,
  message,
  copy,
  bottomInset,
  onPurchase,
  onRestore,
  onClose,
}: Props) => {
  // Android 는 Live Activity 가 없어 알림에서 끄고 켠다 (docs/Spec.md §14.6)
  const remoteControlFeature =
    Platform.OS === 'android' ? copy.featureNotification : copy.featureLockScreen;
  const features = [copy.featureBackground, remoteControlFeature, copy.featureOneTime];
  const paddingBottom = Math.max(MIN_PADDING_BOTTOM, bottomInset + SAFE_AREA_EXTRA);

  return (
    <Modal visible={isVisible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessible={false}
          onPress={onClose}
        />
        <View style={[styles.sheet, { paddingBottom }]} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">
            {copy.sheetTitle}
          </Text>
          <View style={styles.features}>
            {features.map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <View style={styles.featureDot} />
                <Text style={styles.featureText}>{feature}</Text>
              </View>
            ))}
          </View>
          <View style={styles.actions}>
            <Pressable
              style={[styles.primaryButton, isProcessing && styles.buttonDisabled]}
              accessibilityRole="button"
              accessibilityLabel={purchaseLabel}
              accessibilityState={{ disabled: isProcessing, busy: isProcessing }}
              disabled={isProcessing}
              onPress={onPurchase}
            >
              <Text style={styles.primaryLabel}>{purchaseLabel}</Text>
            </Pressable>
            {message !== null && (
              <Text style={styles.message} accessibilityLiveRegion="polite">
                {getMessageText(message, copy)}
              </Text>
            )}
            <Pressable
              style={[styles.textButton, isProcessing && styles.buttonDisabled]}
              accessibilityRole="button"
              accessibilityLabel={copy.restore}
              accessibilityState={{ disabled: isProcessing }}
              disabled={isProcessing}
              onPress={onRestore}
            >
              <Text style={styles.restoreLabel}>{copy.restore}</Text>
            </Pressable>
            <Pressable
              style={styles.textButton}
              accessibilityRole="button"
              accessibilityLabel={copy.later}
              onPress={onClose}
            >
              <Text style={styles.laterLabel}>{copy.later}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.backdrop,
  },
  sheet: {
    gap: 24,
    paddingTop: 32,
    paddingHorizontal: 24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: COLORS.background,
  },
  title: {
    fontFamily: FONTS.titleBold,
    fontSize: 24,
    letterSpacing: -0.5,
    color: COLORS.ink,
    textAlign: 'center',
  },
  features: {
    gap: 12,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.wave,
  },
  featureText: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 15,
    color: COLORS.ink,
  },
  actions: {
    gap: 4,
  },
  primaryButton: {
    height: 60,
    borderRadius: 30,
    marginBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.ink,
  },
  primaryLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 17,
    color: COLORS.background,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  message: {
    marginBottom: 8,
    fontFamily: FONTS.regular,
    fontSize: 14,
    color: COLORS.muted,
    textAlign: 'center',
  },
  textButton: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoreLabel: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.ink,
  },
  laterLabel: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.muted,
  },
});

export default UnlockSheetView;
