import type { DeviceStatus, Notice } from './notifications';
const status: DeviceStatus = {
  mode: 'off',
  enabled: false,
  count: 0,
  busy: false,
};
export const useDeviceStatus = () => status;
export function startAlerts(_open: (screen: Notice['screen']) => void) {
  return () => {};
}
export function setAlerts(_enabled: boolean) {}
export function testAlert() {}
