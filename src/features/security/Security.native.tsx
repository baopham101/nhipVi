import { Brand } from '../../components/Brand';
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  AppState,
  BackHandler,
  Keyboard,
  Platform,
  View,
  ActivityIndicator,
} from 'react-native';
import * as Capture from 'expo-screen-capture';
import {
  Action,
  AppButton,
  AppCard,
  AppText,
  OceanCard,
  Page,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { localStorageEnabled } from '../../store';
import { useColors } from '../../theme/Appearance';
import { UtilityIcon } from '../utilities/UtilityIcon';
import { LockContext, useLocked } from './LockContext';
import { PinPad } from './PinPad';
import type { LockRecord } from '../../services/security';
import {
  authenticate,
  checkPin,
  createLock,
  readLock,
  removeLock,
  setBiometric,
} from '../../services/credentials.native';

type Mode = 'menu' | 'setup' | 'change' | 'disable' | 'bio' | 'unlock';
interface Session {
  record: LockRecord | null;
  busy: boolean;
  epoch: number;
  lock: () => void;
  run: (job: (current: () => boolean) => Promise<void>) => void;
  update: (record: LockRecord | null) => void;
  secure: () => void;
  unlock: () => void;
  error: string;
  report: (message: string) => void;
}
const Context = createContext<Session | null>(null);
export function SecurityProvider({ children }: PropsWithChildren) {
  return localStorageEnabled ? <Guard>{children}</Guard> : <>{children}</>;
}
function Guard({ children }: PropsWithChildren) {
  const c = useColors();
  const [record, update] = useState<LockRecord | null>(null);
  const [state, set] = useState<'loading' | 'error' | 'locked' | 'open'>(
    'loading',
  );
  const [mounted, mount] = useState(false);
  const [busy, working] = useState(false);
  const [error, report] = useState('');
  const [epoch, change] = useState(0);
  const version = useRef(0);
  const running = useRef(false);
  const protectedMode = !!record;
  const locked = state === 'locked';
  const unlock = useCallback(() => {
    mount(true);
    set('open');
  }, []);
  const load = useCallback(() => {
    set('loading');
    readLock()
      .then((saved) => {
        update(saved);
        if (saved) set('locked');
        else unlock();
      })
      .catch(() => set('error'));
  }, [unlock]);
  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);
  const lock = useCallback(() => {
    version.current++;
    change(version.current);
    Keyboard.dismiss();
    report('');
    if (record) set('locked');
  }, [record]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (value) => {
      if (value === 'background') lock();
    });
    return () => sub.remove();
  }, [lock]);
  useEffect(() => {
    if (!locked) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => sub.remove();
  }, [locked]);
  useEffect(() => {
    if (!protectedMode) return;
    const ios = Platform.OS === 'ios';
    const protect = ios
      ? Capture.enableAppSwitcherProtectionAsync(1)
      : Capture.preventScreenCaptureAsync('lock');
    void protect.catch(() => report('Không thể bật bảo vệ màn hình.'));
    return () => {
      void (
        ios
          ? Capture.disableAppSwitcherProtectionAsync()
          : Capture.allowScreenCaptureAsync('lock')
      ).catch(() => {});
    };
  }, [protectedMode]);
  async function run(job: (current: () => boolean) => Promise<void>) {
    if (running.current) return;
    const id = version.current;
    const current = () =>
      id === version.current && AppState.currentState !== 'background';
    running.current = true;
    working(true);
    report('');
    try {
      await job(current);
    } catch {
      report('Không thể xác thực hoặc lưu cài đặt. Hãy thử lại.');
    } finally {
      running.current = false;
      working(false);
    }
  }
  if (state === 'loading')
    return <ActivityIndicator accessibilityLabel="Đang kiểm tra khóa" />;
  if (state === 'error')
    return (
      <AppCard>
        <AppText variant="strong">Không đọc được cài đặt bảo mật</AppText>
        <AppButton onPress={load}>Thử lại</AppButton>
      </AppCard>
    );
  return (
    <Context.Provider
      value={{
        record,
        busy,
        epoch,
        lock,
        run,
        update,
        secure: () => set('locked'),
        unlock,
        error,
        report,
      }}
    >
      <LockContext.Provider value={locked}>
        {mounted && (
          <View
            style={[s.flex, locked && { display: 'none' }]}
            accessibilityElementsHidden={locked}
            importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
            pointerEvents={locked ? 'none' : 'auto'}
          >
            {children}
          </View>
        )}
        {locked && (
          <Page style={{ paddingTop: 24, gap: 20 }}>
            <OceanCard
              compact
              style={{ minHeight: 126, gap: 6, justifyContent: 'center' }}
            >
              <Brand inverse />
              <AppText color={c.seaFoam} variant="value">
                Sổ cá nhân đã khóa
              </AppText>
            </OceanCard>
            <AppCard style={{ paddingVertical: 22 }}>
              <Form key={epoch} mode="unlock" close={() => {}} />
            </AppCard>
          </Page>
        )}
      </LockContext.Provider>
    </Context.Provider>
  );
}
export function SecurityControl() {
  const session = useContext(Context);
  const locked = useLocked();
  if (!session || locked) return null;
  return <Settings key={session.epoch} session={session} />;
}
function Settings({ session }: { session: Session }) {
  const c = useColors();
  const [mode, set] = useState<Mode | null>(null);
  const { record, busy, report, lock } = session;
  function show(mode: Mode | null) {
    report('');
    set(mode);
  }
  const close = () => show(null);
  return (
    <>
      <AppCard>
        <Action onPress={() => show('menu')} style={[s.row, { gap: 12 }]}>
          <UtilityIcon name="lock" />
          <View style={s.flex}>
            <AppText variant="strong">Bảo mật</AppText>
            <AppText variant="detail" color={c.sub}>
              {record
                ? record.biometric
                  ? 'PIN và sinh trắc học'
                  : 'Đã bật mã PIN'
                : 'Thiết lập khóa ứng dụng'}
            </AppText>
          </View>
          <AppText variant="title" color={c.link}>
            ›
          </AppText>
        </Action>
      </AppCard>
      {mode && (
        <Sheet
          title="Bảo mật"
          close={() => {
            if (!busy) close();
          }}
        >
          {mode === 'menu' ? (
            <>
              <AppText variant="strong">
                {record ? 'Tự khóa khi rời ứng dụng' : 'Bảo vệ sổ cá nhân'}
              </AppText>
              <AppText color={c.sub}>
                Khi bật PIN, ứng dụng sẽ khóa ngay khi chuyển sang nền. Mã chỉ
                dùng trên thiết bị này và không nằm trong bản sao lưu.
              </AppText>
              {!record ? (
                <>
                  <AppText color={c.amber} variant="detail">
                    Hãy ghi nhớ mã PIN. Ứng dụng chưa hỗ trợ đặt lại mã khi
                    quên.
                  </AppText>
                  <AppButton onPress={() => show('setup')}>
                    Tạo mã PIN
                  </AppButton>
                </>
              ) : (
                <>
                  <AppButton
                    onPress={() => {
                      close();
                      lock();
                    }}
                  >
                    Khóa ngay
                  </AppButton>
                  {(['bio', 'change', 'disable'] as const).map((key) => (
                    <Action
                      key={key}
                      style={[s.center, { minHeight: 48 }]}
                      onPress={() => show(key)}
                    >
                      <AppText
                        variant="value"
                        color={key === 'disable' ? c.negative : c.link}
                      >
                        {key === 'change'
                          ? 'Đổi mã PIN'
                          : key === 'disable'
                            ? 'Tắt khóa ứng dụng'
                            : record.biometric
                              ? 'Tắt sinh trắc học'
                              : 'Bật sinh trắc học'}
                      </AppText>
                    </Action>
                  ))}
                </>
              )}
            </>
          ) : (
            <Form mode={mode} close={close} />
          )}
        </Sheet>
      )}
    </>
  );
}
function Form({
  mode,
  close,
}: {
  mode: Exclude<Mode, 'menu'>;
  close: () => void;
}) {
  const { record, update, secure, run, unlock, report, error, busy } =
    useContext(Context)!;
  const [step, set] = useState<'check' | 'new' | 'confirm'>(
    mode === 'setup' ? 'new' : 'check',
  );
  const first = useRef('');
  function submit(pin: string) {
    run(async (current) => {
      if (step === 'new') {
        first.current = pin;
        set('confirm');
        return;
      }
      if (step === 'confirm') {
        if (pin !== first.current) {
          first.current = '';
          set('new');
          report('Hai mã không trùng. Hãy nhập lại.');
          return;
        }
        const saved = await createLock(pin, record?.biometric);
        first.current = '';
        update(saved);
        if (current()) close();
        else secure();
        return;
      }
      if (!record) return;
      const checked = await checkPin(record, pin);
      update(checked.record);
      if (!current()) return;
      if (!checked.ok) {
        report('Mã PIN chưa đúng.');
        return;
      }
      if (mode === 'unlock') {
        unlock();
        return;
      }
      if (mode === 'change') {
        set('new');
        return;
      }
      if (mode === 'disable') {
        await removeLock();
        update(null);
        unlock();
        close();
        return;
      }
      if (mode === 'bio') {
        if (!record.biometric && !(await authenticate())) {
          report(
            'Chưa xác thực được. Hãy kiểm tra sinh trắc học trên thiết bị.',
          );
          return;
        }
        if (!current()) return;
        update(await setBiometric(checked.record, !record.biometric));
        close();
      }
    });
  }
  function biometric() {
    run(async (current) => {
      if (!record?.biometric) return;
      if (!(await authenticate())) {
        report('Chưa xác thực được. Bạn có thể nhập PIN.');
        return;
      }
      if (!current()) return;
      update(await setBiometric(record, true));
      if (current()) unlock();
    });
  }
  const title =
    step === 'new'
      ? 'Nhập mã PIN mới'
      : step === 'confirm'
        ? 'Xác nhận mã PIN mới'
        : mode === 'unlock'
          ? 'Mở khóa ứng dụng'
          : mode === 'disable'
            ? 'Nhập PIN để tắt khóa'
            : 'Nhập mã PIN hiện tại';
  return (
    <PinPad
      key={record?.retryAt ?? 0}
      title={title}
      busy={busy}
      error={error}
      retryAt={record?.retryAt ?? 0}
      submit={submit}
      biometric={mode === 'unlock' && record?.biometric ? biometric : undefined}
    />
  );
}
