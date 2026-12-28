import { useState } from 'react';
import { View, Animated } from 'react-native';
import { Action, AppText, styles as s } from './common';
import { useColors } from '../theme/Appearance';
import { useTween } from '../theme/motion';

interface Props {
  labels: readonly string[];
  index: number;
  change: (index: number) => void;
  inset?: boolean;
}
export function SegmentedControl({ labels, index, change, inset }: Props) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const position = useTween(index);
  const span = width / labels.length;
  return (
    <View
      style={{
        backgroundColor: inset ? c.canvas : c.card,
        padding: 4,
        borderRadius: 16,
      }}
    >
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{ flexDirection: 'row' }}
      >
        {width > 0 && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              width: span,
              borderRadius: 12,
              backgroundColor: inset ? c.card : c.tint,
              boxShadow: '0 1px 4px rgba(12,64,116,0.12)',
              transform: [{ translateX: Animated.multiply(position, span) }],
            }}
          />
        )}
        {labels.map((label, i) => (
          <Action
            key={label}
            accessibilityState={{ selected: index === i }}
            style={[s.flex, s.center, { minHeight: 44 }]}
            onPress={() => change(i)}
          >
            <AppText
              variant="value"
              color={index === i ? c.link : c.sub}
              style={{ textAlign: 'center' }}
            >
              {label}
            </AppText>
          </Action>
        ))}
      </View>
    </View>
  );
}
