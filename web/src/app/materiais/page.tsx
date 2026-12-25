"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import {
  useDashboard,
  type DashboardMaterial,
} from "@/context/dashboard-context";
import { formatBRL, ROLES_WITH_SALARY_ACCESS } from "@/lib/mock-data";

export default function MateriaisPage() {
  const { activeRole, materials, createMaterial, updateMaterial, deleteMaterial } =
    useDashboard();
  const canSeeCost = ROLES_WITH_SALARY_ACCESS.includes(activeRole);

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<DashboardMaterial | null>(null);

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [unit, setUnit] = useState("kg");
  const [currentStock, setCurrentStock] = useState("0");
  const [minStock, setMinStock] = useState("0");
  const [averageCost, setAverageCost] = useState("0");
  const [isActive, setIsActive] = useState(true);

  const openCreate = () => {
    setEditing(null);
    setCode("");
    setDescription("");
    setUnit("kg");
    setCurrentStock("0");
    setMinStock("0");
    setAverageCost("0");
    setIsActive(true);
    setShowModal(true);
  };

  const openEdit = (m: DashboardMaterial) => {
    setEditing(m);
    setCode(m.code);
    setDescription(m.description);
    setUnit(m.unit);
    setCurrentStock(String(m.current_stock));
    setMinStock(String(m.min_stock));
    setAverageCost(String(m.average_cost));
    setIsActive(m.is_active);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !description.trim()) return;
    const payload = {
      code: code.trim().toUpperCase(),
      description: description.trim(),
      unit: unit.trim() || "un",
      current_stock: Number(currentStock) || 0,
      min_stock: Number(minStock) || 0,
      average_cost: Number(averageCost) || 0,
      is_active: isActive,
    };
    if (editing) {
      await updateMaterial(editing.id, payload);
    } else {
      await createMaterial(payload);
    }
    setShowModal(false);
    setEditing(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">
            Materiais do App Mobile
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cadastre e edite os materiais exibidos na aba Materiais do aplicativo.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Novo Material
        </button>
      </div>

      {materials.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          Nenhum material cadastrado ainda para esta empresa. Clique em{" "}
          <strong>Novo Material</strong> para adicionar itens ao app mobile.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Descrição</th>
                <th className="px-4 py-3">Estoque Atual</th>
                <th className="px-4 py-3">Ponto Pedido</th>
                <th className="px-4 py-3">Custo Médio</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {materials.map((m) => {
                const lowStock =
                  Number(m.min_stock) > 0 &&
                  Number(m.current_stock) <= Number(m.min_stock);
                return (
                  <tr
                    key={m.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                      {m.code}
                    </td>
                    <td className="px-4 py-3.5 font-bold">{m.description}</td>
                    <td className="px-4 py-3.5 font-mono text-xs font-black">
                      <span className={lowStock ? "text-rose-600 dark:text-rose-400" : ""}>
                        {m.current_stock} {m.unit}
                      </span>
                      {lowStock ? (
                        <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700 dark:bg-rose-900/40 dark:text-rose-200">
                          Baixo
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-500">
                      {m.min_stock} {m.unit}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold">
                      {canSeeCost ? `${formatBRL(Number(m.average_cost))}/${m.unit}` : "••••"}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          m.is_active
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                            : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {m.is_active ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openEdit(m)}
                          title="Editar material"
                          className="rounded-lg border border-slate-300 p-2 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => void deleteMaterial(m.id)}
                          title="Apagar material"
                          className="rounded-lg border border-rose-200 p-2 text-rose-600 transition hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <h3 className="text-lg font-extrabold">
              {editing ? "Editar Material" : "Novo Material"}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Código
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Ex.: CH-1020-6MM"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Unidade
                <input
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="kg, un, m³, L"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300 sm:col-span-2">
                Descrição
                <input
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex.: Chapa de Aço 1020 — 6mm"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Estoque atual
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={currentStock}
                  onChange={(e) => setCurrentStock(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Ponto de pedido (alerta)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Custo médio unitário (R$)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={averageCost}
                  onChange={(e) => setAverageCost(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                Status
                <select
                  value={isActive ? "true" : "false"}
                  onChange={(e) => setIsActive(e.target.value === "true")}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="true">Ativo (visível no app)</option>
                  <option value="false">Inativo</option>
                </select>
              </label>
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
                {editing ? "Salvar Alterações" : "Cadastrar Material"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
