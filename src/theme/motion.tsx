import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

const Reduced = createContext(true);
export function MotionProvider({ children }: PropsWithChildren) {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let current = true;
    const sub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (value) => {
        current = false;
        setReduced(value);
      },
    );
    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (current) setReduced(value);
      })
      .catch(() => {});
    return () => {
      current = false;
      sub?.remove();
    };
  }, []);
  return <Reduced.Provider value={reduced}>{children}</Reduced.Provider>;
}
export const useReducedMotion = () => useContext(Reduced);
export const nativeMotion = Platform.OS !== 'web';
export const easeOut = Easing.out(Easing.cubic);

export function useTween(
  target: number,
  duration = 200,
  layout = false,
  initial = target,
) {
  const reduced = useReducedMotion();
  const [value] = useState(
    () => new Animated.Value(reduced ? target : initial),
  );
  useEffect(() => {
    if (reduced) {
      value.setValue(target);
      return;
    }
    const animation = Animated.timing(value, {
      toValue: target,
      duration,
      easing: easeOut,
      useNativeDriver: !layout && nativeMotion,
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [value, reduced, target, duration, layout]);
  return value;
}
