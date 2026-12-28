import { Image, View } from 'react-native';
import { AppText, styles } from './common';
import { useColors } from '../theme/Appearance';

interface BrandProps {
  inverse?: boolean;
}

export function Brand({ inverse = false }: BrandProps) {
  const c = useColors();
  return (
    <View style={[styles.row, { gap: 10 }]}>
      <Image
        accessible={false}
        source={require('../assets/app-icon.png')}
        style={{ width: 44, height: 44, borderRadius: 12 }}
      />
      <AppText variant="title" color={inverse ? c.onAction : c.ink}>
        Nhịp Ví
      </AppText>
    </View>
  );
}
