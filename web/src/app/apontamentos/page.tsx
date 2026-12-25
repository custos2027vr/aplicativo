"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";

import { useDashboard } from "@/context/dashboard-context";
import {
  ETAPAS,
  formatMinutes,
  type ApontamentoStatus,
  type DashboardTimeEntry,
} from "@/lib/mock-data";

const STATUS_BADGE: Record<ApontamentoStatus, { label: string; className: string }> = {
  pendente: {
    label: "Pendente",
    className: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  },
  revisao: {
    label: "Em revisão",
    className: "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200",
  },
  aprovado: {
    label: "Aprovado",
    className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  },
  rejeitado: {
    label: "Rejeitado",
    className: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-200",
  },
};

function diffMinutes(inicio: string, fim: string): number {
  const [ih, im] = inicio.split(":").map((n) => parseInt(n, 10) || 0);
  const [fh, fm] = fim.split(":").map((n) => parseInt(n, 10) || 0);
  return Math.max(15, fh * 60 + fm - (ih * 60 + im));
}

export default function ApontamentosPage() {
  const {
    users,
    projects,
    entries,
    refreshData,
    setEntryStatus,
    updateEntry,
    deleteEntry,
    createEntry,
  } = useDashboard();

  const [filterStatus, setFilterStatus] = useState<ApontamentoStatus | "todos">("todos");
  const [search, setSearch] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);
  const [editingEntry, setEditingEntry] = useState<DashboardTimeEntry | null>(null);

  // Novo apontamento state
  const [newUserId, setNewUserId] = useState(users[0]?.id ?? "");
  const [newProjectId, setNewProjectId] = useState(projects[0]?.id ?? "");
  const [newEtapa, setNewEtapa] = useState<string>(ETAPAS[2]);
  const [newData, setNewData] = useState("2026-12-21");
  const [newInicio, setNewInicio] = useState("08:00");
  const [newFim, setNewFim] = useState("10:00");
  const [newObs, setNewObs] = useState("");

  // Edit state
  const [editInicio, setEditInicio] = useState("");
  const [editFim, setEditFim] = useState("");
  const [editObs, setEditObs] = useState("");

  // Atualização automática a cada 10s (pausa enquanto houver modal aberto)
  useEffect(() => {
    if (showNewModal || editingEntry) return;
    const interval = setInterval(() => {
      void refreshData();
    }, 10000);
    return () => clearInterval(interval);
  }, [refreshData, showNewModal, editingEntry]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filterStatus !== "todos" && entry.status !== filterStatus) return false;
      if (!q) return true;
      const u = users.find((x) => x.id === entry.userId)?.nome.toLowerCase() ?? "";
      const p = projects.find((x) => x.id === entry.projectId);
      const pText = `${p?.codigo ?? ""} ${p?.descricao ?? ""}`.toLowerCase();
      return u.includes(q) || pText.includes(q) || entry.etapa.toLowerCase().includes(q);
    });
  }, [entries, filterStatus, search, users, projects]);

  const handleOpenEdit = (entry: DashboardTimeEntry) => {
    setEditingEntry(entry);
    setEditInicio(entry.inicio);
    setEditFim(entry.fim);
    setEditObs(entry.observacao ?? "");
  };

  const handleSaveEdit = () => {
    if (!editingEntry) return;
    updateEntry(editingEntry.id, {
      inicio: editInicio,
      fim: editFim,
      duracaoMinutos: diffMinutes(editInicio, editFim),
      observacao: editObs,
    });
    setEditingEntry(null);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createEntry({
      userId: newUserId || users[0]?.id || "",
      projectId: newProjectId || projects[0]?.id || "",
      etapa: newEtapa,
      data: newData,
      inicio: newInicio,
      fim: newFim,
      duracaoMinutos: diffMinutes(newInicio, newFim),
      observacao: newObs || undefined,
    });
    setNewObs("");
    setShowNewModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">
            Gestão de Apontamentos
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Aprove, rejeite, edite ou apague marcações enviadas pelo app mobile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <RefreshCw className="h-3 w-3" />
            Auto: 10s
          </span>
          <button
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1e3a5f] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0f2540]"
          >
            <Plus className="h-4 w-4" />
            Novo Apontamento
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap gap-1.5">
          {(["todos", "pendente", "revisao", "aprovado", "rejeitado"] as const).map(
            (st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition ${
                  filterStatus === st
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {st === "todos" ? "Todos" : STATUS_BADGE[st].label}
              </button>
            )
          )}
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar colaborador, projeto ou etapa..."
          className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 sm:w-72"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Colaborador</th>
              <th className="px-4 py-3">Projeto / Etapa</th>
              <th className="px-4 py-3">Data / Horário</th>
              <th className="px-4 py-3">Duração</th>
              <th className="px-4 py-3">Origem</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {filtered.map((entry) => {
              const user = users.find((u) => u.id === entry.userId);
              const project = projects.find((p) => p.id === entry.projectId);
              const st = STATUS_BADGE[entry.status];

              return (
                <tr
                  key={entry.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-3.5">
                    <p className="font-bold">{user?.nome ?? entry.userId}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {user?.setor ?? "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {project?.codigo ?? entry.projectId}
                    </p>
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {entry.etapa}
                      {entry.motivoParada ? ` • ${entry.motivoParada}` : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs">
                    <p className="font-bold">{entry.data}</p>
                    <p className="text-slate-500">
                      {entry.inicio} → {entry.fim}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-sm font-black">
                    {formatMinutes(entry.duracaoMinutos)}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {entry.origem.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${st.className}`}
                    >
                      {st.label}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      {entry.status !== "aprovado" ? (
                        <button
                          onClick={() => setEntryStatus(entry.id, "aprovado")}
                          title="Aprovar"
                          className="rounded-lg bg-emerald-600 p-2 text-white transition hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                      {entry.status !== "rejeitado" ? (
                        <button
                          onClick={() => setEntryStatus(entry.id, "rejeitado")}
                          title="Rejeitar"
                          className="rounded-lg bg-amber-500 p-2 text-white transition hover:bg-amber-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                      <button
                        onClick={() => handleOpenEdit(entry)}
                        title="Editar"
                        className="rounded-lg border border-slate-300 p-2 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => deleteEntry(entry.id)}
                        title="Apagar"
                        className="rounded-lg border border-rose-200 p-2 text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-sm text-slate-500"
                >
                  Nenhum apontamento encontrado para este filtro.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {/* Modal Novo Apontamento */}
      {showNewModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <h3 className="text-lg font-extrabold">Novo Apontamento Manual</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Colaborador
                <select
                  value={newUserId}
                  onChange={(e) => setNewUserId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nome}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Projeto
                <select
                  value={newProjectId}
                  onChange={(e) => setNewProjectId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.codigo} — {p.descricao}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Etapa
                <select
                  value={newEtapa}
                  onChange={(e) => setNewEtapa(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  {ETAPAS.map((et) => (
                    <option key={et} value={et}>
                      {et}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Data
                <input
                  type="date"
                  value={newData}
                  onChange={(e) => setNewData(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Início
                <input
                  type="time"
                  value={newInicio}
                  onChange={(e) => setNewInicio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>

              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Fim
                <input
                  type="time"
                  value={newFim}
                  onChange={(e) => setNewFim(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
              Observação
              <input
                value={newObs}
                onChange={(e) => setNewObs(e.target.value)}
                placeholder="Motivo do lançamento..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold dark:border-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
              >
                Salvar Apontamento
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Modal Editar */}
      {editingEntry ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
            <h3 className="text-lg font-extrabold">Editar Apontamento</h3>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Início
                <input
                  type="time"
                  value={editInicio}
                  onChange={(e) => setEditInicio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Fim
                <input
                  type="time"
                  value={editFim}
                  onChange={(e) => setEditFim(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
              Observação
              <input
                value={editObs}
                onChange={(e) => setEditObs(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setEditingEntry(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold dark:border-slate-700"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveEdit}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
              >
                Salvar ajuste
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
