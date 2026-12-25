"use client";

import { useState } from "react";
import { Building2, Trash2, Upload } from "lucide-react";

import { useDashboard } from "@/context/dashboard-context";

export default function ConfiguracoesPage() {
  const { tenant, updateCompany, uploadCompanyLogo, activeRole } = useDashboard();
  const canEdit = activeRole === "administrador" || activeRole === "diretor";

  const [legalName, setLegalName] = useState(tenant?.legal_name ?? "");
  const [cnpj, setCnpj] = useState(tenant?.cnpj ?? "");
  const [taxRegime, setTaxRegime] = useState(tenant?.tax_regime ?? "simples_nacional");
  const [weeklyHours, setWeeklyHours] = useState(String(tenant?.standard_weekly_hours ?? 44));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setMessage(null);
    const res = await uploadCompanyLogo(file);
    setUploading(false);
    setMessage(res.ok ? "Logo atualizado e espelhado no Dashboard e no App!" : res.error ?? "Erro no upload.");
  };

  const handleRemoveLogo = async () => {
    setSaving(true);
    setMessage(null);
    const res = await updateCompany({
      legal_name: legalName || tenant?.legal_name || "",
      cnpj: cnpj || tenant?.cnpj || "",
      tax_regime: taxRegime,
      standard_weekly_hours: Number(weeklyHours) || 44,
      logo_url: null,
    });
    setSaving(false);
    if (res.ok) setMessage("Logo removido.");
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const res = await updateCompany({
      legal_name: legalName.trim(),
      cnpj: cnpj.trim(),
      tax_regime: taxRegime,
      standard_weekly_hours: Number(weeklyHours) || 44,
    });
    setSaving(false);
    setMessage(res.ok ? "Configurações salvas com sucesso!" : res.error ?? "Erro ao salvar.");
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h2 className="text-xl font-extrabold tracking-tight">Configurações da Empresa</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          O logo enviado aqui é espelhado automaticamente no Dashboard Web e no Aplicativo Mobile.
        </p>
      </div>

      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
          {message}
        </div>
      ) : null}

      {/* Logo Upload */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-extrabold">Logo da Empresa</h3>
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800">
            {tenant?.logo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={tenant.logo_url}
                alt="Logo da empresa"
                className="h-full w-full object-contain p-1.5"
              />
            ) : (
              <Building2 className="h-8 w-8 text-slate-400" />
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <label
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700 ${
                  !canEdit || uploading ? "pointer-events-none opacity-60" : ""
                }`}
              >
                <Upload className="h-4 w-4" />
                {uploading ? "Enviando..." : "Enviar Logo"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={handleFileChange}
                  disabled={!canEdit || uploading}
                />
              </label>

              {tenant?.logo_url && canEdit ? (
                <button
                  type="button"
                  onClick={() => void handleRemoveLogo()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2.5 text-sm font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-4 w-4" />
                  Remover
                </button>
              ) : null}
            </div>
            <p className="text-xs text-slate-500">
              Recomendado: PNG ou SVG com fundo transparente (até 2 MB).
            </p>
          </div>
        </div>
      </div>

      {/* Dados da empresa */}
      <form
        onSubmit={handleSaveCompany}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <h3 className="text-base font-extrabold">Dados Cadastrais</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300 sm:col-span-2">
            Razão Social
            <input
              required
              disabled={!canEdit}
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
            CNPJ
            <input
              required
              disabled={!canEdit}
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300">
            Jornada semanal padrão (h)
            <input
              type="number"
              disabled={!canEdit}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-800"
            />
          </label>
          <label className="space-y-1 text-xs font-bold text-slate-600 dark:text-slate-300 sm:col-span-2">
            Regime tributário
            <select
              disabled={!canEdit}
              value={taxRegime}
              onChange={(e) => setTaxRegime(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="simples_nacional">Simples Nacional</option>
              <option value="lucro_presumido">Lucro Presumido</option>
              <option value="lucro_real">Lucro Real</option>
            </select>
          </label>
        </div>

        {canEdit ? (
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Salvando..." : "Salvar Configurações"}
            </button>
          </div>
        ) : (
          <p className="text-xs italic text-slate-500">
            Apenas Administrador ou Diretor podem alterar as configurações da empresa.
          </p>
        )}
      </form>
    </div>
  );
}
