import { SettingsScreen } from '../features/settings/SettingsScreen';
import { startAlerts } from '../services/deviceAlerts';
import { actions, applyChange, store } from '../store';
import { useEffect, useState } from 'react';
import { GoalsScreen } from '../features/savings/GoalsScreen';
import { SearchScreen } from '../features/search/SearchScreen';
import { CycleSettingsScreen } from '../features/settings/CycleSettingsScreen';
import { WalletScreen } from '../features/wallets/WalletScreen';
import { CategoryScreen } from '../features/categories/CategoryScreen';
import { BudgetScreen } from '../features/budgets/BudgetScreen';
import {
  NavigationContainer,
  DefaultTheme,
  DarkTheme,
  useNavigationContainerRef,
} from '@react-navigation/native';
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { useTween, useReducedMotion } from '../theme/motion';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DashboardScreen } from '../features/dashboard/DashboardScreen';
import { CalendarScreen } from '../features/CalendarScreen';
import { RecurringScreen } from '../features/recurring/RecurringScreen';
import { AddScreen } from '../features/transactions/AddScreen';
import { UtilitiesScreen } from '../features/utilities/UtilitiesScreen';
import { ReportScreen } from '../features/reports/ReportScreen';
import { Action, AppText, Icon, styles as s } from '../components/common';
import { useColors } from '../theme/Appearance';
export type Tabs = {
  Settings: undefined;
  Goals: undefined;
  Search: undefined;
  CycleSettings: undefined;
  Wallets: undefined;
  Categories: undefined;
  Budgets: undefined;
  Dashboard: undefined;
  Calendar: undefined;
  Add:
    | {
        id?: string;
        schedule?: boolean;
        source?: string;
        transfer?: boolean;
        fromWallets?: boolean;
      }
    | undefined;
  Recurring: { id?: string } | undefined;
  Reports: undefined;
  Utilities: undefined;
};
const Tab = createBottomTabNavigator<Tabs>();
const items = [
  ['Dashboard', 'Tổng quan', 'overview'],
  ['Calendar', 'Lịch', 'calendar'],
  ['Add', 'Thêm', 'plus'],
  ['Reports', 'Báo cáo', 'report'],
  ['Utilities', 'Tiện ích', 'grid'],
] as const;
function BottomTabBar({ state, navigation }: BottomTabBarProps) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const index = items.findIndex(
    ([name]) => name === state.routes[state.index].name,
  );
  const position = useTween(index < 0 ? 2 : index, 230);
  const slot = width / items.length;
  if (
    [
      'Add',
      'Recurring',
      'Categories',
      'Budgets',
      'Wallets',
      'Settings',
      'Goals',
      'Search',
      'CycleSettings',
    ].includes(state.routes[state.index].name)
  )
    return null;
  return (
    <SafeAreaView
      edges={['bottom']}
      style={{
        backgroundColor: c.card,
        boxShadow: '0 -3px 18px rgba(20,45,69,0.09)',
      }}
    >
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[
          s.row,
          {
            minHeight: 64,
            maxWidth: 620,
            width: '100%',
            alignSelf: 'center',
            gap: 0,
          },
        ]}
      >
        {width > 0 && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: slot / 2 - 25,
              top: 6,
              width: 50,
              height: 31,
              borderRadius: 18,
              backgroundColor: c.tint,
              transform: [{ translateX: Animated.multiply(position, slot) }],
            }}
          />
        )}
        {items.map(([name, label, icon], i) => {
          const active = state.index === i,
            add = name === 'Add';
          return (
            <Action
              key={name}
              style={[s.flex, s.center, { minHeight: 64, gap: 6 }]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                const event = navigation.emit({
                  type: 'tabPress',
                  target: state.routes[i].key,
                  canPreventDefault: true,
                });
                if (!event.defaultPrevented && !active)
                  navigation.navigate(
                    name,
                    add ? { id: undefined } : undefined,
                  );
              }}
            >
              <View
                style={[
                  s.center,
                  add && {
                    width: 52,
                    height: 48,
                    backgroundColor: c.selected,
                    borderRadius: 18,
                    boxShadow: '0 4px 10px rgba(0,91,170,0.26)',
                    marginTop: -16,
                  },
                ]}
              >
                {add && (
                  <LinearGradient
                    colors={[c.selected, c.action]}
                    style={{
                      position: 'absolute',
                      width: '100%',
                      height: '100%',
                      borderRadius: 18,
                    }}
                  />
                )}
                <Icon
                  name={icon}
                  tint={add ? c.onAction : active ? c.primary : c.sub}
                />
              </View>
              <AppText
                variant="nav"
                color={active || add ? c.primary : c.sub}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {label}
              </AppText>
            </Action>
          );
        })}
      </View>
    </SafeAreaView>
  );
}
export function Navigation() {
  const c = useColors();
  const reduced = useReducedMotion();
  const base = c.dark ? DarkTheme : DefaultTheme;
  const ref = useNavigationContainerRef<Tabs>();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!ready) return;
    return startAlerts((screen) => {
      if (screen === 'Budgets') {
        applyChange(actions.changePeriod(-store.getState().session.offset));
        ref.navigate('Budgets');
      } else ref.navigate('Recurring', { id: undefined });
    });
  }, [ready, ref]);
  return (
    <NavigationContainer
      documentTitle={{ formatter: () => 'Nhịp Ví' }}
      ref={ref}
      onReady={() => setReady(true)}
      theme={{
        ...base,
        colors: {
          ...base.colors,
          background: c.canvas,
          card: c.card,
          text: c.ink,
          border: c.line,
          primary: c.primary,
        },
      }}
    >
      <Tab.Navigator
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          animation: reduced ? 'none' : 'fade',
        }}
        tabBar={(props) => <BottomTabBar {...props} />}
      >
        <Tab.Screen name="Dashboard" component={DashboardScreen} />
        <Tab.Screen name="Calendar" component={CalendarScreen} />
        <Tab.Screen name="Add" component={AddScreen} />
        <Tab.Screen name="Reports" component={ReportScreen} />
        <Tab.Screen name="Utilities" component={UtilitiesScreen} />
        <Tab.Screen name="Recurring" component={RecurringScreen} />
        <Tab.Screen name="Budgets" component={BudgetScreen} />
        <Tab.Screen name="Categories" component={CategoryScreen} />
        <Tab.Screen name="Wallets" component={WalletScreen} />
        <Tab.Screen name="CycleSettings" component={CycleSettingsScreen} />
        <Tab.Screen name="Search" component={SearchScreen} />
        <Tab.Screen name="Goals" component={GoalsScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
