import {
  categories,
  incomeCategories,
  type Category,
  type SymbolId,
} from './ledger.ts';
import { colors } from '../theme/index.ts';
export interface CategoryItem {
  id: Category;
  name: string;
  icon: SymbolId;
  color: string;
  income: boolean;
  parent?: Category;
  hidden: boolean;
}
export const symbols = Object.keys(categories) as SymbolId[];
export const swatches = Object.values(colors.categories);
const first: SymbolId[] = ['dining', 'shopping', 'car', 'coffee'];
export const defaults: CategoryItem[] = [
  ...first,
  ...symbols.filter((k) => !first.includes(k)),
].map((id) => ({
  id,
  icon: id,
  color: colors.categories[id],
  name: categories[id],
  income: incomeCategories.includes(id),
  hidden: false,
}));
export function lookup(items: readonly CategoryItem[], id: Category) {
  return (
    items.find((i) => i.id === id) ?? defaults.find((i) => i.id === 'other')!
  );
}
export function visibleItems(items: readonly CategoryItem[], income: boolean) {
  const active = items.filter((i) => i.income === income && !i.hidden);
  return active
    .filter((i) => !i.parent)
    .flatMap((i) => [i, ...active.filter((child) => child.parent === i.id)]);
}
export function normalize(name: string) {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}
export function problem(items: readonly CategoryItem[], item: CategoryItem) {
  const name = normalize(item.name);
  if (!name) return 'Nhập tên danh mục.';
  if (
    items.some(
      (i) =>
        i.id !== item.id &&
        i.income === item.income &&
        normalize(i.name).toLowerCase() === name.toLowerCase(),
    )
  )
    return 'Tên này đã có trong danh sách.';
  if (item.parent) {
    const parent = items.find((i) => i.id === item.parent);
    if (
      !parent ||
      parent.income !== item.income ||
      parent.parent ||
      parent.id === item.id ||
      items.some((i) => i.parent === item.id)
    )
      return 'Chọn danh mục cha cùng loại.';
  }
  const previous = items.find((i) => i.id === item.id);
  if (previous && previous.income !== item.income)
    return 'Không thể đổi loại thu chi.';
  const updated = upsert(items, item);
  if (!visibleItems(updated, item.income).length)
    return 'Cần giữ ít nhất một danh mục đang hiện.';
  return '';
}
export function upsert(items: readonly CategoryItem[], item: CategoryItem) {
  const result = items.slice();
  const index = result.findIndex((i) => i.id === item.id);
  result[index < 0 ? result.length : index] = {
    ...item,
    name: normalize(item.name),
  };
  return result;
}
export function moveItem(
  items: readonly CategoryItem[],
  id: Category,
  step: 1 | -1,
) {
  const current = items.find((i) => i.id === id);
  const result = items.slice();
  if (!current) return result;
  const siblings = result.filter(
    (i) =>
      i.income === current.income && i.parent === current.parent && !i.hidden,
  );
  const index = siblings.indexOf(current);
  const target = siblings[index + step];
  if (index < 0 || !target) return result;
  const a = result.indexOf(current),
    b = result.indexOf(target);
  result[a] = target;
  result[b] = current;
  return result;
}

export function shareLabel(fraction: number) {
  if (fraction > 0 && fraction < 0.01) return '<1%';
  if (fraction < 1 && fraction > 0.99) return '>99%';
  return Math.round(fraction * 100) + '%';
}
