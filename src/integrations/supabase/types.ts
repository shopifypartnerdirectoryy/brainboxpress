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
      author_enquiries: {
        Row: {
          author_name: string | null
          book_link: string | null
          book_title: string | null
          budget: string | null
          client_request_id: string
          created_at: string
          email: string
          enquiry_type: string
          follow_up_notes: string | null
          full_name: string
          genre: string | null
          id: string
          message: string
          package: string | null
          phone: string | null
          preferred_contact: string | null
          publishing_stage: string | null
          service: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          book_link?: string | null
          book_title: string | null
          budget?: string | null
          client_request_id: string
          created_at?: string
          email: string
          enquiry_type?: string
          follow_up_notes?: string | null
          full_name: string
          genre?: string | null
          id?: string
          message: string
          package?: string | null
          phone?: string | null
          preferred_contact?: string | null
          publishing_stage?: string | null
          service: string
          status?: string
          updated_at?: string
        }
        Update: {
          author_name?: string | null
          book_link?: string | null
          book_title?: string
          budget?: string | null
          client_request_id?: string
          created_at?: string
          email?: string
          enquiry_type?: string
          follow_up_notes?: string | null
          full_name?: string
          genre?: string | null
          id?: string
          message?: string
          package?: string | null
          phone?: string | null
          preferred_contact?: string | null
          publishing_stage?: string | null
          service?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          assigned_expert_id: string | null
          client_request_id: string | null
          created_at: string
          human_requested: boolean
          id: string
          service_id: string | null
          source: string
          status: string
          subject: string
          updated_at: string
          visitor_email: string | null
          visitor_key: string
          visitor_name: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_expert_id?: string | null
          client_request_id?: string | null
          created_at?: string
          human_requested?: boolean
          id?: string
          service_id?: string | null
          source?: string
          status?: string
          subject?: string
          updated_at?: string
          visitor_email?: string | null
          visitor_key: string
          visitor_name?: string | null
        }
        Update: {
          assigned_expert_id?: string | null
          client_request_id?: string | null
          created_at?: string
          human_requested?: boolean
          id?: string
          service_id?: string | null
          source?: string
          status?: string
          subject?: string
          updated_at?: string
          visitor_email?: string | null
          visitor_key?: string
          visitor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_assigned_expert_id_fkey"
            columns: ["assigned_expert_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      faqs: {
        Row: {
          answer: string
          created_at: string
          id: string
          published: boolean
          question: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          id?: string
          published?: boolean
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          published?: boolean
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender_type: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_type: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_entries: {
        Row: {
          after_text: string | null
          author_name: string | null
          before_text: string | null
          category: string
          created_at: string
          expert_id: string | null
          genre: string | null
          id: string
          image_url: string | null
          kind: string
          published: boolean
          result_text: string | null
          sample_url: string | null
          service_id: string | null
          sort_order: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          what_we_did: string | null
        }
        ComputedFields: never
        Insert: {
          after_text?: string | null
          author_name?: string | null
          before_text?: string | null
          category: string
          created_at?: string
          expert_id?: string | null
          genre?: string | null
          id?: string
          image_url?: string | null
          kind?: string
          published?: boolean
          result_text?: string | null
          sample_url?: string | null
          service_id?: string | null
          sort_order?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          what_we_did?: string | null
        }
        Update: {
          after_text?: string | null
          author_name?: string | null
          before_text?: string | null
          category?: string
          created_at?: string
          expert_id?: string | null
          genre?: string | null
          id?: string
          image_url?: string | null
          kind?: string
          published?: boolean
          result_text?: string | null
          sample_url?: string | null
          service_id?: string | null
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          what_we_did?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_entries_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      promotional_offers: {
        Row: {
          active: boolean
          benefits: string[]
          discount_percent: number
          id: string
          offer_key: string
          supporting_text: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          benefits?: string[]
          discount_percent?: number
          id?: string
          offer_key: string
          supporting_text?: string
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          benefits?: string[]
          discount_percent?: number
          id?: string
          offer_key?: string
          supporting_text?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          author_name: string
          author_photo_path: string | null
          book_cover_path: string | null
          book_title: string | null
          created_at: string
          expert_id: string | null
          genre: string
          id: string
          published: boolean
          rating: number
          review_date: string | null
          review_text: string
          service_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name: string
          author_photo_path?: string | null
          book_cover_path?: string | null
          book_title: string | null
          created_at?: string
          expert_id?: string | null
          genre: string
          id?: string
          published?: boolean
          rating: number
          review_date: string | null
          review_text: string
          service_id: string
          updated_at?: string
        }
        Update: {
          author_name?: string
          author_photo_path?: string | null
          book_cover_path?: string | null
          book_title?: string
          created_at?: string
          expert_id?: string | null
          genre?: string
          id?: string
          published?: boolean
          rating?: number
          review_date?: string
          review_text?: string
          service_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_expert_id_fkey"
            columns: ["expert_id"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      service_content: {
        Row: {
          service_id: string
          timeline: string
          updated_at: string
          what_happens_next: string
          what_you_get: string
        }
        ComputedFields: never
        Insert: {
          service_id: string
          timeline?: string
          updated_at?: string
          what_happens_next?: string
          what_you_get?: string
        }
        Update: {
          service_id?: string
          timeline?: string
          updated_at?: string
          what_happens_next?: string
          what_you_get?: string
        }
        Relationships: []
      }
      site_metrics: {
        Row: {
          id: string
          label: string
          metric_key: string
          published: boolean
          sort_order: number
          suffix: string
          updated_at: string
          value: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          label: string
          metric_key: string
          published?: boolean
          sort_order?: number
          suffix?: string
          updated_at?: string
          value?: number
        }
        Update: {
          id?: string
          label?: string
          metric_key?: string
          published?: boolean
          sort_order?: number
          suffix?: string
          updated_at?: string
          value?: number
        }
        Relationships: []
      }
      staff_notifications: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          conversation_id: string
          created_at?: string
          id?: string
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_notifications_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          bio: string
          category: string
          created_at: string
          genres: string[]
          id: string
          is_vetted: boolean
          name: string
          photo_path: string | null
          published: boolean
          service_id: string | null
          slug: string
          sort_order: number
          specialty: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string
          category: string
          created_at?: string
          genres?: string[]
          id?: string
          is_vetted?: boolean
          name: string
          photo_path?: string | null
          published?: boolean
          service_id?: string | null
          slug: string
          sort_order?: number
          specialty: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          bio?: string
          category?: string
          created_at?: string
          genres?: string[]
          id?: string
          is_vetted?: boolean
          name?: string
          photo_path?: string | null
          published?: boolean
          service_id?: string | null
          slug?: string
          sort_order?: number
          specialty?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      expert_review_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          average_rating: number
          expert_id: string
          review_count: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      review_stats: { Args: Record<PropertyKey, never>; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "expert"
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
      app_role: ["admin", "expert"],
    },
  },
} as const
