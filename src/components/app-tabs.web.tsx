import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, Text, View } from 'react-native';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Apontar</TabButton>
          </TabTrigger>
          <TabTrigger name="meu-dia" href="/meu-dia" asChild>
            <TabButton>Meu Dia</TabButton>
          </TabTrigger>
          <TabTrigger name="materiais" href="/materiais" asChild>
            <TabButton>Materiais</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

export function TabButton({ children, isFocused, ...props }: TabButtonProps) {
  return (
    <Pressable
      {...props}
      className={`rounded-xl px-4 py-2 active:opacity-75 ${
        isFocused ? 'bg-brand-600' : 'bg-transparent'
      }`}>
      <Text
        className={`text-sm font-bold ${
          isFocused ? 'text-white' : 'text-slate-600 dark:text-slate-300'
        }`}>
        {children}
      </Text>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  return (
    <View
      {...props}
      className="w-full flex-row items-center justify-center border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
      <View className="w-full max-w-md flex-row items-center justify-around gap-2">
        {props.children}
      </View>
    </View>
  );
}
