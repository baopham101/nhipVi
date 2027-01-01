import { hasPremium } from '../services/accountState';
import { atLimit, exceedsBudgetLimit } from '../services/plans';
import { planSetup, type Setup } from '../services/setup';
import { validGoal } from '../services/savings';
import type { Goal } from '../services/savings.ts';
import type { LedgerData } from '../database/repository';
import { Alert } from 'react-native';
import { openLedger, commitLedger, persistent } from '../database/local';

import {
  defaultWallets,
  starterWallets,
  cleanName,
  walletProblem,
  type Wallet,
  balances,
  fundingError,
} from '../services/wallets';
import {
  defaults,
  problem,
  moveItem,
  visibleItems,
  upsert,
  type CategoryItem,
} from '../services/categories';
import { setRule, type Rule } from '../services/budgets';
import {
  createAction,
  type UnknownAction,
  configureStore,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import { useSelector } from 'react-redux';
import {
  defaultStartDay,
  validStartDay,
  localDate,
  cycleFor,
} from '../services/cycle';
import type { Entry } from '../services/ledger';
import { offsetFor } from '../services/transactions';
import {
  makeSchedule,
  advance,
  settle,
  type Payment,
  type Schedule,
} from '../services/recurring';

const demo =
  process.env.EXPO_PUBLIC_DEMO === '1' ||
  (__DEV__ && process.env.EXPO_PUBLIC_DEMO !== '0');
const fixture: typeof import('../demo/fixture') | undefined = demo
  ? // Keep demo transactions out of the normal release module graph.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('../demo/fixture')
  : undefined;
interface Session {
  setupPending: boolean;
  remindersEnabled: boolean;
  defaultWalletId: string;
  accounts: Wallet[];
  catalog: CategoryItem[];
  hidden: boolean;
  day: number;
  offset: number;
  today: string;
  entries: Entry[];
  schedules: Schedule[];
  goals: Goal[];
  budgets: Rule[];
  demo: boolean;
}
const initialState: Session = {
  setupPending: !demo,
  defaultWalletId: '',
  accounts: fixture?.demoWallets ?? defaultWallets,
  catalog: [
    ...defaults.slice(0, 4),
    ...(fixture?.demoCategories ?? []),
    ...defaults.slice(4),
  ],
  hidden: false,
  remindersEnabled: true,
  day: defaultStartDay,
  offset: 0,
  today: fixture?.demoDate ?? localDate(),
  entries: fixture?.demoEntries ?? [],
  schedules: fixture ? [makeSchedule(fixture.demoUpcoming, 2)] : [],
  goals: [],
  budgets: fixture?.demoBudgets ?? [],
  demo,
};
const session = createSlice({
  name: 'session',
  initialState,
  reducers: {
    completeSetup(state, { payload }: PayloadAction<Setup | null>) {
      if (!state.setupPending) return;
      if (payload) {
        const plan = planSetup(state, payload, state.today);
        if (!plan) return;
        Object.assign(state, plan);
      } else state.accounts = starterWallets(state.accounts);
      state.setupPending = false;
    },
    saveGoal(state, { payload }: PayloadAction<Goal>) {
      if (!validGoal(payload)) return;
      const index = state.goals.findIndex((g) => g.id === payload.id);
      if (index < 0) state.goals.unshift(payload);
      else state.goals[index] = payload;
    },
    removeGoal(state, { payload }: PayloadAction<string>) {
      state.goals = state.goals.filter((g) => g.id !== payload);
    },
    restore(state, action: PayloadAction<LedgerData>) {
      return { ...state, ...action.payload, offset: 0 };
    },
    toggleReminders(state) {
      state.remindersEnabled = !state.remindersEnabled;
    },
    setDefaultWallet(state, { payload }: PayloadAction<string>) {
      if (
        payload === '' ||
        state.accounts.some((w) => w.active && w.id === payload)
      )
        state.defaultWalletId = payload;
    },
    saveWallet(state, action: PayloadAction<Wallet>) {
      const wallet = action.payload;
      if (!wallet.active && state.defaultWalletId === wallet.id)
        state.defaultWalletId = '';
      const i = state.accounts.findIndex((w) => w.id === wallet.id);
      state.accounts[i < 0 ? state.accounts.length : i] = {
        ...wallet,
        name: cleanName(wallet.name),
      };
    },
    reclassify(
      state,
      action: PayloadAction<{ id: string; category: CategoryItem['id'] }>,
    ) {
      const e = state.entries.find((e) => e.id === action.payload.id);
      if (
        e &&
        e.type !== 'transfer' &&
        visibleItems(state.catalog, e.type === 'income').some(
          (i) => i.id === action.payload.category,
        )
      )
        e.category = action.payload.category;
    },
    saveCategory(state, action: PayloadAction<CategoryItem>) {
      if (!problem(state.catalog, action.payload))
        state.catalog = upsert(state.catalog, action.payload);
    },
    moveCategory(
      state,
      action: PayloadAction<{ id: CategoryItem['id']; step: 1 | -1 }>,
    ) {
      state.catalog = moveItem(
        state.catalog,
        action.payload.id,
        action.payload.step,
      );
    },
    togglePrivacy(state) {
      state.hidden = !state.hidden;
    },
    changePeriod(state, action: PayloadAction<number>) {
      state.offset += action.payload;
    },
    setDay(state, action: PayloadAction<number>) {
      if (!validStartDay(action.payload)) return;
      state.day = action.payload;
      state.offset = 0;
    },
    record(state, action: PayloadAction<Entry>) {
      const entry = action.payload;
      if (
        fundingError(
          balances(state.accounts, state.entries, entry.date, entry.id),
          entry,
        )
      )
        return;
      const index = state.entries.findIndex((e) => e.id === entry.id);
      if (index < 0) {
        state.entries.unshift(entry);
        const next = advance(
          makeSchedule({ ...entry, id: 'schedule-' + entry.id, images: [] }, 1),
        );
        if (next) state.schedules.push(next);
        state.offset = offsetFor(state.today, entry.date, state.day);
      } else state.entries[index] = entry;
    },
    saveSchedule(state, action: PayloadAction<Schedule>) {
      const item = action.payload;
      const index = state.schedules.findIndex(
        (s) => s.template.id === item.template.id,
      );
      if (index < 0) state.schedules.push(item);
      else state.schedules[index] = item;
    },
    toggleSchedule(state, action: PayloadAction<string>) {
      const item = state.schedules.find(
        (s) => s.template.id === action.payload,
      );
      if (item) item.paused = !item.paused;
    },
    deleteSchedule(state, action: PayloadAction<string>) {
      state.schedules = state.schedules.filter(
        (s) => s.template.id !== action.payload,
      );
    },
    pay(state, action: PayloadAction<Payment>) {
      const index = state.schedules.findIndex(
        (s) => s.template.id === action.payload.id,
      );
      if (index < 0) return;
      const result = settle(
        state.schedules[index],
        action.payload,
        state.today,
      );
      if (!result || state.entries.some((e) => e.id === result.actual.id))
        return;
      if (
        fundingError(
          balances(state.accounts, state.entries, state.today),
          result.actual,
        )
      )
        return;
      state.entries.unshift(result.actual);
      if (result.next) state.schedules[index] = result.next;
      else state.schedules.splice(index, 1);
      state.offset = 0;
    },
    remove(state, action: PayloadAction<string>) {
      state.entries = state.entries.filter((e) => e.id !== action.payload);
    },
    saveBudget(state, action: PayloadAction<Rule>) {
      state.budgets = setRule(
        state.budgets,
        action.payload,
        cycleFor(state.today, state.day, state.offset),
      );
    },
    refreshDate(state, action: PayloadAction<string>) {
      if (!state.demo) state.today = action.payload;
    },
  },
});

export const localStorageEnabled = persistent && !demo;
export const storageLabel = localStorageEnabled
  ? 'Lưu trên thiết bị'
  : 'Chỉ lưu trong phiên này';
const publish = createAction<Session>('ledger/published');
export const store = configureStore({
  reducer: {
    session: (state: Session = initialState, action: UnknownAction) =>
      publish.match(action) ? action.payload : state,
  },
});
let ready = !localStorageEnabled;
export function initializeStore() {
  if (ready) return;
  const data = openLedger(initialState);
  store.dispatch(publish({ ...initialState, ...data, today: localDate() }));
  ready = true;
}
export function applyChange(action: UnknownAction) {
  if (!ready) return false;
  const prev = store.getState().session;
  if (
    session.actions.saveWallet.match(action) &&
    walletProblem(prev.accounts, action.payload, hasPremium())
  )
    return false;
  const next = session.reducer(prev, action);
  if (prev === next) return true;
  if (!hasPremium() && !session.actions.restore.match(action)) {
    const overLimit =
      (next.goals.length > prev.goals.length &&
        atLimit('goals', prev.goals.length, false)) ||
      (next.schedules.length > prev.schedules.length &&
        atLimit('schedules', prev.schedules.length, false)) ||
      (session.actions.saveBudget.match(action) &&
        action.payload.amount > 0 &&
        exceedsBudgetLimit(
          prev.budgets,
          action.payload.scope,
          cycleFor(prev.today, prev.day, prev.offset),
          prev.day,
        ));
    if (overLimit) {
      Alert.alert(
        'Đã đạt giới hạn miễn phí',
        'Thay đổi chưa được lưu. Xem quyền lợi Premium trong Tiện ích.',
      );
      return false;
    }
  }
  let saved = next;
  if (localStorageEnabled) {
    try {
      saved = commitLedger(prev, next, prev.setupPending && !next.setupPending);
    } catch {
      Alert.alert(
        'Không thể lưu thay đổi',
        'Dữ liệu cũ vẫn được giữ. Hãy kiểm tra dung lượng trống và thử lại.',
      );
      return false;
    }
  }
  store.dispatch(publish(saved));
  return true;
}

export const actions = session.actions;
export const useAppDispatch = () => applyChange;
export function useSession<T>(select: (session: Session) => T): T {
  return useSelector((state: ReturnType<typeof store.getState>) =>
    select(state.session),
  );
}
