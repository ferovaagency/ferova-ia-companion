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
      books: {
        Row: {
          author: string
          cover_url: string | null
          created_at: string
          current_page: number
          description: string
          finished_reading_at: string | null
          genre: string
          goodreads_id: string | null
          id: string
          isbn: string | null
          moods: string[]
          pages: number
          private_cover_path: string | null
          public_review_id: string
          reading_cycle: number
          reading_speed_days: number | null
          review_public: boolean
          review_spoiler: boolean
          series_index: number | null
          series_name: string | null
          started_reading_at: string | null
          status: Database["public"]["Enums"]["book_status"]
          title: string
          updated_at: string
          user_id: string
          user_rating: number | null
          user_review: string | null
        }
        ComputedFields: never
        Insert: {
          author?: string
          cover_url?: string | null
          created_at?: string
          current_page?: number
          description?: string
          finished_reading_at?: string | null
          genre?: string
          goodreads_id?: string | null
          id?: string
          isbn?: string | null
          moods?: string[]
          pages?: number
          private_cover_path?: string | null
          public_review_id?: string
          reading_cycle?: number
          reading_speed_days?: number | null
          review_public?: boolean
          review_spoiler?: boolean
          series_index?: number | null
          series_name?: string | null
          started_reading_at?: string | null
          status?: Database["public"]["Enums"]["book_status"]
          title: string
          updated_at?: string
          user_id: string
          user_rating?: number | null
          user_review?: string | null
        }
        Update: {
          author?: string
          cover_url?: string | null
          created_at?: string
          current_page?: number
          description?: string
          finished_reading_at?: string | null
          genre?: string
          goodreads_id?: string | null
          id?: string
          isbn?: string | null
          moods?: string[]
          pages?: number
          private_cover_path?: string | null
          public_review_id?: string
          reading_cycle?: number
          reading_speed_days?: number | null
          review_public?: boolean
          review_spoiler?: boolean
          series_index?: number | null
          series_name?: string | null
          started_reading_at?: string | null
          status?: Database["public"]["Enums"]["book_status"]
          title?: string
          updated_at?: string
          user_id?: string
          user_rating?: number | null
          user_review?: string | null
        }
        Relationships: []
      }
      catalog_book_isbns: {
        Row: {
          book_id: string
          isbn: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          isbn: string
        }
        Update: {
          book_id?: string
          isbn?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalog_book_isbns_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "catalog_books"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_books: {
        Row: {
          authors: string[]
          cover_url: string | null
          editorial_id: string
          excerpt: string
          id: string
          own_description: string
          product_url: string | null
          show: boolean
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          authors?: string[]
          cover_url?: string | null
          editorial_id: string
          excerpt?: string
          id?: string
          own_description?: string
          product_url?: string | null
          show?: boolean
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          authors?: string[]
          cover_url?: string | null
          editorial_id?: string
          excerpt?: string
          id?: string
          own_description?: string
          product_url?: string | null
          show?: boolean
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "catalog_books_editorial_id_fkey"
            columns: ["editorial_id"]
            isOneToOne: false
            referencedRelation: "editorial_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_sources: {
        Row: {
          created_at: string
          editorial_id: string
          enabled: boolean
          id: string
          isbn_list: string[]
          kind: string
          last_count: number | null
          last_run_at: string | null
          last_status: string | null
          permission_confirmed_at: string
          permission_note: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          editorial_id: string
          enabled?: boolean
          id?: string
          isbn_list?: string[]
          kind: string
          last_count?: number | null
          last_run_at?: string | null
          last_status?: string | null
          permission_confirmed_at: string
          permission_note: string
          url?: string | null
        }
        Update: {
          created_at?: string
          editorial_id?: string
          enabled?: boolean
          id?: string
          isbn_list?: string[]
          kind?: string
          last_count?: number | null
          last_run_at?: string | null
          last_status?: string | null
          permission_confirmed_at?: string
          permission_note?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "catalog_sources_editorial_id_fkey"
            columns: ["editorial_id"]
            isOneToOne: false
            referencedRelation: "editorial_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      completed_readings: {
        Row: {
          book_id: string
          cycle: number
          finished_at: string | null
          started_at: string | null
          streak_day: string | null
        }
        ComputedFields: never
        Insert: {
          book_id: string
          cycle: number
          finished_at?: string | null
          started_at?: string | null
          streak_day?: string | null
        }
        Update: {
          book_id?: string
          cycle?: number
          finished_at?: string | null
          started_at?: string | null
          streak_day?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "completed_readings_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      courtesy_accounts: {
        Row: {
          active: boolean
          created_at: string
          email: string
          expires_at: string | null
          granted_at: string
          granted_by: string | null
          note: string
          revoked_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          note?: string
          revoked_at?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          note?: string
          revoked_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courtesy_accounts_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      editorial_profiles: {
        Row: {
          created_at: string
          description: string
          id: string
          logo_url: string | null
          name: string
          owner_user_id: string
          slug: string
          store_url: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          logo_url?: string | null
          name: string
          owner_user_id: string
          slug: string
          store_url?: string | null
          verified?: boolean
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          logo_url?: string | null
          name?: string
          owner_user_id?: string
          slug?: string
          store_url?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      feedback: {
        Row: {
          created_at: string
          email: string | null
          id: string
          message: string
          status: string
          type: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          message: string
          status?: string
          type?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          message?: string
          status?: string
          type?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      memberships: {
        Row: {
          access_expires_at: string | null
          cancel_at_period_end: boolean
          created_at: string
          current_period_end: string | null
          display_name: string | null
          email: string
          is_paid: boolean
          paid_at: string | null
          payment_source: string
          plan: string | null
          status: string | null
          updated_at: string
          user_id: string
          whop_membership_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_expires_at?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          display_name?: string | null
          email: string
          is_paid?: boolean
          paid_at?: string | null
          payment_source?: string
          plan?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
          whop_membership_id?: string | null
        }
        Update: {
          access_expires_at?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          current_period_end?: string | null
          display_name?: string | null
          email?: string
          is_paid?: boolean
          paid_at?: string | null
          payment_source?: string
          plan?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
          whop_membership_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          contact_consent: boolean
          contact_consent_at: string | null
          created_at: string
          display_name: string | null
          id: string
          onboarding_finished_at: string | null
          privacy_accepted_at: string | null
          privacy_version: string | null
          reading_goal: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_consent?: boolean
          contact_consent_at?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          onboarding_finished_at?: string | null
          privacy_accepted_at?: string | null
          privacy_version?: string | null
          reading_goal?: number
          updated_at?: string
        }
        Update: {
          contact_consent?: boolean
          contact_consent_at?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          onboarding_finished_at?: string | null
          privacy_accepted_at?: string | null
          privacy_version?: string | null
          reading_goal?: number
          updated_at?: string
        }
        Relationships: []
      }
      reader_active_sessions: {
        Row: {
          book_id: string
          cycle: number
          elapsed_ms: number
          from_page: number
          id: string
          running_since: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          cycle: number
          elapsed_ms: number
          from_page: number
          id: string
          running_since?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          cycle?: number
          elapsed_ms?: number
          from_page?: number
          id?: string
          running_since?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_active_sessions_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_advent_progress: {
        Row: {
          calendar_id: string
          done_at: string
          slot: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calendar_id: string
          done_at?: string
          slot: number
          user_id?: string
        }
        Update: {
          calendar_id?: string
          done_at?: string
          slot?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_advent_progress_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "reader_calendars"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_ai_usage: {
        Row: {
          enrich_requests: number
          enrich_start: string
          requests: number
          user_id: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          enrich_requests?: number
          enrich_start?: string
          requests?: number
          user_id: string
          window_start?: string
        }
        Update: {
          enrich_requests?: number
          enrich_start?: string
          requests?: number
          user_id?: string
          window_start?: string
        }
        Relationships: []
      }
      reader_bingo_progress: {
        Row: {
          board_id: string
          book_id: string | null
          cell_index: number
          completed_at: string | null
          completed_cycle: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          board_id: string
          book_id?: string | null
          cell_index: number
          completed_at?: string | null
          completed_cycle?: number | null
          user_id: string
        }
        Update: {
          board_id?: string
          book_id?: string | null
          cell_index?: number
          completed_at?: string | null
          completed_cycle?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_bingo_progress_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "reader_bingos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reader_bingo_progress_book_id_completed_cycle_fkey"
            columns: ["book_id", "completed_cycle"]
            isOneToOne: false
            referencedRelation: "completed_readings"
            referencedColumns: ["book_id", "cycle"]
          },
          {
            foreignKeyName: "reader_bingo_progress_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_bingos: {
        Row: {
          activated_at: string | null
          allow_reuse: boolean
          cells: NonNullable<Json>
          created_at: string
          ends_on: string | null
          id: string
          purpose: string
          shared_source_id: string | null
          size: number
          source_credit: string
          starts_on: string | null
          state: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          allow_reuse?: boolean
          cells: NonNullable<Json>
          created_at?: string
          ends_on?: string | null
          id?: string
          purpose?: string
          shared_source_id?: string | null
          size?: number
          source_credit?: string
          starts_on?: string | null
          state?: string
          title: string
          user_id?: string
        }
        Update: {
          activated_at?: string | null
          allow_reuse?: boolean
          cells?: NonNullable<Json>
          created_at?: string
          ends_on?: string | null
          id?: string
          purpose?: string
          shared_source_id?: string | null
          size?: number
          source_credit?: string
          starts_on?: string | null
          state?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_bingos_shared_source_id_fkey"
            columns: ["shared_source_id"]
            isOneToOne: false
            referencedRelation: "reader_shares"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_blocks: {
        Row: {
          blocked_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          user_id?: string
        }
        Update: {
          blocked_id?: string
          user_id?: string
        }
        Relationships: []
      }
      reader_calendar_entries: {
        Row: {
          author: string
          calendar_id: string
          catalog_id: string
          cover_url: string | null
          description: string
          isbn: string | null
          opened_at: string | null
          saved_wish_id: string | null
          slot: number
          task: string
          title: string
        }
        ComputedFields: never
        Insert: {
          author: string
          calendar_id: string
          catalog_id: string
          cover_url?: string | null
          description?: string
          isbn?: string | null
          opened_at?: string | null
          saved_wish_id?: string | null
          slot: number
          task?: string
          title: string
        }
        Update: {
          author?: string
          calendar_id?: string
          catalog_id?: string
          cover_url?: string | null
          description?: string
          isbn?: string | null
          opened_at?: string | null
          saved_wish_id?: string | null
          slot?: number
          task?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_calendar_entries_calendar_id_fkey"
            columns: ["calendar_id"]
            isOneToOne: false
            referencedRelation: "reader_calendars"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reader_calendar_entries_saved_wish_id_fkey"
            columns: ["saved_wish_id"]
            isOneToOne: false
            referencedRelation: "reader_wishes"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_calendars: {
        Row: {
          context: string
          id: string
          kind: string
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          context?: string
          id?: string
          kind: string
          user_id: string
          year: number
        }
        Update: {
          context?: string
          id?: string
          kind?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      reader_club_codes: {
        Row: {
          club_id: string
          invite_code: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          invite_code: string
        }
        Update: {
          club_id?: string
          invite_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_club_codes_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: true
            referencedRelation: "reader_clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_club_invites: {
        Row: {
          club_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          user_id: string
        }
        Update: {
          club_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_club_invites_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "reader_clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_club_members: {
        Row: {
          club_id: string
          joined_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          club_id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_club_members_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "reader_clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_clubs: {
        Row: {
          description: string
          id: string
          is_open: boolean
          name: string
          owner_id: string
          slug: string | null
          timezone: string
        }
        ComputedFields: never
        Insert: {
          description?: string
          id?: string
          is_open?: boolean
          name: string
          owner_id: string
          slug?: string | null
          timezone?: string
        }
        Update: {
          description?: string
          id?: string
          is_open?: boolean
          name?: string
          owner_id?: string
          slug?: string | null
          timezone?: string
        }
        Relationships: []
      }
      reader_conversations: {
        Row: {
          answer: string
          book_id: string
          created_at: string
          id: string
          question: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          book_id: string
          created_at?: string
          id?: string
          question: string
          user_id?: string
        }
        Update: {
          answer?: string
          book_id?: string
          created_at?: string
          id?: string
          question?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_conversations_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_day_rewards: {
        Row: {
          day: string
          decoration: string
          equipped: boolean
          slot: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          decoration: string
          equipped?: boolean
          slot?: number
          user_id: string
        }
        Update: {
          day?: string
          decoration?: string
          equipped?: boolean
          slot?: number
          user_id?: string
        }
        Relationships: []
      }
      reader_demo_budget: {
        Row: {
          calls: number
          day: string
        }
        ComputedFields: never
        Insert: {
          calls?: number
          day: string
        }
        Update: {
          calls?: number
          day?: string
        }
        Relationships: []
      }
      reader_demo_visitors: {
        Row: {
          day: string
          requests: number
          visitor: string
        }
        ComputedFields: never
        Insert: {
          day: string
          requests?: number
          visitor: string
        }
        Update: {
          day?: string
          requests?: number
          visitor?: string
        }
        Relationships: []
      }
      reader_feature_usage: {
        Row: {
          feature: string
          month: string
          used: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          feature: string
          month: string
          used?: number
          user_id: string
        }
        Update: {
          feature?: string
          month?: string
          used?: number
          user_id?: string
        }
        Relationships: []
      }
      reader_feelings: {
        Row: {
          book_id: string
          immersion: number | null
          tags: string[]
          tears: number | null
          tier: string | null
          tier_rank: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          immersion?: number | null
          tags?: string[]
          tears?: number | null
          tier?: string | null
          tier_rank?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          book_id?: string
          immersion?: number | null
          tags?: string[]
          tears?: number | null
          tier?: string | null
          tier_rank?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_feelings_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: true
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_friendships: {
        Row: {
          recipient: string
          requester: string
          state: string
        }
        ComputedFields: never
        Insert: {
          recipient: string
          requester: string
          state?: string
        }
        Update: {
          recipient?: string
          requester?: string
          state?: string
        }
        Relationships: []
      }
      reader_goals: {
        Row: {
          goal: number
          updated_at: string
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          goal: number
          updated_at?: string
          user_id?: string
          year: number
        }
        Update: {
          goal?: number
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: []
      }
      reader_joint_comments: {
        Row: {
          body: string
          chapter: number
          created_at: string
          id: string
          page: number | null
          permille: number
          reading_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          chapter: number
          created_at?: string
          id?: string
          page?: number | null
          permille?: number
          reading_id: string
          user_id?: string
        }
        Update: {
          body?: string
          chapter?: number
          created_at?: string
          id?: string
          page?: number | null
          permille?: number
          reading_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_joint_comments_reading_id_fkey"
            columns: ["reading_id"]
            isOneToOne: false
            referencedRelation: "reader_joint_readings"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_joint_intervals: {
        Row: {
          book_id: string
          ends_at: string | null
          id: string
          reading_id: string
          starts_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          ends_at?: string | null
          id?: string
          reading_id: string
          starts_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          ends_at?: string | null
          id?: string
          reading_id?: string
          starts_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_joint_intervals_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reader_joint_intervals_reading_id_fkey"
            columns: ["reading_id"]
            isOneToOne: false
            referencedRelation: "reader_joint_readings"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_joint_participants: {
        Row: {
          book_id: string
          chapter_ends: number[]
          joined_at: string
          left_at: string | null
          reading_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          chapter_ends?: number[]
          joined_at?: string
          left_at?: string | null
          reading_id: string
          user_id: string
        }
        Update: {
          book_id?: string
          chapter_ends?: number[]
          joined_at?: string
          left_at?: string | null
          reading_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_joint_participants_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reader_joint_participants_reading_id_fkey"
            columns: ["reading_id"]
            isOneToOne: false
            referencedRelation: "reader_joint_readings"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_joint_readings: {
        Row: {
          author: string
          chapters: number
          club_id: string
          created_at: string
          goal: string
          id: string
          isbn: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          author: string
          chapters?: number
          club_id: string
          created_at?: string
          goal?: string
          id?: string
          isbn?: string | null
          title: string
        }
        Update: {
          author?: string
          chapters?: number
          club_id?: string
          created_at?: string
          goal?: string
          id?: string
          isbn?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_joint_readings_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "reader_clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_list_items: {
        Row: {
          book_id: string | null
          id: string
          list_id: string
          position: number
          user_id: string
          wish_id: string | null
        }
        ComputedFields: never
        Insert: {
          book_id?: string | null
          id?: string
          list_id: string
          position?: number
          user_id?: string
          wish_id?: string | null
        }
        Update: {
          book_id?: string | null
          id?: string
          list_id?: string
          position?: number
          user_id?: string
          wish_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reader_list_items_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reader_list_items_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "reader_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reader_list_items_wish_id_fkey"
            columns: ["wish_id"]
            isOneToOne: false
            referencedRelation: "reader_wishes"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_lists: {
        Row: {
          annual_year: number | null
          created_at: string
          description: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          annual_year?: number | null
          created_at?: string
          description?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          annual_year?: number | null
          created_at?: string
          description?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      reader_notes: {
        Row: {
          book_id: string
          chapter: string
          content: string
          created_at: string
          favorite: boolean
          feeling_tags: string[]
          id: string
          kind: string
          page: number | null
          reflection: string
          tags: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          chapter?: string
          content: string
          created_at?: string
          favorite?: boolean
          feeling_tags?: string[]
          id?: string
          kind?: string
          page?: number | null
          reflection?: string
          tags?: string[]
          user_id?: string
        }
        Update: {
          book_id?: string
          chapter?: string
          content?: string
          created_at?: string
          favorite?: boolean
          feeling_tags?: string[]
          id?: string
          kind?: string
          page?: number | null
          reflection?: string
          tags?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_notes_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_oracle_suggestions: {
        Row: {
          created_at: string
          id: string
          options: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          options: NonNullable<Json>
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          options?: NonNullable<Json>
          user_id?: string
        }
        Relationships: []
      }
      reader_preferences: {
        Row: {
          moods: string[]
          onboarding_version: number
          pace: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          moods?: string[]
          onboarding_version?: number
          pace?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          moods?: string[]
          onboarding_version?: number
          pace?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reader_reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          status: string
          target_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          status?: string
          target_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          status?: string
          target_id?: string
          user_id?: string
        }
        Relationships: []
      }
      reader_reward_evidence: {
        Row: {
          day: string
          source: string
          source_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          source: string
          source_key: string
          user_id: string
        }
        Update: {
          day?: string
          source?: string
          source_key?: string
          user_id?: string
        }
        Relationships: []
      }
      reader_sagas: {
        Row: {
          author: string
          books: NonNullable<Json>
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          books: NonNullable<Json>
          created_at?: string
          id?: string
          name: string
          user_id?: string
        }
        Update: {
          author?: string
          books?: NonNullable<Json>
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      reader_shares: {
        Row: {
          club_id: string | null
          id: string
          kind: string
          source_id: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          club_id?: string | null
          id?: string
          kind: string
          source_id: string
          user_id?: string
          visibility?: string
        }
        Update: {
          club_id?: string | null
          id?: string
          kind?: string
          source_id?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_shares_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "reader_clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_social_profiles: {
        Row: {
          avatar_path: string | null
          bio: string
          club_id: string | null
          cover_path: string | null
          handle: string
          name: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          bio?: string
          club_id?: string | null
          cover_path?: string | null
          handle: string
          name?: string
          user_id?: string
          visibility?: string
        }
        Update: {
          avatar_path?: string | null
          bio?: string
          club_id?: string | null
          cover_path?: string | null
          handle?: string
          name?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_profile_club_fk"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "reader_clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_timer_receipts: {
        Row: {
          book_id: string
          cycle: number
          id: string
          minutes: number
          saved_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          cycle: number
          id: string
          minutes: number
          saved_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          cycle?: number
          id?: string
          minutes?: number
          saved_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reader_timer_receipts_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      reader_wish_links: {
        Row: {
          created_at: string
          message: string
          name: string
          show_reading: boolean
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          message?: string
          name: string
          show_reading?: boolean
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          message?: string
          name?: string
          show_reading?: boolean
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      reader_wishes: {
        Row: {
          author: string
          cover_url: string | null
          created_at: string
          description: string
          id: string
          isbn: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          cover_url?: string | null
          created_at?: string
          description?: string
          id?: string
          isbn?: string | null
          title: string
          user_id?: string
        }
        Update: {
          author?: string
          cover_url?: string | null
          created_at?: string
          description?: string
          id?: string
          isbn?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      reading_sessions: {
        Row: {
          book_id: string
          created_at: string
          cycle: number
          day: string
          from_page: number
          id: string
          minutes: number | null
          note: string
          to_page: number
        }
        ComputedFields: never
        Insert: {
          book_id: string
          created_at?: string
          cycle: number
          day: string
          from_page: number
          id?: string
          minutes?: number | null
          note?: string
          to_page: number
        }
        Update: {
          book_id?: string
          created_at?: string
          cycle?: number
          day?: string
          from_page?: number
          id?: string
          minutes?: number | null
          note?: string
          to_page?: number
        }
        Relationships: [
          {
            foreignKeyName: "reading_sessions_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "books"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      advent_unlocked: {
        Args: { p_day: string; p_slot: number; p_year: number }
        Returns: boolean
      }
      assign_club_coadmin: {
        Args: { p_club: string; p_user: string }
        Returns: undefined
      }
      catalog_editorial_owned: {
        Args: { p_editorial: string }
        Returns: boolean
      }
      catalog_editorial_verified: {
        Args: { p_editorial: string }
        Returns: boolean
      }
      catalog_public_index: {
        Args: { p_book_slug?: string; p_editorial_slug?: string }
        Returns: Json
      }
      claim_koa_enrich: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_koa_request: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      claim_public_oracle: { Args: { p_visitor: string }; Returns: undefined }
      claim_reader_feature: { Args: { p_feature: string }; Returns: number }
      close_reader_session: {
        Args: {
          p_book: string
          p_cycle: number
          p_day: string
          p_finish: boolean
          p_from: number
          p_id: string
          p_minutes: number
          p_note: string
          p_to: number
          p_zone: string
        }
        Returns: undefined
      }
      complete_advent_challenge: {
        Args: { p_calendar: string; p_slot: number; p_zone: string }
        Returns: Json
      }
      delete_reader_data: { Args: { p_user: string }; Returns: number }
      finish_active_book: {
        Args: { p_book: string; p_cycle: number; p_zone: string }
        Returns: undefined
      }
      grant_editorial_profile: {
        Args: {
          p_description: string
          p_logo_url: string
          p_name: string
          p_slug: string
          p_store_url: string
          p_user: string
        }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      import_goodreads: { Args: { p_rows: Json }; Returns: number }
      install_reader_candidates: {
        Args: { p_calendar: string; p_entries: Json; p_user: string }
        Returns: undefined
      }
      reader_admin_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          books: number
          usage: Json
          user_id: string
        }[]
      }
      reader_advent_challenge: {
        Args: { p_slot: number }
        Returns: {
          kind: string
          target: number
        }[]
      }
      reader_blocked: { Args: { a: string; b: string }; Returns: boolean }
      reader_can_view: {
        Args: { c: string; owner_id: string; v: string }
        Returns: boolean
      }
      reader_chapter_access: {
        Args: { p_chapter: number; p_reading: string }
        Returns: boolean
      }
      reader_claim_rewards: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      reader_club_action: {
        Args: {
          p_action: string
          p_club?: string
          p_description?: string
          p_handle?: string
          p_name?: string
          p_zone?: string
        }
        Returns: string
      }
      reader_club_member: { Args: { c: string; u: string }; Returns: boolean }
      reader_connections: { Args: Record<PropertyKey, never>; Returns: Json }
      reader_copy_bingo: { Args: { p_share: string }; Returns: string }
      reader_equip_reward: {
        Args: { p_day: string; p_equipped: boolean; p_slot: number }
        Returns: undefined
      }
      reader_feature_limit: { Args: { p_feature: string }; Returns: number }
      reader_friend_action: {
        Args: { p_action: string; p_handle: string }
        Returns: undefined
      }
      reader_identity: {
        Args: { p_author: string; p_title: string }
        Returns: string
      }
      reader_is_pro: { Args: { p_user: string }; Returns: boolean }
      reader_isbn: { Args: { p_isbn: string }; Returns: string }
      reader_joint_action: {
        Args: {
          p_action: string
          p_book?: string
          p_chapters?: number
          p_club?: string
          p_goal?: string
          p_reading?: string
        }
        Returns: string
      }
      reader_joint_days: {
        Args: { p_reading: string }
        Returns: {
          day: string
          user_id: string
        }[]
      }
      reader_joint_hidden_count: { Args: { p_reading: string }; Returns: number }
      reader_joint_pace: { Args: { p_reading: string }; Returns: Json }
      reader_joint_position: {
        Args: { p_reading: string; p_user: string }
        Returns: { chapter: number; permille: number }[]
      }
      reader_joint_percent: {
        Args: { p_reading: string; p_user: string }
        Returns: number
      }
      reader_joint_summary: { Args: { p_reading: string }; Returns: Json }
      reader_open_club_code: { Args: { p_club: string }; Returns: string }
      reader_open_club_create: {
        Args: { p_description: string; p_name: string; p_zone?: string }
        Returns: string
      }
      reader_open_club_join: { Args: { p_code: string }; Returns: string }
      reader_open_club_public: { Args: { p_slug: string }; Returns: Json }
      reader_open_club_rotate: { Args: { p_club: string }; Returns: string }
      reader_plan_status: { Args: Record<PropertyKey, never>; Returns: Json }
      reader_preview: {
        Args: { p_club?: string; p_handle?: string; p_mode: string }
        Returns: Json
      }
      reader_preview_allows: {
        Args: {
          p_club: string
          p_owner: string
          p_viewer: string
          p_visibility: string
        }
        Returns: boolean
      }
      reader_preview_payload: {
        Args: { p_id: string; p_owner: string; p_viewer: string }
        Returns: Json
      }
      reader_public_reviews: {
        Args: { p_author: string; p_title: string }
        Returns: Json
      }
      reader_review_report: {
        Args: { p_id: string; p_reason: string }
        Returns: undefined
      }
      reader_session_discard: { Args: { p_id: string }; Returns: undefined }
      reader_session_list: {
        Args: Record<PropertyKey, never>
        Returns: {
          book_id: string
          cycle: number
          elapsed_ms: number
          from_page: number
          id: string
          running: boolean
        }[]
      }
      reader_session_put: {
        Args: {
          p_book: string
          p_cycle: number
          p_elapsed: number
          p_from: number
          p_id: string
          p_running: boolean
        }
        Returns: boolean
      }
      reader_set_chapter_ends: {
        Args: { p_ends: number[]; p_reading: string }
        Returns: undefined
      }
      reader_share: {
        Args: {
          p_club?: string
          p_kind: string
          p_source: string
          p_visibility: string
        }
        Returns: string
      }
      reader_share_payload: { Args: { p_id: string }; Returns: Json }
      reader_wish_link_off: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      reader_wish_link_public: { Args: { p_token: string }; Returns: Json }
      reader_wish_link_save: {
        Args: {
          p_message: string
          p_name: string
          p_rotate?: boolean
          p_show_reading: boolean
        }
        Returns: string
      }
      record_reading: {
        Args: {
          p_book: string
          p_cycle: number
          p_day: string
          p_from: number
          p_minutes: number
          p_note: string
          p_to: number
          p_zone: string
        }
        Returns: undefined
      }
      remove_club_coadmin: { Args: { p_club: string }; Returns: undefined }
      reorder_reader_list: {
        Args: { p_ids: string[]; p_list: string }
        Returns: undefined
      }
      reveal_reader_window: {
        Args: { p_calendar: string; p_slot: number; p_zone: string }
        Returns: Json
      }
      revise_session: {
        Args: {
          p_day: string
          p_id: string
          p_minutes: number
          p_note: string
          p_remove: boolean
          p_zone: string
        }
        Returns: undefined
      }
      revoke_editorial_profile: { Args: { p_user: string }; Returns: undefined }
      save_reader_discovery: {
        Args: { p_calendar: string; p_slot: number }
        Returns: string
      }
      set_bingo_cell: {
        Args: {
          p_board: string
          p_book: string
          p_complete: boolean
          p_index: number
        }
        Returns: undefined
      }
      set_catalog_book_visibility: {
        Args: { p_book: string; p_show: boolean }
        Returns: undefined
      }
      set_finished_date: {
        Args: { p_book: string; p_cycle: number; p_day: string; p_zone: string }
        Returns: undefined
      }
      set_reading_goal: {
        Args: { p_goal: number; p_year: number }
        Returns: undefined
      }
      upsert_catalog_book: {
        Args: {
          p_authors: string[]
          p_cover: string
          p_editorial: string
          p_excerpt: string
          p_isbns: string[]
          p_title: string
          p_url: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "user"
      book_status: "TBR" | "READING" | "READ" | "PAUSED" | "ABANDONED"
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
      app_role: ["admin", "user"],
      book_status: ["TBR", "READING", "READ", "PAUSED", "ABANDONED"],
    },
  },
} as const
