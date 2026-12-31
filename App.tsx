import { AccountSession } from './src/features/settings/AccountCard';
import { Launch } from './src/features/onboarding/Launch';
import { Onboarding } from './src/features/onboarding/Onboarding';
import { MotionProvider } from './src/theme/motion';
import { SecurityProvider } from './src/features/security/Security';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { useFonts } from 'expo-font';
import { BeVietnamPro_400Regular } from '@expo-google-fonts/be-vietnam-pro/400Regular';
import { BeVietnamPro_500Medium } from '@expo-google-fonts/be-vietnam-pro/500Medium';
import { BeVietnamPro_600SemiBold } from '@expo-google-fonts/be-vietnam-pro/600SemiBold';
import { BeVietnamPro_700Bold } from '@expo-google-fonts/be-vietnam-pro/700Bold';
import { Navigation } from './src/navigation';
import { AppText, AppButton, AppCard } from './src/components/common';
import {
  store,
  actions,
  applyChange,
  initializeStore,
  useSession,
} from './src/store';
import { localDate } from './src/services/cycle';
import { ThemeProvider, useColors } from './src/theme/Appearance';
export default function App() {
  return (
    <ThemeProvider>
      <MotionProvider>
        <Root />
      </MotionProvider>
    </ThemeProvider>
  );
}
function Root() {
  const colors = useColors();
  const [loaded, error] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
  });
  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <StatusBar barStyle={colors.dark ? 'light-content' : 'dark-content'} />
        <SafeAreaView
          edges={['top', 'left', 'right']}
          style={{ flex: 1, backgroundColor: colors.canvas }}
        >
          {loaded || error ? (
            <SecurityProvider>
              <Ledger />
            </SecurityProvider>
          ) : (
            <ActivityIndicator accessibilityLabel="Đang tải" />
          )}
        </SafeAreaView>
        <Launch ready={loaded || !!error} />
      </Provider>
    </SafeAreaProvider>
  );
}
function Ledger() {
  const colors = useColors();
  const setupPending = useSession((state) => state.setupPending);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading',
  );
  function start() {
    try {
      initializeStore();
      setStatus('ready');
    } catch {
      setStatus('failed');
    }
  }
  useEffect(() => {
    const timeout = setTimeout(start, 0);
    return () => clearTimeout(timeout);
  }, []);
  useEffect(() => {
    const refresh = () => applyChange(actions.refreshDate(localDate()));
    const timer = setInterval(refresh, 60000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return status === 'failed' ? (
    <AppCard>
      <AppText variant="section">Không mở được dữ liệu</AppText>
      <AppText>
        Ứng dụng chưa thể đọc sổ giao dịch trên thiết bị. Hãy thử lại hoặc kiểm
        tra phiên bản ứng dụng.
      </AppText>
      <AppButton onPress={start}>Thử lại</AppButton>
    </AppCard>
  ) : status === 'ready' ? (
    setupPending ? (
      <Onboarding />
    ) : (
      <>
        <AccountSession />
        <Navigation />
      </>
    )
  ) : (
    <ActivityIndicator accessibilityLabel="Đang tải" color={colors.primary} />
  );
}
