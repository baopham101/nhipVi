import { useReducedMotion, nativeMotion } from '../../theme/motion';
import Svg, { Path } from 'react-native-svg';
import { useEffect, useState, type ComponentProps } from 'react';
import { Platform, Animated, PanResponder, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../../navigation';
import { Action, AppText, styles as s } from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { TransactionItem } from '../../components/TransactionItem';
import { useColors } from '../../theme/Appearance';
import { Details } from './Details';

const width = 128;
type Props = ComponentProps<typeof TransactionItem>;
function makeResponder(setShow: (open: boolean) => void, reduced: boolean) {
  let start = 0,
    show = false,
    lastSwipe = 0;
  const x = new Animated.Value(0);
  function settle(open: boolean) {
    show = open;
    setShow(open);
    if (reduced) {
      x.setValue(open ? -width : 0);
      return;
    }
    Animated.spring(x, {
      toValue: open ? -width : 0,
      speed: 22,
      bounciness: 1,
      overshootClamping: true,
      useNativeDriver: nativeMotion,
    }).start();
  }
  const responder = PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) =>
      Math.abs(g.dx) > 10 &&
      Math.abs(g.dx) > 1.6 * Math.abs(g.dy) &&
      (show || g.dx < 0),
    onPanResponderGrant: () => {
      start = show ? -width : 0;
      lastSwipe = Infinity;
      x.stopAnimation();
    },
    onPanResponderMove: (_, g) =>
      x.setValue(Math.min(0, Math.max(-width, start + g.dx))),
    onPanResponderRelease: (_, g) => {
      lastSwipe = Date.now();
      settle(
        Math.abs(g.vx) > 0.55 && Math.abs(g.dx) > 22
          ? g.vx < 0
          : start + g.dx < -width / 2,
      );
    },
    onPanResponderTerminate: () => {
      lastSwipe = Date.now();
      settle(false);
    },
  });
  return {
    updateMotion: (value: boolean) => {
      reduced = value;
    },
    x,
    responder,
    settle,
    canPress: () => Date.now() - lastSwipe > 200,
  };
}
export function SwipeTransaction(props: Props) {
  const c = useColors();
  const navigation = useNavigation<BottomTabNavigationProp<Tabs>>();
  const [show, setShow] = useState(false);
  const [confirm, request] = useState(false);
  const reduced = useReducedMotion();
  const [{ x, responder, settle, canPress, updateMotion }] = useState(() =>
    makeResponder(setShow, reduced),
  );
  useEffect(() => updateMotion(reduced), [updateMotion, reduced]);
  const { entry, hidden } = props;
  return (
    <View style={{ overflow: 'hidden', borderRadius: 10 }}>
      <Animated.View
        accessibilityElementsHidden={!show}
        importantForAccessibility={show ? 'auto' : 'no-hide-descendants'}
        pointerEvents={show ? 'auto' : 'none'}
        style={[
          {
            position: 'absolute',
            top: 0,
            bottom: 0,
            right: 0,
            flexDirection: 'row',
            width,
            transform: [{ translateX: Animated.add(x, width) }],
            overflow: 'hidden',
            zIndex: 2,
          },
        ]}
      >
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: 0,
            backgroundColor: c.card,
            gap: 6,
            paddingLeft: 5,
            width,
            flexDirection: 'row',
          }}
        >
          <Action
            disabled={!show}
            accessibilityLabel={'Sửa ' + entry.title}
            style={[
              s.flex,
              s.center,
              { borderRadius: 12, gap: 2, backgroundColor: c.action },
            ]}
            onPress={() => {
              settle(false);
              navigation.navigate('Add', { id: entry.id });
            }}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24">
              <Path
                stroke={c.onAction}
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                d="M4 16L16 4Q18 2 20 4T20 8L8 20L3 21Z M14 6L18 10"
              />
            </Svg>
            <AppText variant="small" color={c.onAction}>
              Sửa
            </AppText>
          </Action>
          <Action
            disabled={!show}
            accessibilityLabel={'Xóa ' + entry.title}
            style={[
              s.flex,
              s.center,
              { borderRadius: 12, gap: 2, backgroundColor: c.destructive },
            ]}
            onPress={() => {
              settle(false);
              request(true);
            }}
          >
            <Svg width={18} height={18} viewBox="0 0 24 24">
              <Path
                stroke={c.onAction}
                strokeWidth={1.9}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                d="M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17"
              />
            </Svg>
            <AppText variant="small" color={c.onAction}>
              Xóa
            </AppText>
          </Action>
        </View>
      </Animated.View>
      <Animated.View
        {...responder.panHandlers}
        style={{
          backgroundColor: c.card,

          ...(Platform.OS === 'web' ? { touchAction: 'pan-y' } : {}),
        }}
      >
        <TransactionItem
          {...props}
          amountOpacity={x.interpolate({
            inputRange: [-width, -50, 0],
            outputRange: [0, 0, 1],
            extrapolate: 'clamp',
          })}
          changeCategory={
            show && props.changeCategory
              ? () => settle(false)
              : props.changeCategory
          }
          onPress={() => {
            if (canPress()) {
              if (show) settle(false);
              else props.onPress();
            }
          }}
        />
      </Animated.View>
      {confirm && (
        <Sheet title={entry.title} close={() => request(false)}>
          <Details
            entry={entry}
            hidden={hidden}
            close={() => request(false)}
            deleting
          />
        </Sheet>
      )}
    </View>
  );
}
