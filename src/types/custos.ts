export type UserRole =
  | 'operador'
  | 'administrativo'
  | 'supervisor'
  | 'financeiro'
  | 'diretor'
  | 'administrador';

export type ProjectStatus = 'em_execucao' | 'atrasado' | 'a_entregar' | 'concluido';

export type TimeEntryStatus = 'em_andamento' | 'pausado' | 'concluido' | 'pendente' | 'revisao';

export type PauseReason =
  | 'Aguardando material'
  | 'Aguardando desenho'
  | 'Máquina quebrada'
  | 'Retrabalho'
  | 'Falta de energia';

export interface OperatorProfile {
  id: string;
  matricula: string;
  pin: string;
  nome: string;
  cargo: string;
  setor: string;
  role: UserRole;
  iniciais: string;
}

export interface ProjectItem {
  id: string;
  codigo: string;
  cliente: string;
  descricao: string;
  setorAtual: string;
  status: ProjectStatus;
  entregaPrevista: string;
  progressoHoras: number; // 0-100
  horasOrcadas: number;
  horasRealizadas: number;
}

export interface StageItem {
  id: string;
  nome: string;
  setorDono: string;
  usaMaquina: boolean;
}

export interface MachineItem {
  id: string;
  codigo: string;
  nome: string;
  setor: string;
}

export interface TimeEntry {
  id: string;
  operatorId: string;
  projectId: string;
  stageId: string;
  machineId?: string;
  data: string; // YYYY-MM-DD
  inicio: string; // HH:mm
  fim?: string; // HH:mm
  duracaoMinutos: number;
  status: TimeEntryStatus;
  origem: 'cronometro' | 'manual' | 'esquecido';
  motivoParada?: PauseReason;
  observacao?: string;
  temFoto?: boolean;
  sincronizado: boolean;
  horaExtra?: boolean;
}

export interface MaterialItem {
  id: string;
  codigo: string;
  descricao: string;
  unidade: string;
  estoqueAtual: number;
}

export interface MaterialRequisition {
  id: string;
  projectId: string;
  materialId: string;
  quantidade: number;
  operadorNome: string;
  horario: string;
  sincronizado: boolean;
}

export const PAUSE_REASONS: { label: PauseReason; contaNoProjeto: boolean; hint: string }[] = [
  { label: 'Aguardando material', contaNoProjeto: false, hint: 'Custo indireto / perda' },
  { label: 'Aguardando desenho', contaNoProjeto: false, hint: 'Custo indireto / perda' },
  { label: 'Máquina quebrada', contaNoProjeto: false, hint: 'Custo indireto / manutenção' },
  { label: 'Retrabalho', contaNoProjeto: true, hint: 'Vai direto para o projeto' },
  { label: 'Falta de energia', contaNoProjeto: false, hint: 'Custo indireto / perda' },
];
