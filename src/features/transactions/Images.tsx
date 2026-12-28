import { useLocked } from '../security/LockContext';
import { useState } from 'react';
import { Image, View, Modal } from 'react-native';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { Action, AppText, styles as s } from '../../components/common';
import { useColors } from '../../theme/Appearance';
import { SafeAreaView } from 'react-native-safe-area-context';
interface ImageProps {
  images: string[];
  change?: (uris: string[]) => void;
}
export function Images({ images, change }: ImageProps) {
  const c = useColors();
  const locked = useLocked();
  const [error, set] = useState('');
  const [preview, open] = useState('');
  async function pick() {
    try {
      set('');
      const result = await launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: 3 - images.length,
        quality: 1,
      });
      if (result.canceled) return;
      const list = [
        ...new Set([...images, ...result.assets.map((a) => a.uri)]),
      ];
      if (list.length > 3) set('Chỉ giữ 3 ảnh đầu tiên.');
      change?.(list.slice(0, 3));
    } catch {
      set('Không mở được ảnh. Hãy kiểm tra quyền truy cập thư viện.');
    }
  }
  return (
    <>
      <View style={[s.row, { gap: 8, flexWrap: 'wrap' }]}>
        {images.map((uri, i) => (
          <View key={i}>
            <Action
              accessibilityLabel={'Xem ảnh ' + (i + 1)}
              onPress={() => open(uri)}
            >
              <Image
                accessibilityLabel={'Ảnh ' + (i + 1)}
                source={{ uri }}
                style={{ height: 90, width: 86, borderRadius: 10 }}
              />
            </Action>
            {change && (
              <Action
                accessibilityLabel={'Bỏ ảnh ' + (i + 1)}
                onPress={() => change(images.filter((_, j) => i !== j))}
                style={[
                  s.center,
                  {
                    position: 'absolute',
                    right: 2,
                    top: 2,
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: c.card,
                  },
                ]}
              >
                <AppText variant="strong">×</AppText>
              </Action>
            )}
          </View>
        ))}
        {change && images.length < 3 && (
          <Action
            accessibilityLabel="Chọn ảnh"
            style={[
              s.center,
              {
                padding: 12,
                minHeight: 48,
                borderRadius: 12,
                backgroundColor: c.sky,
                flexGrow: 1,
              },
            ]}
            onPress={pick}
          >
            <AppText variant="value" color={c.link}>
              ＋ Chọn ảnh ({images.length}/3)
            </AppText>
          </Action>
        )}
      </View>
      {!!preview && (
        <Modal visible={!locked} onRequestClose={() => open('')}>
          <SafeAreaView style={[s.flex, { backgroundColor: c.media }]}>
            <Image
              source={{ uri: preview }}
              resizeMode="contain"
              style={s.flex}
            />
            <Action
              onPress={() => open('')}
              style={[s.center, { minHeight: 52 }]}
            >
              <AppText color={c.onAction}>Đóng ảnh</AppText>
            </Action>
          </SafeAreaView>
        </Modal>
      )}
      {!!error && <AppText color={c.negative}>{error}</AppText>}
    </>
  );
}
