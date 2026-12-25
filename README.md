# Custos — Mobile (Expo) & Dashboard Web (Next.js)

Monorepo simples para validação dos **mockups** (sem integrações externas por enquanto) baseado na especificação de custeio por projeto.

## 1. App Mobile — Apontamento de Horas (raiz)

Aplicativo **Expo SDK 58 + Expo Router + NativeWind** focado no chão de fábrica (botões grandes, alto contraste, fluxo em até 3 toques, modo offline simulado e sem exibição de salários).

- **Apontar (`src/app/(tabs)/index.tsx`):** QR Code (mockup), seleção de projeto, etapa e máquina, cronômetro ao vivo, pausa com motivo (retrabalho x indireto) e encerramento com observação/foto.
- **Meu Dia (`src/app/(tabs)/meu-dia.tsx`):** total de horas, pendências de aprovação/revisão e lançamento manual retroativo.
- **Materiais (`src/app/(tabs)/materiais.tsx`):** baixa rápida de material no projeto.
- **Login (`src/app/login.tsx`):** matrícula + PIN ou troca rápida em tablet compartilhado.

```bash
npm start
# ou: npm run web | npm run android | npm run ios
```

## 2. Dashboard Web — Painel Gerencial (`web/`)

Plataforma **Next.js (App Router) + TypeScript + Tailwind CSS** para gestão consolidada e operação administrativa (dados em memória / mockup).

- **Painel Gerencial (`/`):** KPIs (lucro líquido orçado x realizado, horas apontadas, ocupação, projetos atrasados), composição do custo, alertas automáticos e auditoria recente.
- **Apontamentos (`/apontamentos`):** filtros, busca, **aprovar**, **rejeitar**, **editar**, **apagar** e **criar** apontamentos com log de auditoria.
- **Projetos (`/projetos`):** status, entrega prevista, m² ocupados, dias na fábrica, progresso de horas e resultado financeiro.
- **Usuários (`/usuarios`):** **criar usuário**, **apagar usuário**, perfil/setor/vínculo e cálculo automático do custo-hora real (respeitando sigilo salarial por perfil / LGPD).

```bash
cd web
npm run dev
```

Acesse `http://localhost:3000`.

> A camada de preparação para integração futura continua isolada em `src/lib/supabase.ts` e só será ativada quando você decidir avançar para a fase de integrações.
