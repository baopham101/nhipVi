import { parseDemoCode } from '../../services/entitlement';
import { recoverPurchase } from '../../services/playStore';
import { PremiumSuccess } from '../premium/PremiumSuccess';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  TextInput,
  Keyboard,
  Alert,
  Animated,
  AppState,
  View,
} from 'react-native';
import { useTween, useReducedMotion } from '../../theme/motion';
import {
  configured,
  startDemo,
  manageAccount,
  checkAccount,
  restoreAccount,
} from '../../services/googleAccount.native';
import { publishAccount, useAccount } from '../../services/accountState';
import {
  AppButton,
  Action,
  AppCard,
  AppText,
  styles as s,
} from '../../components/common';
import { useColors } from '../../theme/Appearance';

export function AccountSession() {
  useEffect(() => {
    if (!configured) return;
    restoreAccount();
    void manageAccount('sync');
    const handle = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkAccount();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') checkAccount();
    }, 60000);
    return () => {
      handle.remove();
      clearInterval(timer);
    };
  }, []);
  const { notice, account, completion } = useAccount();
  useEffect(() => {
    if (!account?.billingId) return;
    void recoverPurchase();
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') void recoverPurchase();
    });
    return () => listener.remove();
  }, [account?.billingId]);
  if (completion) return <PremiumSuccess kind={completion} />;
  return notice ? <AccountNotice key={notice.text} {...notice} /> : null;
}

function AccountNotice({ text, success }: { text: string; success: boolean }) {
  const c = useColors();
  const [visible, setVisible] = useState(true);
  const progress = useTween(visible ? 1 : 0, 200, false, 0);
  useEffect(() => {
    const duration = success ? 2800 : 5000;
    const hide = setTimeout(() => setVisible(false), duration);
    const remove = setTimeout(
      () => publishAccount({ notice: null }),
      duration + 220,
    );
    return () => {
      clearTimeout(hide);
      clearTimeout(remove);
    };
  }, [success]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 12,
        alignSelf: 'center',
        maxWidth: '92%',
        zIndex: 100,
        opacity: progress,
        transform: [
          {
            translateY: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [-14, 0],
            }),
          },
        ],
      }}
    >
      <AppCard
        style={[
          s.row,
          { gap: 10, paddingVertical: 12, borderWidth: 1, borderColor: c.line },
        ]}
      >
        <View
          style={[
            s.center,
            {
              width: 26,
              height: 26,
              borderRadius: 13,
              backgroundColor: c.tint,
            },
          ]}
        >
          <AppText variant="strong" color={success ? c.positive : c.negative}>
            {success ? '✓' : '!'}
          </AppText>
        </View>
        <AppText
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          variant="value"
          style={{ flexShrink: 1 }}
        >
          {text}
        </AppText>
      </AppCard>
    </Animated.View>
  );
}

const stages = {
  starting: 'Đang đăng nhập…',
  verifying: 'Đang xác thực tài khoản…',
  waiting: 'Đang kết nối máy chủ…',
};

