import { isRunningInExpoGo } from 'expo';
import { useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import * as N from 'expo-notifications';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
  IosAuthorizationStatus,
} from 'expo-notifications';

import storage from 'expo-sqlite/kv-store';
import { store, localStorageEnabled } from '../store';
import {
  budgetPlan,
  changes,
  prefix,
  reminderPlan,
  testId,
  type History,
  type Notice,
  type DeviceStatus,
} from './notifications';

// Expo Go owns its notification channel. Standalone Android builds use a private channel.
const channelId = isRunningInExpoGo() ? undefined : 'ocean-local';
const setting = 'ocean.notifications.enabled';
const historyKey = 'ocean.notifications.history';
let status: DeviceStatus = {
  mode: 'off',
  enabled: false,
  busy: false,
  count: 0,
};
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const useDeviceStatus = () =>
  useSyncExternalStore(subscribe, () => status);
function publish(change: Partial<DeviceStatus>) {
  status = { ...status, ...change };
  listeners.forEach((listener) => listener());
}
async function permission(request: boolean) {
  if (Platform.OS === 'android' && channelId) {
    const channel = await N.setNotificationChannelAsync(channelId, {
      name: 'Nhắc hạn và ngân sách',
      importance: AndroidImportance.HIGH,
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    });
    if (channel?.importance === AndroidImportance.NONE) return false;
  }
  let result = await N.getPermissionsAsync();
  if (!result.granted && request && result.canAskAgain)
    result = await N.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: true },
    });
  return (
    result.granted || result.ios?.status === IosAuthorizationStatus.PROVISIONAL
  );
}
async function send(n: Notice) {
  await N.scheduleNotificationAsync({
    identifier: n.id,
    content: {
      title: n.title,
      body: n.body,
      sound: 'default',
      data: { screen: n.screen },
    },
    trigger: n.at
      ? {
          type: N.SchedulableTriggerInputTypes.DATE,
          date: new Date(n.at),
          channelId,
        }
      : Platform.OS === 'android' && channelId
        ? { channelId }
        : null,
  });
}
async function sync(change?: boolean) {
  const enabled = change ?? storage.getItemSync(setting) === '1';
  if (change !== undefined) storage.setItemSync(setting, enabled ? '1' : '0');
  publish({ enabled });
  const granted = enabled && (await permission(change === true));
  const source = store.getState().session;
  const now = Date.now();
  const previous: History = JSON.parse(storage.getItemSync(historyKey) ?? '{}');
  const plan = granted
    ? reminderPlan(source.schedules, now, previous.dates)
    : { pending: [], dates: [], keep: undefined };
  const ids = (await N.getAllScheduledNotificationsAsync()).map(
    (item) => item.identifier,
  );
  const { cancel, add } = changes(ids, plan.pending, granted, plan.keep);
  for (const id of cancel) await N.cancelScheduledNotificationAsync(id);
  for (const notice of add) await send(notice);
  if (granted) {
    const { period, levels, notices } = budgetPlan(source, now, previous);
    for (const notice of notices) await send(notice);
    storage.setItemSync(
      historyKey,
      JSON.stringify({ dates: plan.dates, period, levels }),
    );
  }
  publish({
    mode: !enabled ? 'off' : granted ? 'on' : 'blocked',
    count: plan.pending.filter((n) => n.at).length,
  });
}

// Serialize permission prompts and OS queue updates, always reading committed data.
let queue = Promise.resolve();
function enqueue(work: () => Promise<void>) {
  publish({ busy: true });
  queue = queue.then(work).catch(() => publish({ mode: 'error' }));
  const current = queue;
  void current.then(() => {
    if (current === queue) publish({ busy: false });
  });
}
export function setAlerts(enabled: boolean) {
  enqueue(() => sync(enabled));
}
export function testAlert() {
  enqueue(async () => {
    if (status.mode === 'on')
      await send({
        id: testId,
        at: Date.now() + 10000,
        title: 'Thông báo thử',
        body: 'Nhịp Ví đã bật thông báo trên thiết bị này.',
        screen: 'Recurring',
      });
  });
}
export function startAlerts(open: (screen: Notice['screen']) => void) {
  if (!localStorageEnabled) return () => {};
  N.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  function respond(response: N.NotificationResponse | null) {
    const request = response?.notification.request;
    if (!request?.identifier.startsWith(prefix)) return;
    N.clearLastNotificationResponse();
    const screen = request.content.data?.screen;
    if (screen === 'Recurring' || screen === 'Budgets') open(screen);
  }
  const response = N.addNotificationResponseReceivedListener(respond);
  respond(N.getLastNotificationResponse());
  let last = store.getState().session;
  const refresh = () => enqueue(() => sync());
  refresh();
  const unsubscribe = store.subscribe(() => {
    const next = store.getState().session;
    const changed =
      last.day !== next.day ||
      last.today !== next.today ||
      last.entries !== next.entries ||
      last.schedules !== next.schedules ||
      last.budgets !== next.budgets;
    last = next;
    if (changed && status.enabled) refresh();
  });
  const activity = AppState.addEventListener('change', (state) => {
    if (state === 'active' && status.enabled) refresh();
  });
  return () => {
    unsubscribe();
    activity.remove();
    response.remove();
  };
}
