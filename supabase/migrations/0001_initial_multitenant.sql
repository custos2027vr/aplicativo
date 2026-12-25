-- Custos Multi-Tenant (SaaS) — Schema Inicial com Row Level Security (RLS)
-- Garante isolamento total de dados por empresa (company_id)
-- e sigilo de salários/financeiro no nível do banco (LGPD).

create extension if not exists "pgcrypto";

-- =============================================================================
-- ENUMS
-- =============================================================================
do $$ begin
  create type public.user_role as enum (
    'operador',
    'administrativo',
    'supervisor',
    'financeiro',
    'diretor',
    'administrador'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.vinculo_type as enum ('CLT', 'PJ', 'Temporário');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_status as enum (
    'em_execucao',
    'atrasado',
    'a_entregar',
    'concluido'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.time_entry_status as enum (
    'em_andamento',
    'pausado',
    'concluido',
    'pendente',
    'revisao',
    'aprovado',
    'rejeitado'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.time_entry_origin as enum (
    'app_cronometro',
    'app_manual',
    'esquecido',
    'web_admin'
  );
exception when duplicate_object then null; end $$;

-- =============================================================================
-- EMPRESAS (TENANTS) & ACESSOS
-- =============================================================================
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  razao_social text not null,
  nome_fantasia text,
  cnpj text unique,
  regime_tributario text not null default 'simples_nacional'
    check (regime_tributario in ('simples_nacional', 'lucro_presumido', 'lucro_real')),
  area_total_m2 numeric(12, 2) default 0,
  jornada_semanal_h numeric(6, 2) not null default 44,
  plano text not null default 'mvp',
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

-- Um usuário (auth.users) pode pertencer a uma ou mais empresas
create table if not exists public.company_memberships (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.user_role not null default 'operador',
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (company_id, user_id)
);

create index if not exists idx_memberships_user on public.company_memberships(user_id);
create index if not exists idx_memberships_company on public.company_memberships(company_id);

-- Funções auxiliares de segurança (evitam recursão em policies RLS)
create or replace function public.is_company_member(target_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.company_memberships cm
    where cm.company_id = target_company_id
      and cm.user_id = auth.uid()
      and cm.ativo = true
  );
$$;

create or replace function public.has_company_role(
  target_company_id uuid,
  allowed_roles public.user_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.company_memberships cm
    where cm.company_id = target_company_id
      and cm.user_id = auth.uid()
      and cm.ativo = true
      and cm.role = any(allowed_roles)
  );
$$;

create or replace function public.has_salary_access(target_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_company_role(
    target_company_id,
    array['financeiro', 'diretor', 'administrador']::public.user_role[]
  );
$$;

-- =============================================================================
-- CADASTROS OPERACIONAIS (SEM SALÁRIOS)
-- =============================================================================
create table if not exists public.sectors (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  nome text not null,
  tipo text not null default 'produtivo' check (tipo in ('produtivo', 'apoio')),
  area_m2 numeric(10, 2) default 0,
  created_at timestamptz not null default now(),
  unique (company_id, nome)
);

create table if not exists public.collaborators (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  sector_id uuid references public.sectors(id) on delete set null,
  matricula text not null,
  pin_hash text, -- armazenar hash bcrypt/argon2, nunca PIN em texto puro em produção
  nome text not null,
  cargo text not null,
  role public.user_role not null default 'operador',
  vinculo public.vinculo_type not null default 'CLT',
  ativo boolean not null default true,
  created_at timestamptz not null default now(),
  unique (company_id, matricula)
);

-- Tabela SEPARADA para salários e custo-hora real (LGPD)
create table if not exists public.collaborator_compensation (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  collaborator_id uuid not null references public.collaborators(id) on delete cascade,
  salario_mensal numeric(12, 2) not null default 0,
  beneficios_mensal numeric(12, 2) not null default 0,
  custo_hora_real numeric(12, 2) not null default 0,
  vigencia_inicio date not null default current_date,
  vigencia_fim date,
  created_at timestamptz not null default now()
);

create index if not exists idx_comp_company on public.collaborator_compensation(company_id);
create index if not exists idx_comp_collab on public.collaborator_compensation(collaborator_id);

create table if not exists public.stages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sector_id uuid references public.sectors(id) on delete set null,
  nome text not null,
  usa_maquina boolean not null default false,
  ordem integer not null default 0,
  unique (company_id, nome)
);

create table if not exists public.machines (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  sector_id uuid references public.sectors(id) on delete set null,
  codigo text not null,
  nome text not null,
  potencia_kw numeric(10, 2) default 0,
  ativo boolean not null default true,
  unique (company_id, codigo)
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  codigo text not null,
  cliente text not null,
  descricao text not null,
  setor_atual text,
  status public.project_status not null default 'em_execucao',
  entrega_prevista date,
  area_m2 numeric(10, 2) default 0,
  dias_fabrica integer not null default 0,
  horas_orcadas numeric(10, 2) not null default 0,
  horas_realizadas numeric(10, 2) not null default 0,
  created_at timestamptz not null default now(),
  unique (company_id, codigo)
);

-- Tabela SEPARADA para valores vendidos, custos e lucro do projeto (LGPD/Sigilo)
create table if not exists public.project_financials (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null unique references public.projects(id) on delete cascade,
  valor_vendido numeric(14, 2) not null default 0,
  custo_orcado numeric(14, 2) not null default 0,
  custo_real numeric(14, 2) not null default 0,
  lucro_liquido_orcado numeric(14, 2) not null default 0,
  lucro_liquido_real numeric(14, 2) not null default 0,
  updated_at timestamptz not null default now()
);

-- =============================================================================
-- APONTAMENTOS DE HORAS
-- =============================================================================
create table if not exists public.time_entries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete restrict,
  collaborator_id uuid not null references public.collaborators(id) on delete restrict,
  stage_id uuid not null references public.stages(id) on delete restrict,
  machine_id uuid references public.machines(id) on delete set null,
  data date not null default current_date,
  inicio time not null,
  fim time,
  duracao_minutos integer not null default 0,
  status public.time_entry_status not null default 'pendente',
  origem public.time_entry_origin not null default 'app_cronometro',
  motivo_parada text,
  observacao text,
  foto_url text,
  hora_extra boolean not null default false,
  aprovado_por uuid references auth.users(id) on delete set null,
  aprovado_em timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_time_entries_company_date on public.time_entries(company_id, data desc);
create index if not exists idx_time_entries_project on public.time_entries(project_id);
create index if not exists idx_time_entries_collab on public.time_entries(collaborator_id);

-- =============================================================================
-- MATERIAIS E BAIXAS
-- =============================================================================
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  codigo text not null,
  descricao text not null,
  unidade text not null default 'un',
  estoque_atual numeric(14, 3) not null default 0,
  ponto_pedido numeric(14, 3) not null default 0,
  unique (company_id, codigo)
);

create table if not exists public.material_requisitions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete restrict,
  material_id uuid not null references public.materials(id) on delete restrict,
  collaborator_id uuid references public.collaborators(id) on delete set null,
  quantidade numeric(14, 3) not null check (quantidade > 0),
  created_at timestamptz not null default now()
);

-- =============================================================================
-- AUDITORIA IMUTÁVEL POR EMPRESA
-- =============================================================================
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  actor_user_id uuid references auth.users(id) on delete set null,
  acao text not null,
  entidade text not null,
  entidade_id uuid,
  valor_anterior jsonb,
  valor_novo jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_company_date on public.audit_logs(company_id, created_at desc);

-- =============================================================================
-- ROW LEVEL SECURITY (ISOLAMENTO TOTAL POR EMPRESA)
-- =============================================================================
alter table public.companies enable row level security;
alter table public.company_memberships enable row level security;
alter table public.sectors enable row level security;
alter table public.collaborators enable row level security;
alter table public.collaborator_compensation enable row level security;
alter table public.stages enable row level security;
alter table public.machines enable row level security;
alter table public.projects enable row level security;
alter table public.project_financials enable row level security;
alter table public.time_entries enable row level security;
alter table public.materials enable row level security;
alter table public.material_requisitions enable row level security;
alter table public.audit_logs enable row level security;

-- companies
create policy "companies_select_member" on public.companies
  for select using (public.is_company_member(id));

create policy "companies_update_admin" on public.companies
  for update using (
    public.has_company_role(id, array['administrador', 'diretor']::public.user_role[])
  );

-- company_memberships
create policy "memberships_select_own_or_admin" on public.company_memberships
  for select using (
    user_id = auth.uid()
    or public.has_company_role(company_id, array['administrador', 'diretor', 'supervisor']::public.user_role[])
  );

create policy "memberships_manage_admin" on public.company_memberships
  for all using (
    public.has_company_role(company_id, array['administrador']::public.user_role[])
  ) with check (
    public.has_company_role(company_id, array['administrador']::public.user_role[])
  );

-- sectors, stages, machines, materials
create policy "sectors_select_member" on public.sectors
  for select using (public.is_company_member(company_id));
create policy "sectors_manage_admin" on public.sectors
  for all using (
    public.has_company_role(company_id, array['administrador', 'diretor']::public.user_role[])
  ) with check (
    public.has_company_role(company_id, array['administrador', 'diretor']::public.user_role[])
  );

create policy "stages_select_member" on public.stages
  for select using (public.is_company_member(company_id));
create policy "stages_manage_admin" on public.stages
  for all using (
    public.has_company_role(company_id, array['administrador', 'diretor']::public.user_role[])
  ) with check (
    public.has_company_role(company_id, array['administrador', 'diretor']::public.user_role[])
  );

create policy "machines_select_member" on public.machines
  for select using (public.is_company_member(company_id));
create policy "machines_manage_admin" on public.machines
  for all using (
    public.has_company_role(company_id, array['administrador', 'diretor']::public.user_role[])
  ) with check (
    public.has_company_role(company_id, array['administrador', 'diretor']::public.user_role[])
  );

create policy "materials_select_member" on public.materials
  for select using (public.is_company_member(company_id));
create policy "materials_manage_admin" on public.materials
  for all using (
    public.has_company_role(company_id, array['administrador', 'diretor', 'administrativo']::public.user_role[])
  ) with check (
    public.has_company_role(company_id, array['administrador', 'diretor', 'administrativo']::public.user_role[])
  );

-- collaborators (todos da empresa podem listar nomes/setores; apenas admin/diretor/financeiro alteram)
create policy "collaborators_select_member" on public.collaborators
  for select using (public.is_company_member(company_id));
create policy "collaborators_manage_admin" on public.collaborators
  for all using (
    public.has_company_role(company_id, array['administrador', 'diretor', 'financeiro']::public.user_role[])
  ) with check (
    public.has_company_role(company_id, array['administrador', 'diretor', 'financeiro']::public.user_role[])
  );

-- collaborator_compensation (LGPD: APENAS financeiro, diretor e administrador!)
create policy "compensation_select_restricted" on public.collaborator_compensation
  for select using (public.has_salary_access(company_id));
create policy "compensation_manage_restricted" on public.collaborator_compensation
  for all using (public.has_salary_access(company_id))
  with check (public.has_salary_access(company_id));

-- projects
create policy "projects_select_member" on public.projects
  for select using (public.is_company_member(company_id));
create policy "projects_manage_manager" on public.projects
  for all using (
    public.has_company_role(company_id, array['administrador', 'diretor', 'supervisor', 'administrativo']::public.user_role[])
  ) with check (
    public.has_company_role(company_id, array['administrador', 'diretor', 'supervisor', 'administrativo']::public.user_role[])
  );

-- project_financials (APENAS financeiro, diretor e administrador!)
create policy "project_financials_select_restricted" on public.project_financials
  for select using (public.has_salary_access(company_id));
create policy "project_financials_manage_restricted" on public.project_financials
  for all using (public.has_salary_access(company_id))
  with check (public.has_salary_access(company_id));

-- time_entries
create policy "time_entries_select_member" on public.time_entries
  for select using (public.is_company_member(company_id));
create policy "time_entries_insert_member" on public.time_entries
  for insert with check (public.is_company_member(company_id));
create policy "time_entries_update_manager_or_owner" on public.time_entries
  for update using (
    public.has_company_role(company_id, array['supervisor', 'financeiro', 'diretor', 'administrador']::public.user_role[])
    or exists (
      select 1 from public.collaborators c
      where c.id = collaborator_id
        and c.user_id = auth.uid()
        and status in ('em_andamento', 'pausado')
    )
  );
create policy "time_entries_delete_manager" on public.time_entries
  for delete using (
    public.has_company_role(company_id, array['supervisor', 'financeiro', 'diretor', 'administrador']::public.user_role[])
  );

-- material_requisitions
create policy "requisitions_select_member" on public.material_requisitions
  for select using (public.is_company_member(company_id));
create policy "requisitions_insert_member" on public.material_requisitions
  for insert with check (public.is_company_member(company_id));

-- audit_logs
create policy "audit_select_manager" on public.audit_logs
  for select using (
    public.has_company_role(company_id, array['supervisor', 'financeiro', 'diretor', 'administrador']::public.user_role[])
  );
create policy "audit_insert_member" on public.audit_logs
  for insert with check (public.is_company_member(company_id));