export function AccountCard() {
  const c = useColors();
  const reduced = useReducedMotion();
  const {
    account,
    premium,
    operation,
    loginStage,
    message,
    demo,
    demoPending,
  } = useAccount();
  const busy = !!operation && operation !== 'sync';
  if (!configured) return null;
  if (demo)
    return (
      <AppCard style={{ gap: 10 }}>
        <AppText variant="section">Nhịp Ví Premium · Demo</AppText>
        <AppText variant="detail" color={c.sub}>
          Phiên kéo dài tối đa 4 giờ và kết thúc khi ứng dụng đóng hẳn. Sổ trên
          máy vẫn được giữ khi thoát. Không có khoản phí hay gia hạn.
        </AppText>
        <AppButton onPress={() => publishAccount({ demo: null, notice: null })}>
          Kết thúc phiên Demo
        </AppButton>
      </AppCard>
    );
  return (
    <AppCard style={{ gap: 10 }}>
      <AppText variant="section">
        {premium ? 'Nhịp Ví Premium' : 'Tài khoản Nhịp Ví'}
      </AppText>
      <AppText variant="detail" color={c.sub}>
        Đăng nhập để kiểm tra quyền Premium. Sổ được lưu riêng trên thiết bị.
        Đổi tài khoản không đổi sổ.
      </AppText>
      {account ? (
        <>
          <AppText selectable variant="caption" color={c.sub}>
            Mã tài khoản · {account.accountId}
          </AppText>
          <AppText variant="value" color={premium ? c.positive : c.ink}>
            {premium
              ? 'Không quảng cáo · Không giới hạn ví'
              : account.plan === 'premium'
                ? 'Cần kết nối lại để kiểm tra Premium'
                : 'Gói miễn phí · 2 ví'}
          </AppText>
          <View style={[s.row, { gap: 12 }]}>
            <Action
              disabled={busy}
              style={[
                s.flex,
                s.center,
                { minHeight: 46, backgroundColor: c.tint, borderRadius: 12 },
              ]}
              onPress={() => manageAccount('refresh')}
            >
              <AppText color={c.link} variant="value">
                Kiểm tra gói
              </AppText>
            </Action>
            <Action
              disabled={busy}
              style={[s.flex, s.center, { minHeight: 46 }]}
              onPress={() => manageAccount('logout')}
            >
              <AppText color={c.link} variant="value">
                Đăng xuất
              </AppText>
            </Action>
          </View>
          <Action
            style={[s.center, { minHeight: 44 }]}
            disabled={busy}
            onPress={() =>
              Alert.alert(
                'Xóa tài khoản Nhịp Ví?',
                'Tài khoản và quyền Premium trên máy chủ sẽ bị xóa vĩnh viễn. Sổ trên thiết bị và tài khoản Google vẫn được giữ. Nếu đang đăng ký, hãy hủy gia hạn trong Google Play trước khi xóa để tránh tiếp tục bị tính phí.',
                [
                  { text: 'Hủy', style: 'cancel' },
                  {
                    text: 'Xóa tài khoản',
                    style: 'destructive',
                    onPress: () => void manageAccount('delete'),
                  },
                ],
              )
            }
          >
            <AppText color={c.negative}>Xóa tài khoản Nhịp Ví</AppText>
          </Action>
        </>
      ) : operation === 'login' ? (
        <>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityState={{ busy: true }}
            accessibilityLabel={stages[loginStage]}
            accessibilityLiveRegion="polite"
            style={[s.button, s.row, { backgroundColor: c.action, gap: 10 }]}
          >
            {!reduced && <ActivityIndicator color={c.onAction} />}
            <AppText
              variant="strong"
              color={c.onAction}
              style={{ flexShrink: 1 }}
            >
              {stages[loginStage]}
            </AppText>
          </View>
          {loginStage === 'waiting' && (
            <AppText variant="detail" color={c.sub}>
              Máy chủ có thể cần khoảng một phút để khởi động. Bạn vẫn có thể
              dùng sổ trong lúc chờ.
            </AppText>
          )}
        </>
      ) : (
        <>
          <AppButton
            disabled={busy || demoPending}
            onPress={() => manageAccount('login')}
          >
            Đăng nhập bằng Google
          </AppButton>
          <DemoAccess />
        </>
      )}
      {((busy && operation !== 'login') || !!message) && (
        <AppText variant="detail" color={c.sub}>
          {message || 'Đang xử lý…'}
        </AppText>
      )}
    </AppCard>
  );
}

function DemoAccess() {
  const c = useColors();
  const { demoPending } = useAccount();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const parsed = parseDemoCode(code);
  async function submit() {
    if (!parsed.code || demoPending) return;
    Keyboard.dismiss();
    setError('');
    const failure = await startDemo(parsed.code);
    if (failure) setError(failure);
  }
  if (!open && !demoPending)
    return (
      <Action
        style={[s.center, { minHeight: 44 }]}
        onPress={() => setOpen(true)}
      >
        <AppText variant="strong" color={c.link}>
          Dùng mã Demo
        </AppText>
      </Action>
    );
  return (
    <View style={{ gap: 10 }}>
      <AppText variant="strong">Truy cập Premium Demo</AppText>
      <AppText variant="detail" color={c.sub}>
        Mã được xác minh qua mạng. Bạn có thể dùng Premium trong 4 giờ, không
        cần mua gói. Dữ liệu nhập vào sổ sẽ được giữ trên máy.
      </AppText>
      {demoPending ? (
        <View style={[s.row, { gap: 8 }]}>
          <ActivityIndicator color={c.link} />
          <AppText style={s.flex} accessibilityLiveRegion="polite">
            Đang xác minh mã Demo…
          </AppText>
        </View>
      ) : (
        <>
          <TextInput
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            importantForAutofill="no"
            placeholder="Mã Demo"
            accessibilityLabel="Mã Demo"
            placeholderTextColor={c.sub}
            value={code}
            onChangeText={(text) => {
              setError('');
              setCode(text);
            }}
            onSubmitEditing={submit}
            style={{
              borderWidth: 1,
              borderColor: c.line,
              borderRadius: 12,
              padding: 14,
              color: c.ink,
              fontSize: 16,
            }}
          />
          <AppText variant="caption" color={c.sub}>
            {parsed.count}/32 ký tự · 0–9 và a–f
          </AppText>
          {!!(error || (code && parsed.error)) && (
            <AppText accessibilityRole="alert" color={c.negative}>
              {error || parsed.error}
            </AppText>
          )}
          <AppButton disabled={!parsed.code} onPress={submit}>
            Mở phiên Demo
          </AppButton>
          <Action
            style={[s.center, { minHeight: 44 }]}
            onPress={() => {
              setCode('');
              setError('');
              setOpen(false);
            }}
          >
            <AppText color={c.link}>Hủy</AppText>
          </Action>
        </>
      )}
    </View>
  );
}
