import { useEffect, useState } from 'react';
import {
  Animated,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AppButton,
  AppCard,
  AppText,
  Action,
  Icon,
  Progress,
  styles as s,
} from '../../components/common';
import { Brand } from '../../components/Brand';
import { useColors } from '../../theme/Appearance';
import { useTween } from '../../theme/motion';
import { typography } from '../../theme';
import {
  actions,
  useAppDispatch,
  useSession,
  localStorageEnabled,
} from '../../store';
import { cycleFor, dateLabel, defaultStartDay } from '../../services/cycle';
import { cashId, walletProblem } from '../../services/wallets';
import { money } from '../../services/ledger';
import { setupWallet, type Setup } from '../../services/setup';
import { WalletIcon } from '../wallets/WalletIcon';
import { DayGrid } from '../settings/CycleSettingsScreen';
import { CurrencyInput } from '../dashboard/Controls';
import { Sunrise } from './Launch';

const headings = [
  'Chào bạn!',
  'Bạn nhận lương vào ngày nào?',
  'Bạn dùng ví nào?',
  'Bạn muốn chi bao nhiêu mỗi kỳ?',
  'Kiểm tra thiết lập',
];
const buttons = ['Bắt đầu', 'Tiếp tục', 'Tiếp tục', 'Tiếp tục', 'Hoàn tất'];

function Welcome() {
  const c = useColors();
  return (
    <>
      <LinearGradient
        colors={c.dawn}
        style={{
          borderRadius: 26,
          overflow: 'hidden',
          padding: 24,
          paddingBottom: 194,
          gap: 8,
        }}
      >
        <Sunrise />
        <AppText variant="hero" color={c.onAction}>
          Theo nhịp lương
        </AppText>
        <AppText variant="body" color={c.onAction}>
          Theo dõi từng khoản chi từ ngày nhận lương đến kỳ lương tiếp theo.
        </AppText>
      </LinearGradient>
      <AppCard style={{ gap: 16, paddingVertical: 18 }}>
        {(
          [
            ['calendar', 'Chọn ngày nhận lương'],
            ['overview', 'Chọn ví và nhập số dư ban đầu'],
            ['report', 'Đặt ngân sách nếu bạn muốn'],
          ] as const
        ).map(([icon, label]) => (
          <View key={icon} style={[s.row, { gap: 12 }]}>
            <View
              style={[
                s.center,
                {
                  backgroundColor: c.tint,
                  width: 40,
                  height: 40,
                  borderRadius: 14,
                },
              ]}
            >
              <Icon name={icon} tint={c.link} />
            </View>
            <AppText style={s.flex} variant="value">
              {label}
            </AppText>
          </View>
        ))}
      </AppCard>
      <AppText variant="detail" style={{ textAlign: 'center' }} color={c.sub}>
        {localStorageEnabled
          ? 'Dữ liệu lưu trên thiết bị của bạn. Không cần đăng nhập.'
          : 'Bản web chỉ lưu dữ liệu trong phiên này.'}
      </AppText>
    </>
  );
}

interface StepProps {
  step: number;
  draft: Setup;
  patch: (change: Partial<Setup>) => void;
  edit: (step: number) => void;
}

