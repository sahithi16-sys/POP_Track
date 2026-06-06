import SystemSetting from '../models/SystemSetting.js';
import { SETTINGS_KEYS } from '../constants/index.js';

export async function getDefaultAmountPerSession() {
  const doc = await SystemSetting.findOne({
    key: SETTINGS_KEYS.DEFAULT_AMOUNT_PER_SESSION,
  }).lean();
  if (doc && typeof doc.value === 'number') return doc.value;
  return 10000;
}
