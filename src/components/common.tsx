import { FormScrollView } from './KeyboardForm';
import {
  nativeMotion,
  useTween,
  useReducedMotion,
  easeOut,
} from '../theme/motion';
import { useState, type PropsWithChildren } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextProps,
  type ViewProps,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import graphics from '../assets/dashboard.json';
import { useColors } from '../theme/Appearance';
import { radius, space, typography } from '../theme';

export type IconName = keyof typeof graphics;
interface IconProps {
  name: IconName;
  tint?: string;
  style?: StyleProp<ViewStyle>;
}
export function Icon({ name, style, tint }: IconProps) {
  const c = useColors();
  return (
    <View accessible={false} style={style}>
      <SvgXml
        xml={graphics[name].replace(
          /#142D45|#52667A|#00589D|#006CC4/gi,
          (hex) =>
            tint ??
            (hex === '#142D45'
              ? c.ink
              : hex === '#52667A'
                ? c.sub
                : hex === '#00589D'
                  ? c.link
                  : c.primary),
        )}
      />
    </View>
  );
}
interface TextOptions extends TextProps {
  variant?: keyof typeof typography;
  color?: string;
}
export function AppText({
  variant = 'label',
  color,
  style,
  ...props
}: TextOptions) {
  const c = useColors();
  return (
    <Text
      {...props}
      style={[typography[variant], { color: color ?? c.ink }, style]}
    />
  );
}
interface ActionProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export function Action({
  children,
  style,
  onPressIn,
  onPressOut,
  ...props
}: ActionProps) {
  const reduced = useReducedMotion();
  const [touch] = useState(() => new Animated.Value(0));
  function press(down: boolean) {
    if (reduced) {
      touch.setValue(Number(down));
      return;
    }
    Animated.timing(touch, {
      toValue: Number(down),
      duration: down ? 85 : 155,
      easing: easeOut,
      useNativeDriver: nativeMotion,
      isInteraction: false,
    }).start();
  }
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      onPressIn={(e) => {
        press(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        press(false);
        onPressOut?.(e);
      }}
      style={[
        style,
        {
          opacity: props.disabled
            ? 0.46
            : touch.interpolate({
                inputRange: [0, 1],
                outputRange: [1, reduced ? 0.7 : 0.83],
              }),
        },
        !reduced && {
          transform: [
            {
              scale: touch.interpolate({
                inputRange: [0, 1],
                outputRange: [1, 0.974],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
export function AppButton({ children, style, ...props }: ActionProps) {
  const c = useColors();
  return (
    <Action
      {...props}
      style={[styles.button, { backgroundColor: c.action }, style]}
    >
      <AppText color={c.onAction} variant="strong">
        {children}
      </AppText>
    </Action>
  );
}
export function AppCard({ style, ...props }: ViewProps) {
  const c = useColors();
  return (
    <View
      {...props}
      style={[
        styles.card,
        {
          backgroundColor: c.card,
          boxShadow: c.dark
            ? '0 2px 8px rgba(0,0,0,0.14)'
            : '0 2px 9px rgba(24,65,105,0.055)',
        },
        style,
      ]}
    />
  );
}
interface HeaderProps {
  title: string;
  link?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}
export function SectionTitle({ title, link, onPress, style }: HeaderProps) {
  const c = useColors();
  const content = (
    <>
      <AppText variant="section" style={styles.flex}>
        {title}
      </AppText>
      {link && (
        <AppText variant="link" color={c.link}>
          {link}
        </AppText>
      )}
      {onPress && <Icon name="right" />}
    </>
  );
  return onPress ? (
    <Action
      style={[styles.row, { minHeight: 28 }, style]}
      hitSlop={6}
      onPress={onPress}
    >
      {content}
    </Action>
  ) : (
    <View style={[styles.row, style]}>{content}</View>
  );
}
interface ProgressProps {
  fraction: number;
  label: string;
  inverse?: boolean;
  style?: StyleProp<ViewStyle>;
}
export function Progress({ fraction, label, inverse, style }: ProgressProps) {
  const c = useColors();
  const value = Math.min(100, Math.max(0, fraction * 100));
  const fill = useTween(value, 390, true, 0);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }}
      style={[
        styles.track,
        { backgroundColor: inverse ? c.glass : c.tint },
        style,
      ]}
    >
      <Animated.View
        style={{
          width: fill.interpolate({
            inputRange: [0, 100],
            outputRange: ['0%', '100%'],
          }),
          height: 6,
          borderRadius: 4,
          backgroundColor: inverse ? c.seaFoam : c.teal,
        }}
      />
    </View>
  );
}
export function OceanCard({
  compact = false,
  children,
  style,
}: PropsWithChildren<{ compact?: boolean; style?: StyleProp<ViewStyle> }>) {
  const c = useColors();
  return (
    <LinearGradient
      start={compact ? [0, 0] : undefined}
      end={compact ? [1, 0.65] : undefined}
      colors={compact ? c.dawn : c.ocean}
      style={[styles.ocean, style]}
    >
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, compact && { height: 230 }]}
      >
        <SvgXml
          xml={graphics.sunrise}
          width="100%"
          height="100%"
          preserveAspectRatio="xMaxYMin slice"
        />
      </View>
      {children}
    </LinearGradient>
  );
}
export function Page({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const c = useColors();
  return (
    <FormScrollView
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: c.canvas }}
      contentContainerStyle={[styles.page, style]}
    >
      {children}
    </FormScrollView>
  );
}
export const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  center: { alignItems: 'center', justifyContent: 'center' },
  page: {
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    paddingHorizontal: space.page,
    paddingTop: 8,
    gap: space.gap,
    paddingBottom: 28,
  },
  card: {
    borderRadius: radius.card,
    paddingHorizontal: space.page,
    paddingVertical: 12,
    gap: 6,
  },
  ocean: {
    overflow: 'hidden',
    borderRadius: radius.card,
    paddingHorizontal: 18,
    paddingVertical: 14,
    minHeight: 230,
  },
  track: { height: 6, borderRadius: 4, overflow: 'hidden' },
  button: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.button,
    paddingHorizontal: 16,
  },
});
