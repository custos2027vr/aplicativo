import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { useAppState } from '@/context/app-state';

export function OperatorHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const {
    currentUser,
    companyLogoUrl,
    companyName,
    isTotemAccount,
    lockTotem,
    offlineMode,
    pendingSyncCount,
    toggleOfflineMode,
    syncNow,
  } = useAppState();

  return (
    <View className="gap-3 border-b border-slate-200 bg-white px-4 pb-3 pt-2">
      {/* Linha superior: Logo + título + ações */}
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 flex-row items-center gap-2.5">
          <View className="items-start">
            {companyLogoUrl ? (
              <Image
                source={{ uri: companyLogoUrl }}
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 9,
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                  backgroundColor: '#f8fafc',
                }}
                contentFit="contain"
              />
            ) : (
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-brand-600">
                <Text className="text-sm font-black text-white">C</Text>
              </View>
            )}
          </View>
          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-base font-black tracking-tight text-slate-900">
              {title}
            </Text>
            <Text numberOfLines={1} className="text-xs font-bold text-brand-600">
              {currentUser?.nome ?? companyName ?? 'Cost Control'}
            </Text>
            {subtitle ? (
              <Text numberOfLines={1} className="text-[10px] font-medium text-slate-500">
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          <Pressable
            onPress={() => router.push('/totem?tab=ao_vivo')}
            className="rounded-xl border border-slate-300 bg-slate-100 px-2.5 py-2.5 active:opacity-75">
            <Text className="text-[11px] font-extrabold text-slate-800">
              Ao Vivo
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              if (isTotemAccount) {
                lockTotem();
              } else {
                router.push('/totem');
              }
            }}
            className="rounded-xl bg-brand-600 px-2.5 py-2.5 active:opacity-80">
            <Text className="text-[11px] font-extrabold text-white">
              {isTotemAccount ? 'Trocar' : 'Totem'}
            </Text>
          </Pressable>

          {!isTotemAccount ? (
            <Pressable
              onPress={() => router.push('/login')}
              className="flex-row items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-2 py-1.5 active:opacity-75">
              <View className="h-7 w-7 items-center justify-center rounded-lg bg-brand-600">
                <Text className="text-[11px] font-bold text-white">
                  {currentUser?.iniciais ?? 'OP'}
                </Text>
              </View>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Linha de status de conexão */}
      <View className="flex-row items-center justify-between gap-2">
        <Pressable
          onPress={toggleOfflineMode}
          className={`flex-row items-center gap-1.5 rounded-full px-3 py-1 ${
            offlineMode ? 'bg-amber-100' : 'bg-teal-100'
          }`}>
          <View
            className={`h-2 w-2 rounded-full ${offlineMode ? 'bg-amber-600' : 'bg-teal-600'}`}
          />
          <Text
            className={`text-[11px] font-bold ${
              offlineMode ? 'text-amber-800' : 'text-teal-800'
            }`}>
            {offlineMode ? 'Modo Offline (fila local)' : 'Online'}
          </Text>
        </Pressable>

        {pendingSyncCount > 0 ? (
          <Pressable
            onPress={() => void syncNow()}
            disabled={offlineMode}
            className={`rounded-full px-3 py-1 ${
              offlineMode ? 'bg-slate-200' : 'bg-brand-600 active:opacity-80'
            }`}>
            <Text
              className={`text-[11px] font-bold ${
                offlineMode ? 'text-slate-500' : 'text-white'
              }`}>
              {pendingSyncCount} pendente(s){offlineMode ? '' : ' • Sincronizar'}
            </Text>
          </Pressable>
        ) : (
          <Text className="text-[11px] font-medium text-slate-500">
            Tudo sincronizado
          </Text>
        )}
      </View>
    </View>
  );
}
