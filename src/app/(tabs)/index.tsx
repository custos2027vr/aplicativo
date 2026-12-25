import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OperatorHeader } from '@/components/operator-header';
import { useAppState } from '@/context/app-state';
import { PAUSE_REASONS, type PauseReason } from '@/types/custos';

function formatElapsed(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export default function ApontarScreen() {
  const {
    currentUser,
    isTotemAccount,
    lockTotem,
    projects,
    stages,
    machines,
    activeSession,
    startWork,
    pauseWork,
    resumeWork,
    finishWork,
  } = useAppState();

  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ?? '');
  const [selectedStageId, setSelectedStageId] = useState(stages[2]?.id ?? stages[0]?.id ?? '');
  const [selectedMachineId, setSelectedMachineId] = useState<string | undefined>(machines[0]?.id);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [pauseModalVisible, setPauseModalVisible] = useState(false);
  const [finishModalVisible, setFinishModalVisible] = useState(false);
  const [observacao, setObservacao] = useState('');
  const [anexouFoto, setAnexouFoto] = useState(false);

  useEffect(() => {
    if (!activeSession || activeSession.paused) return;

    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, [activeSession]);

  const elapsedSeconds = !activeSession
    ? 0
    : activeSession.paused
      ? activeSession.accumulatedSeconds
      : activeSession.accumulatedSeconds +
        Math.max(0, Math.floor((nowMs - activeSession.startedAtMs) / 1000));

  const activeProject = projects.find((p) => p.id === activeSession?.projectId);
  const activeStage = stages.find((s) => s.id === activeSession?.stageId);
  const activeMachine = machines.find((m) => m.id === activeSession?.machineId);
  const selectedStageObj = stages.find((s) => s.id === selectedStageId);

  const handleStart = () => {
    if (!selectedProjectId || !selectedStageId) return;
    startWork(
      selectedProjectId,
      selectedStageId,
      selectedStageObj?.usaMaquina ? selectedMachineId : undefined,
    );
  };

  const handleConfirmPause = (reason: PauseReason) => {
    pauseWork(reason);
    setPauseModalVisible(false);
  };

  const handleConfirmFinish = () => {
    finishWork(observacao, anexouFoto);
    setObservacao('');
    setAnexouFoto(false);
    setFinishModalVisible(false);
  };

  const handleSimulateQr = (projectId: string) => {
    setSelectedProjectId(projectId);
    setQrModalVisible(false);
  };

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <OperatorHeader
        title="Apontar Horas"
        subtitle={
          currentUser
            ? `${currentUser.cargo} • Setor ${currentUser.setor}`
            : 'Selecione um colaborador'
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-4 gap-4 pb-28 max-w-xl w-full self-center">
        {/* Bloco de cronômetro ativo */}
        {activeSession ? (
          <View
            className={`rounded-3xl border-2 p-5 gap-4 ${
              activeSession.paused
                ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50'
                : 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50'
            }`}>
            <View className="flex-row items-center justify-between">
              <View
                className={`rounded-full px-3 py-1 ${
                  activeSession.paused ? 'bg-amber-500' : 'bg-emerald-600'
                }`}>
                <Text className="text-xs font-extrabold uppercase tracking-wider text-white">
                  {activeSession.paused ? 'Pausado' : 'Em andamento'}
                </Text>
              </View>
              <Text className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {activeProject?.codigo}
              </Text>
            </View>

            <View className="items-center py-2">
              <Text className="font-mono text-5xl font-black tracking-tight text-slate-900 dark:text-white">
                {formatElapsed(elapsedSeconds)}
              </Text>
              <Text className="mt-1 text-base font-bold text-slate-800 dark:text-slate-100">
                {activeProject?.descricao}
              </Text>
              <Text className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Etapa: {activeStage?.nome}
                {activeMachine ? ` • ${activeMachine.nome}` : ''}
              </Text>
              {activeSession.pauseReason ? (
                <Text className="mt-2 rounded-lg bg-amber-200 px-3 py-1 text-xs font-bold text-amber-900">
                  Motivo: {activeSession.pauseReason}
                </Text>
              ) : null}
            </View>

            <View className="flex-row gap-3">
              {activeSession.paused ? (
                <Pressable
                  onPress={resumeWork}
                  className="min-h-[60px] flex-1 items-center justify-center rounded-2xl bg-emerald-600 active:opacity-80">
                  <Text className="text-lg font-extrabold text-white">Retomar</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => setPauseModalVisible(true)}
                  className="min-h-[60px] flex-1 items-center justify-center rounded-2xl bg-amber-500 active:opacity-80">
                  <Text className="text-lg font-extrabold text-slate-950">Pausar</Text>
                </Pressable>
              )}

              <Pressable
                onPress={() => setFinishModalVisible(true)}
                className="min-h-[60px] flex-1 items-center justify-center rounded-2xl bg-rose-600 active:opacity-80">
                <Text className="text-lg font-extrabold text-white">Encerrar</Text>
              </Pressable>
            </View>

            {isTotemAccount ? (
              <Pressable
                onPress={lockTotem}
                className="min-h-[50px] items-center justify-center rounded-xl border border-slate-300 bg-white active:opacity-80">
                <Text className="text-sm font-extrabold text-brand-600">
                  Voltar ao Totem (liberar tela)
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {/* Passo 1: Projeto (ou QR Code) */}
        <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              1. Projeto
            </Text>
            <Pressable
              onPress={() => setQrModalVisible(true)}
              className="rounded-xl bg-slate-900 px-4 py-2 active:opacity-80 dark:bg-white">
              <Text className="text-xs font-extrabold uppercase text-white dark:text-slate-950">
                Ler QR Code
              </Text>
            </Pressable>
          </View>

          <View className="gap-2">
            {projects.map((project) => {
              const selected = project.id === selectedProjectId;
              return (
                <Pressable
                  key={project.id}
                  onPress={() => setSelectedProjectId(project.id)}
                  className={`min-h-[64px] rounded-2xl border-2 px-4 py-3 active:opacity-80 ${
                    selected
                      ? 'border-brand-600 bg-brand-50 dark:border-brand-500 dark:bg-brand-700/20'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
                  }`}>
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="font-mono text-sm font-extrabold text-brand-700 dark:text-brand-100">
                      {project.codigo}
                    </Text>
                    <View
                      className={`rounded-full px-2.5 py-0.5 ${
                        project.status === 'atrasado'
                          ? 'bg-rose-100 dark:bg-rose-900/40'
                          : project.status === 'a_entregar'
                            ? 'bg-amber-100 dark:bg-amber-900/40'
                            : 'bg-emerald-100 dark:bg-emerald-900/40'
                      }`}>
                      <Text
                        className={`text-[10px] font-bold uppercase ${
                          project.status === 'atrasado'
                            ? 'text-rose-700 dark:text-rose-200'
                            : project.status === 'a_entregar'
                              ? 'text-amber-800 dark:text-amber-200'
                              : 'text-emerald-800 dark:text-emerald-200'
                        }`}>
                        {project.status === 'atrasado'
                          ? 'Atrasado'
                          : project.status === 'a_entregar'
                            ? 'A entregar'
                            : 'Em execução'}
                      </Text>
                    </View>
                  </View>
                  <Text className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                    {project.descricao}
                  </Text>
                  <Text className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {project.cliente} • Entrega {project.entregaPrevista}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Passo 2: Etapa */}
        <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <Text className="text-sm font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            2. Etapa
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {stages.map((stage) => {
              const selected = stage.id === selectedStageId;
              return (
                <Pressable
                  key={stage.id}
                  onPress={() => setSelectedStageId(stage.id)}
                  className={`min-h-[48px] items-center justify-center rounded-xl border-2 px-4 active:opacity-80 ${
                    selected
                      ? 'border-brand-600 bg-brand-600'
                      : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                  }`}>
                  <Text
                    className={`text-sm font-extrabold ${
                      selected ? 'text-white' : 'text-slate-800 dark:text-slate-100'
                    }`}>
                    {stage.nome}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Máquina (opcional conforme etapa) */}
        {selectedStageObj?.usaMaquina ? (
          <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <Text className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Máquina / Equipamento (opcional)
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
              {machines.map((machine) => {
                const selected = machine.id === selectedMachineId;
                return (
                  <Pressable
                    key={machine.id}
                    onPress={() =>
                      setSelectedMachineId(selected ? undefined : machine.id)
                    }
                    className={`min-h-[44px] justify-center rounded-xl border px-3.5 ${
                      selected
                        ? 'border-slate-900 bg-slate-900 dark:border-white dark:bg-white'
                        : 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                    }`}>
                    <Text
                      className={`text-xs font-bold ${
                        selected
                          ? 'text-white dark:text-slate-950'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}>
                      {machine.nome}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* Passo 3: Iniciar */}
        <Pressable
          onPress={handleStart}
          className="min-h-[68px] items-center justify-center rounded-2xl bg-brand-600 shadow-sm active:opacity-85">
          <Text className="text-xl font-black uppercase tracking-wide text-white">
            {activeSession ? 'Trocar e Iniciar Novo' : '3. Iniciar Apontamento'}
          </Text>
          <Text className="text-xs font-semibold text-brand-100">
            {activeSession
              ? 'Encerra automaticamente o apontamento atual'
              : 'Fluxo rápido em até 3 toques'}
          </Text>
        </Pressable>
      </ScrollView>

      {/* Modal QR Code (simulado) */}
      <Modal visible={qrModalVisible} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/60">
          <View className="gap-4 rounded-t-3xl bg-white p-6 dark:bg-slate-900">
            <Text className="text-xl font-extrabold text-slate-900 dark:text-white">
              Leitor de QR Code (Mockup)
            </Text>
            <View className="items-center justify-center rounded-2xl border-2 border-dashed border-brand-500 bg-slate-100 py-8 dark:bg-slate-800">
              <View className="h-28 w-28 items-center justify-center rounded-xl border-4 border-slate-900 dark:border-white">
                <Text className="text-center text-xs font-bold text-slate-700 dark:text-slate-200">
                  Aponte para a etiqueta da OS
                </Text>
              </View>
            </View>
            <Text className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Simular leitura rápida:
            </Text>
            <View className="gap-2">
              {projects.slice(0, 3).map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => handleSimulateQr(p.id)}
                  className="min-h-[52px] flex-row items-center justify-between rounded-xl bg-slate-100 px-4 dark:bg-slate-800">
                  <Text className="font-mono text-sm font-extrabold text-brand-600 dark:text-brand-100">
                    {p.codigo}
                  </Text>
                  <Text className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    {p.descricao}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => setQrModalVisible(false)}
              className="min-h-[52px] items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700">
              <Text className="text-base font-bold text-slate-700 dark:text-slate-200">
                Cancelar
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Modal Pausar com Motivo */}
      <Modal visible={pauseModalVisible} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/60">
          <View className="gap-3 rounded-t-3xl bg-white p-6 dark:bg-slate-900">
            <Text className="text-xl font-extrabold text-slate-900 dark:text-white">
              Motivo da parada
            </Text>
            <Text className="text-sm text-slate-500 dark:text-slate-400">
              Obrigatório para classificar perda ou retrabalho.
            </Text>
            <View className="gap-2 pt-1">
              {PAUSE_REASONS.map((reason) => (
                <Pressable
                  key={reason.label}
                  onPress={() => handleConfirmPause(reason.label)}
                  className="min-h-[56px] flex-row items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 active:opacity-80 dark:border-slate-700 dark:bg-slate-800">
                  <View>
                    <Text className="text-base font-extrabold text-slate-900 dark:text-white">
                      {reason.label}
                    </Text>
                    <Text className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {reason.hint}
                    </Text>
                  </View>
                  <View
                    className={`rounded-full px-2.5 py-1 ${
                      reason.contaNoProjeto ? 'bg-amber-200' : 'bg-slate-200 dark:bg-slate-700'
                    }`}>
                    <Text className="text-[10px] font-bold uppercase text-slate-800 dark:text-slate-100">
                      {reason.contaNoProjeto ? 'Projeto' : 'Indireto'}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
            <Pressable
              onPress={() => setPauseModalVisible(false)}
              className="mt-2 min-h-[52px] items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700">
              <Text className="text-base font-bold text-slate-700 dark:text-slate-200">
                Voltar
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Modal Encerrar */}
      <Modal visible={finishModalVisible} transparent animationType="slide">
        <View className="flex-1 justify-end bg-black/60">
          <View className="gap-4 rounded-t-3xl bg-white p-6 dark:bg-slate-900">
            <Text className="text-xl font-extrabold text-slate-900 dark:text-white">
              Encerrar apontamento
            </Text>
            <Text className="text-sm text-slate-500 dark:text-slate-400">
              Tempo decorrido: <Text className="font-mono font-bold text-slate-900 dark:text-white">{formatElapsed(elapsedSeconds)}</Text>
            </Text>

            <TextInput
              value={observacao}
              onChangeText={setObservacao}
              placeholder="Observação rápida (opcional)"
              placeholderTextColor="#94a3b8"
              multiline
              className="min-h-[84px] rounded-2xl border border-slate-300 bg-slate-50 p-3.5 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <Pressable
              onPress={() => setAnexouFoto((prev) => !prev)}
              className={`min-h-[52px] items-center justify-center rounded-2xl border-2 ${
                anexouFoto
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                  : 'border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
              }`}>
              <Text
                className={`text-sm font-bold ${
                  anexouFoto
                    ? 'text-emerald-700 dark:text-emerald-200'
                    : 'text-slate-700 dark:text-slate-200'
                }`}>
                {anexouFoto ? 'Foto anexada (mockup)' : 'Anexar foto da peça (opcional)'}
              </Text>
            </Pressable>

            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setFinishModalVisible(false)}
                className="min-h-[56px] flex-1 items-center justify-center rounded-2xl border border-slate-300 dark:border-slate-700">
                <Text className="text-base font-bold text-slate-700 dark:text-slate-200">
                  Cancelar
                </Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmFinish}
                className="min-h-[56px] flex-1 items-center justify-center rounded-2xl bg-rose-600 active:opacity-80">
                <Text className="text-base font-extrabold text-white">Confirmar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
