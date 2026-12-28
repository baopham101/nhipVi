import Svg, { Path, SvgXml } from 'react-native-svg';
import type { Category, SymbolId } from '../services/ledger';
import { colors } from '../theme';
import graphics from '../assets/dashboard.json';
import { lookup } from '../services/categories';
import { useSession } from '../store';
const paths = {
  bills: 'M5 3H19V21L15 19L12 21L9 19L5 21Z M9 8H15M9 12H14',
  entertainment: 'M3 5H21V19H3Z M10 9L15 12L10 15Z M6 5V19M18 5V19',
  travel: 'M3 7H21V20H3Z M9 7V4H15V7 M7 7V20M17 7V20',
  health: 'M12 21L4 13C-2 6 7 0 12 7C17 0 26 6 20 13Z M9 12H15M12 9V15',
  education: 'M2 9L12 4L22 9L12 14Z M6 12V17Q12 22 18 17V12M22 9V16',
  family: 'M12 10A4 4 0 1 0 12 2A4 4 0 1 0 12 10 M4 21Q4 13 12 13Q20 13 20 21Z',
  pets: 'M6 17Q12 4 18 17C20 24 4 24 6 17 M4 10V11M9 5V6M15 5V6M20 10V11',
  investment: 'M3 20V4M3 20H21M6 15L11 10L14 13L21 6M16 6H21V11',
  bonus:
    'M4 11V21H20V11 M2 7H22V11H2Z M12 7V21M12 7C2 7 6 -3 12 7C18 -3 22 7 12 7',
  business: 'M3 7H21V20H3Z M9 7V4H15V7 M3 12H21M12 11V14',
  interest:
    'M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2 M9 15L15 9 M9 9H9.5M15 15H15.5',
  dividend: 'M3 20H21M6 16V10M12 16V4M18 16V8',
};

interface Props {
  category: Category;
}
export function CategoryIcon({ category }: Props) {
  const item = useSession((s) => lookup(s.catalog, category));
  return <CategorySymbol icon={item.icon} color={item.color} />;
}
interface SymbolProps {
  icon: SymbolId;
  color: string;
}
export function CategorySymbol({ icon, color }: SymbolProps) {
  if (icon in paths)
    return (
      <Svg width={20} height={20} viewBox="0 0 24 24">
        <Path
          d={paths[icon as keyof typeof paths]}
          stroke={color}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    );
  const source = {
    coffee: 'cup',
    salary: 'trends',
    otherIncome: 'other',
    home: 'home',
    shopping: 'shopping',
    car: 'car',
    dining: 'dining',
    other: 'other',
  } as const;
  const xml = graphics[source[icon as keyof typeof source]];
  if (color === colors.categories[icon] && icon !== 'otherIncome')
    return <SvgXml xml={xml} />;
  const lighter = xml.match(/#[a-f0-9]{6}/i)?.[0];
  const tint = xml.replace(/#[a-f0-9]{6}/gi, (hex) =>
    hex === lighter && icon !== 'coffee' ? color + '88' : color,
  );
  return <SvgXml xml={tint} />;
}
