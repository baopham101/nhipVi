import { visibleItems } from '../services/categories';
import { CategoryIcon } from '../components/CategoryIcon';
import { Action, AppText, styles as s } from './common';
import { useColors } from '../theme/Appearance';
import type { Entry } from '../services/ledger';
import { actions, useAppDispatch, useSession } from '../store';
interface ChoiceProps {
  entry: Entry;
  close: () => void;
}
export function CategoryChoices({ entry: changing, close }: ChoiceProps) {
  const c = useColors();
  const dispatch = useAppDispatch();
  const catalog = useSession((state) => state.catalog);
  return (
    <>
      <AppText variant="value">{changing.title}</AppText>
      {visibleItems(catalog, changing.type === 'income').map((i) => (
        <Action
          key={i.id}
          accessibilityState={{ selected: i.id === changing.category }}
          style={[
            s.row,
            { gap: 12, minHeight: 44, paddingLeft: i.parent ? 22 : 0 },
          ]}
          onPress={() => {
            if (
              !dispatch(actions.reclassify({ id: changing.id, category: i.id }))
            )
              return;
            close();
          }}
        >
          <CategoryIcon category={i.id} />
          <AppText style={s.flex}>{i.name}</AppText>
          {i.id === changing.category && <AppText color={c.link}>✓</AppText>}
        </Action>
      ))}
    </>
  );
}
