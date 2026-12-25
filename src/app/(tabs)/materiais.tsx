import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperatorHeader } from '@/components/operator-header';
import { useAppState } from '@/context/app-state';

export default function MateriaisScreen() {
  const { projects, materials, requisitions, addMaterialRequisition } = useAppState();
  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ?? '');
  const [selectedMaterialId, setSelectedMaterialId] = useState(materials[0]?.id ?? '');
  const [quantidadeStr, setQuantidadeStr] = useState('10');
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedMaterial = materials.find((m) => m.id === selectedMaterialId);

  const handleConfirm = () => {
    const qty = Number(quantidadeStr.replace(',', '.'));
    if (!Number.isFinite(qty) || qty <= 0) return;

    addMaterialRequisition(selectedProjectId, selectedMaterialId, qty);
    setFeedback(`Baixa registrada: ${qty} ${selectedMaterial?.unidade ?? ''}`);
    setTimeout(() => setFeedback(null), 2500);
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <OperatorHeader title="Baixa de Material" subtitle="Requisição direta para o projeto" />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-4 gap-4 pb-28 max-w-xl w-full self-center">
        {feedback ? (
          <View className="rounded-2xl bg-emerald-600 px-4 py-3">
            <Text className="text-center text-sm font-extrabold text-white">{feedback}</Text>
          </View>
        ) : null}

        <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            1. Projeto destino
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {projects.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => setSelectedProjectId(p.id)}
                className={`min-h-[48px] justify-center rounded-xl border-2 px-4 ${
                  selectedProjectId === p.id
                    ? 'border-brand-600 bg-brand-600'
                    : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                }`}>
                <Text
                  className={`font-mono text-xs font-extrabold ${
                    selectedProjectId === p.id ? 'text-white' : 'text-slate-800 dark:text-slate-100'
                  }`}>
                  {p.codigo}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            2. Material (busca ou QR code)
          </Text>
          <View className="gap-2">
            {materials.map((mat) => {
              const selected = mat.id === selectedMaterialId;
              return (
                <Pressable
                  key={mat.id}
                  onPress={() => setSelectedMaterialId(mat.id)}
                  className={`min-h-[56px] flex-row items-center justify-between rounded-xl border-2 px-4 py-2.5 ${
                    selected
                      ? 'border-brand-600 bg-brand-50 dark:bg-brand-700/20'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
                  }`}>
                  <View className="flex-1 pr-3">
                    <Text className="text-sm font-bold text-slate-900 dark:text-white">
                      {mat.descricao}
                    </Text>
                    <Text className="font-mono text-[11px] font-semibold text-slate-500">
                      {mat.codigo}
                    </Text>
                  </View>
                  <Text className="font-mono text-xs font-extrabold text-slate-700 dark:text-slate-200">
                    {mat.estoqueAtual} {mat.unidade}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            3. Quantidade ({selectedMaterial?.unidade ?? 'un'})
          </Text>
          <View className="flex-row items-center gap-3">
            <TextInput
              value={quantidadeStr}
              onChangeText={setQuantidadeStr}
              keyboardType="numeric"
              className="min-h-[56px] flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 font-mono text-xl font-black text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <Pressable
              onPress={handleConfirm}
              className="min-h-[56px] items-center justify-center rounded-xl bg-brand-600 px-6 active:opacity-80">
              <Text className="text-base font-extrabold text-white">Baixar</Text>
            </Pressable>
          </View>
        </View>

        <View className="gap-2">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Últimas baixas
          </Text>
          {requisitions.map((req) => {
            const p = projects.find((item) => item.id === req.projectId);
            const m = materials.find((item) => item.id === req.materialId);
            return (
              <View
                key={req.id}
                className="flex-row items-center justify-between rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <View className="flex-1 pr-2">
                  <Text className="text-sm font-bold text-slate-900 dark:text-white">
                    {m?.descricao ?? req.materialId}
                  </Text>
                  <Text className="text-xs text-slate-500 dark:text-slate-400">
                    {p?.codigo} • {req.operadorNome.split(' ')[0]} • {req.horario}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="font-mono text-sm font-black text-slate-900 dark:text-white">
                    -{req.quantidade} {m?.unidade}
                  </Text>
                  {!req.sincronizado ? (
                    <Text className="text-[10px] font-bold text-amber-600">Offline</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
