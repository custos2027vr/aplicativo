export type UserRole =
  | "operador"
  | "administrativo"
  | "supervisor"
  | "financeiro"
  | "diretor"
  | "administrador"
  | "totem";

export type VinculoType = "CLT" | "PJ" | "Temporário";

export type ProjectStatus =
  | "em_execucao"
  | "atrasado"
  | "a_entregar"
  | "concluido"
  | "arquivado";

export type ApontamentoStatus = "pendente" | "revisao" | "aprovado" | "rejeitado";

export interface DashboardUser {
  id: string;
  matricula: string;
  pin: string;
  hasPin?: boolean;
  email?: string | null;
  nome: string;
  cargo: string;
  setor: string;
  role: UserRole;
  vinculo: VinculoType;
  salarioMensal: number; // exibido apenas para financeiro, diretor, administrador
  custoHoraReal: number; // calculado com encargos/benefícios (CLT ~1,8x / 1950h)
  dailyWorkHours?: number; // escala diária (ex.: 8.8h para 44h/sem)
  overtimeMultiplier?: number; // multiplicador hora extra (ex.: 1.5 = +50%)
  ativo: boolean;
}

export interface DashboardProject {
  id: string;
  codigo: string;
  cliente: string;
  descricao: string;
  setorAtual: string;
  status: ProjectStatus;
  entregaPrevista: string;
  areaM2: number;
  diasFabrica: number;
  valorVendido: number;
  custoOrcado: number;
  custoReal: number;
  horasOrcadas: number;
  horasRealizadas: number;
  lucroLiquidoOrcado: number;
  lucroLiquidoReal: number;
}

export interface DashboardTimeEntry {
  id: string;
  userId: string;
  projectId: string;
  etapa: string;
  data: string;
  inicio: string;
  fim: string;
  duracaoMinutos: number;
  origem: "app_cronometro" | "app_manual" | "esquecido" | "web_admin";
  status: ApontamentoStatus;
  motivoParada?: string;
  observacao?: string;
  horaExtra?: boolean;
  calculatedCost?: number;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  autor: string;
  acao: string;
  detalhe: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  operador: "Operador",
  administrativo: "Administrativo",
  supervisor: "Supervisor",
  financeiro: "Financeiro",
  diretor: "Diretor",
  administrador: "Administrador",
  totem: "Totem (Fábrica)",
};

export const ROLES_WITH_SALARY_ACCESS: UserRole[] = [
  "financeiro",
  "diretor",
  "administrador",
];

export const SETORES = [
  "Acabamento",
  "Caldeiraria",
  "Corte",
  "Solda",
  "Montagem",
  "Usinagem",
  "Preparação",
  "Qualidade",
  "Engenharia",
  "PCP",
  "Compras",
  "Administrativo",
] as const;

export const ETAPAS = [
  "ACABAMENTO",
  "CALANDRA",
  "CORTE",
  "DECAPAGEM",
  "DIMENSIONAL",
  "DOBRA",
  "DOCUMENTAÇÃO",
  "FURAÇÃO",
  "GESTÃO DE DEMANDAS",
  "MONTAGEM",
  "PCP",
  "PREPARAÇÃO",
  "SOLDA",
  "TESTE HIDROSTATICO",
  "USINAGEM",
] as const;

export function calcularCustoHora(salarioMensal: number, vinculo: VinculoType): number {
  if (salarioMensal <= 0) return 0;
  if (vinculo === "CLT") {
    // Baseado na memória de cálculo do PDF (R$ 5.500 -> ~R$ 119.700/ano ÷ 1.950h = R$ 61,38/h)
    const custoAnual = salarioMensal * 12 * 1.584 + 15200;
    return Number((custoAnual / 1950).toFixed(2));
  }
  if (vinculo === "PJ") {
    return Number((salarioMensal / 168).toFixed(2));
  }
  return Number(((salarioMensal * 1.15) / 168).toFixed(2));
}

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

export const INITIAL_USERS: DashboardUser[] = [
  {
    id: "op-1",
    matricula: "1042",
    pin: "1234",
    nome: "Carlos Eduardo Silva",
    cargo: "Soldador MIG/TIG",
    setor: "Solda",
    role: "operador",
    vinculo: "CLT",
    salarioMensal: 5500,
    custoHoraReal: 61.38,
    ativo: true,
  },
  {
    id: "op-2",
    matricula: "1088",
    pin: "4321",
    nome: "Marcos Vinícius Souza",
    cargo: "Caldeireiro",
    setor: "Corte",
    role: "operador",
    vinculo: "CLT",
    salarioMensal: 4800,
    custoHoraReal: 54.56,
    ativo: true,
  },
  {
    id: "op-3",
    matricula: "2015",
    pin: "0000",
    nome: "Ana Paula Ferreira",
    cargo: "Analista de PCP",
    setor: "Administrativo",
    role: "administrativo",
    vinculo: "CLT",
    salarioMensal: 4200,
    custoHoraReal: 48.71,
    ativo: true,
  },
  {
    id: "op-4",
    matricula: "3001",
    pin: "9999",
    nome: "Roberto Mendes",
    cargo: "Líder de Produção",
    setor: "Montagem",
    role: "supervisor",
    vinculo: "CLT",
    salarioMensal: 7200,
    custoHoraReal: 77.96,
    ativo: true,
  },
  {
    id: "op-5",
    matricula: "4002",
    pin: "5678",
    nome: "Fernanda Costa",
    cargo: "Controller / Custos",
    setor: "Administrativo",
    role: "financeiro",
    vinculo: "CLT",
    salarioMensal: 8900,
    custoHoraReal: 94.53,
    ativo: true,
  },
  {
    id: "op-6",
    matricula: "5001",
    pin: "8888",
    nome: "Ricardo Almeida",
    cargo: "Diretor Industrial",
    setor: "Administrativo",
    role: "diretor",
    vinculo: "PJ",
    salarioMensal: 18000,
    custoHoraReal: 107.14,
    ativo: true,
  },
];

