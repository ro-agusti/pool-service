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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      customers: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          org_id: string
          phone: string | null
          xero_contact_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          org_id: string
          phone?: string | null
          xero_contact_id?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          org_id?: string
          phone?: string | null
          xero_contact_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      integrations: {
        Row: {
          access_token: string | null
          connected_at: string | null
          id: string
          org_id: string
          provider: string
          refresh_token: string | null
          tenant_id: string | null
          tenant_name: string | null
          token_expires_at: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          connected_at?: string | null
          id?: string
          org_id: string
          provider?: string
          refresh_token?: string | null
          tenant_id?: string | null
          tenant_name?: string | null
          token_expires_at?: string | null
        }
        Update: {
          access_token?: string | null
          connected_at?: string | null
          id?: string
          org_id?: string
          provider?: string
          refresh_token?: string | null
          tenant_id?: string | null
          tenant_name?: string | null
          token_expires_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integrations_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          created_at: string | null
          due_date: string | null
          id: string
          invoice_number: number | null
          lines_snapshot: Json | null
          org_id: string
          org_snapshot: Json | null
          paid_at: string | null
          pdf_url: string | null
          quote_id: string | null
          status: string | null
          visit_id: string | null
          xero_invoice_id: string | null
          xero_synced_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          due_date?: string | null
          id?: string
          invoice_number?: number | null
          lines_snapshot?: Json | null
          org_id: string
          org_snapshot?: Json | null
          paid_at?: string | null
          pdf_url?: string | null
          quote_id?: string | null
          status?: string | null
          visit_id?: string | null
          xero_invoice_id?: string | null
          xero_synced_at?: string | null
        }
        Update: {
          created_at?: string | null
          due_date?: string | null
          id?: string
          invoice_number?: number | null
          lines_snapshot?: Json | null
          org_id?: string
          org_snapshot?: Json | null
          paid_at?: string | null
          pdf_url?: string | null
          quote_id?: string | null
          status?: string | null
          visit_id?: string | null
          xero_invoice_id?: string | null
          xero_synced_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      org_settings: {
        Row: {
          abn: string | null
          address: string | null
          business_name: string | null
          created_at: string | null
          email: string | null
          logo_url: string | null
          org_id: string
          phone: string | null
          postcode: string | null
          state: string | null
          suburb: string | null
        }
        ComputedFields: never
        Insert: {
          abn?: string | null
          address?: string | null
          business_name?: string | null
          created_at?: string | null
          email?: string | null
          logo_url?: string | null
          org_id: string
          phone?: string | null
          postcode?: string | null
          state?: string | null
          suburb?: string | null
        }
        Update: {
          abn?: string | null
          address?: string | null
          business_name?: string | null
          created_at?: string | null
          email?: string | null
          logo_url?: string | null
          org_id?: string
          phone?: string | null
          postcode?: string | null
          state?: string | null
          suburb?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "org_settings_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          logo_url: string | null
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          logo_url?: string | null
          name: string
          slug: string
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          slug?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          active: boolean | null
          created_at: string | null
          id: string
          is_chemical: boolean | null
          name: string
          org_id: string
          sort_order: number | null
          unit: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          id?: string
          is_chemical?: boolean | null
          name: string
          org_id: string
          sort_order?: number | null
          unit?: string
          unit_price?: number
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          id?: string
          is_chemical?: boolean | null
          name?: string
          org_id?: string
          sort_order?: number | null
          unit?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "products_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      properties: {
        Row: {
          address: string
          customer_id: string
          id: string
          lat: number | null
          lng: number | null
          notes: string | null
          org_id: string
          pool_type: string | null
          pool_volume_litres: number | null
          postcode: string | null
          state: string | null
          suburb: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          customer_id: string
          id?: string
          lat?: number | null
          lng?: number | null
          notes?: string | null
          org_id: string
          pool_type?: string | null
          pool_volume_litres?: number | null
          postcode?: string | null
          state?: string | null
          suburb?: string | null
        }
        Update: {
          address?: string
          customer_id?: string
          id?: string
          lat?: number | null
          lng?: number | null
          notes?: string | null
          org_id?: string
          pool_type?: string | null
          pool_volume_litres?: number | null
          postcode?: string | null
          state?: string | null
          suburb?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "properties_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "properties_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_items: {
        Row: {
          description: string
          id: string
          qty: number
          quote_id: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          description: string
          id?: string
          qty?: number
          quote_id: string
          unit_price?: number
        }
        Update: {
          description?: string
          id?: string
          qty?: number
          quote_id?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          created_at: string | null
          id: string
          notes: string | null
          org_id: string
          status: string | null
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          notes?: string | null
          org_id: string
          status?: string | null
          visit_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          notes?: string | null
          org_id?: string
          status?: string | null
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      route_visits: {
        Row: {
          estimated_arrival: string | null
          estimated_distance_meters: number | null
          estimated_travel_mins: number | null
          id: string
          position: number
          route_id: string
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          estimated_arrival?: string | null
          estimated_distance_meters?: number | null
          estimated_travel_mins?: number | null
          id?: string
          position: number
          route_id: string
          visit_id: string
        }
        Update: {
          estimated_arrival?: string | null
          estimated_distance_meters?: number | null
          estimated_travel_mins?: number | null
          id?: string
          position?: number
          route_id?: string
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "route_visits_route_id_fkey"
            columns: ["route_id"]
            isOneToOne: false
            referencedRelation: "routes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "route_visits_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      routes: {
        Row: {
          created_at: string | null
          date: string
          id: string
          optimized_at: string | null
          org_id: string
          origin_lat: number | null
          origin_lng: number | null
          status: string
          technician_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          date: string
          id?: string
          optimized_at?: string | null
          org_id: string
          origin_lat?: number | null
          origin_lng?: number | null
          status?: string
          technician_id: string
        }
        Update: {
          created_at?: string | null
          date?: string
          id?: string
          optimized_at?: string | null
          org_id?: string
          origin_lat?: number | null
          origin_lng?: number | null
          status?: string
          technician_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "routes_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "routes_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      service_plans: {
        Row: {
          active: boolean
          created_at: string | null
          end_date: string | null
          id: string
          notes: string | null
          org_id: string
          pool_equipment: Json | null
          preferred_day_of_week: number
          preferred_time: string
          property_id: string
          recurrence: string
          start_date: string
          technician_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          org_id: string
          pool_equipment?: Json | null
          preferred_day_of_week: number
          preferred_time?: string
          property_id: string
          recurrence: string
          start_date?: string
          technician_id: string
        }
        Update: {
          active?: boolean
          created_at?: string | null
          end_date?: string | null
          id?: string
          notes?: string | null
          org_id?: string
          pool_equipment?: Json | null
          preferred_day_of_week?: number
          preferred_time?: string
          property_id?: string
          recurrence?: string
          start_date?: string
          technician_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_plans_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_plans_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_plans_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          active: boolean | null
          address: string | null
          avatar_url: string | null
          away_from: string | null
          away_to: string | null
          email: string | null
          id: string
          lat: number | null
          lng: number | null
          name: string | null
          org_id: string | null
          phone: string | null
          role: string
          working_days: number[] | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          address?: string | null
          avatar_url?: string | null
          away_from?: string | null
          away_to?: string | null
          email?: string | null
          id: string
          lat?: number | null
          lng?: number | null
          name?: string | null
          org_id?: string | null
          phone?: string | null
          role?: string
          working_days?: number[] | null
        }
        Update: {
          active?: boolean | null
          address?: string | null
          avatar_url?: string | null
          away_from?: string | null
          away_to?: string | null
          email?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          name?: string | null
          org_id?: string | null
          phone?: string | null
          role?: string
          working_days?: number[] | null
        }
        Relationships: [
          {
            foreignKeyName: "users_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_checklists: {
        Row: {
          alkalinity: number | null
          calcium_hardness: number | null
          chemicals_added: Json | null
          chlorine: number | null
          completed_at: string | null
          general_clean: boolean | null
          id: string
          notes: string | null
          org_id: string
          ph: number | null
          photos: Json | null
          salt: number | null
          spin_filter: boolean | null
          stabiliser: number | null
          tasks_completed: Json | null
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          alkalinity?: number | null
          calcium_hardness?: number | null
          chemicals_added?: Json | null
          chlorine?: number | null
          completed_at?: string | null
          general_clean?: boolean | null
          id?: string
          notes?: string | null
          org_id: string
          ph?: number | null
          photos?: Json | null
          salt?: number | null
          spin_filter?: boolean | null
          stabiliser?: number | null
          tasks_completed?: Json | null
          visit_id: string
        }
        Update: {
          alkalinity?: number | null
          calcium_hardness?: number | null
          chemicals_added?: Json | null
          chlorine?: number | null
          completed_at?: string | null
          general_clean?: boolean | null
          id?: string
          notes?: string | null
          org_id?: string
          ph?: number | null
          photos?: Json | null
          salt?: number | null
          spin_filter?: boolean | null
          stabiliser?: number | null
          tasks_completed?: Json | null
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_checklists_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_checklists_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: true
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      visit_logs: {
        Row: {
          changed_by: string
          created_at: string | null
          id: string
          new_date: string | null
          new_status: string | null
          old_date: string | null
          old_status: string | null
          org_id: string
          reason: string | null
          visit_id: string
        }
        ComputedFields: never
        Insert: {
          changed_by: string
          created_at?: string | null
          id?: string
          new_date?: string | null
          new_status?: string | null
          old_date?: string | null
          old_status?: string | null
          org_id: string
          reason?: string | null
          visit_id: string
        }
        Update: {
          changed_by?: string
          created_at?: string | null
          id?: string
          new_date?: string | null
          new_status?: string | null
          old_date?: string | null
          old_status?: string | null
          org_id?: string
          reason?: string | null
          visit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_logs_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_logs_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_logs_visit_id_fkey"
            columns: ["visit_id"]
            isOneToOne: false
            referencedRelation: "visits"
            referencedColumns: ["id"]
          },
        ]
      }
      visits: {
        Row: {
          created_at: string | null
          flexible: boolean
          id: string
          notes: string | null
          org_id: string
          property_id: string
          scheduled_date: string
          scheduled_time: string | null
          service_plan_id: string | null
          skip_reason: string | null
          status: string
          technician_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          flexible?: boolean
          id?: string
          notes?: string | null
          org_id: string
          property_id: string
          scheduled_date: string
          scheduled_time?: string | null
          service_plan_id?: string | null
          skip_reason?: string | null
          status?: string
          technician_id: string
          type: string
        }
        Update: {
          created_at?: string | null
          flexible?: boolean
          id?: string
          notes?: string | null
          org_id?: string
          property_id?: string
          scheduled_date?: string
          scheduled_time?: string | null
          service_plan_id?: string | null
          skip_reason?: string | null
          status?: string
          technician_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "visits_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_service_plan_id_fkey"
            columns: ["service_plan_id"]
            isOneToOne: false
            referencedRelation: "service_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visits_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_org_id: { Args: Record<PropertyKey, never>; Returns: string }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
