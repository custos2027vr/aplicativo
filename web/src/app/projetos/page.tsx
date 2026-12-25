"use client";

import { useState } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, BarChart3, Pencil, Plus, Trash2 } from "lucide-react";

import {
  filterProjectsByMode,
  ProjectFilterBar,
  type ProjectFilterMode,
} from "@/components/project-filter-bar";
import { useDashboard } from "@/context/dashboard-context";
import {
  formatBRL,
  ROLES_WITH_SALARY_ACCESS,
  type DashboardProject,
  type ProjectStatus,
} from "@/lib/mock-data";

export default function ProjetosPage() {
  const { activeRole, projects, createProject, updateProject, archiveProject, deleteProject } =
    useDashboard();
  const canSeeFinancials = ROLES_WITH_SALARY_ACCESS.includes(activeRole);
  const [filterMode, setFilterMode] = useState<ProjectFilterMode>("ativos");
  const visibleProjects = filterProjectsByMode(projects, filterMode);

  const [showModal, setShowModal] = useState(false);
  const [editingProject, setEditingProject] = useState<DashboardProject | null>(null);

  const [codigo, setCodigo] = useState("");
  const [cliente, setCliente] = useState("");
  const [descricao, setDescricao] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("em_execucao");
  const [valorVendido, setValorVendido] = useState("");
  const [custoOrcado, setCustoOrcado] = useState("");

  const openCreate = () => {
    setEditingProject(null);
    setCodigo("");
    setCliente("");
    setDescricao("");
    setDueDate("");
    setStatus("em_execucao");
    setValorVendido("");
    setCustoOrcado("");
    setShowModal(true);
  };

  const openEdit = (p: DashboardProject) => {
    setEditingProject(p);
    setCodigo(p.codigo);
    setCliente(p.cliente);
    setDescricao(p.descricao);
    setDueDate(p.entregaPrevista !== "—" ? p.entregaPrevista : "");
    setStatus(p.status);
    setValorVendido(String(p.valorVendido));
    setCustoOrcado(String(p.custoOrcado));
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codigo.trim() || !cliente.trim()) return;
    const payload = {
      codigo: codigo.trim(),
      cliente: cliente.trim(),
      descricao: descricao.trim() || codigo.trim(),
      dueDate: dueDate || undefined,
      status,
      valorVendido: Number(valorVendido) || 0,
      custoOrcado: Number(custoOrcado) || 0,
    };

    if (editingProject) {
      await updateProject(editingProject.id, payload);
    } else {
      await createProject(payload);
    }
    setShowModal(false);
    setEditingProject(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">Projetos</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Crie e edite projetos, prazos, status e valores orçados.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Novo Projeto
        </button>
      </div>

      <ProjectFilterBar value={filterMode} onChange={setFilterMode} projects={projects} />

      {visibleProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          Nenhum projeto encontrado neste filtro ({filterMode}).
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleProjects.map((p) => {
            const pctHoras = p.horasOrcadas
              ? Math.round((p.horasRealizadas / p.horasOrcadas) * 100)
              : 0;
            return (
              <div
                key={p.id}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-xs font-extrabold text-blue-700 dark:bg-blue-950/60 dark:text-blue-200">
                      {p.codigo}
                    </span>
                    <h3 className="mt-1.5 text-lg font-extrabold">{p.descricao}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {p.cliente} • Entrega: {p.entregaPrevista}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                        p.status === "atrasado"
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200"
                          : p.status === "concluido"
                            ? "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                      }`}
                    >
                      {p.status === "atrasado"
                        ? "Atrasado"
                        : p.status === "concluido"
                          ? "Concluído"
                          : p.status === "a_entregar"
                            ? "A entregar"
                            : "Em execução"}
                    </span>
                    <Link
                      href={`/projetos/${p.id}`}
                      title="Ver indicadores do projeto"
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100 dark:border-blue-900/50 dark:bg-blue-950/50 dark:text-blue-200"
                    >
                      <BarChart3 className="h-3.5 w-3.5" />
                      Indicadores
                    </Link>
                    <button
                      onClick={() => openEdit(p)}
                      title="Editar projeto"
                      className="rounded-lg border border-slate-300 p-1.5 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    {p.status === "concluido" ? (
                      <button
                        onClick={() => void archiveProject(p.id, true)}
                        title="Arquivar projeto concluído"
                        className="rounded-lg border border-amber-200 p-1.5 text-amber-700 transition hover:bg-amber-50 dark:border-amber-900/50 dark:text-amber-300 dark:hover:bg-amber-950/40"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                    {p.status === "arquivado" ? (
                      <button
                        onClick={() => void archiveProject(p.id, false)}
                        title="Desarquivar projeto"
                        className="rounded-lg border border-emerald-200 p-1.5 text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-900/50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                      >
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            `Excluir permanentemente o projeto ${p.codigo}? Todos os apontamentos e requisições vinculados serão apagados.`
                          )
                        ) {
                          void deleteProject(p.id);
                        }
                      }}
                      title="Apagar projeto"
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Horas apontadas</span>
                    <span className="font-mono font-bold">
                      {p.horasRealizadas}h / {p.horasOrcadas}h ({pctHoras}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${
                        pctHoras > 95 ? "bg-rose-500" : "bg-blue-600"
                      }`}
                      style={{ width: `${Math.min(100, pctHoras)}%` }}
                    />
                  </div>
                </div>

                {canSeeFinancials ? (
                  <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                    <div>
                      <p className="text-slate-500">Valor vendido</p>
                      <p className="font-mono text-sm font-black">
                        {formatBRL(p.valorVendido)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Custo real / orçado</p>
                      <p className="font-mono text-sm font-black">
                        {formatBRL(p.custoReal)}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          / {formatBRL(p.custoOrcado)}
                        </span>
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="border-t border-slate-100 pt-3 text-xs italic text-slate-400 dark:border-slate-800">
                    Valores financeiros ocultos para este perfil (LGPD).
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <h3 className="text-lg font-extrabold">
              {editingProject ? "Editar Projeto" : "Novo Projeto"}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Código do Projeto
                <input
                  required
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Cliente
                <input
                  required
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300 sm:col-span-2">
                Descrição
                <input
                  required
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Entrega prevista
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Status
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="em_execucao">Em execução</option>
                  <option value="atrasado">Atrasado</option>
                  <option value="concluido">Concluído</option>
                  <option value="arquivado">Arquivado</option>
                </select>
              </label>
              {canSeeFinancials ? (
                <>
                  <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    Valor vendido (R$)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={valorVendido}
                      onChange={(e) => setValorVendido(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    Custo orçado (R$)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={custoOrcado}
                      onChange={(e) => setCustoOrcado(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                </>
              ) : null}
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
                {editingProject ? "Salvar Alterações" : "Criar Projeto"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
