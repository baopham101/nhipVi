import { lookup, visibleItems } from '../../services/categories';
import { useSession } from '../../store';
import { useState } from 'react';
import { View } from 'react-native';
import { Action, AppText, Icon, styles as s } from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { CategoryIcon } from '../../components/CategoryIcon';
import { type Category } from '../../services/ledger';
import { useColors } from '../../theme/Appearance';
interface Props {
  income: boolean;
  value: Category;
  choose: (category: Category) => void;
}
export function CategorySelector({ income, value, choose }: Props) {
  const c = useColors();
  const [opened, set] = useState(false);
  const catalog = useSession((s) => s.catalog);
  const all = visibleItems(catalog, income).map((i) => i.id);
  const quick = all.slice(0, income ? 3 : 4);
  if (!quick.includes(value)) quick[quick.length - 1] = value;
  function chip(category: Category) {
    const active = category === value;
    return (
      <Action
        key={category}
        accessibilityState={{ selected: active }}
        style={[
          s.row,
          {
            minHeight: 42,
            paddingHorizontal: 10,
            maxWidth: '100%',
            borderWidth: 1,
            borderRadius: 12,
            borderColor: active ? c.primary : c.line,
            backgroundColor: active ? c.sky : c.card,
          },
        ]}
        onPress={() => {
          choose(category);
          set(false);
        }}
      >
        <CategoryIcon category={category} />
        <AppText style={{ flexShrink: 1 }} variant="caption">
          {lookup(catalog, category).name}
        </AppText>
      </Action>
    );
  }
  return (
    <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
      {quick.map(chip)}
      <Action
        style={[s.row, { paddingHorizontal: 8, minHeight: 42 }]}
        onPress={() => set(true)}
      >
        <Icon name="grid" />
        <AppText variant="small" color={c.link}>
          Tất cả
        </AppText>
      </Action>
      {opened && (
        <Sheet
          title={income ? 'Danh mục thu nhập' : 'Danh mục chi tiêu'}
          close={() => set(false)}
        >
          <View style={[s.row, { flexWrap: 'wrap', gap: 8 }]}>
            {all
              .filter((id) => !lookup(catalog, id).parent)
              .map((id) => {
                const children = all.filter(
                  (k) => lookup(catalog, k).parent === id,
                );
                return children.length ? (
                  <View
                    key={id}
                    style={{ width: '100%', gap: 6, alignItems: 'flex-start' }}
                  >
                    {chip(id)}
                    <View
                      style={[s.row, { paddingLeft: 18, flexWrap: 'wrap' }]}
                    >
                      {children.map(chip)}
                    </View>
                  </View>
                ) : (
                  chip(id)
                );
              })}
          </View>
        </Sheet>
      )}
    </View>
  );
}
