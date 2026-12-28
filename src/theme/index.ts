export const colors = {
  dark: false,
  sunshine: '#FFDC8D',
  onAction: '#FFFFFF',
  destructive: '#BD3757',
  media: '#142D45',
  selected: '#006CC4',
  actionText: '#005BAA',
  primary: '#006CC4',
  action: '#005BAA',
  tint: '#E6F3FF',
  sky: '#EAF4FF',
  canvas: '#F2F6FA',
  card: '#FFFFFF',
  ink: '#142D45',
  sub: '#52667A',
  link: '#00589D',
  positive: '#087963',
  negative: '#BD3757',
  amber: '#A95012',
  lagoon: '#007E82',
  foam: '#DDF8F5',
  mint: '#E9FBFA',
  teal: '#15C4BF',
  seaFoam: '#78EFE0',
  line: '#E2EAF1',
  glass: 'rgba(255,255,255,.35)',
  shade: 'rgba(8,31,55,.42)',
  dawn: ['#033C87', '#0366BF', '#0399C4'] as const,
  ocean: ['#003D86', '#006CC4', '#005899'] as const,
  categories: {
    home: '#A88AE8',
    dining: '#FFA580',
    shopping: '#FFB65C',
    car: '#74BDF3',
    other: '#5199F0',
    salary: '#15C4BF',
    coffee: '#C08F6B',
    bills: '#36C4B3',
    entertainment: '#FA7B98',
    travel: '#568FF6',
    health: '#F76F72',
    education: '#6379C4',
    family: '#D991CC',
    pets: '#CDA43C',
    investment: '#35AD84',
    bonus: '#E3B339',
    business: '#467AD6',
    interest: '#19AA93',
    dividend: '#BB88DD',
    otherIncome: '#6C92AC',
  },
};
export type Palette = Omit<typeof colors, 'dawn' | 'ocean'> & {
  dawn: readonly [string, string, string];
  ocean: readonly [string, string, string];
};
export const darkColors: Palette = {
  ...colors,
  dark: true,
  primary: '#74C5FF',
  action: '#1166AF',
  selected: '#1068B4',
  actionText: '#95D4FF',
  tint: '#193D5D',
  sky: '#18354F',
  canvas: '#091725',
  card: '#11273A',
  ink: '#EFF7FF',
  sub: '#B3C7DC',
  link: '#86CEFF',
  positive: '#61DEBC',
  negative: '#FF93A8',
  amber: '#FFBA79',
  lagoon: '#55DDD5',
  foam: '#113F45',
  mint: '#10373E',
  teal: '#36D2C4',
  line: '#324D63',
  shade: 'rgba(0,8,18,.72)',
  media: '#050F19',
  dawn: ['#123667', '#104E83', '#08657C'],
  ocean: ['#0F3263', '#114F89', '#094565'],
};
export type ThemeMode = 'system' | 'light' | 'dark';
export function parseMode(value: unknown): ThemeMode {
  return value === 'light' || value === 'dark' ? value : 'system';
}
export function paletteFor(
  mode: ThemeMode,
  system: string | null | undefined,
): Palette {
  return (mode === 'system' ? system : mode) === 'dark' ? darkColors : colors;
}
export const space = { xs: 4, sm: 8, gap: 12, page: 16, lg: 24 };
export const radius = { input: 10, button: 12, card: 20, round: 99 };
const fonts = {
  regular: 'BeVietnamPro_400Regular',
  medium: 'BeVietnamPro_500Medium',
  semi: 'BeVietnamPro_600SemiBold',
  bold: 'BeVietnamPro_700Bold',
};
function type(
  fontSize: number,
  lineHeight: number,
  weight: keyof typeof fonts,
) {
  return {
    fontFamily: fonts[weight],
    fontSize,
    lineHeight,
    includeFontPadding: false,
  };
}
export const typography = {
  hero: type(29, 35, 'bold'),
  title: type(20, 28, 'bold'),
  section: type(18, 26, 'bold'),
  body: type(16, 24, 'regular'),
  strong: type(16, 24, 'bold'),
  label: type(14, 20, 'medium'),
  value: type(14, 20, 'semi'),
  detail: type(13, 18, 'regular'),
  link: type(13, 18, 'semi'),
  caption: type(12, 16, 'medium'),
  small: type(12, 16, 'semi'),
  nav: type(11, 16, 'medium'),
};
