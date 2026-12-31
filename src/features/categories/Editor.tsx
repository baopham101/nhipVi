import { FormInput } from '../../components/KeyboardForm';
import { useState } from 'react';
import { View } from 'react-native';
import {
  Action,
  AppText,
  AppButton,
  styles as s,
} from '../../components/common';
import { CategorySymbol } from '../../components/CategoryIcon';
import { categories } from '../../services/ledger';
import {
  lookup,
  normalize,
  problem,
  swatches,
  symbols,
  type CategoryItem,
} from '../../services/categories';
import { useSession, useAppDispatch, actions } from '../../store';
import { useColors } from '../../theme/Appearance';
import { typography } from '../../theme';
interface Props {
  initial: CategoryItem;
  addChild: () => void;
  close: () => void;
}
export function Editor({ initial, close, addChild }: Props) {
  const c = useColors();
  const catalog = useSession((s) => s.catalog);
  const [item, set] = useState(initial);
  const [picking, pick] = useState(false);
  const [confirm, ask] = useState(false);
  const dispatch = useAppDispatch();
  const saved = catalog.some((i) => i.id === item.id);
  const hasChildren = catalog.some((i) => i.parent === item.id);
  const parents = catalog.filter(
    (i) =>
      !i.parent && i.id !== item.id && i.income === item.income && !i.hidden,
  );
  const error = problem(catalog, item);
  const toggleError = problem(catalog, { ...initial, hidden: !initial.hidden });
  function submit(value: CategoryItem) {
    if (!dispatch(actions.saveCategory(value))) return;
    close();
  }
  if (confirm)
    return (
      <>
        <AppText variant="strong">Ẩn “{initial.name}”?</AppText>
        <AppText>
          {hasChildren ? 'Nhóm và các mục con sẽ được ẩn. ' : ''}Các giao dịch,
          ngân sách và lịch đã tạo vẫn được giữ lại.
        </AppText>
        <AppButton onPress={() => submit({ ...initial, hidden: true })}>
          Xác nhận ẩn
        </AppButton>
        <Action
          style={[s.center, { minHeight: 44 }]}
          onPress={() => ask(false)}
        >
          <AppText color={c.link}>Hủy</AppText>
        </Action>
      </>
    );
  if (picking)
    return (
      <>
        <Action onPress={() => pick(false)} style={{ paddingVertical: 10 }}>
          <AppText color={c.link}>‹ Quay lại</AppText>
        </Action>
        <AppText variant="strong">Chọn danh mục cha</AppText>
        <Action
          onPress={() => {
            set({ ...item, parent: undefined });
            pick(false);
          }}
          style={{ minHeight: 42 }}
        >
          <AppText>Không có danh mục cha</AppText>
        </Action>
        {parents.map((i) => (
          <Action
            key={i.id}
            onPress={() => {
              set({ ...item, parent: i.id });
              pick(false);
            }}
            style={[s.row, { gap: 12, minHeight: 42 }]}
          >
            <CategorySymbol icon={i.icon} color={i.color} />
            <AppText>{i.name}</AppText>
          </Action>
        ))}
      </>
    );
  return (
    <>
      <View style={[s.row, { gap: 12 }]}>
        <View
          style={[
            s.center,
            {
              width: 52,
              height: 52,
              borderRadius: 17,
              backgroundColor: item.color + '22',
            },
          ]}
        >
          <CategorySymbol icon={item.icon} color={item.color} />
        </View>
        <FormInput
          value={item.name}
          accessibilityLabel="Tên danh mục"
          placeholder="Tên danh mục"
          placeholderTextColor={c.sub}
          maxLength={36}
          onChangeText={(name) => set({ ...item, name })}
          style={[
            typography.body,
            s.flex,
            {
              color: c.ink,
              borderColor: c.line,
              borderWidth: 1,
              borderRadius: 12,
              padding: 12,
            },
          ]}
        />
      </View>
      {!!error && !!item.name && (
        <AppText variant="caption" color={c.negative}>
          {error}
        </AppText>
      )}
      {!hasChildren && (
        <Action
          accessibilityLabel="Danh mục cha"
          style={[s.row, { minHeight: 46 }]}
          onPress={() => pick(true)}
        >
          <AppText style={s.flex} color={c.sub}>
            Danh mục cha
          </AppText>
          <AppText
            numberOfLines={1}
            style={{ maxWidth: '55%' }}
            variant="value"
          >
            {item.parent ? lookup(catalog, item.parent).name : 'Không có'}
          </AppText>
          <AppText color={c.link}> ›</AppText>
        </Action>
      )}
      <AppText variant="value">Biểu tượng</AppText>
      <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
        {symbols.map((icon) => (
          <Action
            key={icon}
            accessibilityLabel={'Biểu tượng ' + categories[icon]}
            accessibilityState={{ selected: icon === item.icon }}
            onPress={() => set({ ...item, icon })}
            style={[
              s.center,
              {
                width: 43,
                height: 43,
                borderRadius: 12,
                backgroundColor: item.icon === icon ? c.sky : c.canvas,
                borderWidth: 1,
                borderColor: item.icon === icon ? c.primary : c.canvas,
              },
            ]}
          >
            <CategorySymbol icon={icon} color={item.color} />
          </Action>
        ))}
      </View>
      <AppText variant="value">Màu sắc</AppText>
      <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
        {swatches.map((color, i) => (
          <Action
            key={color}
            accessibilityLabel={'Màu ' + (i + 1)}
            accessibilityState={{ selected: color === item.color }}
            onPress={() => set({ ...item, color })}
            style={[
              s.center,
              {
                height: 38,
                width: 38,
                borderRadius: 20,
                borderColor: color === item.color ? c.action : c.card,
                borderWidth: 2,
              },
            ]}
          >
            <View
              style={{
                backgroundColor: color,
                width: 28,
                height: 28,
                borderRadius: 14,
              }}
            />
          </Action>
        ))}
      </View>
      <AppButton
        disabled={!!error || !normalize(item.name)}
        onPress={() => submit(item)}
      >
        Lưu danh mục
      </AppButton>
      {saved && !initial.hidden && !initial.parent && (
        <Action style={[s.center, { minHeight: 44 }]} onPress={addChild}>
          <AppText color={c.link}>Thêm danh mục con</AppText>
        </Action>
      )}
      {saved &&
        (toggleError ? (
          <AppText color={c.sub}>{toggleError}</AppText>
        ) : (
          <Action
            style={[s.center, { minHeight: 44 }]}
            onPress={() =>
              initial.hidden ? submit({ ...initial, hidden: false }) : ask(true)
            }
          >
            <AppText
              variant="value"
              color={initial.hidden ? c.link : c.negative}
            >
              {initial.hidden ? 'Hiện lại danh mục' : 'Ẩn danh mục'}
            </AppText>
          </Action>
        ))}
    </>
  );
}