export const INITIAL_PROJECTS: DashboardProject[] = [
  {
    id: "prj-1",
    codigo: "P-2026-045",
    cliente: "Metalúrgica Alfa",
    descricao: "Máquina de Jato Turbina 600",
    setorAtual: "Solda",
    status: "em_execucao",
    entregaPrevista: "29/12/2026",
    areaM2: 45,
    diasFabrica: 22,
    valorVendido: 147058.82,
    custoOrcado: 100000,
    custoReal: 78400,
    horasOrcadas: 220,
    horasRealizadas: 149.5,
    lucroLiquidoOrcado: 22058.82,
    lucroLiquidoReal: 24900,
  },
  {
    id: "prj-2",
    codigo: "P-2026-048",
    cliente: "AgroIndustrial Sul",
    descricao: "Vaso de Pressão 3.000 L",
    setorAtual: "Montagem",
    status: "atrasado",
    entregaPrevista: "18/12/2026",
    areaM2: 60,
    diasFabrica: 38,
    valorVendido: 118500,
    custoOrcado: 84000,
    custoReal: 91200,
    horasOrcadas: 180,
    horasRealizadas: 196,
    lucroLiquidoOrcado: 16590,
    lucroLiquidoReal: 7900,
  },
  {
    id: "prj-3",
    codigo: "P-2026-051",
    cliente: "Construtora Horizonte",
    descricao: "Estrutura Metálica Galpão B",
    setorAtual: "Corte",
    status: "em_execucao",
    entregaPrevista: "12/01/2027",
    areaM2: 120,
    diasFabrica: 14,
    valorVendido: 265000,
    custoOrcado: 182000,
    custoReal: 69500,
    horasOrcadas: 340,
    horasRealizadas: 115,
    lucroLiquidoOrcado: 42400,
    lucroLiquidoReal: 41200,
  },
  {
    id: "prj-4",
    codigo: "P-2026-053",
    cliente: "Frigorífico Serra",
    descricao: "Dispositivo de Içamento 2t",
    setorAtual: "Pintura",
    status: "a_entregar",
    entregaPrevista: "23/12/2026",
    areaM2: 18,
    diasFabrica: 11,
    valorVendido: 48000,
    custoOrcado: 31500,
    custoReal: 29800,
    horasOrcadas: 64,
    horasRealizadas: 56.5,
    lucroLiquidoOrcado: 9120,
    lucroLiquidoReal: 10150,
  },
];

export const INITIAL_ENTRIES: DashboardTimeEntry[] = [
  {
    id: "te-101",
    userId: "op-1",
    projectId: "prj-1",
    etapa: "Solda",
    data: "2026-12-21",
    inicio: "07:30",
    fim: "10:45",
    duracaoMinutos: 195,
    origem: "app_cronometro",
    status: "aprovado",
    observacao: "Soldagem das longarinas principais concluída.",
  },
  {
    id: "te-102",
    userId: "op-1",
    projectId: "prj-2",
    etapa: "Solda",
    data: "2026-12-21",
    inicio: "11:00",
    fim: "12:00",
    duracaoMinutos: 60,
    origem: "app_manual",
    status: "pendente",
    motivoParada: "Retrabalho",
    observacao: "Ajuste retroativo de 2 cordões no bocal superior.",
  },
  {
    id: "te-103",
    userId: "op-2",
    projectId: "prj-3",
    etapa: "Corte",
    data: "2026-12-21",
    inicio: "07:30",
    fim: "11:30",
    duracaoMinutos: 240,
    origem: "app_cronometro",
    status: "aprovado",
  },
  {
    id: "te-104",
    userId: "op-1",
    projectId: "prj-4",
    etapa: "Montagem",
    data: "2026-12-20",
    inicio: "16:40",
    fim: "17:48",
    duracaoMinutos: 68,
    origem: "esquecido",
    status: "revisao",
    observacao: "Encerrado automaticamente no fim da jornada.",
    horaExtra: true,
  },
  {
    id: "te-105",
    userId: "op-3",
    projectId: "prj-2",
    etapa: "Embalagem",
    data: "2026-12-19",
    inicio: "13:15",
    fim: "15:30",
    duracaoMinutos: 135,
    origem: "app_manual",
    status: "pendente",
    observacao: "Lançamento manual referente ao planejamento de expedição.",
  },
  {
    id: "te-106",
    userId: "op-2",
    projectId: "prj-1",
    etapa: "Dobra",
    data: "2026-12-18",
    inicio: "08:00",
    fim: "11:20",
    duracaoMinutos: 200,
    origem: "app_cronometro",
    status: "aprovado",
  },
];

export const COST_COMPOSITION = [
  { label: "Mão de obra apontada", percent: 34, valor: 91426, color: "bg-blue-600" },
  { label: "Materiais e insumos", percent: 38, valor: 102182, color: "bg-indigo-500" },
  { label: "Terceiros e fretes", percent: 9, valor: 24201, color: "bg-amber-500" },
  { label: "Indiretos (energia/m²/adm)", percent: 11, valor: 29579, color: "bg-emerald-500" },
  { label: "Impostos", percent: 8, valor: 21512, color: "bg-rose-500" },
];
