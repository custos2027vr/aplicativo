import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperatorHeader } from '@/components/operator-header';
import { useAppState } from '@/context/app-state';
import { TODAY_ISO } from '@/mocks/custos.mock';
import type { TimeEntryStatus } from '@/types/custos';

function formatMinutes(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

const STATUS_STYLE: Record<TimeEntryStatus, { bg: string; text: string; label: string }> = {
  em_andamento: { bg: 'bg-emerald-100 dark:bg-emerald-900/40', text: 'text-emerald-800 dark:text-emerald-200', label: 'Em andamento' },
  pausado: { bg: 'bg-amber-100 dark:bg-amber-900/40', text: 'text-amber-800 dark:text-amber-200', label: 'Pausado' },
  concluido: { bg: 'bg-slate-200 dark:bg-slate-800', text: 'text-slate-800 dark:text-slate-200', label: 'Concluído' },
  pendente: { bg: 'bg-sky-100 dark:bg-sky-900/40', text: 'text-sky-800 dark:text-sky-200', label: 'Pendente aprovação' },
  revisao: { bg: 'bg-rose-100 dark:bg-rose-900/40', text: 'text-rose-800 dark:text-rose-200', label: 'Em revisão' },
};

export default function MeuDiaScreen() {
  const { currentUser, entries, projects, stages, addManualEntry } = useAppState();
  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [projectId, setProjectId] = useState(projects[0]?.id ?? '');
  const [stageId, setStageId] = useState(stages[2]?.id ?? stages[0]?.id ?? '');
  const [inicio, setInicio] = useState('13:00');
  const [fim, setFim] = useState('15:00');
  const [observacao, setObservacao] = useState('');

  const myEntries = useMemo(() => {
    // Segurança / privacidade no Totem: só exibe apontamentos do próprio operador autenticado via PIN
    if (!currentUser) return [];
    return entries.filter((e) => e.operatorId === currentUser.id);
  }, [entries, currentUser]);

  const todayMinutes = useMemo(
    () =>
      myEntries
        .filter((e) => e.data === TODAY_ISO)
        .reduce((sum, item) => sum + item.duracaoMinutos, 0),
    [myEntries],
  );

  const pendingCount = useMemo(
    () => myEntries.filter((e) => e.status === 'pendente' || e.status === 'revisao').length,
    [myEntries],
  );

  const handleSaveManual = () => {
    const [ih, im] = inicio.split(':').map((n) => parseInt(n, 10) || 0);
    const [fh, fm] = fim.split(':').map((n) => parseInt(n, 10) || 0);
    const diff = Math.max(15, fh * 60 + fm - (ih * 60 + im));

    addManualEntry({
      projectId,
      stageId,
      inicio,
      fim,
      duracaoMinutos: diff,
      observacao,
    });
    setObservacao('');
    setManualModalVisible(false);
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <OperatorHeader title="Meu Dia" subtitle="Resumo de horas e pendências" />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-4 gap-4 pb-28 max-w-xl w-full self-center">
        {/* KPIs do operador (SEM salários - LGPD) */}
        <View className="flex-row gap-3">
          <View className="flex-1 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <Text className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total hoje
            </Text>
            <Text className="mt-1 font-mono text-2xl font-black text-slate-900 dark:text-white">
              {formatMinutes(todayMinutes)}
            </Text>
          </View>
          <View className="flex-1 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <Text className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Pendências
            </Text>
            <Text className="mt-1 font-mono text-2xl font-black text-amber-600 dark:text-amber-400">
              {pendingCount}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() => setManualModalVisible(true)}
          className="min-h-[56px] items-center justify-center rounded-2xl border-2 border-dashed border-brand-500 bg-brand-50 active:opacity-80 dark:bg-brand-700/20">
          <Text className="text-base font-extrabold text-brand-700 dark:text-brand-100">
            + Lançamento Manual (Retroativo)
          </Text>
          <Text className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Fica pendente até aprovação do supervisor
          </Text>
        </Pressable>

        <View className="gap-3">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Apontamentos registrados ({myEntries.length})
          </Text>

          {myEntries.map((entry) => {
            const project = projects.find((p) => p.id === entry.projectId);
            const stage = stages.find((s) => s.id === entry.stageId);
            const st = STATUS_STYLE[entry.status];

            return (
              <View
                key={entry.id}
                className="gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="font-mono text-sm font-extrabold text-brand-600 dark:text-brand-100">
                    {project?.codigo ?? entry.projectId}
                  </Text>
                  <View className={`rounded-full px-2.5 py-0.5 ${st.bg}`}>
                    <Text className={`text-[10px] font-bold uppercase ${st.text}`}>
                      {st.label}
                    </Text>
                  </View>
                </View>

                <Text className="text-base font-bold text-slate-900 dark:text-white">
                  {project?.descricao ?? 'Projeto'}
                </Text>

                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    {stage?.nome} • {entry.inicio} {entry.fim ? `→ ${entry.fim}` : '(aberto)'}
                  </Text>
                  <Text className="font-mono text-sm font-black text-slate-900 dark:text-white">
                    {entry.duracaoMinutos > 0 ? formatMinutes(entry.duracaoMinutos) : '—'}
                  </Text>
                </View>

                {entry.observacao ? (
                  <Text className="text-xs text-slate-500 dark:text-slate-400">
                    {entry.observacao}
                  </Text>
                ) : null}

                <View className="flex-row flex-wrap gap-2 pt-1">
                  <Text className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {entry.origem}
                  </Text>
                  {!entry.sincronizado ? (
                    <Text className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                      Aguardando sync
                    </Text>
                  ) : null}
                  {entry.horaExtra ? (
                    <Text className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-bold uppercase text-purple-800">
                      Hora extra
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <Modal visible={manualModalVisible} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/60">
          <View className="gap-4 rounded-t-3xl bg-white p-6 dark:bg-slate-900">
            <Text className="text-xl font-extrabold text-slate-900 dark:text-white">
              Apontamento Manual
            </Text>

            <View className="gap-2">
              <Text className="text-xs font-bold uppercase text-slate-500">Projeto</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
                {projects.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => setProjectId(p.id)}
                    className={`rounded-xl border-2 px-3.5 py-2.5 ${
                      projectId === p.id
                        ? 'border-brand-600 bg-brand-600'
                        : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                    }`}>
                    <Text
                      className={`font-mono text-xs font-bold ${
                        projectId === p.id ? 'text-white' : 'text-slate-800 dark:text-slate-100'
                      }`}>
                      {p.codigo}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <View className="gap-2">
              <Text className="text-xs font-bold uppercase text-slate-500">Etapa</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
                {stages.map((s) => (
                  <Pressable
                    key={s.id}
                    onPress={() => setStageId(s.id)}
                    className={`rounded-xl border-2 px-3.5 py-2.5 ${
                      stageId === s.id
                        ? 'border-slate-900 bg-slate-900 dark:border-white dark:bg-white'
                        : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                    }`}>
                    <Text
                      className={`text-xs font-bold ${
                        stageId === s.id
                          ? 'text-white dark:text-slate-950'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}>
                      {s.nome}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 gap-1">
                <Text className="text-xs font-bold uppercase text-slate-500">Início</Text>
                <TextInput
                  value={inicio}
                  onChangeText={setInicio}
                  placeholder="HH:mm"
                  className="min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-3 font-mono text-base font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-xs font-bold uppercase text-slate-500">Fim</Text>
                <TextInput
                  value={fim}
                  onChangeText={setFim}
                  placeholder="HH:mm"
                  className="min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-3 font-mono text-base font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </View>
            </View>

            <TextInput
              value={observacao}
              onChangeText={setObservacao}
              placeholder="Justificativa do lançamento retroativo"
              placeholderTextColor="#94a3b8"
              className="min-h-[52px] rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setManualModalVisible(false)}
                className="min-h-[54px] flex-1 items-center justify-center rounded-2xl border border-slate-300 dark:border-slate-700">
                <Text className="text-base font-bold text-slate-700 dark:text-slate-200">
                  Cancelar
                </Text>
              </Pressable>
              <Pressable
                onPress={handleSaveManual}
                className="min-h-[54px] flex-1 items-center justify-center rounded-2xl bg-brand-600 active:opacity-80">
                <Text className="text-base font-extrabold text-white">Enviar p/ aprovação</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
