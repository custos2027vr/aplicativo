"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ClockCheck,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Package,
  PieChart,
  RefreshCw,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";

import { useDashboard } from "@/context/dashboard-context";
import { ROLE_LABELS, ROLES_WITH_SALARY_ACCESS } from "@/lib/mock-data";

const NAV_ITEMS = [
  { href: "/", label: "Painel Gerencial", icon: LayoutDashboard },
  { href: "/projetos/visao-geral", label: "Indicadores", icon: PieChart },
  { href: "/apontamentos", label: "Apontamentos", icon: ClockCheck },
  { href: "/projetos", label: "Projetos", icon: FolderKanban },
  { href: "/materiais", label: "Materiais", icon: Package },
  { href: "/usuarios", label: "Usuários", icon: Users },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

function AuthGate() {
  const { signIn, signUp, sendPasswordReset } = useDashboard();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<{ type: "err" | "ok"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    if (mode === "login") {
      const res = await signIn(email.trim(), password);
      if (!res.ok) setFeedback({ type: "err", text: res.error ?? "Falha no login." });
    } else {
      const res = await signUp(email.trim(), password);
      if (!res.ok) {
        setFeedback({ type: "err", text: res.error ?? "Falha ao criar conta." });
      } else if (res.message) {
        setFeedback({ type: "ok", text: res.message });
      }
    }
    setBusy(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-white p-4 text-slate-900">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1e3a5f] text-lg font-black text-white">
              C
            </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Cost Control</h1>
            <p className="text-xs text-slate-500">
              Acesso multi-empresa
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setFeedback(null);
            }}
            className={`rounded-lg py-2 transition ${
              mode === "login" ? "bg-[#1e3a5f] text-white" : "text-slate-600"
            }`}
          >
            Entrar
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setFeedback(null);
            }}
            className={`rounded-lg py-2 transition ${
              mode === "signup" ? "bg-[#1e3a5f] text-white" : "text-slate-600"
            }`}
          >
            Criar Conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1 text-xs font-bold text-slate-700">
            E-mail
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="diretor@suaempresa.com.br"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500"
            />
          </label>
          <label className="block space-y-1 text-xs font-bold text-slate-700">
            Senha
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500"
            />
          </label>

          {feedback ? (
            <p
              className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                feedback.type === "err"
                  ? "bg-rose-50 text-rose-700"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {feedback.text}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#1e3a5f] py-3 text-sm font-extrabold text-white transition hover:bg-[#0f2540] disabled:opacity-60"
          >
            {busy
              ? "Aguarde..."
              : mode === "login"
                ? "Entrar"
                : "Criar Conta"}
          </button>

          {mode === "login" ? (
            <button
              type="button"
              onClick={() => {
                if (!email.trim()) {
                  setFeedback({
                    type: "err",
                    text: "Digite seu e-mail acima para receber o link de recuperação.",
                  });
                  return;
                }
                void sendPasswordReset(email).then((res) => {
                  setFeedback(
                    res.ok
                      ? {
                          type: "ok",
                          text: "Enviamos um e-mail com o link para redefinir sua senha.",
                        }
                      : { type: "err", text: res.error ?? "Erro ao enviar e-mail." }
                  );
                });
              }}
              className="w-full text-center text-xs font-semibold text-blue-600 hover:underline"
            >
              Esqueci minha senha
            </button>
          ) : null}
        </form>
      </div>
    </div>
  );
}

function OnboardingGate() {
  const { bootstrapTenant, signOut } = useDashboard();
  const [legalName, setLegalName] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [fullName, setFullName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await bootstrapTenant({ legalName, cnpj, fullName });
    if (!res.ok) setErr(res.error ?? "Erro ao criar empresa.");
    setBusy(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-slate-100">
      <div className="w-full max-w-md space-y-5 rounded-3xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold">Cadastrar sua Empresa</h1>
            <p className="text-xs text-slate-400">
              Seus dados ficarão isolados em um tenant exclusivo.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1 text-xs font-bold text-slate-300">
            Razão Social / Nome da Empresa
            <input
              required
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="Ex.: Metalúrgica Exemplo Ltda"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </label>
          <label className="block space-y-1 text-xs font-bold text-slate-300">
            CNPJ
            <input
              required
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              placeholder="00.000.000/0001-00"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-emerald-500"
            />
          </label>
          <label className="block space-y-1 text-xs font-bold text-slate-300">
            Seu Nome Completo (Administrador)
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex.: Maria Souza"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
            />
          </label>

          {err ? (
            <p className="rounded-xl bg-rose-950/70 px-3 py-2 text-xs font-semibold text-rose-300">
              {err}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {busy ? "Criando empresa..." : "Iniciar meu Painel"}
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full rounded-xl border border-slate-700 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-800"
          >
            Sair
          </button>
        </form>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    session,
    authLoading,
    dataLoading,
    needsOnboarding,
    error,
    clearError,
    tenant,
    currentDbUser,
    activeRole,
    entries,
    refreshData,
    signOut,
  } = useDashboard();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm font-semibold text-slate-300">
        Conectando...
      </div>
    );
  }

  if (!session) return <AuthGate />;
  if (needsOnboarding) return <OnboardingGate />;

  const pendingCount = entries.filter(
    (e) => e.status === "pendente" || e.status === "revisao"
  ).length;
  const canSeeSalary = ROLES_WITH_SALARY_ACCESS.includes(activeRole);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:flex">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5 dark:border-slate-800">
          {tenant?.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tenant.logo_url}
              alt={tenant.legal_name}
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white object-contain p-0.5 dark:border-slate-700"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-sm font-black text-white">
              C
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-tight">
              {tenant?.legal_name ?? "Custos Web"}
            </p>
            <p className="truncate text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              Conectado
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/projetos"
                  ? pathname === "/projetos" ||
                    (pathname.startsWith("/projetos/") &&
                      !pathname.startsWith("/projetos/visao-geral"))
                  : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#1e3a5f] text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {item.href === "/apontamentos" && pendingCount > 0 ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
                    }`}
                  >
                    {pendingCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-slate-800">
          <div className="rounded-xl bg-emerald-50 p-3 text-xs dark:bg-emerald-950/40">
            <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Isolamento RLS Ativo
            </div>
            <p className="mt-1 truncate text-emerald-700 dark:text-emerald-300">
              {currentDbUser?.full_name} • {ROLE_LABELS[activeRole]}
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
          <div>
            <h1 className="text-base font-extrabold tracking-tight">
              {NAV_ITEMS.find((n) =>
                n.href === "/" ? pathname === "/" : pathname.startsWith(n.href)
              )?.label ?? "Dashboard"}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Perfil: <strong>{ROLE_LABELS[activeRole]}</strong> • Sigilo salarial:{" "}
              <span className={canSeeSalary ? "text-emerald-600 font-semibold" : "text-amber-600 font-semibold"}>
                {canSeeSalary ? "liberado" : "oculto (LGPD)"}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => void refreshData()}
              disabled={dataLoading}
              title="Atualizar dados"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${dataLoading ? "animate-spin" : ""}`} />
              Atualizar
            </button>
            <button
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </header>

        {error ? (
          <div className="mx-4 mt-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-200 sm:mx-6">
            <span>{error}</span>
            <button onClick={clearError} className="underline">
              Fechar
            </button>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
