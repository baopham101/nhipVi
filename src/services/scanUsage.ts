// The web preview only parses pasted text, without the native image reader.
import type { monthlyScans } from './plans';
export const scanUsage = (): ReturnType<typeof monthlyScans> | null => null;
