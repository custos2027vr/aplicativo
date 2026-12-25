"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";
import {
  calcularCustoHora,
  ROLES_WITH_SALARY_ACCESS,
  type ApontamentoStatus,
  type AuditLog,
  type DashboardProject,
  type DashboardTimeEntry,
  type DashboardUser,
  type ProjectStatus,
  type UserRole,
  type VinculoType,
} from "@/lib/mock-data";
import { getSupabaseClient } from "@/lib/supabase";

type TenantRow = Database["public"]["Tables"]["tenants"]["Row"];
type DbUserRow = Database["public"]["Tables"]["users"]["Row"];
export type DashboardMaterial = Database["public"]["Tables"]["materials"]["Row"];
export type DashboardRequisition = Database["public"]["Tables"]["material_requisitions"]["Row"];

interface NewUserPayload {
  matricula: string;
  pin: string;
  email?: string;
  password?: string;
  nome: string;
  cargo: string;
  setor: string;
  role: UserRole;
  vinculo: VinculoType;
  salarioMensal: number;
  dailyWorkHours?: number;
  overtimeMultiplier?: number;
}

interface UpdateUserPayload {
  matricula: string;
  nome: string;
  setor: string;
  role: UserRole;
  vinculo: VinculoType;
  email?: string;
  password?: string;
  pin?: string;
  salarioMensal?: number;
  dailyWorkHours?: number;
  overtimeMultiplier?: number;
  ativo: boolean;
}

interface NewProjectPayload {
  codigo: string;
  cliente: string;
  descricao: string;
  dueDate?: string;
  valorVendido: number;
  custoOrcado: number;
  status?: ProjectStatus;
}

interface MaterialPayload {
  code: string;
  description: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  average_cost: number;
  is_active?: boolean;
}

interface NewEntryPayload {
  userId: string;
  projectId: string;
  etapa: string;
  data: string;
  inicio: string;
  fim: string;
  duracaoMinutos: number;
  observacao?: string;
}

