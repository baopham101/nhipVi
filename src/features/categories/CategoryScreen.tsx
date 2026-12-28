import { useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { Tabs } from '../../navigation';
import {
  Action,
  AppText,
  AppCard,
  AppButton,
  Icon,
  Page,
  styles as s,
} from '../../components/common';
import { Sheet } from '../../components/Sheet';
import { CategoryIcon } from '../../components/CategoryIcon';
import {
  lookup,
  visibleItems,
  type CategoryItem,
} from '../../services/categories';
import { useColors } from '../../theme/Appearance';
import { actions, useAppDispatch, useSession } from '../../store';
import { Editor } from './Editor';

export function CategoryScreen({
  navigation,
}: BottomTabScreenProps<Tabs, 'Categories'>) {
  const c = useColors();
  const catalog = useSession((s) => s.catalog);
  const [income, mode] = useState(false);
  const [hidden, showHidden] = useState(false);
  const [sorting, sort] = useState(false);
  const [draft, edit] = useState<CategoryItem | null>(null);
  const visible = visibleItems(catalog, income);
  const archived = catalog.filter((i) => i.income === income && i.hidden);
  const parents = visible.filter((i) => !i.parent);
  function add(parent?: CategoryItem) {
    edit({
      id: ('custom-' + catalog.length) as CategoryItem['id'],
      name: '',
      income,
      hidden: false,
      icon: parent?.icon ?? (income ? 'salary' : 'shopping'),
      color: parent?.color ?? c.categories.other,
      parent: parent?.id,
    });
  }
  const close = () => edit(null);
  const row = (item: CategoryItem, siblings: CategoryItem[]) => (
    <CategoryRow
      key={item.id}
      item={item}
      siblings={siblings}
      sorting={sorting}
      edit={() => edit(item)}
    />
  );
  return (
    <SafeAreaView style={s.flex} edges={['bottom']}>
      <Page>
        <View style={s.row}>
          <Action
            accessibilityLabel="Quay lại"
            style={[s.center, { width: 34, height: 44 }]}
            onPress={() => navigation.goBack()}
          >
            <AppText variant="hero" color={c.link}>
              ‹
            </AppText>
          </Action>
          <AppText variant="section" style={s.flex}>
            Quản lý danh mục
          </AppText>
          {!hidden && (
            <Action
              style={[s.center, { minHeight: 44 }]}
              onPress={() => sort(!sorting)}
            >
              <AppText variant="value" color={c.link}>
                {sorting ? 'Xong' : 'Sắp xếp'}
              </AppText>
            </Action>
          )}
        </View>
        <View
          style={[
            s.row,
            { padding: 4, borderRadius: 16, backgroundColor: c.card },
          ]}
        >
          {['Chi tiêu', 'Thu nhập'].map((label, i) => (
            <Action
              key={label}
              accessibilityState={{ selected: income === !!i }}
              onPress={() => {
                mode(!!i);
                showHidden(false);
                sort(false);
              }}
              style={[
                s.flex,
                s.center,
                {
                  minHeight: 44,
                  borderRadius: 12,
                  backgroundColor: income === !!i ? c.action : c.card,
                },
              ]}
            >
              <AppText
                variant="value"
                color={income === !!i ? c.onAction : c.sub}
              >
                {label}
              </AppText>
            </Action>
          ))}
        </View>
        {sorting ? (
          <AppText color={c.link} variant="detail">
            Dùng mũi tên để đổi thứ tự trong cùng một nhóm.
          </AppText>
        ) : (
          <View style={[s.row, { gap: 14, paddingHorizontal: 4 }]}>
            {[
              'Đang hiện · ' + visible.length,
              'Đã ẩn · ' + archived.length,
            ].map((text, i) => (
              <Action
                key={i}
                accessibilityState={{ selected: hidden === !!i }}
                style={[
                  s.center,
                  {
                    minHeight: 40,
                    borderBottomWidth: 2,
                    borderColor: hidden === !!i ? c.primary : c.canvas,
                  },
                ]}
                onPress={() => showHidden(!!i)}
              >
                <AppText
                  variant="value"
                  color={hidden === !!i ? c.link : c.sub}
                >
                  {text}
                </AppText>
              </Action>
            ))}
          </View>
        )}
        {hidden ? (
          <AppCard>
            {!archived.length && (
              <AppText color={c.sub}>Chưa có danh mục ẩn.</AppText>
            )}
            {archived.map((item) => row(item, archived))}
          </AppCard>
        ) : (
          <AppCard>
            {parents.map((parent) => {
              const children = visible.filter((i) => i.parent === parent.id);
              return (
                <View key={parent.id}>
                  {row(parent, parents)}
                  {children.length > 0 && (
                    <View
                      style={{
                        marginLeft: 18,
                        paddingLeft: 12,
                        borderLeftWidth: 2,
                        borderColor: parent.color + '66',
                      }}
                    >
                      {children.map((i) => row(i, children))}
                      {!sorting && (
                        <Action
                          onPress={() => add(parent)}
                          style={[
                            s.center,
                            {
                              minHeight: 40,
                              backgroundColor: c.sky,
                              borderRadius: 12,
                            },
                          ]}
                        >
                          <AppText color={c.link} variant="link">
                            ＋ Thêm danh mục con
                          </AppText>
                        </Action>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </AppCard>
        )}
      </Page>
      <View style={[s.page, { backgroundColor: c.card, paddingBottom: 12 }]}>
        <AppButton
          onPress={() => {
            if (sorting) sort(false);
            else if (hidden) showHidden(false);
            else add();
          }}
        >
          {sorting
            ? 'Hoàn tất sắp xếp'
            : hidden
              ? 'Về danh mục đang hiện'
              : '＋ Thêm danh mục'}
        </AppButton>
      </View>
      {draft && (
        <Sheet
          title={
            catalog.some((i) => i.id === draft.id)
              ? 'Chỉnh sửa danh mục'
              : draft.parent
                ? 'Thêm danh mục con'
                : 'Thêm danh mục'
          }
          close={close}
        >
          <Editor
            key={draft.id}
            addChild={() => add(draft)}
            initial={draft}
            close={close}
          />
        </Sheet>
      )}
    </SafeAreaView>
  );
}
interface RowProps {
  item: CategoryItem;
  siblings: CategoryItem[];
  sorting: boolean;
  edit: () => void;
}
function CategoryRow({ item, siblings, sorting, edit }: RowProps) {
  const c = useColors();
  const dispatch = useAppDispatch();
  const catalog = useSession((s) => s.catalog);
  const index = siblings.indexOf(item);
  const body = (
    <>
      <View
        style={[
          s.center,
          {
            width: 42,
            height: 42,
            borderRadius: 14,
            backgroundColor: item.color + '22',
          },
        ]}
      >
        <CategoryIcon category={item.id} />
      </View>
      <View style={s.flex}>
        <AppText variant="value">{item.name}</AppText>
        {item.hidden && item.parent && (
          <AppText variant="caption" color={c.sub}>
            {lookup(catalog, item.parent).name}
          </AppText>
        )}
      </View>
    </>
  );
  const style = [
    s.row,
    { gap: 12, minHeight: 60, borderBottomWidth: 1, borderColor: c.line },
  ];
  return sorting ? (
    <View style={style}>
      {body}
      {([-1, 1] as const).map((step) => (
        <Action
          key={step}
          accessibilityLabel={
            (step === 1 ? 'Hạ xuống ' : 'Đưa lên ') + item.name
          }
          disabled={index + step < 0 || index + step >= siblings.length}
          onPress={() => dispatch(actions.moveCategory({ id: item.id, step }))}
          style={[
            s.center,
            { width: 42, height: 42, backgroundColor: c.sky, borderRadius: 12 },
          ]}
        >
          <AppText variant="strong" color={c.link}>
            {step === 1 ? '↓' : '↑'}
          </AppText>
        </Action>
      ))}
    </View>
  ) : (
    <Action style={style} onPress={edit}>
      {body}
      <Icon name="right" />
    </Action>
  );
}
