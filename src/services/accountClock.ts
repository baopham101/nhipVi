import { requireOptionalNativeModule } from 'expo';
import type { ClockReading } from './entitlement';

const native = requireOptionalNativeModule<{ clock?: () => ClockReading }>(
  'NhipViBilling',
);

// Without Android's elapsedRealtime only trust the current JS session.
export function accountClock(): ClockReading {
  return native?.clock?.() ?? { boot: 'session', ms: performance.now() };
}