function SetupStep({ step, draft, patch, edit }: StepProps) {
  const c = useColors();
  const { today, accounts } = useSession((state) => state);
  const wallet = setupWallet(accounts, draft);
  const error = wallet && walletProblem(accounts, wallet);
  const period = cycleFor(today, draft.day);
  const range = dateLabel(period.start) + ' – ' + dateLabel(period.end);
  const options = accounts.filter((w) => w.kind !== 'credit' && w.active);
  const appear = useTween(1, 215, false, 0);
  return (
    <Animated.View
      style={{
        gap: 14,
        opacity: appear,
        transform: [
          {
            translateY: appear.interpolate({
              inputRange: [0, 1],
              outputRange: [8, 0],
            }),
          },
        ],
      }}
    >
      {step === 0 ? (
        <Welcome />
      ) : (
        <AppText accessibilityRole="header" variant="hero">
          {headings[step]}
        </AppText>
      )}
      {step === 1 && (
        <>
          <LinearGradient
            colors={c.dawn}
            style={{ borderRadius: 20, padding: 18, gap: 6 }}
          >
            <AppText variant="value" color={c.seaFoam}>
              Kỳ lương tháng {period.month} · {period.length} ngày
            </AppText>
            <AppText variant="section" color={c.onAction}>
              {range}
            </AppText>
            <AppText variant="detail" color={c.onAction}>
              Kỳ tiếp theo bắt đầu ngày {dateLabel(period.next)}.
            </AppText>
          </LinearGradient>
          <DayGrid day={draft.day} select={(day) => patch({ day })} />
          <AppText variant="detail" color={c.sub}>
            {draft.day > 28
              ? 'Nếu tháng không có ngày ' +
                draft.day +
                ', kỳ lương sẽ bắt đầu vào ngày cuối tháng đó.'
              : 'Ngày nhận lương là ngày đầu kỳ. Bạn có thể đổi ngày này trong Cài đặt.'}
          </AppText>
        </>
      )}
      {step === 2 && (
        <>
          <AppText color={c.sub}>
            Ví này sẽ được chọn sẵn khi bạn nhập giao dịch.
          </AppText>
          <AppCard style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {options.map((w) => {
                const selected = w.id === draft.walletId;
                return (
                  <Action
                    key={w.id}
                    accessibilityState={{ selected }}
                    onPress={() => {
                      if (!selected) patch({ walletId: w.id, name: w.name });
                    }}
                    style={[
                      s.center,
                      {
                        flexGrow: 1,
                        width: '46%',
                        padding: 10,
                        gap: 6,
                        borderRadius: 16,
                        borderWidth: 1,
                        backgroundColor: selected ? c.tint : c.card,
                        borderColor: selected ? c.primary : c.line,
                      },
                    ]}
                  >
                    <WalletIcon color={w.color} icon={w.icon} />
                    <AppText variant="value" color={selected ? c.link : c.ink}>
                      {w.name}
                    </AppText>
                  </Action>
                );
              })}
            </View>
            <AppText variant="value">Tên ví</AppText>
            <TextInput
              accessibilityLabel="Tên ví"
              value={draft.name}
              maxLength={40}
              onChangeText={(name) => patch({ name })}
              style={[
                typography.body,
                {
                  color: c.ink,
                  borderColor: error ? c.negative : c.line,
                  borderWidth: 1,
                  padding: 12,
                  borderRadius: 12,
                },
              ]}
            />
            {!!error && (
              <AppText color={c.negative} variant="detail">
                {error}
              </AppText>
            )}
            <CurrencyInput
              label="Số dư ban đầu"
              value={draft.balance}
              change={(balance) => patch({ balance })}
            />
            <AppText variant="detail" color={c.sub}>
              Số dư ban đầu không tính vào thu nhập. Bạn có thể thêm ví và thẻ
              tín dụng sau.
            </AppText>
          </AppCard>
        </>
      )}
      {step === 3 && (
        <>
          <AppCard style={{ gap: 12, paddingVertical: 18 }}>
            <AppText color={c.link}>{range}</AppText>
            <CurrencyInput
              label="Ngân sách tổng"
              value={draft.budget}
              change={(budget) => patch({ budget })}
            />
            <View style={[s.row, { flexWrap: 'wrap', gap: 8 }]}>
              {[3000000, 5000000, 8000000, 10000000].map((budget) => (
                <Action
                  key={budget}
                  onPress={() => patch({ budget })}
                  style={[
                    s.center,
                    {
                      paddingHorizontal: 13,
                      minHeight: 42,
                      borderRadius: 12,
                      backgroundColor:
                        draft.budget === budget ? c.action : c.tint,
                    },
                  ]}
                >
                  <AppText
                    variant="link"
                    color={draft.budget === budget ? c.onAction : c.link}
                  >
                    {budget / 1000000} triệu
                  </AppText>
                </Action>
              ))}
            </View>
            {!!draft.budget && (
              <AppText color={c.positive} variant="value">
                Trung bình {money(Math.floor(draft.budget / period.length))}
                /ngày cho cả kỳ
              </AppText>
            )}
          </AppCard>
          <AppText variant="detail" color={c.sub}>
            Hạn mức áp dụng từ kỳ này và lặp lại mỗi kỳ lương. Bạn có thể chỉnh
            trong Ngân sách.
          </AppText>
        </>
      )}
      {step === 4 && (
        <>
          <AppText color={c.sub}>
            Chạm vào từng mục để chỉnh sửa trước khi lưu.
          </AppText>
          <AppCard>
            {[
              ['Ngày nhận lương', 'Ngày ' + draft.day + ' hằng tháng', range],
              [
                'Ví mặc định',
                wallet?.name ?? '',
                'Số dư ban đầu · ' + money(draft.balance),
              ],
              [
                'Ngân sách tổng',
                draft.budget ? money(draft.budget) : 'Chưa đặt',
                '',
              ],
            ].map(([title, value, detail], i) => (
              <Action
                key={title}
                onPress={() => edit(i + 1)}
                style={[
                  s.row,
                  {
                    paddingVertical: 14,
                    borderBottomColor: c.line,
                    borderBottomWidth: i === 2 ? 0 : 1,
                  },
                ]}
              >
                <View style={[s.flex, { gap: 5 }]}>
                  <AppText variant="detail" color={c.sub}>
                    {title}
                  </AppText>
                  <AppText variant="section">{value}</AppText>
                  {!!detail && (
                    <AppText variant="detail" color={c.link}>
                      {detail}
                    </AppText>
                  )}
                </View>
                <Icon name="right" />
              </Action>
            ))}
          </AppCard>
        </>
      )}
    </Animated.View>
  );
}

