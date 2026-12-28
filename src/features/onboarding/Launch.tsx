import { useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path, Circle } from 'react-native-svg';
import { AppText, styles as s } from '../../components/common';
import { useColors } from '../../theme/Appearance';
import { useTween, useReducedMotion, nativeMotion } from '../../theme/motion';

export function Sunrise() {
  const c = useColors();
  const rise = useTween(1, 820, false, 0);
  const shift = rise.interpolate({ inputRange: [0, 1], outputRange: [-55, 0] });
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 180,
        overflow: 'hidden',
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: 144,
          height: 144,
          alignSelf: 'center',
          transform: [
            {
              translateY: rise.interpolate({
                inputRange: [0, 1],
                outputRange: [84, 0],
              }),
            },
          ],
        }}
      >
        <Svg viewBox="0 0 144 144" width={144} height={144}>
          <Circle cx={72} cy={72} r={72} fill={c.onAction} opacity={0.09} />
          <Circle cx={72} cy={72} r={56} fill={c.onAction} opacity={0.13} />
          <Circle cx={72} cy={72} r={39} fill={c.sunshine} />
        </Svg>
      </Animated.View>
      <Animated.View
        style={{
          position: 'absolute',
          left: -12,
          right: -72,
          bottom: 0,
          transform: [{ translateX: shift }],
        }}
      >
        <Svg
          width="100%"
          height={148}
          viewBox="0 0 470 148"
          preserveAspectRatio="none"
        >
          <Path
            d="M0 32 Q95 100 222 52 T470 42 V150H0Z"
            fill={c.seaFoam}
            opacity={0.88}
          />
          <Path d="M0 27 Q102 119 244 57 T470 62 V150H0Z" fill={c.teal} />
          <Path
            d="M0 47 Q141 132 274 77 T470 87 V150H0Z"
            fill={c.action}
            opacity={0.68}
          />
          <Path d="M0 75 Q140 140 295 94 T470 101 V150H0Z" fill={c.ocean[0]} />
        </Svg>
      </Animated.View>
    </View>
  );
}

export function Launch({ ready }: { ready: boolean }) {
  const c = useColors();
  const reduced = useReducedMotion();
  const reveal = useTween(ready ? 1 : 0, 460);
  const [opacity] = useState(() => new Animated.Value(1));
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (!ready || !visible) return;
    const exit = Animated.timing(opacity, {
      toValue: 0,
      delay: reduced ? 0 : 800,
      duration: reduced ? 0 : 195,
      useNativeDriver: nativeMotion,
    });
    exit.start(({ finished }) => {
      if (finished) setVisible(false);
    });
    return () => exit.stop();
  }, [ready, visible, opacity, reduced]);
  if (!visible) return null;
  return (
    <Animated.View
      accessibilityViewIsModal
      style={[StyleSheet.absoluteFill, { opacity }]}
    >
      <LinearGradient
        colors={c.dawn}
        style={[s.flex, s.center, { paddingBottom: 108 }]}
      >
        {ready && <Sunrise />}
        <Animated.View
          style={[
            s.center,
            {
              gap: 12,
              opacity: reveal.interpolate({
                inputRange: [0, 1],
                outputRange: [0.65, 1],
              }),
              transform: [
                {
                  translateY: reveal.interpolate({
                    inputRange: [0, 1],
                    outputRange: [14, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Image
            source={require('../../assets/app-icon.png')}
            style={{ width: 98, height: 98, borderRadius: 26 }}
          />
          {ready && (
            <AppText variant="hero" color={c.onAction}>
              Nhịp Ví
            </AppText>
          )}
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}
