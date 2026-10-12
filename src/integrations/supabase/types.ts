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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      daily_songs: {
        Row: {
          created_at: string
          id: string
          local_date: string
          timezone: string
          track_album: string
          track_artist: string
          track_duration: number
          track_id: string
          track_image: string
          track_title: string
          track_url: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          local_date: string
          timezone: string
          track_album?: string
          track_artist: string
          track_duration?: number
          track_id: string
          track_image: string
          track_title: string
          track_url: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          local_date?: string
          timezone?: string
          track_album?: string
          track_artist?: string
          track_duration?: number
          track_id?: string
          track_image?: string
          track_title?: string
          track_url?: string
          user_id?: string
        }
        Relationships: []
      }
      friendships: {
        Row: {
          addressee_id: string
          blocked_by: string | null
          created_at: string
          id: string
          last_shared_on: string | null
          requester_id: string
          state: Database["public"]["Enums"]["friendship_state"]
          streak_days: number
          updated_at: string
        }
        Insert: {
          addressee_id: string
          blocked_by?: string | null
          created_at?: string
          id?: string
          last_shared_on?: string | null
          requester_id: string
          state?: Database["public"]["Enums"]["friendship_state"]
          streak_days?: number
          updated_at?: string
        }
        Update: {
          addressee_id?: string
          blocked_by?: string | null
          created_at?: string
          id?: string
          last_shared_on?: string | null
          requester_id?: string
          state?: Database["public"]["Enums"]["friendship_state"]
          streak_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      listening_events: {
        Row: {
          id: number
          listened_seconds: number
          played_at: string
          track_artist: string
          track_id: string
          track_image: string
          track_title: string
          user_id: string
        }
        Insert: {
          id?: never
          listened_seconds?: number
          played_at?: string
          track_artist: string
          track_id: string
          track_image: string
          track_title: string
          user_id: string
        }
        Update: {
          id?: never
          listened_seconds?: number
          played_at?: string
          track_artist?: string
          track_id?: string
          track_image?: string
          track_title?: string
          user_id?: string
        }
        Relationships: []
      }
      presence: {
        Row: {
          heartbeat_at: string
          is_playing: boolean
          last_active_at: string
          playback_position: number
          playback_started_at: string | null
          state: Database["public"]["Enums"]["presence_state"]
          track_album: string | null
          track_artist: string | null
          track_duration: number | null
          track_id: string | null
          track_image: string | null
          track_title: string | null
          track_url: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          heartbeat_at?: string
          is_playing?: boolean
          last_active_at?: string
          playback_position?: number
          playback_started_at?: string | null
          state?: Database["public"]["Enums"]["presence_state"]
          track_album?: string | null
          track_artist?: string | null
          track_duration?: number | null
          track_id?: string | null
          track_image?: string | null
          track_title?: string | null
          track_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          heartbeat_at?: string
          is_playing?: boolean
          last_active_at?: string
          playback_position?: number
          playback_started_at?: string | null
          state?: Database["public"]["Enums"]["presence_state"]
          track_album?: string | null
          track_artist?: string | null
          track_duration?: number | null
          track_id?: string | null
          track_image?: string | null
          track_title?: string | null
          track_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approval_positive: number
          approval_total: number
          avatar_path: string | null
          created_at: string
          custom_status: string
          device_migrated_at: string | null
          display_name: string
          genres: string[]
          languages: string[]
          onboarding_complete: boolean
          score: number
          selected_artists: string[]
          taste_score: number
          updated_at: string
          user_id: string
          username: string | null
        }
        Insert: {
          approval_positive?: number
          approval_total?: number
          avatar_path?: string | null
          created_at?: string
          custom_status?: string
          device_migrated_at?: string | null
          display_name?: string
          genres?: string[]
          languages?: string[]
          onboarding_complete?: boolean
          score?: number
          selected_artists?: string[]
          taste_score?: number
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          approval_positive?: number
          approval_total?: number
          avatar_path?: string | null
          created_at?: string
          custom_status?: string
          device_migrated_at?: string | null
          display_name?: string
          genres?: string[]
          languages?: string[]
          onboarding_complete?: boolean
          score?: number
          selected_artists?: string[]
          taste_score?: number
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      song_link_views: {
        Row: {
          track_id: string
          updated_at: string
          views: number
        }
        Insert: {
          track_id: string
          updated_at?: string
          views?: number
        }
        Update: {
          track_id?: string
          updated_at?: string
          views?: number
        }
        Relationships: []
      }
      song_messages: {
        Row: {
          approval_status: Database["public"]["Enums"]["approval_state"] | null
          created_at: string
          decided_at: string | null
          expires_at: string | null
          friendship_id: string
          id: string
          kind: Database["public"]["Enums"]["song_message_kind"]
          recipient_id: string
          sender_id: string
          track_album: string
          track_artist: string
          track_duration: number
          track_id: string
          track_image: string
          track_title: string
          track_url: string
        }
        Insert: {
          approval_status?: Database["public"]["Enums"]["approval_state"] | null
          created_at?: string
          decided_at?: string | null
          expires_at?: string | null
          friendship_id: string
          id?: string
          kind: Database["public"]["Enums"]["song_message_kind"]
          recipient_id: string
          sender_id: string
          track_album?: string
          track_artist: string
          track_duration?: number
          track_id: string
          track_image: string
          track_title: string
          track_url: string
        }
        Update: {
          approval_status?: Database["public"]["Enums"]["approval_state"] | null
          created_at?: string
          decided_at?: string | null
          expires_at?: string | null
          friendship_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["song_message_kind"]
          recipient_id?: string
          sender_id?: string
          track_album?: string
          track_artist?: string
          track_duration?: number
          track_id?: string
          track_image?: string
          track_title?: string
          track_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "song_messages_friendship_id_fkey"
            columns: ["friendship_id"]
            isOneToOne: false
            referencedRelation: "friendships"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_username: {
        Args: { requested: string }
        Returns: {
          approval_positive: number
          approval_total: number
          avatar_path: string | null
          created_at: string
          custom_status: string
          device_migrated_at: string | null
          display_name: string
          genres: string[]
          languages: string[]
          onboarding_complete: boolean
          score: number
          selected_artists: string[]
          taste_score: number
          updated_at: string
          user_id: string
          username: string | null
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      decide_approval: {
        Args: { decision: string; message: string }
        Returns: {
          approval_status: Database["public"]["Enums"]["approval_state"] | null
          created_at: string
          decided_at: string | null
          expires_at: string | null
          friendship_id: string
          id: string
          kind: Database["public"]["Enums"]["song_message_kind"]
          recipient_id: string
          sender_id: string
          track_album: string
          track_artist: string
          track_duration: number
          track_id: string
          track_image: string
          track_title: string
          track_url: string
        }
        SetofOptions: {
          from: "*"
          to: "song_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      find_profiles: {
        Args: { search_term: string }
        Returns: {
          avatar_path: string
          custom_status: string
          display_name: string
          score: number
          taste_score: number
          user_id: string
          username: string
        }[]
      }
      normalize_username: { Args: { raw: string }; Returns: string }
      record_song_link_view: { Args: { _track_id: string }; Returns: number }
      request_bud: {
        Args: { target: string }
        Returns: {
          addressee_id: string
          blocked_by: string | null
          created_at: string
          id: string
          last_shared_on: string | null
          requester_id: string
          state: Database["public"]["Enums"]["friendship_state"]
          streak_days: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "friendships"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      respond_bud: {
        Args: { decision: string; friendship: string }
        Returns: {
          addressee_id: string
          blocked_by: string | null
          created_at: string
          id: string
          last_shared_on: string | null
          requester_id: string
          state: Database["public"]["Enums"]["friendship_state"]
          streak_days: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "friendships"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_song: {
        Args: {
          message_kind: Database["public"]["Enums"]["song_message_kind"]
          song: Json
          target: string
        }
        Returns: {
          approval_status: Database["public"]["Enums"]["approval_state"] | null
          created_at: string
          decided_at: string | null
          expires_at: string | null
          friendship_id: string
          id: string
          kind: Database["public"]["Enums"]["song_message_kind"]
          recipient_id: string
          sender_id: string
          track_album: string
          track_artist: string
          track_duration: number
          track_id: string
          track_image: string
          track_title: string
          track_url: string
        }
        SetofOptions: {
          from: "*"
          to: "song_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      server_claim_username: {
        Args: { actor: string; requested: string }
        Returns: {
          approval_positive: number
          approval_total: number
          avatar_path: string | null
          created_at: string
          custom_status: string
          device_migrated_at: string | null
          display_name: string
          genres: string[]
          languages: string[]
          onboarding_complete: boolean
          score: number
          selected_artists: string[]
          taste_score: number
          updated_at: string
          user_id: string
          username: string | null
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      server_decide_approval: {
        Args: { actor: string; decision: string; message: string }
        Returns: {
          approval_status: Database["public"]["Enums"]["approval_state"] | null
          created_at: string
          decided_at: string | null
          expires_at: string | null
          friendship_id: string
          id: string
          kind: Database["public"]["Enums"]["song_message_kind"]
          recipient_id: string
          sender_id: string
          track_album: string
          track_artist: string
          track_duration: number
          track_id: string
          track_image: string
          track_title: string
          track_url: string
        }
        SetofOptions: {
          from: "*"
          to: "song_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      server_ensure_profile: {
        Args: { actor: string; fallback_name: string }
        Returns: {
          approval_positive: number
          approval_total: number
          avatar_path: string | null
          created_at: string
          custom_status: string
          device_migrated_at: string | null
          display_name: string
          genres: string[]
          languages: string[]
          onboarding_complete: boolean
          score: number
          selected_artists: string[]
          taste_score: number
          updated_at: string
          user_id: string
          username: string | null
        }
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      server_find_profiles: {
        Args: { actor: string; search_term: string }
        Returns: {
          avatar_path: string
          custom_status: string
          display_name: string
          score: number
          taste_score: number
          user_id: string
          username: string
        }[]
      }
      server_request_bud: {
        Args: { actor: string; target: string }
        Returns: {
          addressee_id: string
          blocked_by: string | null
          created_at: string
          id: string
          last_shared_on: string | null
          requester_id: string
          state: Database["public"]["Enums"]["friendship_state"]
          streak_days: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "friendships"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      server_respond_bud: {
        Args: { actor: string; decision: string; friendship: string }
        Returns: {
          addressee_id: string
          blocked_by: string | null
          created_at: string
          id: string
          last_shared_on: string | null
          requester_id: string
          state: Database["public"]["Enums"]["friendship_state"]
          streak_days: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "friendships"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      server_send_song: {
        Args: {
          actor: string
          message_kind: Database["public"]["Enums"]["song_message_kind"]
          song: Json
          target: string
        }
        Returns: {
          approval_status: Database["public"]["Enums"]["approval_state"] | null
          created_at: string
          decided_at: string | null
          expires_at: string | null
          friendship_id: string
          id: string
          kind: Database["public"]["Enums"]["song_message_kind"]
          recipient_id: string
          sender_id: string
          track_album: string
          track_artist: string
          track_duration: number
          track_id: string
          track_image: string
          track_title: string
          track_url: string
        }
        SetofOptions: {
          from: "*"
          to: "song_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      server_username_available: {
        Args: { actor: string; requested: string }
        Returns: boolean
      }
      username_is_valid: { Args: { raw: string }; Returns: boolean }
    }
    Enums: {
      approval_state: "pending" | "accepted" | "denied" | "expired"
      friendship_state: "pending" | "accepted" | "blocked" | "removed"
      presence_state: "online" | "idle" | "offline"
      song_message_kind: "share" | "approval"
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
      approval_state: ["pending", "accepted", "denied", "expired"],
      friendship_state: ["pending", "accepted", "blocked", "removed"],
      presence_state: ["online", "idle", "offline"],
      song_message_kind: ["share", "approval"],
    },
  },
} as const
