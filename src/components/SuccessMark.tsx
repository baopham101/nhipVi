import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useColors } from '../theme/Appearance';
import { nativeMotion, useReducedMotion } from '../theme/motion';
import { styles } from './common';

export function SuccessMark() {
  const c = useColors();
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 820,
      easing: Easing.linear,
      useNativeDriver: nativeMotion,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reduced]);
  const tween = (inputRange: number[], outputRange: number[]) =>
    progress.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });
  const stroke = (
    length: number,
    from: number,
    to: number,
    angle: string,
    x: number,
    y: number,
  ) => (
    <View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: length,
        height: 5,
        transform: [{ rotate: angle }],
      }}
    >
      <Animated.View
        style={{
          height: 5,
          borderRadius: 3,
          backgroundColor: c.positive,
          opacity: tween([from, from + 0.04], [0, 1]),
          transformOrigin: 'left center',
          transform: [{ scaleX: tween([from, to], [0, 1]) }],
        }}
      />
    </View>
  );
  return (
    <View
      accessible={false}
      style={[styles.center, { height: 108, width: 108 }]}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: 80,
          height: 80,
          borderRadius: 40,
          borderWidth: 2,
          borderColor: c.teal,
          opacity: tween([0, 0.34, 0.55, 1], [0, 0, 0.5, 0]),
          transform: [{ scale: tween([0.34, 1], [0.8, 1.34]) }],
        }}
      />
      <Animated.View
        style={[
          styles.center,
          {
            width: 76,
            height: 76,
            borderRadius: 38,
            backgroundColor: c.foam,
            opacity: tween([0, 0.16], [0, 1]),
            transform: [
              {
                scale: tween(
                  [0, 0.24, 0.38, 0.62, 0.76, 1],
                  [0.5, 1.06, 1, 1, 1.07, 1],
                ),
              },
            ],
          },
        ]}
      >
        <View style={{ width: 40, height: 40 }}>
          {stroke(17, 0.18, 0.34, '45deg', 1, 20)}
          {stroke(31, 0.34, 0.62, '-45deg', 8, 15)}
        </View>
      </Animated.View>
    </View>
  );
}
