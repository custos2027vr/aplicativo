"use client";

import { useState } from "react";
import { Lock, Mail, Pencil, Plus, Trash2 } from "lucide-react";

import { useDashboard } from "@/context/dashboard-context";
import {
  formatBRL,
  ROLE_LABELS,
  ROLES_WITH_SALARY_ACCESS,
  SETORES,
  type DashboardUser,
  type UserRole,
  type VinculoType,
} from "@/lib/mock-data";

export default function UsuariosPage() {
  const { activeRole, users, createUser, updateUser, deleteUser, sendPasswordReset } =
    useDashboard();
  const canSeeSalary = ROLES_WITH_SALARY_ACCESS.includes(activeRole);

  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<DashboardUser | null>(null);

  const [nome, setNome] = useState("");
  const [matricula, setMatricula] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("1234");
  const [cargo, setCargo] = useState("");
  const [setor, setSetor] = useState<string>(SETORES[1]);
  const [role, setRole] = useState<UserRole>("operador");
  const [vinculo, setVinculo] = useState<VinculoType>("CLT");
  const [salario, setSalario] = useState("5500");
  const [dailyHours, setDailyHours] = useState("8.8");
  const [overtimePct, setOvertimePct] = useState("50");
  const [ativo, setAtivo] = useState(true);

  const openCreate = () => {
    setEditingUser(null);
    setNome("");
    setMatricula("");
    setEmail("");
    setPassword("");
    setPin("1234");
    setCargo("");
    setSetor(SETORES[1]);
    setRole("operador");
    setVinculo("CLT");
    setSalario("5500");
    setDailyHours("8.8");
    setOvertimePct("50");
    setAtivo(true);
    setShowModal(true);
  };

  const openEdit = (u: DashboardUser) => {
    setEditingUser(u);
    setNome(u.nome);
    setMatricula(u.matricula);
    setEmail("");
    setPassword("");
    setPin("");
    setCargo(u.cargo);
    setSetor(u.setor);
    setRole(u.role);
    setVinculo(u.vinculo);
    setSalario(u.salarioMensal > 0 ? String(u.salarioMensal) : "");
    setDailyHours(String(u.dailyWorkHours ?? 8.8));
    setOvertimePct(String(Math.round(((u.overtimeMultiplier ?? 1.5) - 1) * 100)));
    setAtivo(u.ativo);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nome.trim() || !matricula.trim()) return;
    const multiplier = 1 + (Number(overtimePct) || 50) / 100;

    if (editingUser) {
      await updateUser(editingUser.id, {
        nome: nome.trim(),
        matricula: matricula.trim(),
        setor,
        role,
        vinculo,
        email: email.trim() || undefined,
        password: password || undefined,
        pin: role === "totem" ? undefined : pin.trim() || undefined,
        salarioMensal: role === "totem" ? undefined : canSeeSalary ? Number(salario) || 0 : undefined,
        dailyWorkHours: role === "totem" ? 0 : Number(dailyHours) || 8.8,
        overtimeMultiplier: role === "totem" ? 1 : multiplier,
        ativo,
      });
    } else {
      await createUser({
        nome: nome.trim(),
        matricula: matricula.trim(),
        email: email.trim() || undefined,
        password: password || undefined,
        pin: role === "totem" ? "" : pin.trim() || "1234",
        cargo: role === "totem" ? "Totem" : cargo.trim() || "Operador",
        setor,
        role,
        vinculo,
        salarioMensal: role === "totem" ? 0 : Number(salario) || 0,
        dailyWorkHours: role === "totem" ? 0 : Number(dailyHours) || 8.8,
        overtimeMultiplier: role === "totem" ? 1 : multiplier,
      });
    }
    setShowModal(false);
    setEditingUser(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">
            Usuários e Colaboradores
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Crie, edite ou remova usuários do aplicativo mobile e do painel web.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Criar Usuário
        </button>
      </div>

      {!canSeeSalary ? (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
          <Lock className="h-4 w-4 shrink-0" />
          Salários e custo-hora individual estão ocultos para o perfil{" "}
          <strong>{ROLE_LABELS[activeRole]}</strong> (exigência de sigilo / LGPD).
        </div>
      ) : null}

      {resetFeedback ? (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span>{resetFeedback}</span>
          <button onClick={() => setResetFeedback(null)} className="underline">
            Fechar
          </button>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Matrícula</th>
              <th className="px-4 py-3">Nome / E-mail</th>
              <th className="px-4 py-3">Setor</th>
              <th className="px-4 py-3">Escala / HE</th>
              <th className="px-4 py-3">Perfil</th>
              <th className="px-4 py-3">Salário Base</th>
              <th className="px-4 py-3">Custo-hora Real</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => (
              <tr
                key={u.id}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
              >
                <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
                  {u.matricula}
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-bold">{u.nome}</p>
                  {u.email ? (
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {u.email}
                    </p>
                  ) : null}
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {u.ativo ? "Ativo" : "Inativo"} •{" "}
                    {u.role === "totem" ? (
                      <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                        Terminal de apontamento
                      </span>
                    ) : (
                      <span className={u.hasPin ? "text-emerald-600 font-semibold" : "text-amber-600"}>
                        {u.hasPin ? "PIN cadastrado" : "Sem PIN"}
                      </span>
                    )}
                  </p>
                </td>
                <td className="px-4 py-3.5 text-xs font-semibold">{u.setor}</td>
                <td className="px-4 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                  {u.role === "totem"
                    ? "—"
                    : `${u.dailyWorkHours ?? 8.8}h/dia • +${Math.round(((u.overtimeMultiplier ?? 1.5) - 1) * 100)}%`}
                </td>
                <td className="px-4 py-3.5">
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-200">
                    {ROLE_LABELS[u.role]}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-mono text-xs font-bold">
                  {u.role === "totem" ? "—" : canSeeSalary ? formatBRL(u.salarioMensal) : "••••"}
                </td>
                <td className="px-4 py-3.5 font-mono text-xs font-black text-slate-900 dark:text-white">
                  {u.role === "totem" ? "—" : canSeeSalary ? `${formatBRL(u.custoHoraReal)}/h` : "••••"}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center justify-end gap-1.5">
                    {u.email ? (
                      <button
                        onClick={() => {
                          void sendPasswordReset(u.email!).then((res) => {
                            setResetFeedback(
                              res.ok
                                ? `E-mail de recuperação de senha enviado para ${u.email}.`
                                : res.error ?? "Erro ao enviar e-mail de recuperação."
                            );
                          });
                        }}
                        title="Enviar e-mail de recuperação de senha"
                        className="rounded-lg border border-blue-200 p-2 text-blue-600 transition hover:bg-blue-50 dark:border-blue-900/50 dark:text-blue-300 dark:hover:bg-blue-950/40"
                      >
                        <Mail className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                    <button
                      onClick={() => openEdit(u)}
                      title="Editar usuário"
                      className="rounded-lg border border-slate-300 p-2 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => void deleteUser(u.id)}
                      title="Apagar usuário"
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <h3 className="text-lg font-extrabold">
              {editingUser ? "Editar Usuário" : "Criar Novo Usuário"}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300 sm:col-span-2">
                Nome completo
                <input
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Matrícula
                <input
                  required
                  value={matricula}
                  onChange={(e) => setMatricula(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              {role !== "operador" && (!editingUser || !editingUser.email) ? (
                <>
                  <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    {role === "totem" ? "E-mail de login *" : "E-mail de login (opcional)"}
                    <input
                      type="email"
                      required={role === "totem"}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="usuario@empresa.com"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    {role === "totem" ? "Senha (mín. 6 caracteres) *" : "Senha (mín. 6 caracteres)"}
                    <input
                      type="password"
                      required={role === "totem"}
                      minLength={password || role === "totem" ? 6 : undefined}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                </>
              ) : null}

              {editingUser ? (
                <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                  Status
                  <select
                    value={ativo ? "true" : "false"}
                    onChange={(e) => setAtivo(e.target.value === "true")}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="true">Ativo</option>
                    <option value="false">Inativo</option>
                  </select>
                </label>
              ) : null}

              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Setor
                <select
                  value={setor}
                  onChange={(e) => setSetor(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {SETORES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Perfil de acesso
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </label>

              {role !== "totem" ? (
                <>
                  <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    {editingUser ? "Novo PIN Totem (opcional)" : "PIN Totem (4 dígitos)"}
                    <input
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder={editingUser ? "Deixe vazio p/ manter" : "1234"}
                      inputMode="numeric"
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>

                  <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    Vínculo (cálculo custo-hora)
                    <select
                      value={vinculo}
                      onChange={(e) => setVinculo(e.target.value as VinculoType)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="CLT">CLT</option>
                      <option value="PJ">PJ</option>
                      <option value="Temporário">Temporário</option>
                    </select>
                  </label>

                  <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    Escala diária (h/dia)
                    <input
                      type="number"
                      min="1"
                      max="24"
                      step="0.1"
                      value={dailyHours}
                      onChange={(e) => setDailyHours(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>

                  <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    Adicional Hora Extra (%)
                    <input
                      type="number"
                      min="0"
                      max="300"
                      step="5"
                      value={overtimePct}
                      onChange={(e) => setOvertimePct(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>

                  {canSeeSalary ? (
                    <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                      Salário mensal (R$)
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={salario}
                        onChange={(e) => setSalario(e.target.value)}
                        placeholder="Deixe vazio p/ manter"
                        className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                      />
                    </label>
                  ) : null}
                </>
              ) : (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs font-medium text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-950/40 dark:text-indigo-200 sm:col-span-2">
                  A conta <strong>Totem</strong> é apenas o login do tablet da fábrica — não possui salário, escala, vínculo ou PIN próprio. Os operadores selecionam o próprio nome e digitam o PIN deles.
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold dark:border-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
              >
                {editingUser ? "Salvar Alterações" : "Criar Usuário"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
