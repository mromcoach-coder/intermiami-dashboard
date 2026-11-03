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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      athletes: {
        Row: {
          archived: boolean
          athlete_code: string
          birth_date: string | null
          created_at: string
          full_name: string
          height_cm: number | null
          id: string
          jersey_number: number | null
          photo_url: string | null
          physical_source: string | null
          position: string | null
          roster_source: string | null
          roster_status: string
          sport: string
          team: string
          updated_at: string
          user_id: string | null
          weight_kg: number | null
        }
        Insert: {
          archived?: boolean
          athlete_code?: string
          birth_date?: string | null
          created_at?: string
          full_name: string
          height_cm?: number | null
          id?: string
          jersey_number?: number | null
          photo_url?: string | null
          physical_source?: string | null
          position?: string | null
          roster_source?: string | null
          roster_status?: string
          sport?: string
          team?: string
          updated_at?: string
          user_id?: string | null
          weight_kg?: number | null
        }
        Update: {
          archived?: boolean
          athlete_code?: string
          birth_date?: string | null
          created_at?: string
          full_name?: string
          height_cm?: number | null
          id?: string
          jersey_number?: number | null
          photo_url?: string | null
          physical_source?: string | null
          position?: string | null
          roster_source?: string | null
          roster_status?: string
          sport?: string
          team?: string
          updated_at?: string
          user_id?: string | null
          weight_kg?: number | null
        }
        Relationships: []
      }
      clinical_notes: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string
        }
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          note: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinical_notes_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      injuries: {
        Row: {
          archived: boolean
          archived_at: string | null
          athlete_id: string
          body_region: string | null
          category: string
          cleared_at: string | null
          cleared_by: string | null
          created_at: string
          created_by: string | null
          description: string | null
          expected_return: string | null
          id: string
          injury_code: string
          next_review: string | null
          phase: string | null
          registered_on: string
          resolved_on: string | null
          responsible_staff: string | null
          side: string | null
          status: string
        }
        Insert: {
          archived?: boolean
          archived_at?: string | null
          athlete_id: string
          body_region?: string | null
          category: string
          cleared_at?: string | null
          cleared_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          expected_return?: string | null
          id?: string
          injury_code?: string
          next_review?: string | null
          phase?: string | null
          registered_on?: string
          resolved_on?: string | null
          responsible_staff?: string | null
          side?: string | null
          status?: string
        }
        Update: {
          archived?: boolean
          archived_at?: string | null
          athlete_id?: string
          body_region?: string | null
          category?: string
          cleared_at?: string | null
          cleared_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          expected_return?: string | null
          id?: string
          injury_code?: string
          next_review?: string | null
          phase?: string | null
          registered_on?: string
          resolved_on?: string | null
          responsible_staff?: string | null
          side?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "injuries_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
        ]
      }
      injury_clinical_notes: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          injury_id: string
          note: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id: string
          note: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id?: string
          note?: string
        }
        Relationships: [
          {
            foreignKeyName: "injury_clinical_notes_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      injury_events: {
        Row: {
          actor: string | null
          created_at: string
          field: string
          id: string
          injury_id: string
          new_value: string | null
          old_value: string | null
        }
        Insert: {
          actor?: string | null
          created_at?: string
          field: string
          id?: string
          injury_id: string
          new_value?: string | null
          old_value?: string | null
        }
        Update: {
          actor?: string | null
          created_at?: string
          field?: string
          id?: string
          injury_id?: string
          new_value?: string | null
          old_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "injury_events_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_followups: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          followup_date: string
          id: string
          injury_id: string | null
          next_followup: string | null
          note: string
          surgery_id: string | null
        }
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          followup_date?: string
          id?: string
          injury_id?: string | null
          next_followup?: string | null
          note: string
          surgery_id?: string | null
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          followup_date?: string
          id?: string
          injury_id?: string | null
          next_followup?: string | null
          note?: string
          surgery_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "medical_followups_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_followups_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_followups_surgery_id_fkey"
            columns: ["surgery_id"]
            isOneToOne: false
            referencedRelation: "surgeries"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
        }
        Relationships: []
      }
      rehab_exercises: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          duration_minutes: number | null
          id: string
          instructions: string | null
          name: string
          plan_id: string
          reps: number | null
          sets: number | null
          sort_order: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          instructions?: string | null
          name: string
          plan_id: string
          reps?: number | null
          sets?: number | null
          sort_order?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          instructions?: string | null
          name?: string
          plan_id?: string
          reps?: number | null
          sets?: number | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "rehab_exercises_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "rehab_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      rehab_plans: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          athlete_id: string
          athlete_instructions: string | null
          created_at: string
          created_by: string | null
          id: string
          injury_id: string | null
          next_review: string | null
          phase: string
          plan_name: string | null
          status: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          athlete_id: string
          athlete_instructions?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id?: string | null
          next_review?: string | null
          phase: string
          plan_name?: string | null
          status?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          athlete_id?: string
          athlete_instructions?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id?: string | null
          next_review?: string | null
          phase?: string
          plan_name?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "rehab_plans_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rehab_plans_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          id: string
          injury_id: string | null
          responsible_staff: string | null
          review_type: string
          scheduled_for: string
        }
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id?: string | null
          responsible_staff?: string | null
          review_type: string
          scheduled_for: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          injury_id?: string | null
          responsible_staff?: string | null
          review_type?: string
          scheduled_for?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          athlete_id: string
          comment: string | null
          created_at: string
          created_by: string | null
          duration_minutes: number | null
          fatigue: number | null
          gps_distance_m: number | null
          gps_hsr_m: number | null
          id: string
          injury_id: string | null
          location: string | null
          objective: string | null
          pain_post: number | null
          pain_pre: number | null
          phase: string | null
          rpe: number | null
          session_load: number | null
          session_type: string
          sleep_quality: number | null
          soreness: number | null
          staff_name: string | null
          starts_at: string
          status: string
          stress: number | null
        }
        Insert: {
          athlete_id: string
          comment?: string | null
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          fatigue?: number | null
          gps_distance_m?: number | null
          gps_hsr_m?: number | null
          id?: string
          injury_id?: string | null
          location?: string | null
          objective?: string | null
          pain_post?: number | null
          pain_pre?: number | null
          phase?: string | null
          rpe?: number | null
          session_load?: number | null
          session_type: string
          sleep_quality?: number | null
          soreness?: number | null
          staff_name?: string | null
          starts_at: string
          status?: string
          stress?: number | null
        }
        Update: {
          athlete_id?: string
          comment?: string | null
          created_at?: string
          created_by?: string | null
          duration_minutes?: number | null
          fatigue?: number | null
          gps_distance_m?: number | null
          gps_hsr_m?: number | null
          id?: string
          injury_id?: string | null
          location?: string | null
          objective?: string | null
          pain_post?: number | null
          pain_pre?: number | null
          phase?: string | null
          rpe?: number | null
          session_load?: number | null
          session_type?: string
          sleep_quality?: number | null
          soreness?: number | null
          staff_name?: string | null
          starts_at?: string
          status?: string
          stress?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      surgeries: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          hospital: string | null
          id: string
          injury_id: string | null
          notes: string | null
          procedure: string
          status: string
          surgeon: string | null
          surgery_date: string
        }
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          hospital?: string | null
          id?: string
          injury_id?: string | null
          notes?: string | null
          procedure: string
          status?: string
          surgeon?: string | null
          surgery_date: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          hospital?: string | null
          id?: string
          injury_id?: string | null
          notes?: string | null
          procedure?: string
          status?: string
          surgeon?: string | null
          surgery_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "surgeries_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surgeries_injury_id_fkey"
            columns: ["injury_id"]
            isOneToOne: false
            referencedRelation: "injuries"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wellness_audit_log: {
        Row: {
          action: string
          actor: string | null
          created_at: string
          flag_id: string | null
          id: string
          snapshot: Json
          survey_id: string | null
        }
        Insert: {
          action: string
          actor?: string | null
          created_at?: string
          flag_id?: string | null
          id?: string
          snapshot?: Json
          survey_id?: string | null
        }
        Update: {
          action?: string
          actor?: string | null
          created_at?: string
          flag_id?: string | null
          id?: string
          snapshot?: Json
          survey_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wellness_audit_log_flag_id_fkey"
            columns: ["flag_id"]
            isOneToOne: false
            referencedRelation: "wellness_review_flags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wellness_audit_log_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "wellness_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_flag_settings: {
        Row: {
          baseline_surveys: number
          decline_surveys: number
          fatigue_rise: number
          id: boolean
          missed_surveys: number
          overdue_hours: number
          soreness_rise: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          baseline_surveys?: number
          decline_surveys?: number
          fatigue_rise?: number
          id?: boolean
          missed_surveys?: number
          overdue_hours?: number
          soreness_rise?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          baseline_surveys?: number
          decline_surveys?: number
          fatigue_rise?: number
          id?: boolean
          missed_surveys?: number
          overdue_hours?: number
          soreness_rise?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      wellness_responses: {
        Row: {
          created_at: string
          id: string
          question: string
          survey_id: string
          value_numeric: number | null
          value_text: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          question: string
          survey_id: string
          value_numeric?: number | null
          value_text?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          question?: string
          survey_id?: string
          value_numeric?: number | null
          value_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wellness_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "wellness_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_review_flags: {
        Row: {
          assigned_reviewer: string | null
          athlete_id: string
          created_at: string
          details: Json
          flag_type: string
          id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          survey_id: string | null
        }
        Insert: {
          assigned_reviewer?: string | null
          athlete_id: string
          created_at?: string
          details?: Json
          flag_type: string
          id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          survey_id?: string | null
        }
        Update: {
          assigned_reviewer?: string | null
          athlete_id?: string
          created_at?: string
          details?: Json
          flag_type?: string
          id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          survey_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wellness_review_flags_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wellness_review_flags_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "wellness_surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_surveys: {
        Row: {
          athlete_id: string
          created_at: string
          created_by: string | null
          id: string
          recorded_by_staff: boolean
          session_id: string
          status: string
          submitted_at: string | null
          submitted_by: string | null
          updated_at: string
        }
        Insert: {
          athlete_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          recorded_by_staff?: boolean
          session_id: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string
        }
        Update: {
          athlete_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          recorded_by_staff?: boolean
          session_id?: string
          status?: string
          submitted_at?: string | null
          submitted_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_surveys_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wellness_surveys_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_manage_roles: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      is_wellness_staff: { Args: { _user_id: string }; Returns: boolean }
      list_app_users: {
        Args: never
        Returns: {
          athlete_id: string
          created_at: string
          email: string
          full_name: string
          id: string
          roles: string[]
        }[]
      }
      my_athlete_id: { Args: { _user_id: string }; Returns: string }
      my_injury_summary: {
        Args: never
        Returns: {
          body_region: string
          category: string
          expected_return: string
          id: string
          registered_on: string
          status: string
        }[]
      }
      save_wellness_survey: {
        Args: {
          _answers: Json
          _athlete_confirmed?: boolean
          _submit: boolean
          _survey_id: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "coach" | "sc_coach" | "physio" | "athlete" | "doctor"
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
    Enums: {
      app_role: ["coach", "sc_coach", "physio", "athlete", "doctor"],
    },
  },
} as const
