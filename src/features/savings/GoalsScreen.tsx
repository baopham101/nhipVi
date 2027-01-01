import { useState } from 'react';
import { atLimit } from '../../services/plans';
import { usePremium } from '../../services/accountState';
import { PremiumSheet, PlanUsage } from '../premium/PremiumSheet';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppButton,
  AppCard,
  AppText,
  Icon,
  OceanCard,
  Page,
  Progress,
  styles as s,
} from '../../components/common';
import { dateLabel } from '../../services/cycle';
import { money } from '../../services/ledger';
import { progress, saved, type Goal } from '../../services/savings';
import { actions, useAppDispatch, useSession } from '../../store';
import { useColors } from '../../theme/Appearance';
import { UtilityIcon } from '../utilities/UtilityIcon';
import { GoalSheet } from './GoalSheet';

interface GoalCardProps {
  goal: Goal;
  open: () => void;
}
function GoalCard({ goal, open }: GoalCardProps) {
  const c = useColors();
  const { today, day, hidden } = useSession((state) => state);
  const { fraction, amount, remaining, overdue, cycles, perCycle } = progress(
    goal,
    today,
    day,
  );
  const color = overdue ? c.negative : remaining ? c.link : c.positive;
  return (
    <Action onPress={open}>
      <AppCard style={{ gap: 10, paddingVertical: 16 }}>
        <View style={[s.row, { gap: 10 }]}>
          <UtilityIcon name="goal" />
          <View style={s.flex}>
            <AppText variant="strong">{goal.name}</AppText>
            <AppText variant="caption" color={c.sub}>
              Đến {dateLabel(goal.deadline)}
            </AppText>
          </View>
          <AppText variant="value" color={color}>
            {!remaining
              ? 'Hoàn thành'
              : overdue
                ? 'Quá hạn'
                : Math.floor(fraction * 100) + '%'}
          </AppText>
          <Icon name="right" />
        </View>
        <Progress fraction={fraction} label={goal.name} />
        <View
          style={[s.row, { flexWrap: 'wrap', justifyContent: 'space-between' }]}
        >
          <AppText variant="value">{money(amount, hidden)}</AppText>
          <AppText color={c.sub} variant="label">
            Mục tiêu {money(goal.target, hidden)}
          </AppText>
        </View>
        {!!remaining && (
          <View
            style={{
              backgroundColor: c.canvas,
              borderRadius: 12,
              padding: 12,
              gap: 3,
            }}
          >
            <AppText variant="value" color={color}>
              {overdue
                ? 'Còn thiếu ' + money(remaining, hidden)
                : money(perCycle, hidden) + ' mỗi kỳ lương'}
            </AppText>
            <AppText variant="caption" color={c.sub}>
              {overdue
                ? 'Góp thêm hoặc gia hạn mục tiêu'
                : 'Còn ' + cycles + ' kỳ, tính cả kỳ hiện tại'}
            </AppText>
          </View>
        )}
      </AppCard>
    </Action>
  );
}

export function GoalsScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'Goals'>) {
  const c = useColors();
  const { goals, hidden } = useSession((state) => state);
  const dispatch = useAppDispatch();
  const [selected, select] = useState<string | null>(null);
  const premium = usePremium();
  const total = goals.reduce((sum, g) => sum + saved(g), 0);
  const complete = goals.filter((g) => saved(g) === g.target).length;
  return (
    <SafeAreaView edges={['bottom']} style={s.flex}>
      <Page>
        <View style={s.row}>
          <Action
            accessibilityLabel="Quay lại"
            onPress={() => navigation.goBack()}
            style={[s.center, { width: 40, height: 44 }]}
          >
            <Icon name="right" style={{ transform: [{ rotate: '180deg' }] }} />
          </Action>
          <AppText variant="title" style={s.flex}>
            Mục tiêu tiết kiệm
          </AppText>
          <Action
            accessibilityLabel={hidden ? 'Hiện số tiền' : 'Ẩn số tiền'}
            style={[s.center, { width: 44, height: 44 }]}
            onPress={() => dispatch(actions.togglePrivacy())}
          >
            {hidden ? (
              <AppText variant="link" color={c.link}>
                Hiện
              </AppText>
            ) : (
              <Icon name="eye" />
            )}
          </Action>
        </View>
        <OceanCard
          compact
          style={{ minHeight: 134, justifyContent: 'center', gap: 5 }}
        >
          <AppText variant="label" color={c.onAction}>
            Tổng đã dành dụm
          </AppText>
          <AppText
            variant="hero"
            color={c.onAction}
            style={{ width: '74%' }}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {money(total, hidden)}
          </AppText>
          <AppText variant="link" color={c.seaFoam}>
            Hoàn thành {complete}/{goals.length} mục tiêu
          </AppText>
        </OceanCard>
        {!goals.length && (
          <AppCard style={[s.center, { paddingVertical: 26, gap: 10 }]}>
            <UtilityIcon name="goal" />
            <AppText variant="strong">Bạn muốn tiết kiệm cho điều gì?</AppText>
            <AppText
              style={{ textAlign: 'center' }}
              color={c.sub}
              variant="label"
            >
              Đặt số tiền và thời hạn để xem mỗi kỳ lương bạn cần dành bao
              nhiêu.
            </AppText>
          </AppCard>
        )}
        <PlanUsage feature="goals" count={goals.length} />
        <AppButton onPress={() => select('')}>Tạo mục tiêu</AppButton>
        {goals.map((goal) => (
          <GoalCard key={goal.id} goal={goal} open={() => select(goal.id)} />
        ))}
        <AppText variant="detail" color={c.sub}>
          Ghi nhận tiền góp chỉ cập nhật tiến độ. Số dư ví và báo cáo thu chi
          giữ nguyên.
        </AppText>
        {selected === '' && atLimit('goals', goals.length, premium) ? (
          <PremiumSheet feature="goals" close={() => select(null)} />
        ) : (
          selected !== null && (
            <GoalSheet
              goal={goals.find((g) => g.id === selected)}
              close={() => select(null)}
            />
          )
        )}
      </Page>
    </SafeAreaView>
  );
}
