import { Pressable, StyleSheet, Text } from 'react-native';

import { COLORS } from '../../theme/Colors';
import { FONTS } from '../../theme/Fonts';

type Props = {
  label: string;
  onPress: () => void;
};

// 켜기/끄기 버튼 아래 평생 이용권 텍스트 버튼 — 체험 중에만 보인다 (docs/Spec.md §14.5)
const UnlockButtonView = ({ label, onPress }: Props) => (
  <Pressable
    style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
    accessibilityRole="button"
    accessibilityLabel={label}
    hitSlop={8}
    onPress={onPress}
  >
    <Text style={styles.label}>{label}</Text>
  </Pressable>
);

const styles = StyleSheet.create({
  button: {
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: {
    opacity: 0.6,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 15,
    color: COLORS.ink,
    textDecorationLine: 'underline',
  },
});

export default UnlockButtonView;
