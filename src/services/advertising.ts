export interface AdCardProps {
  placement: 'dashboard' | 'reports';
}
export type AdUnits = Record<AdCardProps['placement'], string>;

export function liveUnits(
  platform: string,
  development: boolean,
  config: unknown,
): AdUnits | null {
  if (
    development ||
    platform !== 'android' ||
    !config ||
    typeof config !== 'object'
  )
    return null;
  const { dashboard, reports } = config as Partial<AdUnits>;
  const valid = /^ca-app-pub-\d{16}\/\d{10}$/;
  if (
    !dashboard ||
    !reports ||
    !valid.test(dashboard) ||
    !valid.test(reports) ||
    dashboard === reports
  )
    return null;
  return { dashboard, reports };
}

export function mayRequestAd(
  optedIn: boolean,
  premium: boolean,
  focused: boolean,
  consent: boolean,
) {
  return optedIn && !premium && focused && consent;
}

export function adIssue(reason?: string) {
  switch (reason) {
    case 'mediation-no-fill':
    case 'no-fill':
      return 'AdMob chưa có quảng cáo cho vị trí này.';
    case 'network-error':
      return 'Không kết nối được với AdMob. Kiểm tra mạng hoặc bộ chặn quảng cáo.';
    case 'timeout':
      return 'AdMob phản hồi quá lâu.';
    case 'invalid-request':
    case 'invalid-argument':
    case 'app-id-missing':
      return 'AdMob từ chối yêu cầu. Kiểm tra App ID và mã vị trí.';
    default:
      return 'Chưa tải được quảng cáo. Xem chi tiết trong Ad Inspector.';
  }
}

export async function resolveConsent<T extends { canRequestAds: boolean }>(
  request: () => Promise<T>,
  current: () => Promise<T>,
) {
  try {
    return await request();
  } catch (error) {
    const info = await current();
    if (!info.canRequestAds) throw error;
    return info;
  }
}
