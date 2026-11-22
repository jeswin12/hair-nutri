import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePurchase } from '../context/PurchaseContext';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

function TabIcon({ name, color }: { name: IoniconName; color: string }) {
  return <Ionicons name={name} size={24} color={color} />;
}

function LockedTabIcon({ name, color }: { name: IoniconName; color: string }) {
  return (
    <View>
      <Ionicons name={name} size={24} color={color} />
      <View
        style={{
          position: 'absolute',
          top: -5,
          right: -8,
          backgroundColor: '#c87941',
          borderRadius: 7,
          width: 14,
          height: 14,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="lock-closed" size={7} color="#0a0a0a" />
      </View>
    </View>
  );
}

const TAB_BAR_CONTENT_HEIGHT = 56;

export default function TabLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isPremium } = usePurchase();
  const tabBarHeight = TAB_BAR_CONTENT_HEIGHT + insets.bottom;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#c87941',
        tabBarInactiveTintColor: '#5a5549',
        tabBarStyle: {
          backgroundColor: '#141414',
          borderTopColor: '#2a2a2a',
          borderTopWidth: 1,
          height: tabBarHeight,
          paddingBottom: insets.bottom,
          paddingTop: 0,
        },
        tabBarItemStyle: {
          height: TAB_BAR_CONTENT_HEIGHT,
          justifyContent: 'center',
          alignItems: 'center',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <TabIcon name="home-outline" color={color} />,
        }}
      />
      <Tabs.Screen
        name="encyclopedia"
        options={{
          title: 'Encyclopedia',
          tabBarIcon: ({ color }) => <TabIcon name="book-outline" color={color} />,
        }}
      />
      <Tabs.Screen
        name="daily-nudge"
        options={{ href: null }}
      />
      <Tabs.Screen
        name="weekly-summary"
        options={{
          title: 'Weekly Summary',
          tabBarIcon: ({ color }) =>
            isPremium ? (
              <TabIcon name="list-outline" color={color} />
            ) : (
              <LockedTabIcon name="list-outline" color={color} />
            ),
        }}
        listeners={{
          tabPress: (e) => {
            if (!isPremium) {
              e.preventDefault();
              router.push('/paywall');
            }
          },
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <TabIcon name="person-outline" color={color} />,
        }}
      />
    </Tabs>
  );
}
