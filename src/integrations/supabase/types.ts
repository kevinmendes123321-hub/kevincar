export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      chamados_emergencia: {
        Row: {
          aceite_termos: boolean
          ano: string | null
          comprovante_url: string | null
          created_at: string
          descricao: string
          distancia_km: number | null
          endereco: string
          foto_url: string | null
          id: string
          lat: number | null
          lng: number | null
          luz_injecao: string | null
          modelo: string | null
          motor_gira: string | null
          nome: string
          observacao_interna: string | null
          painel_acende: string | null
          pegou_e_morreu: string | null
          placa: string | null
          status: string
          status_pagamento: string
          suspeita_bateria: string | null
          taxa: number
          token_publico: string
          updated_at: string
          veiculo: string
          whatsapp: string
        }
        Insert: {
          aceite_termos?: boolean
          ano?: string | null
          comprovante_url?: string | null
          created_at?: string
          descricao: string
          distancia_km?: number | null
          endereco: string
          foto_url?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          luz_injecao?: string | null
          modelo?: string | null
          motor_gira?: string | null
          nome: string
          observacao_interna?: string | null
          painel_acende?: string | null
          pegou_e_morreu?: string | null
          placa?: string | null
          status?: string
          status_pagamento?: string
          suspeita_bateria?: string | null
          taxa?: number
          token_publico?: string
          updated_at?: string
          veiculo: string
          whatsapp: string
        }
        Update: {
          aceite_termos?: boolean
          ano?: string | null
          comprovante_url?: string | null
          created_at?: string
          descricao?: string
          distancia_km?: number | null
          endereco?: string
          foto_url?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          luz_injecao?: string | null
          modelo?: string | null
          motor_gira?: string | null
          nome?: string
          observacao_interna?: string | null
          painel_acende?: string | null
          pegou_e_morreu?: string | null
          placa?: string | null
          status?: string
          status_pagamento?: string
          suspeita_bateria?: string | null
          taxa?: number
          token_publico?: string
          updated_at?: string
          veiculo?: string
          whatsapp?: string
        }
        Relationships: []
      }
      clientes: {
        Row: {
          cidade: string | null
          created_at: string
          email: string | null
          id: string
          nome: string
          observacoes: string | null
          telefone: string | null
          updated_at: string
        }
        Insert: {
          cidade?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome: string
          observacoes?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          cidade?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          observacoes?: string | null
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      emergencia_config: {
        Row: {
          ativo: boolean
          created_at: string
          id: string
          km_incluido: number
          oficina_lat: number | null
          oficina_lng: number | null
          pix_chave: string | null
          pix_nome: string | null
          taxa_00_03: number
          taxa_18_22: number
          taxa_22_00: number
          taxa_ate_18: number
          updated_at: string
          valor_km_adicional: number
          whatsapp_oficina: string | null
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          id?: string
          km_incluido?: number
          oficina_lat?: number | null
          oficina_lng?: number | null
          pix_chave?: string | null
          pix_nome?: string | null
          taxa_00_03?: number
          taxa_18_22?: number
          taxa_22_00?: number
          taxa_ate_18?: number
          updated_at?: string
          valor_km_adicional?: number
          whatsapp_oficina?: string | null
        }
        Update: {
          ativo?: boolean
          created_at?: string
          id?: string
          km_incluido?: number
          oficina_lat?: number | null
          oficina_lng?: number | null
          pix_chave?: string | null
          pix_nome?: string | null
          taxa_00_03?: number
          taxa_18_22?: number
          taxa_22_00?: number
          taxa_ate_18?: number
          updated_at?: string
          valor_km_adicional?: number
          whatsapp_oficina?: string | null
        }
        Relationships: []
      }
      lancamentos: {
        Row: {
          created_at: string
          data: string
          descricao: string
          id: string
          observacoes: string | null
          pago: boolean
          placa: string | null
          servico: string | null
          updated_at: string
          usou_scanner: boolean
          valor: number
          valor_scanner: number
          veiculo: string | null
        }
        Insert: {
          created_at?: string
          data?: string
          descricao: string
          id?: string
          observacoes?: string | null
          pago?: boolean
          placa?: string | null
          servico?: string | null
          updated_at?: string
          usou_scanner?: boolean
          valor?: number
          valor_scanner?: number
          veiculo?: string | null
        }
        Update: {
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          observacoes?: string | null
          pago?: boolean
          placa?: string | null
          servico?: string | null
          updated_at?: string
          usou_scanner?: boolean
          valor?: number
          valor_scanner?: number
          veiculo?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string | null
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string | null
        }
        Relationships: []
      }
      servicos_veiculo: {
        Row: {
          created_at: string
          data: string
          descricao: string
          id: string
          pago: boolean
          valor: number
          veiculo_id: string
        }
        Insert: {
          created_at?: string
          data?: string
          descricao: string
          id?: string
          pago?: boolean
          valor?: number
          veiculo_id: string
        }
        Update: {
          created_at?: string
          data?: string
          descricao?: string
          id?: string
          pago?: boolean
          valor?: number
          veiculo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "servicos_veiculo_veiculo_id_fkey"
            columns: ["veiculo_id"]
            isOneToOne: false
            referencedRelation: "veiculos"
            referencedColumns: ["id"]
          },
        ]
      }
      veiculos: {
        Row: {
          ano: number | null
          categoria: string | null
          chassi: string | null
          cliente: string | null
          combustivel: string | null
          cor: string | null
          created_at: string
          id: string
          marca: string | null
          modelo: string | null
          municipio: string | null
          observacoes: string | null
          placa: string
          renavam: string | null
          uf: string | null
          updated_at: string
        }
        Insert: {
          ano?: number | null
          categoria?: string | null
          chassi?: string | null
          cliente?: string | null
          combustivel?: string | null
          cor?: string | null
          created_at?: string
          id?: string
          marca?: string | null
          modelo?: string | null
          municipio?: string | null
          observacoes?: string | null
          placa: string
          renavam?: string | null
          uf?: string | null
          updated_at?: string
        }
        Update: {
          ano?: number | null
          categoria?: string | null
          chassi?: string | null
          cliente?: string | null
          combustivel?: string | null
          cor?: string | null
          created_at?: string
          id?: string
          marca?: string | null
          modelo?: string | null
          municipio?: string | null
          observacoes?: string | null
          placa?: string
          renavam?: string | null
          uf?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
