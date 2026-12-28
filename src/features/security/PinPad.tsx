import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Action, AppText, styles as s } from '../../components/common';
import { useColors } from '../../theme/Appearance';

interface Props {
  title: string;
  error: string;
  busy: boolean;
  retryAt: number;
  submit: (pin: string) => void;
  biometric?: () => void;
}
export function PinPad({
  title,
  error,
  busy,
  retryAt,
  submit,
  biometric,
}: Props) {
  const c = useColors();
  const [pin, set] = useState('');
  const [now, tick] = useState(Date.now);
  const seconds = Math.max(0, Math.ceil((retryAt - now) / 1000));
  useEffect(() => {
    if (!retryAt) return;
    const timer = setInterval(() => {
      const time = Date.now();
      tick(time);
      if (time >= retryAt) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [retryAt]);
  function press(key: string) {
    if (key === 'Xóa') {
      set(pin.slice(0, -1));
      return;
    }
    const value = pin + key;
    if (value.length === 6) {
      set('');
      submit(value);
    } else set(value);
  }
  return (
    <View
      style={{ width: '100%', maxWidth: 345, alignSelf: 'center', gap: 12 }}
    >
      <AppText variant="section" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      <View
        accessible
        accessibilityLabel={'Đã nhập ' + pin.length + ' trên 6 chữ số'}
        style={[s.row, s.center, { gap: 14 }]}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <View
            key={i}
            style={{
              width: 15,
              height: 15,
              borderRadius: 8,
              backgroundColor: i < pin.length ? c.primary : c.line,
            }}
          />
        ))}
      </View>
      <AppText
        accessibilityLiveRegion="polite"
        variant="detail"
        color={seconds || error ? c.negative : c.sub}
        style={{ textAlign: 'center' }}
      >
        {seconds
          ? 'Thử lại sau ' + seconds + ' giây'
          : busy
            ? 'Đang xác thực…'
            : error || 'Mã PIN gồm 6 chữ số'}
      </AppText>
      {['123', '456', '789', ' 0 '].map((line, i) => (
        <View key={i} style={[s.row, { gap: 12 }]}>
          {line.split('').map((v, j) => {
            if (i === 3 && !j) return <View key={j} style={s.flex} />;
            const key = v === ' ' ? 'Xóa' : v;
            return (
              <Action
                key={j}
                accessibilityLabel={key}
                disabled={busy || !!seconds}
                style={[
                  s.flex,
                  s.center,
                  {
                    backgroundColor: key === 'Xóa' ? c.card : c.tint,
                    borderRadius: 16,
                    minHeight: 54,
                  },
                ]}
                onPress={() => press(key)}
              >
                <AppText
                  variant={key === 'Xóa' ? 'value' : 'title'}
                  color={c.link}
                >
                  {key}
                </AppText>
              </Action>
            );
          })}
        </View>
      ))}
      {biometric && (
        <Action
          disabled={busy}
          onPress={biometric}
          style={[s.center, { minHeight: 48 }]}
        >
          <AppText variant="value" color={c.link}>
            Mở bằng sinh trắc học
          </AppText>
        </Action>
      )}
    </View>
  );
}
