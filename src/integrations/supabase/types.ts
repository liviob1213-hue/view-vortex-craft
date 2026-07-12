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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      analyses: {
        Row: {
          analysis: Json | null
          analysis_result: Json | null
          created_at: string
          error: string | null
          id: string
          input_url: string
          nota_viral: number | null
          platform: string | null
          raw_scrape: Json | null
          status: string
          transcript: string | null
          updated_at: string
          user_id: string
          video_url: string | null
        }
        Insert: {
          analysis?: Json | null
          analysis_result?: Json | null
          created_at?: string
          error?: string | null
          id?: string
          input_url: string
          nota_viral?: number | null
          platform?: string | null
          raw_scrape?: Json | null
          status?: string
          transcript?: string | null
          updated_at?: string
          user_id: string
          video_url?: string | null
        }
        Update: {
          analysis?: Json | null
          analysis_result?: Json | null
          created_at?: string
          error?: string | null
          id?: string
          input_url?: string
          nota_viral?: number | null
          platform?: string | null
          raw_scrape?: Json | null
          status?: string
          transcript?: string | null
          updated_at?: string
          user_id?: string
          video_url?: string | null
        }
        Relationships: []
      }
      analysis_feature_uses: {
        Row: {
          analysis_id: string
          created_at: string
          feature: string
          id: string
          user_id: string
        }
        Insert: {
          analysis_id: string
          created_at?: string
          feature: string
          id?: string
          user_id: string
        }
        Update: {
          analysis_id?: string
          created_at?: string
          feature?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analysis_feature_uses_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      recreations: {
        Row: {
          analysis_id: string
          created_at: string
          id: string
          mode: string
          result: Json | null
          user_id: string
        }
        Insert: {
          analysis_id: string
          created_at?: string
          id?: string
          mode: string
          result?: Json | null
          user_id: string
        }
        Update: {
          analysis_id?: string
          created_at?: string
          id?: string
          mode?: string
          result?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recreations_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_credits: {
        Row: {
          credits: number
          kiwify_customer_id: string | null
          kiwify_subscription_id: string | null
          plan_renews_at: string | null
          plan_status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          credits?: number
          kiwify_customer_id?: string | null
          kiwify_subscription_id?: string | null
          plan_renews_at?: string | null
          plan_status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          credits?: number
          kiwify_customer_id?: string | null
          kiwify_subscription_id?: string | null
          plan_renews_at?: string | null
          plan_status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      video_prompt_presets: {
        Row: {
          analysis_id: string | null
          created_at: string
          duration_sec: number
          has_speech: boolean
          id: string
          name: string
          result: Json
          source_video_url: string | null
          speech_language: string | null
          speech_text: string | null
          tool: string
          updated_at: string
          user_email: string | null
          user_id: string
          viral: boolean
        }
        Insert: {
          analysis_id?: string | null
          created_at?: string
          duration_sec?: number
          has_speech?: boolean
          id?: string
          name: string
          result: Json
          source_video_url?: string | null
          speech_language?: string | null
          speech_text?: string | null
          tool: string
          updated_at?: string
          user_email?: string | null
          user_id: string
          viral?: boolean
        }
        Update: {
          analysis_id?: string | null
          created_at?: string
          duration_sec?: number
          has_speech?: boolean
          id?: string
          name?: string
          result?: Json
          source_video_url?: string | null
          speech_language?: string | null
          speech_text?: string | null
          tool?: string
          updated_at?: string
          user_email?: string | null
          user_id?: string
          viral?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "video_prompt_presets_analysis_id_fkey"
            columns: ["analysis_id"]
            isOneToOne: false
            referencedRelation: "analyses"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_credits_by_email: {
        Args: {
          _amount: number
          _email: string
          _plan_status?: string
          _renews_at?: string
        }
        Returns: Json
      }
      count_recreations: {
        Args: { _analysis_id: string; _uid: string }
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      set_plan_by_email: {
        Args: {
          _credits: number
          _email: string
          _plan_status: string
          _renews_at?: string
        }
        Returns: Json
      }
      try_consume_analysis_credit: { Args: { _uid: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
