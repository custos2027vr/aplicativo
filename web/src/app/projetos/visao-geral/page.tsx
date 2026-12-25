"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, PieChart as PieChartIcon } from "lucide-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import {
  filterProjectsByMode,
  ProjectFilterBar,
  type ProjectFilterMode,
} from "@/components/project-filter-bar";
import { useDashboard } from "@/context/dashboard-context";
import { formatBRL, ROLES_WITH_SALARY_ACCESS } from "@/lib/mock-data";

export default function ProjetosVisaoGeralPage() {
  const { activeRole, projects, entries, requisitions, users } = useDashboard();
  const canSeeFinancials = ROLES_WITH_SALARY_ACCESS.includes(activeRole);
  const [filterMode, setFilterMode] = useState<ProjectFilterMode>("ativos");
  const visibleProjects = filterProjectsByMode(projects, filterMode);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <PieChartIcon className="h-5 w-5 text-blue-600" />
            Indicadores
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Visão lado a lado do uso do orçamento e da divisão Horas x Materiais. Clique no nome do projeto para abrir os detalhes.
          </p>
        </div>

        <Link
          href="/projetos"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          Ver lista de Projetos
        </Link>
      </div>

      <ProjectFilterBar value={filterMode} onChange={setFilterMode} projects={projects} />

      {visibleProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          Nenhum projeto encontrado neste filtro ({filterMode}).
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {visibleProjects.map((p) => {
            const pEntries = entries.filter(
              (e) => e.projectId === p.id && e.status !== "rejeitado"
            );
            const pReqs = requisitions.filter((r) => r.project_id === p.id);

            const horasCost = Number(
              pEntries
                .reduce((sum, e) => {
                  if (typeof e.calculatedCost === "number" && e.calculatedCost > 0) {
                    return sum + e.calculatedCost;
                  }
                  const u = users.find((x) => x.id === e.userId);
                  return sum + (e.duracaoMinutos / 60) * (u?.custoHoraReal ?? 0);
                }, 0)
                .toFixed(2)
            );
            const materiaisCost = Number(
              pReqs.reduce((sum, r) => sum + Number(r.total_cost), 0).toFixed(2)
            );
            const totalReal = Number((horasCost + materiaisCost).toFixed(2));
            const saldo = Math.max(0, Number((p.custoOrcado - totalReal).toFixed(2)));
            const excedido = Math.max(0, Number((totalReal - p.custoOrcado).toFixed(2)));
            const pctOrc =
              p.custoOrcado > 0 ? Math.round((totalReal / p.custoOrcado) * 100) : 0;

            const budgetData =
              excedido > 0
                ? [
                    { name: "Orçado", value: p.custoOrcado, color: "#2563eb" },
                    { name: "Excedido", value: excedido, color: "#e11d48" },
                  ]
                : [
                    { name: "Realizado", value: totalReal, color: "#2563eb" },
                    { name: "Disponível", value: saldo || 1, color: "#e2e8f0" },
                  ];

            const splitData =
              horasCost === 0 && materiaisCost === 0
                ? [{ name: "Sem custo", value: 1, color: "#cbd5e1" }]
                : [
                    { name: "Horas", value: horasCost, color: "#2563eb" },
                    { name: "Materiais", value: materiaisCost, color: "#f59e0b" },
                  ];

            return (
              <div
                key={p.id}
                className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <Link
                    href={`/projetos/${p.id}`}
                    className="group min-w-0 flex-1"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-xs font-extrabold text-blue-700 dark:bg-blue-950/60 dark:text-blue-200">
                        {p.codigo}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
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
                            : "Em execução"}
                      </span>
                    </div>
                    <h3 className="mt-1 truncate text-base font-extrabold group-hover:text-blue-600 group-hover:underline">
                      {p.descricao}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {p.cliente} • {p.horasRealizadas.toFixed(1)}h apontadas
                    </p>
                  </Link>

                  <Link
                    href={`/projetos/${p.id}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-blue-600 hover:text-white dark:bg-slate-800 dark:text-slate-200"
                  >
                    Detalhes <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Orçamento ({pctOrc}%)
                    </p>
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={budgetData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={38}
                            outerRadius={60}
                            paddingAngle={2}
                          >
                            {budgetData.map((d) => (
                              <Cell key={d.name} fill={d.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(v) =>
                              canSeeFinancials ? formatBRL(Number(v)) : `${Number(v)}`
                            }
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {canSeeFinancials
                        ? `${formatBRL(totalReal)} / ${formatBRL(p.custoOrcado)}`
                        : `${pctOrc}% consumido`}
                    </p>
                  </div>

                  <div className="text-center">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Horas x Materiais
                    </p>
                    <div className="h-44 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={splitData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={38}
                            outerRadius={60}
                            paddingAngle={2}
                          >
                            {splitData.map((d) => (
                              <Cell key={d.name} fill={d.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(v) =>
                              canSeeFinancials ? formatBRL(Number(v)) : `${Number(v)}`
                            }
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 font-mono text-[11px] font-bold">
                      <span className="text-blue-600">
                        Horas: {canSeeFinancials ? formatBRL(horasCost) : "••••"}
                      </span>
                      <span className="text-amber-600">
                        Mat.: {canSeeFinancials ? formatBRL(materiaisCost) : "••••"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
