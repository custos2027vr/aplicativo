export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '17.1';
  };
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string;
          actor_user_id: string | null;
          created_at: string;
          entity: string;
          entity_id: string | null;
          id: string;
          new_value: Json | null;
          previous_value: Json | null;
          tenant_id: string;
        };
        Insert: {
          action: string;
          actor_user_id?: string | null;
          created_at?: string;
          entity: string;
          entity_id?: string | null;
          id?: string;
          new_value?: Json | null;
          previous_value?: Json | null;
          tenant_id: string;
        };
        Update: {
          action?: string;
          actor_user_id?: string | null;
          created_at?: string;
          entity?: string;
          entity_id?: string | null;
          id?: string;
          new_value?: Json | null;
          previous_value?: Json | null;
          tenant_id?: string;
        };
        Relationships: [];
      };
      employee_cost_rates: {
        Row: {
          annual_available_hours: number;
          annual_total_cost: number;
          created_at: string;
          hourly_cost: number;
          id: string;
          monthly_base_salary: number;
          tenant_id: string;
          user_id: string;
          valid_from: string;
          valid_to: string | null;
        };
        Insert: {
          annual_available_hours: number;
          annual_total_cost: number;
          created_at?: string;
          hourly_cost: number;
          id?: string;
          monthly_base_salary: number;
          tenant_id: string;
          user_id: string;
          valid_from: string;
          valid_to?: string | null;
        };
        Update: {
          annual_available_hours?: number;
          annual_total_cost?: number;
          created_at?: string;
          hourly_cost?: number;
          id?: string;
          monthly_base_salary?: number;
          tenant_id?: string;
          user_id?: string;
          valid_from?: string;
          valid_to?: string | null;
        };
        Relationships: [];
      };
      material_requisitions: {
        Row: {
          created_at: string;
          id: string;
          material_id: string;
          project_id: string;
          quantity: number;
          tenant_id: string;
          total_cost: number;
          unit_cost: number;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          material_id: string;
          project_id: string;
          quantity: number;
          tenant_id: string;
          total_cost?: number;
          unit_cost?: number;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          material_id?: string;
          project_id?: string;
          quantity?: number;
          tenant_id?: string;
          total_cost?: number;
          unit_cost?: number;
          user_id?: string | null;
        };
        Relationships: [];
      };
      materials: {
        Row: {
          average_cost: number;
          code: string;
          created_at: string;
          current_stock: number;
          description: string;
          id: string;
          is_active: boolean;
          min_stock: number;
          tenant_id: string;
          unit: string;
        };
        Insert: {
          average_cost?: number;
          code: string;
          created_at?: string;
          current_stock?: number;
          description: string;
          id?: string;
          is_active?: boolean;
          min_stock?: number;
          tenant_id: string;
          unit?: string;
        };
        Update: {
          average_cost?: number;
          code?: string;
          created_at?: string;
          current_stock?: number;
          description?: string;
          id?: string;
          is_active?: boolean;
          min_stock?: number;
          tenant_id?: string;
          unit?: string;
        };
        Relationships: [];
      };
      projects: {
        Row: {
          budgeted_cost: number;
          client_name: string;
          created_at: string;
          description: string | null;
          due_date: string | null;
          id: string;
          project_code: string;
          sold_value: number;
          start_date: string | null;
          status: string;
          tenant_id: string;
        };
        Insert: {
          budgeted_cost?: number;
          client_name: string;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          project_code: string;
          sold_value?: number;
          start_date?: string | null;
          status?: string;
          tenant_id: string;
        };
        Update: {
          budgeted_cost?: number;
          client_name?: string;
          created_at?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          project_code?: string;
          sold_value?: number;
          start_date?: string | null;
          status?: string;
          tenant_id?: string;
        };
        Relationships: [];
      };
      tenants: {
        Row: {
          cnpj: string;
          created_at: string;
          id: string;
          legal_name: string;
          logo_url: string | null;
          standard_weekly_hours: number;
          tax_regime: string;
        };
        Insert: {
          cnpj: string;
          created_at?: string;
          id?: string;
          legal_name: string;
          logo_url?: string | null;
          standard_weekly_hours?: number;
          tax_regime?: string;
        };
        Update: {
          cnpj?: string;
          created_at?: string;
          id?: string;
          legal_name?: string;
          logo_url?: string | null;
          standard_weekly_hours?: number;
          tax_regime?: string;
        };
        Relationships: [];
      };
      time_entries: {
        Row: {
          applied_hourly_cost: number;
          approval_status: string;
          approved_at: string | null;
          approved_by: string | null;
          calculated_cost: number;
          created_at: string;
          ended_at: string | null;
          entry_type: string;
          hours: number;
          id: string;
          idle_reason: string | null;
          project_id: string;
          stage_name: string;
          started_at: string;
          tenant_id: string;
          user_id: string;
        };
        Insert: {
          applied_hourly_cost?: number;
          approval_status?: string;
          approved_at?: string | null;
          approved_by?: string | null;
          calculated_cost?: number;
          created_at?: string;
          ended_at?: string | null;
          entry_type?: string;
          hours?: number;
          id?: string;
          idle_reason?: string | null;
          project_id: string;
          stage_name: string;
          started_at: string;
          tenant_id: string;
          user_id: string;
        };
        Update: {
          applied_hourly_cost?: number;
          approval_status?: string;
          approved_at?: string | null;
          approved_by?: string | null;
          calculated_cost?: number;
          created_at?: string;
          ended_at?: string | null;
          entry_type?: string;
          hours?: number;
          id?: string;
          idle_reason?: string | null;
          project_id?: string;
          stage_name?: string;
          started_at?: string;
          tenant_id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      users: {
        Row: {
          auth_user_id: string | null;
          badge_code: string;
          created_at: string;
          daily_work_hours: number;
          email: string | null;
          full_name: string;
          has_pin: boolean;
          id: string;
          is_active: boolean;
          overtime_multiplier: number;
          pin_or_password_hash: string;
          role: string;
          sector_name: string | null;
          tenant_id: string;
        };
        Insert: {
          auth_user_id?: string | null;
          badge_code: string;
          created_at?: string;
          daily_work_hours?: number;
          email?: string | null;
          full_name: string;
          has_pin?: boolean;
          id?: string;
          is_active?: boolean;
          overtime_multiplier?: number;
          pin_or_password_hash: string;
          role: string;
          sector_name?: string | null;
          tenant_id: string;
        };
        Update: {
          auth_user_id?: string | null;
          badge_code?: string;
          created_at?: string;
          daily_work_hours?: number;
          email?: string | null;
          full_name?: string;
          has_pin?: boolean;
          id?: string;
          is_active?: boolean;
          overtime_multiplier?: number;
          pin_or_password_hash?: string;
          role?: string;
          sector_name?: string | null;
          tenant_id?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      bootstrap_tenant: {
        Args: {
          p_badge_code?: string;
          p_cnpj: string;
          p_full_name: string;
          p_legal_name: string;
        };
        Returns: Json;
      };
      has_tenant_role: {
        Args: { allowed_roles: string[]; target_tenant_id: string };
        Returns: boolean;
      };
      has_tenant_salary_access: {
        Args: { target_tenant_id: string };
        Returns: boolean;
      };
      set_user_pin: {
        Args: { p_pin: string; p_user_id: string };
        Returns: boolean;
      };
      verify_operator_pin: {
        Args: { p_pin: string; p_user_id: string };
        Returns: boolean;
      };
      is_tenant_member: {
        Args: { target_tenant_id: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
