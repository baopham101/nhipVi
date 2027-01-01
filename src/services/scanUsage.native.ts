import storage from 'expo-sqlite/kv-store';
import { monthlyScans } from './plans';
import { localDate } from './cycle';

export const scanUsage = () => monthlyScans(storage, localDate());
