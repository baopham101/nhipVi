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