interface DashboardContextValue {
  session: Session | null;
  authLoading: boolean;
  dataLoading: boolean;
  needsOnboarding: boolean;
  error: string | null;
  clearError: () => void;
  tenant: TenantRow | null;
  currentDbUser: DbUserRow | null;
  activeRole: UserRole;
  users: DashboardUser[];
  projects: DashboardProject[];
  materials: DashboardMaterial[];
  requisitions: DashboardRequisition[];
  entries: DashboardTimeEntry[];
  auditLogs: AuditLog[];
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (email: string, password: string) => Promise<{ ok: boolean; error?: string; message?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  bootstrapTenant: (payload: {
    legalName: string;
    cnpj: string;
    fullName: string;
    badgeCode?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  refreshData: () => Promise<void>;
  updateCompany: (payload: {
    legal_name: string;
    cnpj: string;
    tax_regime: string;
    standard_weekly_hours: number;
    logo_url?: string | null;
  }) => Promise<{ ok: boolean; error?: string }>;
  uploadCompanyLogo: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  createUser: (payload: NewUserPayload) => Promise<{ ok: boolean; error?: string }>;
  updateUser: (id: string, payload: UpdateUserPayload) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  createProject: (payload: NewProjectPayload) => Promise<void>;
  updateProject: (id: string, payload: NewProjectPayload) => Promise<void>;
  archiveProject: (id: string, archive: boolean) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  createMaterial: (payload: MaterialPayload) => Promise<void>;
  updateMaterial: (id: string, payload: MaterialPayload) => Promise<void>;
  deleteMaterial: (id: string) => Promise<void>;
  setEntryStatus: (id: string, status: ApontamentoStatus) => Promise<void>;
  updateEntry: (
    id: string,
    updates: Partial<Pick<DashboardTimeEntry, "inicio" | "fim" | "duracaoMinutos" | "etapa" | "observacao" | "status">>
  ) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  createEntry: (payload: NewEntryPayload) => Promise<void>;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

function mapApprovalToUi(status: string): ApontamentoStatus {
  if (status === "approved") return "aprovado";
  if (status === "rejected") return "rejeitado";
  if (status === "open") return "revisao";
  return "pendente";
}

function mapUiToApproval(status: ApontamentoStatus): string {
  if (status === "aprovado") return "approved";
  if (status === "rejeitado") return "rejected";
  if (status === "revisao") return "open";
  return "pending_approval";
}

function extractTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function extractDate(iso: string): string {
  return iso.slice(0, 10);
}

function getErrMessage(err: unknown, fallback: string): string {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === "object" && err !== null && "message" in err
        ? String((err as { message: unknown }).message)
        : fallback;

  if (raw.includes("projects_tenant_id_project_code_key")) {
    return "Já existe um projeto com este código nesta empresa. Escolha outro código ou edite o projeto existente.";
  }
  if (raw.includes("materials_tenant_id_code_key")) {
    return "Já existe um material com este código nesta empresa.";
  }
  if (raw.includes("tenants_cnpj_key")) {
    return "Já existe uma empresa cadastrada com este CNPJ.";
  }
  if (raw.includes("duplicate key value")) {
    return "Já existe um registro com esses dados únicos nesta empresa.";
  }
  return raw;
}

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const supabase = getSupabaseClient();

  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(supabase));
  const [dataLoading, setDataLoading] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [tenant, setTenant] = useState<TenantRow | null>(null);
  const [currentDbUser, setCurrentDbUser] = useState<DbUserRow | null>(null);
  const [users, setUsers] = useState<DashboardUser[]>([]);
  const [projects, setProjects] = useState<DashboardProject[]>([]);
  const [materials, setMaterials] = useState<DashboardMaterial[]>([]);
  const [requisitions, setRequisitions] = useState<DashboardRequisition[]>([]);
  const [entries, setEntries] = useState<DashboardTimeEntry[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const activeRole = (currentDbUser?.role as UserRole) ?? "operador";
  const clearError = () => setError(null);

  const loadTenantData = useCallback(async (activeSession: Session | null) => {
    if (!supabase || !activeSession) {
      setTenant(null);
      setCurrentDbUser(null);
      setUsers([]);
      setProjects([]);
      setMaterials([]);
      setRequisitions([]);
      setEntries([]);
      setAuditLogs([]);
      setNeedsOnboarding(false);
      return;
    }

    setDataLoading(true);
    setError(null);
    try {
      const { data: me, error: meErr } = await supabase
        .from("users")
        .select("*")
        .eq("auth_user_id", activeSession.user.id)
        .eq("is_active", true)
        .maybeSingle();

      if (meErr) throw meErr;

      if (!me) {
        setCurrentDbUser(null);
        setTenant(null);
        setNeedsOnboarding(true);
        return;
      }

      setCurrentDbUser(me);
      setNeedsOnboarding(false);

      const canSeeSalary = ROLES_WITH_SALARY_ACCESS.includes(me.role as UserRole);

      const [tenantRes, usersRes, projectsRes, materialsRes, reqsRes, entriesRes, auditRes, ratesRes] =
        await Promise.all([
          supabase.from("tenants").select("*").eq("id", me.tenant_id).maybeSingle(),
          supabase
            .from("users")
            .select("*")
            .eq("tenant_id", me.tenant_id)
            .order("created_at", { ascending: false }),
          supabase
            .from("projects")
            .select("*")
            .eq("tenant_id", me.tenant_id)
            .order("created_at", { ascending: false }),
          supabase
            .from("materials")
            .select("*")
            .eq("tenant_id", me.tenant_id)
            .order("code", { ascending: true }),
          supabase
            .from("material_requisitions")
            .select("*")
            .eq("tenant_id", me.tenant_id)
            .order("created_at", { ascending: false }),
          supabase
            .from("time_entries")
            .select("*")
            .eq("tenant_id", me.tenant_id)
            .order("started_at", { ascending: false }),
          supabase
            .from("audit_logs")
            .select("*")
            .eq("tenant_id", me.tenant_id)
            .order("created_at", { ascending: false })
            .limit(20),
          canSeeSalary
            ? supabase
                .from("employee_cost_rates")
                .select("*")
                .eq("tenant_id", me.tenant_id)
                .is("valid_to", null)
            : Promise.resolve({ data: [], error: null }),
        ]);

      if (tenantRes.data) setTenant(tenantRes.data);
      setMaterials(materialsRes.data ?? []);
      setRequisitions(reqsRes.data ?? []);

      const rateByUserId = new Map<string, { salary: number; hourly: number }>();
      for (const r of ratesRes.data ?? []) {
        rateByUserId.set(r.user_id, {
          salary: Number(r.monthly_base_salary),
          hourly: Number(r.hourly_cost),
        });
      }

      const mappedUsers: DashboardUser[] = (usersRes.data ?? []).map((u) => {
        const rate = rateByUserId.get(u.id);
        return {
          id: u.id,
          matricula: u.badge_code,
          pin: u.has_pin ? "••••" : "",
          hasPin: Boolean(u.has_pin),
          email: u.email,
          nome: u.full_name,
          cargo: u.role,
          setor: u.sector_name ?? "Geral",
          role: u.role as UserRole,
          vinculo: "CLT",
          salarioMensal: rate?.salary ?? 0,
          custoHoraReal: rate?.hourly ?? 0,
          dailyWorkHours: Number(u.daily_work_hours ?? 8.8),
          overtimeMultiplier: Number(u.overtime_multiplier ?? 1.5),
          ativo: u.is_active,
        };
      });
      setUsers(mappedUsers);

      const rawEntries = entriesRes.data ?? [];
      const hoursByProject = new Map<string, number>();
      const costByProject = new Map<string, number>();
      for (const e of rawEntries) {
        if (e.approval_status === "rejected") continue;
        hoursByProject.set(
          e.project_id,
          (hoursByProject.get(e.project_id) ?? 0) + Number(e.hours)
        );
        costByProject.set(
          e.project_id,
          (costByProject.get(e.project_id) ?? 0) + Number(e.calculated_cost)
        );
      }

      const matCostByProject = new Map<string, number>();
      for (const rq of reqsRes.data ?? []) {
        matCostByProject.set(
          rq.project_id,
          (matCostByProject.get(rq.project_id) ?? 0) + Number(rq.total_cost)
        );
      }

      const mappedProjects: DashboardProject[] = (projectsRes.data ?? []).map((p) => {
        const sold = Number(p.sold_value);
        const budgeted = Number(p.budgeted_cost);
        const realCost = Number(
          ((costByProject.get(p.id) ?? 0) + (matCostByProject.get(p.id) ?? 0)).toFixed(2)
        );
        const realHours = Number((hoursByProject.get(p.id) ?? 0).toFixed(2));
        return {
          id: p.id,
          codigo: p.project_code,
          cliente: p.client_name,
          descricao: p.description ?? p.project_code,
          setorAtual: "Produção",
          status:
            p.status === "atrasado"
              ? "atrasado"
              : p.status === "concluido"
                ? "concluido"
                : p.status === "arquivado"
                  ? "arquivado"
                  : p.status === "a_entregar"
                    ? "a_entregar"
                    : "em_execucao",
          entregaPrevista: p.due_date ?? "—",
          areaM2: 0,
          diasFabrica: 0,
          valorVendido: sold,
          custoOrcado: budgeted,
          custoReal: realCost,
          horasOrcadas: budgeted > 0 ? Math.max(10, Math.round(budgeted / 65)) : 100,
          horasRealizadas: realHours,
          lucroLiquidoOrcado: Number((sold - budgeted).toFixed(2)),
          lucroLiquidoReal: Number((sold - realCost).toFixed(2)),
        };
      });
      setProjects(mappedProjects);

      const mappedEntries: DashboardTimeEntry[] = rawEntries.map((e) => ({
        id: e.id,
        userId: e.user_id,
        projectId: e.project_id,
        etapa: e.stage_name,
        data: extractDate(e.started_at),
        inicio: extractTime(e.started_at),
        fim: extractTime(e.ended_at),
        duracaoMinutos: Math.round(Number(e.hours) * 60),
        origem: e.entry_type === "overtime" ? "app_manual" : "app_cronometro",
        status: mapApprovalToUi(e.approval_status),
        motivoParada: e.idle_reason ?? undefined,
        horaExtra: e.entry_type === "overtime",
        calculatedCost: Number(e.calculated_cost),
      }));
      setEntries(mappedEntries);

      const mappedLogs: AuditLog[] = (auditRes.data ?? []).map((l) => ({
        id: l.id,
        timestamp: extractTime(l.created_at),
        autor: l.entity,
        acao: l.action,
        detalhe: l.entity_id ? `ID: ${l.entity_id.slice(0, 8)}` : "",
      }));
      setAuditLogs(mappedLogs);
    } catch (err) {
      const msg = getErrMessage(err, "Erro ao carregar dados.");
      console.error("[Custos Web] loadTenantData error:", err);
      setError(msg);
    } finally {
      setDataLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthLoading(false);
      void loadTenantData(data.session);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      void loadTenantData(nextSession);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [supabase, loadTenantData]);

  const refreshData = useCallback(async () => {
    await loadTenantData(session);
  }, [loadTenantData, session]);

  const logAudit = async (action: string, entity: string, entityId?: string) => {
    if (!supabase || !currentDbUser) return;
    await supabase.from("audit_logs").insert({
      tenant_id: currentDbUser.tenant_id,
      actor_user_id: currentDbUser.id,
      action,
      entity,
      entity_id: entityId ?? null,
    });
  };

  const signIn = async (email: string, password: string) => {
    if (!supabase) return { ok: false, error: "Serviço indisponível." };
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) return { ok: false, error: err.message };
    return { ok: true };
  };

  const signUp = async (email: string, password: string) => {
    if (!supabase) return { ok: false, error: "Serviço indisponível." };
    const { data, error: err } = await supabase.auth.signUp({ email, password });
    if (err) return { ok: false, error: err.message };
    if (!data.session) {
      return {
        ok: true,
        message: "Conta criada! Verifique seu e-mail para confirmar o cadastro e depois faça login.",
      };
    }
    return { ok: true };
  };

  const sendPasswordReset = async (email: string) => {
    if (!supabase) return { ok: false, error: "Serviço indisponível." };
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (err) return { ok: false, error: err.message };
    return { ok: true };
  };

  const signOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  };

  const bootstrapTenant = async (payload: {
    legalName: string;
    cnpj: string;
    fullName: string;
    badgeCode?: string;
  }) => {
    if (!supabase) return { ok: false, error: "Serviço indisponível." };
    const { error: err } = await supabase.rpc("bootstrap_tenant", {
      p_legal_name: payload.legalName,
      p_cnpj: payload.cnpj,
      p_full_name: payload.fullName,
      p_badge_code: payload.badgeCode ?? "0001",
    });
    if (err) return { ok: false, error: err.message };
    await loadTenantData(session);
    return { ok: true };
  };

  const upsertUserSalary = async (
    userId: string,
    salarioMensal: number,
    vinculo: VinculoType
  ) => {
    if (!supabase || !currentDbUser || !ROLES_WITH_SALARY_ACCESS.includes(activeRole)) return;
    if (salarioMensal <= 0) return;

    const hourly = calcularCustoHora(salarioMensal, vinculo);
    const annual = Number((hourly * 1950).toFixed(2));
    const today = new Date().toISOString().slice(0, 10);

    await supabase
      .from("employee_cost_rates")
      .update({ valid_to: today })
      .eq("tenant_id", currentDbUser.tenant_id)
      .eq("user_id", userId)
      .is("valid_to", null);

    await supabase.from("employee_cost_rates").insert({
      tenant_id: currentDbUser.tenant_id,
      user_id: userId,
      monthly_base_salary: salarioMensal,
      annual_total_cost: annual,
      annual_available_hours: 1950,
      hourly_cost: hourly,
      valid_from: today,
    });
  };

  const updateCompany = async (payload: {
    legal_name: string;
    cnpj: string;
    tax_regime: string;
    standard_weekly_hours: number;
    logo_url?: string | null;
  }) => {
    if (!supabase || !currentDbUser) return { ok: false, error: "Sem sessão." };
    const { error: err } = await supabase
      .from("tenants")
      .update(payload)
      .eq("id", currentDbUser.tenant_id);
    if (err) {
      const msg = getErrMessage(err, "Erro ao salvar empresa.");
      setError(msg);
      return { ok: false, error: msg };
    }
    await logAudit("Configurações da empresa atualizadas", "tenants", currentDbUser.tenant_id);
    await refreshData();
    return { ok: true };
  };

  const uploadCompanyLogo = async (file: File) => {
    if (!supabase || !currentDbUser) return { ok: false, error: "Sem sessão." };
    const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${currentDbUser.tenant_id}/logo.${ext}`;

    const { error: upErr } = await supabase.storage
      .from("company-logos")
      .upload(path, file, { upsert: true, contentType: file.type });

    if (upErr) {
      const msg = getErrMessage(upErr, "Erro ao enviar logo.");
      setError(msg);
      return { ok: false, error: msg };
    }

    const { data: pub } = supabase.storage.from("company-logos").getPublicUrl(path);
    const cacheBustedUrl = `${pub.publicUrl}?t=${Date.now()}`;

    const { error: dbErr } = await supabase
      .from("tenants")
      .update({ logo_url: cacheBustedUrl })
      .eq("id", currentDbUser.tenant_id);

    if (dbErr) {
      const msg = getErrMessage(dbErr, "Erro ao salvar URL do logo.");
      setError(msg);
      return { ok: false, error: msg };
    }

    await refreshData();
    return { ok: true, url: cacheBustedUrl };
  };

  const createUser = async (payload: NewUserPayload) => {
    if (!supabase || !currentDbUser) return { ok: false, error: "Sem sessão." };

    let createdAuthId: string | null = null;
    if (payload.email?.trim() && payload.password) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";
      const secondary = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { data: authData, error: authErr } = await secondary.auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
      });
      if (authErr) {
        const msg = getErrMessage(authErr, "Erro ao criar login (e-mail/senha).");
        setError(msg);
        return { ok: false, error: msg };
      }
      createdAuthId = authData.user?.id ?? null;
    }

    const { data: inserted, error: err } = await supabase
      .from("users")
      .insert({
        tenant_id: currentDbUser.tenant_id,
        auth_user_id: createdAuthId,
        email: payload.email?.trim() || null,
        full_name: payload.nome,
        badge_code: payload.matricula,
        pin_or_password_hash: "pending_pin",
        role: payload.role,
        sector_name: payload.setor,
        daily_work_hours: payload.dailyWorkHours ?? 8.8,
        overtime_multiplier: payload.overtimeMultiplier ?? 1.5,
        is_active: true,
      })
      .select()
      .single();

    if (err) {
      const msg = getErrMessage(err, "Erro ao criar usuário.");
      setError(msg);
      return { ok: false, error: msg };
    }

    if (inserted && payload.role !== "totem" && payload.pin?.trim().length >= 4) {
      await supabase.rpc("set_user_pin", {
        p_user_id: inserted.id,
        p_pin: payload.pin.trim(),
      });
    }

    if (inserted && payload.role !== "totem") {
      await upsertUserSalary(inserted.id, payload.salarioMensal, payload.vinculo);
    }

    await logAudit("Usuário criado", "users", inserted?.id);
    await refreshData();
    return { ok: true };
  };

  const updateUser = async (id: string, payload: UpdateUserPayload) => {
    if (!supabase || !currentDbUser) return;

    let linkedAuthId: string | null = null;
    if (payload.email?.trim() && payload.password) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";
      const secondary = createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { data: authData, error: authErr } = await secondary.auth.signUp({
        email: payload.email.trim(),
        password: payload.password,
      });
      if (authErr) {
        setError(getErrMessage(authErr, "Erro ao criar login (e-mail/senha)."));
        return;
      }
      linkedAuthId = authData.user?.id ?? null;
    }

    const dbUpdates: Database["public"]["Tables"]["users"]["Update"] = {
      full_name: payload.nome,
      badge_code: payload.matricula,
      sector_name: payload.setor,
      role: payload.role,
      daily_work_hours: payload.dailyWorkHours ?? 8.8,
      overtime_multiplier: payload.overtimeMultiplier ?? 1.5,
      is_active: payload.ativo,
    };
    if (payload.email?.trim()) dbUpdates.email = payload.email.trim();
    if (linkedAuthId) dbUpdates.auth_user_id = linkedAuthId;

    const { error: err } = await supabase
      .from("users")
      .update(dbUpdates)
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);

    if (err) {
      setError(getErrMessage(err, "Erro ao atualizar usuário."));
      return;
    }

    if (payload.role !== "totem" && payload.pin && payload.pin.trim().length >= 4) {
      await supabase.rpc("set_user_pin", {
        p_user_id: id,
        p_pin: payload.pin.trim(),
      });
    }

    if (
      payload.role !== "totem" &&
      typeof payload.salarioMensal === "number" &&
      payload.salarioMensal > 0
    ) {
      await upsertUserSalary(id, payload.salarioMensal, payload.vinculo);
    }

    await logAudit("Usuário editado", "users", id);
    await refreshData();
  };

  const deleteUser = async (id: string) => {
    if (!supabase || !currentDbUser) return;
    const { error: err } = await supabase
      .from("users")
      .delete()
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);
    if (err) {
      setError(getErrMessage(err, "Erro ao excluir usuário."));
      return;
    }
    await logAudit("Usuário excluído", "users", id);
    await refreshData();
  };

  const createProject = async (payload: NewProjectPayload) => {
    if (!supabase || !currentDbUser) return;
    const { data: inserted, error: err } = await supabase
      .from("projects")
      .insert({
        tenant_id: currentDbUser.tenant_id,
        project_code: payload.codigo,
        client_name: payload.cliente,
        description: payload.descricao,
        sold_value: payload.valorVendido,
        budgeted_cost: payload.custoOrcado,
        due_date: payload.dueDate || null,
        status: payload.status ?? "em_execucao",
      })
      .select()
      .single();

    if (err) {
      setError(getErrMessage(err, "Erro ao criar projeto."));
      return;
    }
    await logAudit("Projeto criado", "projects", inserted?.id);
    await refreshData();
  };

  const updateProject = async (id: string, payload: NewProjectPayload) => {
    if (!supabase || !currentDbUser) return;
    const { error: err } = await supabase
      .from("projects")
      .update({
        project_code: payload.codigo,
        client_name: payload.cliente,
        description: payload.descricao,
        sold_value: payload.valorVendido,
        budgeted_cost: payload.custoOrcado,
        due_date: payload.dueDate || null,
        status: payload.status ?? "em_execucao",
      })
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);

    if (err) {
      setError(getErrMessage(err, "Erro ao atualizar projeto."));
      return;
    }
    await logAudit("Projeto editado", "projects", id);
    await refreshData();
  };

  const archiveProject = async (id: string, archive: boolean) => {
    if (!supabase || !currentDbUser) return;
    const nextStatus = archive ? "arquivado" : "concluido";
    const { error: err } = await supabase
      .from("projects")
      .update({ status: nextStatus })
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);
    if (err) {
      setError(getErrMessage(err, "Erro ao arquivar projeto."));
      return;
    }
    await logAudit(archive ? "Projeto arquivado" : "Projeto desarquivado", "projects", id);
    await refreshData();
  };

  const deleteProject = async (id: string) => {
    if (!supabase || !currentDbUser) return;
    // Remove apontamentos e requisições vinculados ao projeto antes de excluir
    await supabase
      .from("time_entries")
      .delete()
      .eq("project_id", id)
      .eq("tenant_id", currentDbUser.tenant_id);
    await supabase
      .from("material_requisitions")
      .delete()
      .eq("project_id", id)
      .eq("tenant_id", currentDbUser.tenant_id);

    const { error: err } = await supabase
      .from("projects")
      .delete()
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);
    if (err) {
      setError(getErrMessage(err, "Erro ao excluir projeto."));
      return;
    }
    await logAudit("Projeto excluído", "projects", id);
    await refreshData();
  };

  const createMaterial = async (payload: MaterialPayload) => {
    if (!supabase || !currentDbUser) return;
    const { data: inserted, error: err } = await supabase
      .from("materials")
      .insert({
        tenant_id: currentDbUser.tenant_id,
        code: payload.code,
        description: payload.description,
        unit: payload.unit,
        current_stock: payload.current_stock,
        min_stock: payload.min_stock,
        average_cost: payload.average_cost,
        is_active: payload.is_active ?? true,
      })
      .select()
      .single();

    if (err) {
      setError(getErrMessage(err, "Erro ao criar material."));
      return;
    }
    await logAudit("Material criado", "materials", inserted?.id);
    await refreshData();
  };

  const updateMaterial = async (id: string, payload: MaterialPayload) => {
    if (!supabase || !currentDbUser) return;
    const { error: err } = await supabase
      .from("materials")
      .update({
        code: payload.code,
        description: payload.description,
        unit: payload.unit,
        current_stock: payload.current_stock,
        min_stock: payload.min_stock,
        average_cost: payload.average_cost,
        is_active: payload.is_active ?? true,
      })
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);

    if (err) {
      setError(getErrMessage(err, "Erro ao atualizar material."));
      return;
    }
    await logAudit("Material editado", "materials", id);
    await refreshData();
  };

  const deleteMaterial = async (id: string) => {
    if (!supabase || !currentDbUser) return;
    const { error: err } = await supabase
      .from("materials")
      .delete()
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);

    if (err) {
      setError(getErrMessage(err, "Erro ao excluir material."));
      return;
    }
    await logAudit("Material excluído", "materials", id);
    await refreshData();
  };

  const setEntryStatus = async (id: string, status: ApontamentoStatus) => {
    if (!supabase || !currentDbUser) return;
    const dbStatus = mapUiToApproval(status);
    const { error: err } = await supabase
      .from("time_entries")
      .update({
        approval_status: dbStatus,
        approved_by: currentDbUser.id,
        approved_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);
    if (err) {
      setError(getErrMessage(err, "Erro ao atualizar status."));
      return;
    }
    await logAudit(`Apontamento ${status}`, "time_entries", id);
    await refreshData();
  };

  const updateEntry = async (
    id: string,
    updates: Partial<
      Pick<DashboardTimeEntry, "inicio" | "fim" | "duracaoMinutos" | "etapa" | "observacao" | "status">
    >
  ) => {
    if (!supabase || !currentDbUser) return;
    const existing = entries.find((e) => e.id === id);
    const dateStr = existing?.data ?? new Date().toISOString().slice(0, 10);
    const dbUpdates: Database["public"]["Tables"]["time_entries"]["Update"] = {};
    if (updates.inicio) dbUpdates.started_at = `${dateStr}T${updates.inicio}:00`;
    if (updates.fim) dbUpdates.ended_at = `${dateStr}T${updates.fim}:00`;
    if (typeof updates.duracaoMinutos === "number") {
      dbUpdates.hours = Number((updates.duracaoMinutos / 60).toFixed(2));
    }
    if (updates.etapa) dbUpdates.stage_name = updates.etapa;
    if (updates.status) dbUpdates.approval_status = mapUiToApproval(updates.status);

    const { error: err } = await supabase
      .from("time_entries")
      .update(dbUpdates)
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);
    if (err) {
      setError(getErrMessage(err, "Erro ao editar apontamento."));
      return;
    }
    await logAudit("Apontamento editado", "time_entries", id);
    await refreshData();
  };

  const deleteEntry = async (id: string) => {
    if (!supabase || !currentDbUser) return;
    const { error: err } = await supabase
      .from("time_entries")
      .delete()
      .eq("id", id)
      .eq("tenant_id", currentDbUser.tenant_id);
    if (err) {
      setError(getErrMessage(err, "Erro ao excluir apontamento."));
      return;
    }
    await logAudit("Apontamento excluído", "time_entries", id);
    await refreshData();
  };

  const createEntry = async (payload: NewEntryPayload) => {
    if (!supabase || !currentDbUser) return;
    const hours = Number((payload.duracaoMinutos / 60).toFixed(2));
    const userObj = users.find((u) => u.id === payload.userId);
    const hourly = userObj?.custoHoraReal ?? 0;

    const { data: inserted, error: err } = await supabase
      .from("time_entries")
      .insert({
        tenant_id: currentDbUser.tenant_id,
        project_id: payload.projectId,
        user_id: payload.userId,
        stage_name: payload.etapa,
        entry_type: "normal",
        started_at: `${payload.data}T${payload.inicio}:00`,
        ended_at: `${payload.data}T${payload.fim}:00`,
        hours,
        applied_hourly_cost: hourly,
        calculated_cost: Number((hours * hourly).toFixed(2)),
        approval_status: "approved",
        approved_by: currentDbUser.id,
        approved_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (err) {
      setError(getErrMessage(err, "Erro ao criar apontamento."));
      return;
    }
    await logAudit("Apontamento manual criado", "time_entries", inserted?.id);
    await refreshData();
  };

  return (
    <DashboardContext.Provider
      value={{
        session,
        authLoading,
        dataLoading,
        needsOnboarding,
        error,
        clearError,
        tenant,
        currentDbUser,
        activeRole,
        users,
        projects,
        materials,
        requisitions,
        entries,
        auditLogs,
        signIn,
        signUp,
        sendPasswordReset,
        signOut,
        bootstrapTenant,
        refreshData,
        updateCompany,
        uploadCompanyLogo,
        createUser,
        updateUser,
        deleteUser,
        createProject,
        updateProject,
        archiveProject,
        deleteProject,
        createMaterial,
        updateMaterial,
        deleteMaterial,
        setEntryStatus,
        updateEntry,
        deleteEntry,
        createEntry,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard deve ser usado dentro de DashboardProvider");
  }
  return ctx;
}
