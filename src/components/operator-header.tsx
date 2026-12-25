import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { useAppState } from '@/context/app-state';

export function OperatorHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const {
    currentUser,
    companyLogoUrl,
    isTotemAccount,
    lockTotem,
    offlineMode,
    pendingSyncCount,
    toggleOfflineMode,
    syncNow,
  } = useAppState();

  return (
    <View className="gap-3 border-b border-slate-200 bg-white px-4 pb-3 pt-2">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2.5">
          {companyLogoUrl ? (
            <Image
              source={{ uri: companyLogoUrl }}
              style={{ width: 34, height: 34, borderRadius: 8 }}
              contentFit="contain"
            />
          ) : null}
          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {title}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          <Pressable
            onPress={() => {
              if (isTotemAccount) {
                lockTotem();
              } else {
                router.push('/totem');
              }
            }}
            className="rounded-xl bg-brand-600 px-3 py-2.5 active:opacity-80">
            <Text className="text-xs font-extrabold text-white">
              {isTotemAccount ? 'Trocar Operador' : 'Totem'}
            </Text>
          </Pressable>

          {!isTotemAccount ? (
            <Pressable
              onPress={() => router.push('/login')}
              className="flex-row items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-100 px-2.5 py-2 active:opacity-75">
              <View className="h-7 w-7 items-center justify-center rounded-full bg-brand-600">
                <Text className="text-xs font-bold text-white">{currentUser?.iniciais ?? 'OP'}</Text>
              </View>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="flex-row items-center justify-between gap-2">
        <Pressable
          onPress={toggleOfflineMode}
          className={`flex-row items-center gap-1.5 rounded-full px-3 py-1 ${
            offlineMode
              ? 'bg-amber-100 dark:bg-amber-900/40'
              : 'bg-emerald-100 dark:bg-emerald-900/40'
          }`}>
          <View
            className={`h-2 w-2 rounded-full ${offlineMode ? 'bg-amber-500' : 'bg-emerald-500'}`}
          />
          <Text
            className={`text-[11px] font-bold ${
              offlineMode
                ? 'text-amber-800 dark:text-amber-200'
                : 'text-emerald-800 dark:text-emerald-200'
            }`}>
            {offlineMode ? 'Modo Offline (fila local)' : 'Online'}
          </Text>
        </Pressable>

        {pendingSyncCount > 0 ? (
          <Pressable
            onPress={() => void syncNow()}
            disabled={offlineMode}
            className={`rounded-full px-3 py-1 ${
              offlineMode ? 'bg-slate-200 dark:bg-slate-800' : 'bg-brand-600 active:opacity-80'
            }`}>
            <Text
              className={`text-[11px] font-bold ${
                offlineMode ? 'text-slate-500 dark:text-slate-400' : 'text-white'
              }`}>
              {pendingSyncCount} pendente(s){offlineMode ? '' : ' • Sincronizar'}
            </Text>
          </Pressable>
        ) : (
          <Text className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Tudo sincronizado
          </Text>
        )}
      </View>
    </View>
  );
}
