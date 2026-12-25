import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperationPulseBadge } from '@/components/operation-pulse';
import { useAppState } from '@/context/app-state';
import type { OperatorProfile } from '@/types/custos';

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];

function formatElapsed(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export default function TotemScreen() {
  const {
    companyName,
    companyLogoUrl,
    isTotemAccount,
    operators,
    projects,
    stages,
    currentUser,
    activeSessionsByOperator,
    verifyAndSelectOperator,
    logout,
  } = useAppState();

  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<'operadores' | 'ao_vivo'>(
    params.tab === 'ao_vivo' ? 'ao_vivo' : 'operadores',
  );
  const [selectedOp, setSelectedOp] = useState<OperatorProfile | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const activeList = Object.entries(activeSessionsByOperator);

  useEffect(() => {
    if (activeList.length === 0) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [activeList.length]);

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
    if (router.canGoBack()) {
      router.back();
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50">
      <ScrollView contentContainerClassName="px-5 py-6 gap-5 max-w-xl w-full self-center flex-grow">
        {/* Cabeçalho industrial */}
        <View className="flex-row items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <View className="flex-row items-center gap-3 flex-1">
            {companyLogoUrl ? (
              <Image
                source={{ uri: companyLogoUrl }}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  backgroundColor: '#ffffff',
                  borderWidth: 1,
                  borderColor: '#e2e8f0',
                }}
                contentFit="contain"
              />
            ) : (
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-brand-600">
                <Text className="text-lg font-black text-white">C</Text>
              </View>
            )}
            <View className="flex-1">
              <Text className="text-[11px] font-bold uppercase tracking-widest text-brand-600">
                Cost Control • Totem
              </Text>
              <Text numberOfLines={1} className="text-xl font-black text-slate-900">
                {companyName ?? 'Terminal da Fábrica'}
              </Text>
            </View>
          </View>

          {isTotemAccount ? (
            <Pressable
              onPress={() => void logout()}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 active:opacity-75">
              <Text className="text-xs font-bold text-slate-700">Sair</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => {
                if (router.canGoBack()) router.back();
              }}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 active:opacity-75">
              <Text className="text-xs font-bold text-slate-700">Fechar</Text>
            </Pressable>
          )}
        </View>

        {!selectedOp ? (
          <>
            {/* Alternância: Lista de Operadores vs Painel Geral Ao Vivo (somente leitura) */}
            <View className="flex-row rounded-xl border border-slate-200 bg-slate-200/70 p-1">
              <Pressable
                onPress={() => setTab('operadores')}
                className={`flex-1 items-center rounded-lg py-2.5 ${
                  tab === 'operadores' ? 'bg-brand-600' : 'bg-transparent'
                }`}>
                <Text
                  className={`text-xs font-extrabold uppercase tracking-wider ${
                    tab === 'operadores' ? 'text-white' : 'text-slate-700'
                  }`}>
                  Operadores (PIN)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTab('ao_vivo')}
                className={`flex-1 items-center rounded-lg py-2.5 ${
                  tab === 'ao_vivo' ? 'bg-brand-600' : 'bg-transparent'
                }`}>
                <Text
                  className={`text-xs font-extrabold uppercase tracking-wider ${
                    tab === 'ao_vivo' ? 'text-white' : 'text-slate-700'
                  }`}>
                  Ao Vivo ({activeList.length})
                </Text>
              </Pressable>
            </View>

            {tab === 'ao_vivo' ? (
              <View className="gap-3">
                <View className="rounded-xl border border-slate-200 bg-white px-4 py-3">
                  <Text className="text-xs font-bold text-slate-700">
                    Painel geral — somente visualização
                  </Text>
                  <Text className="mt-0.5 text-[11px] text-slate-500">
                    Para pausar ou encerrar, o próprio operador deve tocar no nome e informar o PIN.
                  </Text>
                </View>

                {activeList.length === 0 ? (
                  <View className="items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12">
                    <Text className="text-sm font-bold text-slate-600">
                      Nenhum apontamento em andamento agora.
                    </Text>
                  </View>
                ) : (
                  activeList.map(([opId, sess]) => {
                    const op = operators.find((o) => o.id === opId);
                    const prj = projects.find((p) => p.id === sess.projectId);
                    const stg = stages.find((s) => s.id === sess.stageId);
                    const elapsedSec = sess.paused
                      ? sess.accumulatedSeconds
                      : sess.accumulatedSeconds +
                        Math.max(0, Math.floor((nowMs - sess.startedAtMs) / 1000));

                    return (
                      <View
                        key={sess.entryId}
                        className="gap-2 rounded-2xl border border-slate-200 bg-white p-4">
                        <View className="flex-row items-center justify-between gap-3">
                          <OperationPulseBadge
                            stageName={stg?.nome ?? sess.stageId}
                            paused={sess.paused}
                          />
                          <View className="flex-1">
                            <Text className="text-base font-extrabold text-slate-900">
                              {op?.nome ?? 'Operador'}
                            </Text>
                            <Text className="text-xs font-medium text-slate-500">
                              {op?.setor ?? 'Produção'} • Mat. {op?.matricula ?? '—'}
                            </Text>
                          </View>
                          <View
                            className={`rounded-full px-2.5 py-1 ${
                              sess.paused ? 'bg-amber-100' : 'bg-teal-100'
                            }`}>
                            <Text
                              className={`text-[10px] font-extrabold uppercase ${
                                sess.paused ? 'text-amber-800' : 'text-teal-800'
                              }`}>
                              {sess.paused ? 'Pausado' : 'Em execução'}
                            </Text>
                          </View>
                        </View>

                        <View className="flex-row items-center justify-between border-t border-slate-100 pt-2.5">
                          <View className="flex-1 pr-3">
                            <Text className="font-mono text-xs font-extrabold text-brand-600">
                              {prj?.codigo ?? 'Projeto'}
                            </Text>
                            <Text numberOfLines={1} className="text-xs font-semibold text-slate-700">
                              {stg?.nome ?? sess.stageId}
                              {prj?.descricao ? ` • ${prj.descricao}` : ''}
                            </Text>
                          </View>
                          <Text className="font-mono text-xl font-black text-slate-900">
                            {formatElapsed(elapsedSec)}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            ) : (
              <View className="gap-3">
                <Text className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Selecione seu nome e informe o PIN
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
                      className={`min-h-[72px] flex-row items-center gap-4 rounded-2xl border px-4 active:opacity-80 ${
                        opSession
                          ? 'border-teal-600 bg-teal-50/60'
                          : isCurrent
                            ? 'border-brand-600 bg-brand-50'
                            : 'border-slate-200 bg-white'
                      }`}>
                      <View className="h-12 w-12 items-center justify-center rounded-xl bg-brand-600">
                        <Text className="text-base font-black text-white">{op.iniciais}</Text>
                      </View>
                      <View className="flex-1">
                        <Text className="text-base font-extrabold text-slate-900">{op.nome}</Text>
                        <Text className="text-xs font-medium text-slate-500">
                          Mat. {op.matricula} • Setor {op.setor}
                        </Text>
                        {opSession ? (
                          <Text className="mt-0.5 text-[11px] font-bold text-teal-700">
                            ● {opSession.paused ? 'Pausado' : 'Apontando agora'}
                          </Text>
                        ) : null}
                      </View>
                      <Text className="text-xs font-extrabold uppercase text-brand-600">
                        PIN →
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        ) : (
          <View className="gap-5 rounded-2xl border border-slate-200 bg-white p-5">
            <View className="items-center gap-1">
              <View className="h-14 w-14 items-center justify-center rounded-2xl bg-brand-600">
                <Text className="text-xl font-black text-white">{selectedOp.iniciais}</Text>
              </View>
              <Text className="mt-1 text-xl font-black text-slate-900">{selectedOp.nome}</Text>
              <Text className="text-xs text-slate-500">
                Acesso individual • somente seus apontamentos e histórico
              </Text>
            </View>

            <View className="min-h-[58px] items-center justify-center rounded-xl border border-slate-300 bg-slate-50">
              <Text className="font-mono text-3xl font-black tracking-[12px] text-slate-900">
                {pin.replace(/./g, '•') || '—'}
              </Text>
            </View>

            {error ? (
              <Text className="text-center text-sm font-bold text-rose-700">{error}</Text>
            ) : null}

            <View className="flex-row flex-wrap justify-between gap-2.5">
              {KEYPAD.map((key) => (
                <Pressable
                  key={key}
                  onPress={() => handleKey(key)}
                  className="min-h-[60px] w-[30%] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 active:bg-slate-200">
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
                className="min-h-[54px] flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white">
                <Text className="text-sm font-bold text-slate-700">Voltar</Text>
              </Pressable>
              <Pressable
                onPress={() => void handleConfirmPin()}
                disabled={busy || pin.length < 4}
                className={`min-h-[54px] flex-1 items-center justify-center rounded-xl ${
                  busy || pin.length < 4 ? 'bg-slate-300' : 'bg-brand-600 active:opacity-80'
                }`}>
                <Text className="text-sm font-extrabold text-white">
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
