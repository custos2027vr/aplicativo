"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  Gauge,
  TrendingUp,
} from "lucide-react";

import {
  filterProjectsByMode,
  ProjectFilterBar,
  type ProjectFilterMode,
} from "@/components/project-filter-bar";
import { useDashboard } from "@/context/dashboard-context";
import {
  formatBRL,
  formatMinutes,
  ROLES_WITH_SALARY_ACCESS,
} from "@/lib/mock-data";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

export default function PainelGerencialPage() {
  const { activeRole, projects, entries, materials, auditLogs } = useDashboard();
  const canSeeFinancials = ROLES_WITH_SALARY_ACCESS.includes(activeRole);
  const [filterMode, setFilterMode] = useState<ProjectFilterMode>("ativos");
  const visibleProjects = filterProjectsByMode(projects, filterMode);

  const totalLucroOrcado = projects.reduce((s, p) => s + p.lucroLiquidoOrcado, 0);
  const totalLucroReal = projects.reduce((s, p) => s + p.lucroLiquidoReal, 0);
  const totalHorasRealizadas = projects.reduce((s, p) => s + p.horasRealizadas, 0);
  const totalHorasOrcadas = projects.reduce((s, p) => s + p.horasOrcadas, 0);
  const ocupacaoPct = totalHorasOrcadas
    ? Math.round((totalHorasRealizadas / totalHorasOrcadas) * 100)
    : 0;
  const atrasadosCount = projects.filter((p) => p.status === "atrasado").length;
  const pendentesCount = entries.filter(
    (e) => e.status === "pendente" || e.status === "revisao"
  ).length;
  const totalMinutosApontados = entries.reduce((s, e) => s + e.duracaoMinutos, 0);

  // Alertas 100% reais calculados a partir dos dados do Supabase
  const alerts: { id: string; tone: "rose" | "amber" | "blue"; title: string; text: string; href: string }[] = [];
  const todayIso = new Date().toISOString().slice(0, 10);

  for (const p of projects) {
    const pctHoras = p.horasOrcadas > 0 ? Math.round((p.horasRealizadas / p.horasOrcadas) * 100) : 0;
    const isPastDue =
      p.entregaPrevista !== "—" &&
      p.status !== "concluido" &&
      p.entregaPrevista < todayIso;

    if (p.status === "atrasado" || isPastDue) {
      alerts.push({
        id: `late-${p.id}`,
        tone: "rose",
        title: `${p.codigo} atrasado`,
        text: `Entrega prevista: ${p.entregaPrevista} (${p.horasRealizadas}h / ${p.horasOrcadas}h).`,
        href: "/projetos",
      });
    } else if (pctHoras >= 80 && p.status !== "concluido") {
      alerts.push({
        id: `budget-${p.id}`,
        tone: "blue",
        title: `${p.codigo} em ${pctHoras}% das horas`,
        text: `Próximo do limite orçado (${p.horasRealizadas}h / ${p.horasOrcadas}h).`,
        href: "/projetos",
      });
    }
  }

  if (pendentesCount > 0) {
    alerts.push({
      id: "pending-entries",
      tone: "amber",
      title: `${pendentesCount} apontamento(s) pendente(s)`,
      text: "Revise marcações em aberto ou pendentes para fechar o custo do dia.",
      href: "/apontamentos",
    });
  }

  const lowStockMaterials = materials.filter(
    (m) =>
      m.is_active &&
      Number(m.min_stock) > 0 &&
      Number(m.current_stock) <= Number(m.min_stock)
  );
  if (lowStockMaterials.length > 0) {
    alerts.push({
      id: "low-stock",
      tone: "amber",
      title: `${lowStockMaterials.length} material(is) abaixo do ponto de pedido`,
      text: lowStockMaterials.map((m) => m.code).slice(0, 3).join(", "),
      href: "/materiais",
    });
  }

  // Composição real baseada em custo real lançado x orçado
  const totalCustoReal = projects.reduce((s, p) => s + p.custoReal, 0);
  const totalCustoOrcado = projects.reduce((s, p) => s + p.custoOrcado, 0);
  const totalEstoqueValor = materials.reduce(
    (s, m) => s + Number(m.current_stock) * Number(m.average_cost),
    0
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">
              Lucro líquido est.
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-black tracking-tight">
            {canSeeFinancials ? formatBRL(totalLucroReal) : "Restrito (LGPD)"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {canSeeFinancials
              ? `Orçado: ${formatBRL(totalLucroOrcado)}`
              : "Disponível para Diretor e Financeiro"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">
              Horas apontadas
            </span>
            <Clock className="h-4 w-4 text-blue-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-black tracking-tight">
            {formatMinutes(totalMinutosApontados)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {pendentesCount} aguardando aprovação/revisão
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">
              Consumo de horas
            </span>
            <Gauge className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 font-mono text-2xl font-black tracking-tight">
            {ocupacaoPct}%
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${Math.min(100, ocupacaoPct)}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">
              Projetos ativos
            </span>
            <FolderKanban className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-black tracking-tight">
            {projects.length}
          </p>
          <p
            className={`mt-1 text-xs font-semibold ${
              atrasadosCount > 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {atrasadosCount > 0
              ? `${atrasadosCount} atrasado(s) na agenda`
              : "Nenhum atrasado"}
          </p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold">
                Projetos — Orçado x Realizado
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dados reais carregados do banco
              </p>
            </div>
            <Link
              href="/projetos/visao-geral"
              className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
            >
              Ver Indicadores <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mb-4">
            <ProjectFilterBar value={filterMode} onChange={setFilterMode} projects={projects} />
          </div>

          {visibleProjects.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              Nenhum projeto encontrado neste filtro.
            </p>
          ) : (
            <div className="space-y-3">
              {visibleProjects.map((p) => {
                const pctHoras = p.horasOrcadas
                  ? Math.round((p.horasRealizadas / p.horasOrcadas) * 100)
                  : 0;
                const pctOrc =
                  p.custoOrcado > 0
                    ? Math.round((p.custoReal / p.custoOrcado) * 100)
                    : 0;
                const overBudget = pctHoras > 95 || pctOrc > 100 || p.status === "atrasado";
                const miniData =
                  pctOrc >= 100
                    ? [{ value: 100, color: "#e11d48" }]
                    : [
                        { value: Math.max(1, pctOrc), color: "#2563eb" },
                        { value: Math.max(0, 100 - pctOrc), color: "#e2e8f0" },
                      ];
                return (
                  <Link
                    key={p.id}
                    href={`/projetos/${p.id}`}
                    className="block rounded-xl border border-slate-200 p-4 transition hover:border-blue-400 hover:bg-blue-50/20 dark:border-slate-800 dark:hover:border-blue-600"
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={miniData}
                              dataKey="value"
                              cx="50%"
                              cy="50%"
                              innerRadius={19}
                              outerRadius={29}
                              stroke="none"
                            >
                              {miniData.map((d, idx) => (
                                <Cell key={idx} fill={d.color} />
                              ))}
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                          {p.codigo}
                        </span>
                        <span className="text-sm font-bold">{p.descricao}</span>
                      </div>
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
                            : "Em execução"}
                      </span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {p.cliente} • Entrega {p.entregaPrevista} • Ver gráficos →
                      </span>
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                        {p.horasRealizadas}h / {p.horasOrcadas}h ({pctHoras}%)
                      </span>
                    </div>

                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          overBudget ? "bg-rose-500" : "bg-blue-600"
                        }`}
                        style={{ width: `${Math.min(100, pctHoras)}%` }}
                      />
                    </div>

                    {canSeeFinancials ? (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          Custo real:{" "}
                          <strong className="font-mono text-slate-800 dark:text-slate-200">
                            {formatBRL(p.custoReal)}
                          </strong>{" "}
                          / orçado {formatBRL(p.custoOrcado)} ({pctOrc}%)
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            p.lucroLiquidoReal >= p.lucroLiquidoOrcado
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          Lucro est.: {formatBRL(p.lucroLiquidoReal)}
                        </span>
                      </div>
                    ) : null}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Alertas Reais, Resumo de Custos & Auditoria */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Alertas Automáticos
            </h2>
            {alerts.length === 0 ? (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Tudo em dia! Nenhum alerta ativo para os dados atuais.
              </div>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {alerts.map((a) => (
                  <li key={a.id}>
                    <Link
                      href={a.href}
                      className={`block rounded-xl p-3 transition hover:opacity-90 ${
                        a.tone === "rose"
                          ? "bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                          : a.tone === "blue"
                            ? "bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-200"
                            : "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
                      }`}
                    >
                      <strong>{a.title}:</strong> {a.text}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-base font-extrabold">Resumo de Custos</h2>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">
                  Mão de obra apontada
                </span>
                <span className="font-mono font-bold">
                  {canSeeFinancials ? formatBRL(totalCustoReal) : "••••"}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-300">
                  Custo total orçado
                </span>
                <span className="font-mono font-bold">
                  {canSeeFinancials ? formatBRL(totalCustoOrcado) : "••••"}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">
                  Materiais em estoque ({materials.length})
                </span>
                <span className="font-mono font-bold">
                  {canSeeFinancials ? formatBRL(totalEstoqueValor) : "••••"}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-slate-500">
              Auditoria Recente
            </h2>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma alteração registrada.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {auditLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="border-b border-slate-100 pb-2 last:border-0 last:pb-0 dark:border-slate-800"
                  >
                    <p className="font-bold text-slate-800 dark:text-slate-200">
                      {log.acao}{" "}
                      <span className="font-mono font-normal text-slate-400">
                        • {log.timestamp}
                      </span>
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {log.autor} {log.detalhe ? `• ${log.detalhe}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