export function Onboarding() {
  const c = useColors();
  const dispatch = useAppDispatch();
  const [step, go] = useState(0);
  const [editing, setEditing] = useState<Setup | null>(null);
  const accounts = useSession((state) => state.accounts);
  const [draft, set] = useState<Setup>({
    day: defaultStartDay,
    walletId: cashId,
    name: accounts.find((w) => w.id === cashId)?.name ?? '',
    balance: 0,
    budget: 0,
  });
  const wallet = setupWallet(accounts, draft);
  const blocked = step === 2 && (!wallet || !!walletProblem(accounts, wallet));
  function back() {
    Keyboard.dismiss();
    if (editing) set(editing);
    go(editing ? 4 : step - 1);
    setEditing(null);
  }
  useEffect(() => {
    if (!step) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  });
  function next() {
    Keyboard.dismiss();
    if (step < 4) {
      go(editing ? 4 : step + 1);
      setEditing(null);
    } else dispatch(actions.completeSetup(draft));
  }
  return (
    <SafeAreaView edges={['bottom']} style={s.flex}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[s.page, { paddingBottom: 6 }]}>
          <View
            style={[s.row, { justifyContent: 'space-between', minHeight: 48 }]}
          >
            {step === 0 ? (
              <Brand />
            ) : (
              <Action onPress={back} style={[s.row, { minHeight: 44 }]}>
                <Icon
                  name="right"
                  style={{ transform: [{ rotate: '180deg' }] }}
                />
                <AppText color={c.link}>Quay lại</AppText>
              </Action>
            )}
            {step > 0 && (
              <AppText variant="value" color={c.sub}>
                Bước {step}/4
              </AppText>
            )}
          </View>
          {step > 0 && (
            <Progress fraction={step / 4} label="Tiến độ thiết lập" />
          )}
        </View>
        <ScrollView
          key={step}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.page}
        >
          <SetupStep
            step={step}
            draft={draft}
            patch={(delta) => set((old) => ({ ...old, ...delta }))}
            edit={(i) => {
              setEditing(draft);
              go(i);
            }}
          />
        </ScrollView>
        <View style={[s.page, { gap: 6, paddingBottom: 12 }]}>
          {step === 0 && (
            <Action
              style={[s.center, { minHeight: 44 }]}
              onPress={() => dispatch(actions.completeSetup(null))}
            >
              <AppText variant="value" color={c.link}>
                Dùng thiết lập mặc định
              </AppText>
            </Action>
          )}
          {step === 3 && draft.budget > 0 && (
            <Action
              style={[s.center, { minHeight: 44 }]}
              onPress={() => {
                set({ ...draft, budget: 0 });
                next();
              }}
            >
              <AppText color={c.link}>Bỏ qua ngân sách</AppText>
            </Action>
          )}
          <AppButton disabled={blocked} onPress={next}>
            {step === 3 && !draft.budget
              ? 'Bỏ qua ngân sách'
              : editing
                ? 'Xem lại'
                : buttons[step]}
          </AppButton>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
