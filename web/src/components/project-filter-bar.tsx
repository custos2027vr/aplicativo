"use client";

import type { DashboardProject } from "@/lib/mock-data";

export type ProjectFilterMode = "ativos" | "concluidos" | "arquivados" | "todos";

export function filterProjectsByMode(
  projects: DashboardProject[],
  mode: ProjectFilterMode
): DashboardProject[] {
  if (mode === "ativos") {
    return projects.filter((p) => p.status !== "concluido" && p.status !== "arquivado");
  }
  if (mode === "concluidos") {
    return projects.filter((p) => p.status === "concluido");
  }
  if (mode === "arquivados") {
    return projects.filter((p) => p.status === "arquivado");
  }
  return projects;
}

export function ProjectFilterBar({
  value,
  onChange,
  projects,
}: {
  value: ProjectFilterMode;
  onChange: (next: ProjectFilterMode) => void;
  projects: DashboardProject[];
}) {
  const counts: Record<ProjectFilterMode, number> = {
    ativos: filterProjectsByMode(projects, "ativos").length,
    concluidos: filterProjectsByMode(projects, "concluidos").length,
    arquivados: filterProjectsByMode(projects, "arquivados").length,
    todos: projects.length,
  };

  const options: { key: ProjectFilterMode; label: string }[] = [
    { key: "ativos", label: "Ativos" },
    { key: "concluidos", label: "Concluídos" },
    { key: "arquivados", label: "Arquivados" },
    { key: "todos", label: "Todos" },
  ];

  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            onClick={() => onChange(opt.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              active
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950"
                : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {opt.label}{" "}
            <span className={active ? "opacity-80" : "opacity-60"}>
              ({counts[opt.key]})
            </span>
          </button>
        );
      })}
    </div>
  );
}
