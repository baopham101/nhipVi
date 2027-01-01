import { KeyboardArea, FormScrollView } from './KeyboardForm';
import { useLocked } from '../features/security/LockContext';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Modal,
  View,
  Pressable,
  Platform,
} from 'react-native';
import { nativeMotion, easeOut, useReducedMotion } from '../theme/motion';
import {
  useEffect,
  useEffectEvent,
  useState,
  type PropsWithChildren,
} from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Action, AppText, styles } from './common';
import { useColors } from '../theme/Appearance';
interface SheetProps {
  footer?: React.ReactNode;
  title: string;
  close: () => void;
}
export function Sheet({
  title,
  close,
  footer,
  children,
}: PropsWithChildren<SheetProps>) {
  const c = useColors();
  const locked = useLocked();
  const { bottom } = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const [pull] = useState(() => new Animated.Value(0));
  const [closing, setClosing] = useState(false);
  // Closing a detail can reveal the previous sheet without unmounting.
  const complete = useEffectEvent(() => {
    pull.setValue(0);
    setClosing(false);
    close();
  });
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (closing) return;
    if (reduced) {
      progress.setValue(1);
      return;
    }
    const show = Animated.timing(progress, {
      toValue: 1,
      duration: 245,
      easing: easeOut,
      useNativeDriver: nativeMotion,
    });
    show.start();
    return () => show.stop();
  }, [progress, reduced, closing]);
  function dismiss() {
    if (closing) return;
    if (reduced) {
      pull.setValue(0);
      close();
      return;
    }
    setClosing(true);
  }
  useEffect(() => {
    if (!closing) return;

    const exit = Animated.parallel([
      Animated.timing(progress, {
        toValue: 0,
        duration: reduced ? 0 : 165,
        useNativeDriver: nativeMotion,
      }),
      Animated.timing(pull, {
        toValue: height,
        duration: reduced ? 0 : 180,
        useNativeDriver: nativeMotion,
      }),
    ]);
    exit.start(({ finished }) => {
      if (finished) complete();
    });
    return () => exit.stop();
  }, [closing, height, progress, pull, reduced]);
  function reset() {
    if (reduced) pull.setValue(0);
    else
      Animated.spring(pull, {
        toValue: 0,
        speed: 21,
        bounciness: 2,
        useNativeDriver: nativeMotion,
      }).start();
  }
  const drag = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponderCapture: (_, g) =>
      g.dy > 6 && g.dy > Math.abs(g.dx),
    onPanResponderMove: (_, g) => pull.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy > Math.min(80, height * 0.3) || (g.dy > 22 && g.vy > 0.8))
        dismiss();
      else reset();
    },
    onPanResponderTerminate: reset,
  });
  return (
    <Modal
      visible={!locked}
      transparent
      animationType="none"
      onRequestClose={dismiss}
    >
      <KeyboardArea
        pointerEvents={closing ? 'none' : 'auto'}
        style={[styles.flex, { justifyContent: 'flex-end' }]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: c.shade, opacity: progress },
          ]}
        />
        <Pressable
          style={styles.flex}
          accessibilityLabel="Đóng"
          onPress={dismiss}
        />
        <Animated.View
          onLayout={(e) => {
            setHeight(e.nativeEvent.layout.height);
          }}
          style={{
            opacity: progress,
            transform: [
              {
                translateY: Animated.add(
                  pull,
                  progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [50, 0],
                  }),
                ),
              },
            ],
            backgroundColor: c.card,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            maxHeight: footer ? '97%' : '88%',
            width: '100%',
            alignSelf: 'center',
            maxWidth: 620,
            paddingBottom: bottom + 12,
          }}
        >
          <View
            {...drag.panHandlers}
            style={{
              paddingTop: 9,
              ...(Platform.OS === 'web'
                ? { touchAction: 'none' as const, userSelect: 'none' as const }
                : {}),
            }}
          >
            <View
              style={{
                height: 5,
                width: 42,
                alignSelf: 'center',
                borderRadius: 4,
                backgroundColor: c.line,
              }}
            />
            <View
              style={[styles.row, { paddingHorizontal: 20, minHeight: 54 }]}
            >
              <AppText selectable={false} variant="section" style={styles.flex}>
                {title}
              </AppText>
              <Action hitSlop={10} onPress={dismiss}>
                <AppText variant="value" color={c.link}>
                  Đóng
                </AppText>
              </Action>
            </View>
          </View>
          <FormScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 20,
              gap: 12,
              paddingBottom: 12,
            }}
          >
            {children}
          </FormScrollView>
          {footer}
        </Animated.View>
      </KeyboardArea>
    </Modal>
  );
}
