import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppState } from '@/context/app-state';
import type { OperatorProfile } from '@/types/custos';

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];

export default function TotemScreen() {
  const {
    companyName,
    companyLogoUrl,
    isTotemAccount,
    operators,
    currentUser,
    activeSessionsByOperator,
    verifyAndSelectOperator,
    logout,
  } = useAppState();

  const [selectedOp, setSelectedOp] = useState<OperatorProfile | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const activeCount = Object.keys(activeSessionsByOperator).length;

  const handleKey = (key: string) => {
    setError(null);
    if (key === 'C') {
      setPin('');
      return;
    }
    if (key === '⌫') {
      setPin((prev) => prev.slice(0, -1));
      return;
    }
    setPin((prev) => (prev.length < 6 ? prev + key : prev));
  };

  const handleConfirmPin = async () => {
    if (!selectedOp) return;
    setBusy(true);
    setError(null);
    const res = await verifyAndSelectOperator(selectedOp.id, pin);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'PIN inválido.');
      setPin('');
      return;
    }
    setSelectedOp(null);
    setPin('');
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView contentContainerClassName="px-5 py-6 gap-5 max-w-lg w-full self-center flex-grow">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-3 flex-1">
            {companyLogoUrl ? (
              <Image
                source={{ uri: companyLogoUrl }}
                style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: '#f8fafc' }}
                contentFit="contain"
              />
            ) : null}
            <View className="flex-1">
              <Text className="text-xs font-bold uppercase tracking-widest text-brand-600">
                Modo Totem • Fábrica
              </Text>
              <Text numberOfLines={1} className="text-xl font-black text-slate-900">
                {companyName ?? 'Selecionar Operador'}
              </Text>
            </View>
          </View>

          {isTotemAccount ? (
            <Pressable
              onPress={() => {
                void logout().then(() => router.replace('/login'));
              }}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2">
              <Text className="text-xs font-bold text-rose-700">Sair</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.back()}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2">
              <Text className="text-xs font-bold text-slate-700">Fechar</Text>
            </Pressable>
          )}
        </View>

        {activeCount > 0 ? (
          <View className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5">
            <Text className="text-xs font-extrabold text-emerald-800">
              ● {activeCount} apontamento(s) em andamento neste totem
            </Text>
          </View>
        ) : null}

        {!selectedOp ? (
          <View className="gap-3">
            <Text className="text-sm font-medium text-slate-600">
              Toque no seu nome e digite o seu PIN para iniciar ou encerrar seu apontamento:
            </Text>

            {operators.map((op) => {
              const isCurrent = op.id === currentUser?.id;
              const opSession = activeSessionsByOperator[op.id];
              return (
                <Pressable
                  key={op.id}
                  onPress={() => {
                    setSelectedOp(op);
                    setPin('');
                    setError(null);
                  }}
                  className={`min-h-[72px] flex-row items-center gap-4 rounded-2xl border-2 px-4 active:opacity-80 ${
                    opSession
                      ? 'border-emerald-500 bg-emerald-50'
                      : isCurrent
                        ? 'border-brand-500 bg-brand-50'
                        : 'border-slate-200 bg-slate-50'
                  }`}>
                  <View className="h-12 w-12 items-center justify-center rounded-full bg-brand-600">
                    <Text className="text-base font-black text-white">{op.iniciais}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-lg font-extrabold text-slate-900">{op.nome}</Text>
                    <Text className="text-xs font-semibold text-slate-500">
                      Mat. {op.matricula} • Setor {op.setor}
                    </Text>
                    {opSession ? (
                      <Text className="mt-0.5 text-[11px] font-extrabold text-emerald-700">
                        ● {opSession.paused ? 'Pausado' : 'Apontando agora'}
                      </Text>
                    ) : null}
                  </View>
                  <Text className="text-xs font-bold uppercase text-brand-700">
                    Entrar →
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View className="gap-5 rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <View className="items-center gap-1">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-brand-600">
                <Text className="text-xl font-black text-white">{selectedOp.iniciais}</Text>
              </View>
              <Text className="mt-1 text-xl font-black text-slate-900">{selectedOp.nome}</Text>
              <Text className="text-xs text-slate-500">
                Digite seu PIN para liberar o apontamento
              </Text>
            </View>

            <View className="min-h-[58px] items-center justify-center rounded-2xl border border-slate-300 bg-white">
              <Text className="font-mono text-3xl font-black tracking-[12px] text-slate-900">
                {pin.replace(/./g, '•') || '—'}
              </Text>
            </View>

            {error ? (
              <Text className="text-center text-sm font-bold text-rose-600">{error}</Text>
            ) : null}

            <View className="flex-row flex-wrap justify-between gap-2.5">
              {KEYPAD.map((key) => (
                <Pressable
                  key={key}
                  onPress={() => handleKey(key)}
                  className="min-h-[60px] w-[30%] items-center justify-center rounded-2xl border border-slate-200 bg-white active:bg-slate-100">
                  <Text className="text-2xl font-black text-slate-900">{key}</Text>
                </Pressable>
              ))}
            </View>

            <View className="flex-row gap-3 pt-1">
              <Pressable
                onPress={() => {
                  setSelectedOp(null);
                  setPin('');
                  setError(null);
                }}
                className="min-h-[56px] flex-1 items-center justify-center rounded-2xl border border-slate-300 bg-white">
                <Text className="text-base font-bold text-slate-700">Trocar Nome</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleConfirmPin()}
                disabled={busy || pin.length < 4}
                className={`min-h-[56px] flex-1 items-center justify-center rounded-2xl ${
                  busy || pin.length < 4 ? 'bg-slate-300' : 'bg-emerald-600 active:opacity-80'
                }`}>
                <Text className="text-base font-extrabold text-white">
                  {busy ? 'Validando...' : 'Confirmar'}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
