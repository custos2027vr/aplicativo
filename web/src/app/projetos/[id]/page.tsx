"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useDashboard } from "@/context/dashboard-context";
import { formatBRL, ROLES_WITH_SALARY_ACCESS } from "@/lib/mock-data";

export default function ProjetoIndicadoresPage() {
  const params = useParams<{ id: string }>();
  const { activeRole, projects, entries, requisitions, users } = useDashboard();
  const canSeeFinancials = ROLES_WITH_SALARY_ACCESS.includes(activeRole);

  const project = projects.find((p) => p.id === params.id);

  const projectEntries = useMemo(
    () =>
      entries.filter(
        (e) => e.projectId === params.id && e.status !== "rejeitado"
      ),
    [entries, params.id]
  );

  const projectReqs = useMemo(
    () => requisitions.filter((r) => r.project_id === params.id),
    [requisitions, params.id]
  );

  const horasBreakdown = useMemo(() => {
    // Agrupa por usuário + dia para detectar excedente da escala diária cadastrada
    const byUserDay = new Map<string, number>();
    let normalHours = 0;
    let normalCost = 0;
    let overtimeHours = 0;
    let overtimeCost = 0;

    const sorted = [...projectEntries].sort((a, b) =>
      `${a.data} ${a.inicio}`.localeCompare(`${b.data} ${b.inicio}`)
    );

    for (const e of sorted) {
      const user = users.find((u) => u.id === e.userId);
      const dailyLimit = user?.dailyWorkHours ?? 8.8;
      const multiplier = user?.overtimeMultiplier ?? 1.5;
      const entryHours = e.duracaoMinutos / 60;
      const baseRate =
        entryHours > 0 && typeof e.calculatedCost === "number" && e.calculatedCost > 0
          ? e.calculatedCost / entryHours
          : user?.custoHoraReal ?? 0;

      if (e.horaExtra) {
        overtimeHours += entryHours;
        overtimeCost += entryHours * baseRate * multiplier;
        continue;
      }

      const key = `${e.userId}:${e.data}`;
      const usedBefore = byUserDay.get(key) ?? 0;
      const remainingNormal = Math.max(0, dailyLimit - usedBefore);
      const nH = Math.min(entryHours, remainingNormal);
      const otH = Math.max(0, entryHours - nH);

      normalHours += nH;
      normalCost += nH * baseRate;
      overtimeHours += otH;
      overtimeCost += otH * baseRate * multiplier;

      byUserDay.set(key, usedBefore + entryHours);
    }

    return {
      normalHours: Number(normalHours.toFixed(2)),
      normalCost: Number(normalCost.toFixed(2)),
      overtimeHours: Number(overtimeHours.toFixed(2)),
      overtimeCost: Number(overtimeCost.toFixed(2)),
      totalCost: Number((normalCost + overtimeCost).toFixed(2)),
    };
  }, [projectEntries, users]);

  const horasCost = horasBreakdown.totalCost;

  const materiaisCost = useMemo(
    () =>
      Number(
        projectReqs.reduce((s, r) => s + Number(r.total_cost), 0).toFixed(2)
      ),
    [projectReqs]
  );

  const hoursByProcess = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of projectEntries) {
      const key = e.etapa.toUpperCase();
      map.set(key, Number(((map.get(key) ?? 0) + e.duracaoMinutos / 60).toFixed(2)));
    }
    return Array.from(map.entries())
      .map(([setor, horas]) => ({ setor, horas }))
      .sort((a, b) => b.horas - a.horas);
  }, [projectEntries]);

  if (!project) {
    return (
      <div className="space-y-4">
        <Link
          href="/projetos"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar para Projetos
        </Link>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Projeto não encontrado.
        </div>
      </div>
    );
  }

  const totalReal = Number((horasCost + materiaisCost).toFixed(2));
  const saldoOrcamento = Math.max(0, Number((project.custoOrcado - totalReal).toFixed(2)));
  const excedido = Math.max(0, Number((totalReal - project.custoOrcado).toFixed(2)));
  const pctOrcamento =
    project.custoOrcado > 0 ? Math.round((totalReal / project.custoOrcado) * 100) : 0;

  const budgetPieData =
    excedido > 0
      ? [
          { name: "Orçado", value: project.custoOrcado, color: "#2563eb" },
          { name: "Excedido", value: excedido, color: "#e11d48" },
        ]
      : [
          { name: "Realizado", value: totalReal, color: "#2563eb" },
          { name: "Disponível", value: saldoOrcamento || 1, color: "#e2e8f0" },
        ];

  const breakdownPieData =
    horasCost === 0 && materiaisCost === 0
      ? [{ name: "Sem lançamentos", value: 1, color: "#cbd5e1" }]
      : [
          { name: "Horas (Mão de obra)", value: horasCost, color: "#2563eb" },
          { name: "Materiais", value: materiaisCost, color: "#f59e0b" },
        ];

  const exportProjectEntriesXls = () => {
    const escapeHtml = (val: string) =>
      val
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const rowsHtml = projectEntries
      .map((e) => {
        const u = users.find((x) => x.id === e.userId);
        const h = (e.duracaoMinutos / 60).toFixed(2).replace(".", ",");
        const c =
          typeof e.calculatedCost === "number" && e.calculatedCost > 0
            ? e.calculatedCost
            : (e.duracaoMinutos / 60) * (u?.custoHoraReal ?? 0);
        return `<tr>
          <td>${escapeHtml(u?.nome ?? e.userId)}</td>
          <td>${escapeHtml(u?.matricula ?? "")}</td>
          <td>${escapeHtml(e.etapa)}</td>
          <td>${escapeHtml(e.data)}</td>
          <td>${escapeHtml(e.inicio)}</td>
          <td>${escapeHtml(e.fim)}</td>
          <td>${h}</td>
          <td>${canSeeFinancials ? c.toFixed(2).replace(".", ",") : "-"}</td>
          <td>${escapeHtml(e.status)}</td>
        </tr>`;
      })
      .join("");

    const xls = `\uFEFF<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8" /></head>
      <body>
        <table border="1">
          <thead>
            <tr>
              <th>Colaborador</th>
              <th>Matrícula</th>
              <th>Processo</th>
              <th>Data</th>
              <th>Início</th>
              <th>Fim</th>
              <th>Horas</th>
              <th>Custo (R$)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </body>
    </html>`;

    const blob = new Blob([xls], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `apontamentos-${project.codigo.replace(/[^a-zA-Z0-9_-]/g, "_")}.xls`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/"
            className="mb-1 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Voltar ao Painel Gerencial
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-md bg-blue-50 px-2.5 py-1 font-mono text-xs font-extrabold text-blue-700 dark:bg-blue-950/60 dark:text-blue-200">
              {project.codigo}
            </span>
            <h2 className="text-2xl font-black tracking-tight">
              {project.descricao}
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Cliente: {project.cliente} • Entrega prevista: {project.entregaPrevista}
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase text-slate-500">Uso do Orçamento</p>
          <p className={`mt-1 font-mono text-2xl font-black ${pctOrcamento > 100 ? "text-rose-600" : ""}`}>
            {pctOrcamento}%
          </p>
          <p className="text-xs text-slate-500">
            {canSeeFinancials ? `de ${formatBRL(project.custoOrcado)}` : "Restrito (LGPD)"}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase text-slate-500">Custo em Horas</p>
          <p className="mt-1 font-mono text-2xl font-black text-blue-600">
            {canSeeFinancials ? formatBRL(horasCost) : "••••"}
          </p>
          <p className="text-xs text-slate-500">{project.horasRealizadas}h apontadas</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase text-slate-500">Custo em Materiais</p>
          <p className="mt-1 font-mono text-2xl font-black text-amber-600">
            {canSeeFinancials ? formatBRL(materiaisCost) : "••••"}
          </p>
          <p className="text-xs text-slate-500">{projectReqs.length} requisição(ões)</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-bold uppercase text-slate-500">Valor Vendido</p>
          <p className="mt-1 font-mono text-2xl font-black">
            {canSeeFinancials ? formatBRL(project.valorVendido) : "••••"}
          </p>
          <p className="text-xs text-slate-500">
            Saldo: {canSeeFinancials ? formatBRL(project.valorVendido - totalReal) : "••••"}
          </p>
        </div>
      </div>

      {/* Gráficos de Pizza */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-extrabold">Uso do Orçamento Total</h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Realizado ({canSeeFinancials ? formatBRL(totalReal) : `${pctOrcamento}%`}) em relação ao orçamento previsto
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={budgetPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={95}
                  paddingAngle={2}
                >
                  {budgetPieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) =>
                    canSeeFinancials ? formatBRL(Number(v)) : `${Number(v)}`
                  }
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-extrabold">Estratificação: Horas x Materiais</h3>
          <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
            Distribuição do custo realizado entre mão de obra e materiais
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={breakdownPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={95}
                  paddingAngle={2}
                >
                  {breakdownPieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) =>
                    canSeeFinancials ? formatBRL(Number(v)) : `${Number(v)}`
                  }
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Estratificação Hora Normal x Hora Extra */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-extrabold">
          Estratificação: Hora Normal x Hora Extra
        </h3>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Calculado automaticamente a partir da escala diária e adicional de hora extra cadastrados em cada usuário.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/30">
            <p className="text-xs font-bold uppercase text-blue-700 dark:text-blue-300">
              Horas Normais
            </p>
            <p className="mt-1 font-mono text-2xl font-black text-blue-800 dark:text-blue-200">
              {horasBreakdown.normalHours}h
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-slate-700 dark:text-slate-300">
              {canSeeFinancials ? formatBRL(horasBreakdown.normalCost) : "••••"}
            </p>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
            <p className="text-xs font-bold uppercase text-amber-800 dark:text-amber-300">
              Horas Extras
            </p>
            <p className="mt-1 font-mono text-2xl font-black text-amber-700 dark:text-amber-200">
              {horasBreakdown.overtimeHours}h
            </p>
            <p className="mt-0.5 font-mono text-sm font-bold text-slate-700 dark:text-slate-300">
              {canSeeFinancials ? formatBRL(horasBreakdown.overtimeCost) : "••••"}
            </p>
          </div>
        </div>
      </div>

      {/* Horas por Setor / Processo */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-extrabold">Horas por Setor / Processo</h3>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Total de horas apontadas agrupadas por etapa do projeto
        </p>

        {hoursByProcess.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Nenhuma hora apontada para este projeto ainda.
          </p>
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hoursByProcess} margin={{ left: 0, right: 16, bottom: 24 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis
                  dataKey="setor"
                  tick={{ fontSize: 11 }}
                  angle={-20}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fontSize: 11 }} unit="h" />
                <Tooltip formatter={(v) => `${Number(v)} h`} />
                <Bar dataKey="horas" name="Horas" fill="#1e3a5f" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Tabela de Apontamentos do Projeto + Exportar XLS */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold">
              Apontamentos do Projeto ({projectEntries.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lista detalhada de todas as horas lançadas nesta ordem de serviço
            </p>
          </div>

          <button
            type="button"
            onClick={exportProjectEntriesXls}
            disabled={projectEntries.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1e3a5f] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0f2540] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar XLS
          </button>
        </div>

        {projectEntries.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Nenhum apontamento registrado neste projeto.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2.5">Colaborador</th>
                  <th className="px-3 py-2.5">Processo</th>
                  <th className="px-3 py-2.5">Data</th>
                  <th className="px-3 py-2.5">Horário</th>
                  <th className="px-3 py-2.5">Horas</th>
                  <th className="px-3 py-2.5">Custo</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {projectEntries.map((e) => {
                  const u = users.find((x) => x.id === e.userId);
                  const h = (e.duracaoMinutos / 60).toFixed(2);
                  const c =
                    typeof e.calculatedCost === "number" && e.calculatedCost > 0
                      ? e.calculatedCost
                      : (e.duracaoMinutos / 60) * (u?.custoHoraReal ?? 0);
                  return (
                    <tr key={e.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-2.5">
                        <p className="font-bold">{u?.nome ?? e.userId}</p>
                        <p className="font-mono text-[11px] text-slate-500">{u?.matricula ?? "—"}</p>
                      </td>
                      <td className="px-3 py-2.5 text-xs font-semibold">{e.etapa}</td>
                      <td className="px-3 py-2.5 font-mono text-xs">{e.data}</td>
                      <td className="px-3 py-2.5 font-mono text-xs">
                        {e.inicio} → {e.fim}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs font-bold">{h} h</td>
                      <td className="px-3 py-2.5 font-mono text-xs font-bold">
                        {canSeeFinancials ? formatBRL(c) : "••••"}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {e.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
