import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';

import { getSupabaseClient } from '@/lib/supabase';
import {
  MOCK_MACHINES,
  MOCK_STAGES,
} from '@/mocks/custos.mock';
import type {
  MachineItem,
  MaterialItem,
  MaterialRequisition,
  OperatorProfile,
  PauseReason,
  ProjectItem,
  StageItem,
  TimeEntry,
  UserRole,
} from '@/types/custos';

export interface ActiveSession {
  entryId: string;
  projectId: string;
  stageId: string;
  machineId?: string;
  startedAtMs: number;
  accumulatedSeconds: number;
  paused: boolean;
  pauseReason?: PauseReason;
}

interface AppStateContextValue {
  session: Session | null;
  authLoading: boolean;
  profileReady: boolean;
  dataLoading: boolean;
  syncError: string | null;
  tenantId: string | null;
  companyName: string | null;
  companyLogoUrl: string | null;
  isTotemAccount: boolean;
  operators: OperatorProfile[];
  currentUser: OperatorProfile | null;
  projects: ProjectItem[];
  stages: StageItem[];
  machines: MachineItem[];
  materials: MaterialItem[];
  entries: TimeEntry[];
  requisitions: MaterialRequisition[];
  activeSession: ActiveSession | null;
  activeSessionsByOperator: Record<string, ActiveSession>;
  offlineMode: boolean;
  pendingSyncCount: number;
  login: (email: string, password: string) => Promise<{ ok: boolean; isTotem?: boolean; error?: string }>;
  verifyAndSelectOperator: (operatorId: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  lockTotem: () => void;
  quickLogin: (operatorId: string) => void;
  logout: () => Promise<void>;
  toggleOfflineMode: () => void;
  syncNow: () => Promise<void>;
  startWork: (projectId: string, stageId: string, machineId?: string) => void;
  pauseWork: (reason: PauseReason) => void;
  resumeWork: () => void;
  finishWork: (observacao?: string, temFoto?: boolean) => void;
  addManualEntry: (payload: {
    projectId: string;
    stageId: string;
    machineId?: string;
    inicio: string;
    fim: string;
    duracaoMinutos: number;
    observacao?: string;
  }) => void;
  addMaterialRequisition: (projectId: string, materialId: string, quantidade: number) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function formatClock(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

function mapApprovalToStatus(approval: string): TimeEntry['status'] {
  if (approval === 'open') return 'em_andamento';
  if (approval === 'approved') return 'concluido';
  if (approval === 'rejected') return 'revisao';
  return 'pendente';
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const supabase = getSupabaseClient();

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(supabase));
  const [profileReady, setProfileReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [companyLogoUrl, setCompanyLogoUrl] = useState<string | null>(null);
  const [isTotemAccount, setIsTotemAccount] = useState(false);

  const [operators, setOperators] = useState<OperatorProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<OperatorProfile | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [stages] = useState<StageItem[]>(MOCK_STAGES);
  const [machines] = useState<MachineItem[]>(MOCK_MACHINES);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [requisitions, setRequisitions] = useState<MaterialRequisition[]>([]);
  const [activeSessionsByOperator, setActiveSessionsByOperator] = useState<
    Record<string, ActiveSession>
  >({});
  const [offlineMode, setOfflineMode] = useState(false);

  const activeSession = useMemo(
    () => (currentUser ? activeSessionsByOperator[currentUser.id] ?? null : null),
    [activeSessionsByOperator, currentUser],
  );

  const loadFromSupabase = useCallback(
    async (activeAuth: Session | null) => {
      if (!supabase || !activeAuth) {
        setTenantId(null);
        setCompanyName(null);
        setCompanyLogoUrl(null);
        setIsTotemAccount(false);
        setCurrentUser(null);
        setOperators([]);
        setProjects([]);
        setEntries([]);
        setProfileReady(true);
        return;
      }

      setDataLoading(true);
      setSyncError(null);
      try {
        const { data: me, error: meErr } = await supabase
          .from('users')
          .select('*')
          .eq('auth_user_id', activeAuth.user.id)
          .eq('is_active', true)
          .maybeSingle();

        if (meErr) throw meErr;

        if (!me) {
          setSyncError(
            'Usuário ainda não vinculado a uma empresa. Configure a empresa pelo Dashboard Web.',
          );
          setCurrentUser(null);
          return;
        }

        setTenantId(me.tenant_id);
        setIsTotemAccount(me.role === 'totem');

        const [tenantRes, usersRes, projectsRes, materialsRes, entriesRes] = await Promise.all([
          supabase
            .from('tenants')
            .select('legal_name, logo_url')
            .eq('id', me.tenant_id)
            .maybeSingle(),
          supabase
            .from('users')
            .select('id, tenant_id, full_name, badge_code, role, sector_name, is_active')
            .eq('tenant_id', me.tenant_id)
            .eq('is_active', true),
          supabase
            .from('projects')
            .select('id, project_code, client_name, description, status, due_date, budgeted_cost')
            .eq('tenant_id', me.tenant_id)
            .order('created_at', { ascending: false }),
          supabase
            .from('materials')
            .select('id, code, description, unit, current_stock, is_active')
            .eq('tenant_id', me.tenant_id)
            .eq('is_active', true)
            .order('code', { ascending: true }),
          supabase
            .from('time_entries')
            .select('*')
            .eq('tenant_id', me.tenant_id)
            .order('started_at', { ascending: false }),
        ]);

        if (tenantRes.data) {
          setCompanyName(tenantRes.data.legal_name);
          setCompanyLogoUrl(tenantRes.data.logo_url);
        }

        const mappedMaterials: MaterialItem[] = (materialsRes.data ?? []).map((m) => ({
          id: m.id,
          codigo: m.code,
          descricao: m.description,
          unidade: m.unit,
          estoqueAtual: Number(m.current_stock),
        }));
        setMaterials(mappedMaterials);

        const mappedOperators: OperatorProfile[] = (usersRes.data ?? [])
          .filter((u) => u.role !== 'totem')
          .map((u) => ({
          id: u.id,
          matricula: u.badge_code,
          pin: '',
          nome: u.full_name,
          cargo: u.role,
          setor: u.sector_name ?? 'Geral',
          role: u.role as UserRole,
          iniciais: getInitials(u.full_name),
        }));
        setOperators(mappedOperators);
        setCurrentUser(
          me.role === 'totem'
            ? null
            : mappedOperators.find((op) => op.id === me.id) ?? {
                id: me.id,
                matricula: me.badge_code,
                pin: '',
                nome: me.full_name,
                cargo: me.role,
                setor: me.sector_name ?? 'Geral',
                role: me.role as UserRole,
                iniciais: getInitials(me.full_name),
              },
        );

        const rawEntries = entriesRes.data ?? [];
        const hoursByProject = new Map<string, number>();
        for (const e of rawEntries) {
          if (e.approval_status === 'rejected') continue;
          hoursByProject.set(
            e.project_id,
            (hoursByProject.get(e.project_id) ?? 0) + Number(e.hours),
          );
        }

        const mappedProjects: ProjectItem[] = (projectsRes.data ?? []).map((p) => {
          const horasRealizadas = Number((hoursByProject.get(p.id) ?? 0).toFixed(1));
          const horasOrcadas = Math.max(10, Math.round(Number(p.budgeted_cost) / 65) || 100);
          return {
            id: p.id,
            codigo: p.project_code,
            cliente: p.client_name,
            descricao: p.description ?? p.project_code,
            setorAtual: 'Produção',
            status:
              p.status === 'atrasado'
                ? 'atrasado'
                : p.status === 'concluido'
                  ? 'concluido'
                  : 'em_execucao',
            entregaPrevista: p.due_date ?? '—',
            progressoHoras: Math.min(100, Math.round((horasRealizadas / horasOrcadas) * 100)),
            horasOrcadas,
            horasRealizadas,
          };
        });
        setProjects(mappedProjects);

        const mappedEntries: TimeEntry[] = rawEntries.map((e) => {
          const stObj = stages.find(
            (s) => s.nome.toLowerCase() === e.stage_name.toLowerCase(),
          );
          const started = new Date(e.started_at);
          const ended = e.ended_at ? new Date(e.ended_at) : undefined;
          return {
            id: e.id,
            operatorId: e.user_id,
            projectId: e.project_id,
            stageId: stObj?.id ?? stages[0]?.id ?? e.stage_name,
            data: e.started_at.slice(0, 10),
            inicio: Number.isNaN(started.getTime()) ? '00:00' : formatClock(started),
            fim: ended && !Number.isNaN(ended.getTime()) ? formatClock(ended) : undefined,
            duracaoMinutos: Math.round(Number(e.hours) * 60),
            status: mapApprovalToStatus(e.approval_status),
            origem: e.entry_type === 'overtime' ? 'manual' : 'cronometro',
            motivoParada: (e.idle_reason as PauseReason) || undefined,
            sincronizado: true,
            horaExtra: e.entry_type === 'overtime',
          };
        });
        setEntries(mappedEntries);

        // Reidrata apontamentos em aberto do banco para suportar múltiplos operadores simultâneos no Totem
        const hydrated: Record<string, ActiveSession> = {};
        for (const e of rawEntries) {
          if (e.approval_status !== 'open') continue;
          if (hydrated[e.user_id]) continue;
          const stObj = stages.find(
            (s) => s.nome.toLowerCase() === e.stage_name.toLowerCase(),
          );
          const startMs = new Date(e.started_at).getTime();
          hydrated[e.user_id] = {
            entryId: e.id,
            projectId: e.project_id,
            stageId: stObj?.id ?? stages[0]?.id ?? e.stage_name,
            startedAtMs: Number.isNaN(startMs) ? Date.now() : startMs,
            accumulatedSeconds: 0,
            paused: false,
            pauseReason: (e.idle_reason as PauseReason) || undefined,
          };
        }
        setActiveSessionsByOperator(hydrated);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : typeof err === 'object' && err !== null && 'message' in err
              ? String((err as { message: unknown }).message)
              : 'Erro ao sincronizar dados.';
        setSyncError(msg);
      } finally {
        setDataLoading(false);
        setProfileReady(true);
      }
    },
    [supabase, stages],
  );

  useEffect(() => {
    if (!supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
      void loadFromSupabase(data.session);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setProfileReady(false);
      setSession(nextSession);
      void loadFromSupabase(nextSession);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [supabase, loadFromSupabase]);

  const pendingSyncCount = useMemo(() => {
    const eCount = entries.filter((e) => !e.sincronizado).length;
    const rCount = requisitions.filter((r) => !r.sincronizado).length;
    return eCount + rCount;
  }, [entries, requisitions]);

  const login = async (email: string, password: string) => {
    if (!supabase) return { ok: false, error: 'Serviço indisponível.' };
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { ok: false, error: error.message };
    let isTotem = false;
    if (data.user) {
      const { data: me } = await supabase
        .from('users')
        .select('role')
        .eq('auth_user_id', data.user.id)
        .eq('is_active', true)
        .maybeSingle();
      isTotem = me?.role === 'totem';
    }
    return { ok: true, isTotem };
  };

  const verifyAndSelectOperator = async (operatorId: string, pin: string) => {
    if (!supabase) return { ok: false, error: 'Supabase não configurado.' };
    if (!pin.trim()) return { ok: false, error: 'Digite seu PIN.' };
    const { data, error } = await supabase.rpc('verify_operator_pin', {
      p_user_id: operatorId,
      p_pin: pin.trim(),
    });
    if (error) return { ok: false, error: error.message };
    if (!data) return { ok: false, error: 'PIN incorreto.' };

    const found = operators.find((op) => op.id === operatorId);
    if (found) setCurrentUser(found);
    return { ok: true };
  };

  const lockTotem = () => {
    setCurrentUser(null);
  };

  const quickLogin = (operatorId: string) => {
    const found = operators.find((op) => op.id === operatorId);
    if (found) setCurrentUser(found);
  };

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    setActiveSessionsByOperator({});
  };

  const toggleOfflineMode = () => {
    setOfflineMode((prev) => !prev);
  };

  const syncNow = async () => {
    if (offlineMode) return;
    await loadFromSupabase(session);
  };

  const finishCurrentSessionInternal = (
    sess: ActiveSession,
    observacao?: string,
    temFoto?: boolean,
  ) => {
    const elapsedSec = sess.paused
      ? sess.accumulatedSeconds
      : sess.accumulatedSeconds + Math.floor((Date.now() - sess.startedAtMs) / 1000);
    const minutos = Math.max(1, Math.round(elapsedSec / 60));
    const hours = Number(Math.max(0.0167, elapsedSec / 3600).toFixed(4));
    const endIso = new Date().toISOString();
    const fimStr = formatClock(new Date());
    const ownerId = currentUser?.id;

    setEntries((prev) =>
      prev.map((item) =>
        item.id === sess.entryId
          ? {
              ...item,
              fim: fimStr,
              duracaoMinutos: minutos,
              status: 'pendente',
              observacao: observacao?.trim() || item.observacao,
              temFoto: Boolean(temFoto),
              sincronizado: !offlineMode,
            }
          : item,
      ),
    );

    if (supabase && tenantId && !offlineMode) {
      const isTmp = sess.entryId.startsWith('tmp-');
      const query = isTmp && ownerId
        ? supabase
            .from('time_entries')
            .update({
              ended_at: endIso,
              hours,
              approval_status: 'pending_approval',
            })
            .eq('tenant_id', tenantId)
            .eq('user_id', ownerId)
            .eq('project_id', sess.projectId)
            .is('ended_at', null)
            .select('id')
        : supabase
            .from('time_entries')
            .update({
              ended_at: endIso,
              hours,
              approval_status: 'pending_approval',
            })
            .eq('id', sess.entryId)
            .eq('tenant_id', tenantId)
            .select('id');

      void query.then(({ data, error }) => {
        if (error) {
          setSyncError(`Erro ao encerrar apontamento: ${error.message}`);
          return;
        }
        if (!data || data.length === 0) {
          setSyncError('Apontamento não foi atualizado no servidor. Tente sincronizar novamente.');
          return;
        }
        setSyncError(null);
      });
    }
  };

  const startWork = (projectId: string, stageId: string, machineId?: string) => {
    if (!currentUser || !tenantId) return;

    const existingForOperator = activeSessionsByOperator[currentUser.id];
    if (existingForOperator) {
      finishCurrentSessionInternal(
        existingForOperator,
        'Encerrado ao iniciar novo apontamento.',
      );
    }

    const opId = currentUser.id;
    const now = Date.now();
    const startedIso = new Date(now).toISOString();
    const stageName = stages.find((s) => s.id === stageId)?.nome ?? stageId;
    const tempId = `tmp-${opId}-${now}`;

    const newEntry: TimeEntry = {
      id: tempId,
      operatorId: opId,
      projectId,
      stageId,
      machineId,
      data: startedIso.slice(0, 10),
      inicio: formatClock(new Date(now)),
      duracaoMinutos: 0,
      status: 'em_andamento',
      origem: 'cronometro',
      sincronizado: false,
    };

    setEntries((prev) => [newEntry, ...prev]);
    setActiveSessionsByOperator((prev) => ({
      ...prev,
      [opId]: {
        entryId: tempId,
        projectId,
        stageId,
        machineId,
        startedAtMs: now,
        accumulatedSeconds: 0,
        paused: false,
      },
    }));

    if (supabase && !offlineMode) {
      void supabase
        .from('time_entries')
        .insert({
          tenant_id: tenantId,
          project_id: projectId,
          user_id: opId,
          stage_name: stageName,
          entry_type: 'normal',
          started_at: startedIso,
          hours: 0,
          approval_status: 'open',
        })
        .select('id')
        .single()
        .then(({ data, error }) => {
          if (error) {
            setSyncError(error.message);
            return;
          }
          if (data?.id) {
            setEntries((prev) =>
              prev.map((e) => (e.id === tempId ? { ...e, id: data.id, sincronizado: true } : e)),
            );
            setActiveSessionsByOperator((prev) => {
              const cur = prev[opId];
              if (!cur || cur.entryId !== tempId) return prev;
              return { ...prev, [opId]: { ...cur, entryId: data.id } };
            });
          }
        });
    }
  };

  const pauseWork = (reason: PauseReason) => {
    if (!currentUser || !activeSession || activeSession.paused) return;
    const opId = currentUser.id;
    const elapsed =
      activeSession.accumulatedSeconds +
      Math.floor((Date.now() - activeSession.startedAtMs) / 1000);

    setActiveSessionsByOperator((prev) => ({
      ...prev,
      [opId]: {
        ...activeSession,
        accumulatedSeconds: elapsed,
        paused: true,
        pauseReason: reason,
      },
    }));

    setEntries((prev) =>
      prev.map((item) =>
        item.id === activeSession.entryId
          ? { ...item, status: 'pausado', motivoParada: reason }
          : item,
      ),
    );

    if (supabase && tenantId && !offlineMode && !activeSession.entryId.startsWith('tmp-')) {
      void supabase
        .from('time_entries')
        .update({ idle_reason: reason })
        .eq('id', activeSession.entryId)
        .eq('tenant_id', tenantId);
    }
  };

  const resumeWork = () => {
    if (!currentUser || !activeSession || !activeSession.paused) return;
    const opId = currentUser.id;
    setActiveSessionsByOperator((prev) => ({
      ...prev,
      [opId]: {
        ...activeSession,
        startedAtMs: Date.now(),
        paused: false,
        pauseReason: undefined,
      },
    }));

    setEntries((prev) =>
      prev.map((item) =>
        item.id === activeSession.entryId ? { ...item, status: 'em_andamento' } : item,
      ),
    );
  };

  const finishWork = (observacao?: string, temFoto?: boolean) => {
    if (!currentUser || !activeSession) return;
    const opId = currentUser.id;
    finishCurrentSessionInternal(activeSession, observacao, temFoto);
    setActiveSessionsByOperator((prev) => {
      const next = { ...prev };
      delete next[opId];
      return next;
    });
  };

  const addManualEntry = (payload: {
    projectId: string;
    stageId: string;
    machineId?: string;
    inicio: string;
    fim: string;
    duracaoMinutos: number;
    observacao?: string;
  }) => {
    if (!currentUser || !tenantId) return;
    const today = new Date().toISOString().slice(0, 10);
    const stageName = stages.find((s) => s.id === payload.stageId)?.nome ?? payload.stageId;
    const hours = Number((payload.duracaoMinutos / 60).toFixed(2));
    const tempId = `tmp-manual-${Date.now()}`;

    const entry: TimeEntry = {
      id: tempId,
      operatorId: currentUser.id,
      projectId: payload.projectId,
      stageId: payload.stageId,
      machineId: payload.machineId,
      data: today,
      inicio: payload.inicio,
      fim: payload.fim,
      duracaoMinutos: payload.duracaoMinutos,
      status: 'pendente',
      origem: 'manual',
      observacao: payload.observacao?.trim() || 'Lançamento manual aguardando aprovação.',
      sincronizado: false,
    };
    setEntries((prev) => [entry, ...prev]);

    if (supabase && !offlineMode) {
      void supabase
        .from('time_entries')
        .insert({
          tenant_id: tenantId,
          project_id: payload.projectId,
          user_id: currentUser.id,
          stage_name: stageName,
          entry_type: 'normal',
          started_at: `${today}T${payload.inicio}:00`,
          ended_at: `${today}T${payload.fim}:00`,
          hours,
          approval_status: 'pending_approval',
        })
        .select('id')
        .single()
        .then(({ data, error }) => {
          if (error) {
            setSyncError(error.message);
            return;
          }
          if (data?.id) {
            setEntries((prev) =>
              prev.map((e) => (e.id === tempId ? { ...e, id: data.id, sincronizado: true } : e)),
            );
          }
        });
    }
  };

  const addMaterialRequisition = (projectId: string, materialId: string, quantidade: number) => {
    if (!currentUser || quantidade <= 0) return;
    const req: MaterialRequisition = {
      id: `req-${Date.now()}`,
      projectId,
      materialId,
      quantidade,
      operadorNome: currentUser.nome,
      horario: formatClock(new Date()),
      sincronizado: !offlineMode,
    };
    setRequisitions((prev) => [req, ...prev]);
    const targetMat = materials.find((mat) => mat.id === materialId);
    const nextStock = Math.max(0, (targetMat?.estoqueAtual ?? 0) - quantidade);

    setMaterials((prev) =>
      prev.map((mat) =>
        mat.id === materialId
          ? { ...mat, estoqueAtual: nextStock }
          : mat,
      ),
    );

    if (supabase && tenantId && !offlineMode) {
      void supabase
        .from('materials')
        .update({ current_stock: nextStock })
        .eq('id', materialId)
        .eq('tenant_id', tenantId);

      void supabase
        .from('materials')
        .select('average_cost')
        .eq('id', materialId)
        .maybeSingle()
        .then(({ data }) => {
          const unitCost = Number(data?.average_cost ?? 0);
          void supabase.from('material_requisitions').insert({
            tenant_id: tenantId,
            project_id: projectId,
            material_id: materialId,
            user_id: currentUser.id,
            quantity: quantidade,
            unit_cost: unitCost,
            total_cost: Number((unitCost * quantidade).toFixed(2)),
          });
        });
    }
  };

  return (
    <AppStateContext.Provider
      value={{
        session,
        authLoading,
        profileReady,
        dataLoading,
        syncError,
        tenantId,
        companyName,
        companyLogoUrl,
        isTotemAccount,
        operators,
        currentUser,
        projects,
        stages,
        machines,
        materials,
        entries,
        requisitions,
        activeSession,
        activeSessionsByOperator,
        offlineMode,
        pendingSyncCount,
        login,
        verifyAndSelectOperator,
        lockTotem,
        quickLogin,
        logout,
        toggleOfflineMode,
        syncNow,
        startWork,
        pauseWork,
        resumeWork,
        finishWork,
        addManualEntry,
        addMaterialRequisition,
      }}>
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState deve ser usado dentro de AppStateProvider');
  }
  return ctx;
}
