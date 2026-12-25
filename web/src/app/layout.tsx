import type { Metadata } from "next";
import { Suspense } from "react";

import { DashboardShell } from "@/components/dashboard-shell";
import { DashboardProvider } from "@/context/dashboard-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "Custos Web — Dashboard Gerencial",
  description:
    "Painel gerencial de custeio por projeto, gestão de apontamentos de horas e colaboradores.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 font-sans text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <DashboardProvider>
          <Suspense fallback={null}>
            <DashboardShell>{children}</DashboardShell>
          </Suspense>
        </DashboardProvider>
      </body>
    </html>
  );
}
