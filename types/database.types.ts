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
  private: {
    Tables: {
      finance_audit_chain_head: {
        Row: {
          last_hash: string
          singleton: boolean
        }
        ComputedFields: never
        Insert: {
          last_hash: string
          singleton?: boolean
        }
        Update: {
          last_hash?: string
          singleton?: boolean
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_send_message_to_conversation: {
        Args: { target_conversation: string }
        Returns: boolean
      }
      can_view_profile: { Args: { target_user: string }; Returns: boolean }
      finance_can_view_campaign: {
        Args: { p_actor_user_id: string; p_campaign_id: string }
        Returns: boolean
      }
      finance_can_view_journal: {
        Args: { p_actor_user_id: string; p_journal_id: string }
        Returns: boolean
      }
      finance_is_owner: { Args: { p_actor_user_id: string }; Returns: boolean }
      is_blocked_with: { Args: { target_user: string }; Returns: boolean }
      is_conversation_member: {
        Args: { target_conversation: string }
        Returns: boolean
      }
      is_registered_platform_owner: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      ad_campaign_requests: {
        Row: {
          admin_note: string | null
          advertiser_id: string
          business_name: string
          campaign_title: string
          created_at: string
          description: string
          destination_url: string | null
          duration_days: number
          id: string
          proposed_budget_paise: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          advertiser_id: string
          business_name: string
          campaign_title: string
          created_at?: string
          description: string
          destination_url?: string | null
          duration_days: number
          id?: string
          proposed_budget_paise: number
          status?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          advertiser_id?: string
          business_name?: string
          campaign_title?: string
          created_at?: string
          description?: string
          destination_url?: string | null
          duration_days?: number
          id?: string
          proposed_budget_paise?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      app_billing_settings: {
        Row: {
          all_plans_free: boolean
          paid_plans_enabled: boolean
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          all_plans_free?: boolean
          paid_plans_enabled?: boolean
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          all_plans_free?: boolean
          paid_plans_enabled?: boolean
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      archived_posts: {
        Row: {
          archived_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          archived_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "archived_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      archived_stories: {
        Row: {
          archived_at: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          story_id: string
          user_id: string
        }
        Update: {
          archived_at?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "archived_stories_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcast_channels: {
        Row: {
          created_at: string
          description: string
          id: string
          owner_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          owner_id: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          owner_id?: string
          title?: string
        }
        Relationships: []
      }
      broadcast_messages: {
        Row: {
          body: string
          channel_id: string
          created_at: string
          id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          channel_id: string
          created_at?: string
          id?: string
          owner_id: string
        }
        Update: {
          body?: string
          channel_id?: string
          created_at?: string
          id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broadcast_messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "broadcast_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcast_subscribers: {
        Row: {
          channel_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broadcast_subscribers_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "broadcast_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      business_profiles: {
        Row: {
          business_name: string
          category: string | null
          contact_email: string | null
          created_at: string
          description: string | null
          id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          business_name: string
          category?: string | null
          contact_email?: string | null
          created_at?: string
          description?: string | null
          id?: string
          owner_id: string
        }
        Update: {
          business_name?: string
          category?: string | null
          contact_email?: string | null
          created_at?: string
          description?: string | null
          id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_profiles_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_channel_members: {
        Row: {
          channel_id: string
          joined_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          joined_at?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          joined_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_channel_members_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "community_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      community_channel_posts: {
        Row: {
          body: string
          channel_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          channel_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          body?: string
          channel_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_channel_posts_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "community_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      community_channels: {
        Row: {
          created_at: string
          created_by: string
          description: string
          id: string
          name: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string
          id?: string
          name: string
          topic?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string
          id?: string
          name?: string
          topic?: string
        }
        Relationships: []
      }
      conversation_members: {
        Row: {
          conversation_id: string
          joined_at: string
          last_read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string
          last_read_at?: string | null
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          last_read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          created_by: string
          id: string
          is_group: boolean
          title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          is_group?: boolean
          title?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          is_group?: boolean
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_earnings: {
        Row: {
          amount_paise: number
          approved_at: string | null
          created_at: string
          description: string | null
          id: string
          source_id: string | null
          source_type: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          approved_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          source_id?: string | null
          source_type: string
          status?: string
          user_id: string
        }
        Update: {
          amount_paise?: number
          approved_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          source_id?: string | null
          source_type?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_earnings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_payout_requests: {
        Row: {
          admin_note: string | null
          amount_paise: number
          created_at: string
          id: string
          processed_at: string | null
          provider_reference: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount_paise: number
          created_at?: string
          id?: string
          processed_at?: string | null
          provider_reference?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          amount_paise?: number
          created_at?: string
          id?: string
          processed_at?: string | null
          provider_reference?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_payout_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_ad_deliveries: {
        Row: {
          active_minutes: number
          billable_days: number
          campaign_id: string
          clicks: number
          content_post_id: string | null
          created_at: string
          creator_user_id: string
          delivery_date: string
          external_reference: string | null
          id: string
          impressions: number
          live_ended_at: string | null
          live_started_at: string | null
          proof_object_path: string | null
          recorded_by: string | null
          views: number
        }
        ComputedFields: never
        Insert: {
          active_minutes?: number
          billable_days?: number
          campaign_id: string
          clicks?: number
          content_post_id?: string | null
          created_at?: string
          creator_user_id: string
          delivery_date: string
          external_reference?: string | null
          id?: string
          impressions?: number
          live_ended_at?: string | null
          live_started_at?: string | null
          proof_object_path?: string | null
          recorded_by?: string | null
          views?: number
        }
        Update: {
          active_minutes?: number
          billable_days?: number
          campaign_id?: string
          clicks?: number
          content_post_id?: string | null
          created_at?: string
          creator_user_id?: string
          delivery_date?: string
          external_reference?: string | null
          id?: string
          impressions?: number
          live_ended_at?: string | null
          live_started_at?: string | null
          proof_object_path?: string | null
          recorded_by?: string | null
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "finance_ad_deliveries_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaign_financial_summary"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "finance_ad_deliveries_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_advertisers: {
        Row: {
          business_type: string | null
          contact_email: string | null
          created_at: string
          display_name: string
          gstin: string | null
          id: string
          legal_name: string
          owner_user_id: string
        }
        ComputedFields: never
        Insert: {
          business_type?: string | null
          contact_email?: string | null
          created_at?: string
          display_name: string
          gstin?: string | null
          id?: string
          legal_name: string
          owner_user_id: string
        }
        Update: {
          business_type?: string | null
          contact_email?: string | null
          created_at?: string
          display_name?: string
          gstin?: string | null
          id?: string
          legal_name?: string
          owner_user_id?: string
        }
        Relationships: []
      }
      finance_approval_events: {
        Row: {
          created_at: string
          decision: string
          id: string
          object_id: string
          object_type: string
          reason: string | null
          reviewer_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision: string
          id?: string
          object_id: string
          object_type: string
          reason?: string | null
          reviewer_user_id?: string | null
        }
        Update: {
          created_at?: string
          decision?: string
          id?: string
          object_id?: string
          object_type?: string
          reason?: string | null
          reviewer_user_id?: string | null
        }
        Relationships: []
      }
      finance_audit_events: {
        Row: {
          actor_id: string | null
          event_data: NonNullable<Json>
          event_hash: string
          event_type: string
          id: number
          occurred_at: string
          previous_hash: string | null
          source_id: string
          source_table: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          event_data: NonNullable<Json>
          event_hash: string
          event_type: string
          id?: never
          occurred_at?: string
          previous_hash?: string | null
          source_id: string
          source_table: string
        }
        Update: {
          actor_id?: string | null
          event_data?: NonNullable<Json>
          event_hash?: string
          event_type?: string
          id?: never
          occurred_at?: string
          previous_hash?: string | null
          source_id?: string
          source_table?: string
        }
        Relationships: []
      }
      finance_campaign_creators: {
        Row: {
          agreed_fee: number
          assigned_at: string
          assigned_by: string | null
          campaign_id: string
          creator_user_id: string
          currency: string
          deliverables: NonNullable<Json>
          id: string
        }
        ComputedFields: never
        Insert: {
          agreed_fee?: number
          assigned_at?: string
          assigned_by?: string | null
          campaign_id: string
          creator_user_id: string
          currency?: string
          deliverables?: NonNullable<Json>
          id?: string
        }
        Update: {
          agreed_fee?: number
          assigned_at?: string
          assigned_by?: string | null
          campaign_id?: string
          creator_user_id?: string
          currency?: string
          deliverables?: NonNullable<Json>
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_campaign_creators_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaign_financial_summary"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "finance_campaign_creators_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_campaign_status_events: {
        Row: {
          campaign_id: string
          changed_by: string | null
          created_at: string
          effective_at: string
          id: string
          reason: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          changed_by?: string | null
          created_at?: string
          effective_at?: string
          id?: string
          reason?: string | null
          status: string
        }
        Update: {
          campaign_id?: string
          changed_by?: string | null
          created_at?: string
          effective_at?: string
          id?: string
          reason?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_campaign_status_events_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaign_financial_summary"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "finance_campaign_status_events_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_campaigns: {
        Row: {
          advertiser_id: string
          agreed_budget: number
          campaign_name: string
          campaign_type: string
          created_at: string
          created_by: string | null
          currency: string
          destination_url: string | null
          id: string
          objective: string | null
          planned_end_at: string | null
          planned_start_at: string | null
          platform_fee_rate: number
          promoted_creator_user_id: string | null
          promoted_target_name: string | null
          promotion_target_type: string
          terms: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          advertiser_id: string
          agreed_budget: number
          campaign_name: string
          campaign_type?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          destination_url?: string | null
          id?: string
          objective?: string | null
          planned_end_at?: string | null
          planned_start_at?: string | null
          platform_fee_rate?: number
          promoted_creator_user_id?: string | null
          promoted_target_name?: string | null
          promotion_target_type?: string
          terms?: NonNullable<Json>
        }
        Update: {
          advertiser_id?: string
          agreed_budget?: number
          campaign_name?: string
          campaign_type?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          destination_url?: string | null
          id?: string
          objective?: string | null
          planned_end_at?: string | null
          planned_start_at?: string | null
          platform_fee_rate?: number
          promoted_creator_user_id?: string | null
          promoted_target_name?: string | null
          promotion_target_type?: string
          terms?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "finance_campaigns_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "finance_advertiser_account_summary"
            referencedColumns: ["advertiser_id"]
          },
          {
            foreignKeyName: "finance_campaigns_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "finance_advertisers"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_creator_expense_status_events: {
        Row: {
          changed_by: string | null
          created_at: string
          effective_at: string
          expense_id: string
          id: string
          reason: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          effective_at?: string
          expense_id: string
          id?: string
          reason?: string | null
          status: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          effective_at?: string
          expense_id?: string
          id?: string
          reason?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_creator_expense_status_events_expense_id_fkey"
            columns: ["expense_id"]
            isOneToOne: false
            referencedRelation: "finance_creator_expenses"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_creator_expenses: {
        Row: {
          amount: number
          campaign_id: string | null
          creator_user_id: string
          currency: string
          description: string
          expense_category: string
          id: string
          receipt_object_path: string | null
          submitted_at: string
          submitted_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          campaign_id?: string | null
          creator_user_id: string
          currency?: string
          description: string
          expense_category: string
          id?: string
          receipt_object_path?: string | null
          submitted_at?: string
          submitted_by?: string | null
        }
        Update: {
          amount?: number
          campaign_id?: string | null
          creator_user_id?: string
          currency?: string
          description?: string
          expense_category?: string
          id?: string
          receipt_object_path?: string | null
          submitted_at?: string
          submitted_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "finance_creator_expenses_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaign_financial_summary"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "finance_creator_expenses_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_invoice_events: {
        Row: {
          changed_by: string | null
          created_at: string
          effective_at: string
          id: string
          invoice_id: string
          reason: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          effective_at?: string
          id?: string
          invoice_id: string
          reason?: string | null
          status: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          effective_at?: string
          id?: string
          invoice_id?: string
          reason?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_invoice_events_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "finance_invoice_summary"
            referencedColumns: ["invoice_id"]
          },
          {
            foreignKeyName: "finance_invoice_events_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "finance_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_invoices: {
        Row: {
          advertiser_id: string
          bill_to_snapshot: NonNullable<Json>
          campaign_id: string | null
          created_at: string
          currency: string
          due_at: string | null
          id: string
          invoice_file_path: string | null
          invoice_number: string
          issued_at: string
          issued_by: string | null
          line_items: NonNullable<Json>
          subtotal: number
          tax_amount: number
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          advertiser_id: string
          bill_to_snapshot: NonNullable<Json>
          campaign_id?: string | null
          created_at?: string
          currency?: string
          due_at?: string | null
          id?: string
          invoice_file_path?: string | null
          invoice_number: string
          issued_at?: string
          issued_by?: string | null
          line_items: NonNullable<Json>
          subtotal: number
          tax_amount?: number
          total_amount: number
        }
        Update: {
          advertiser_id?: string
          bill_to_snapshot?: NonNullable<Json>
          campaign_id?: string | null
          created_at?: string
          currency?: string
          due_at?: string | null
          id?: string
          invoice_file_path?: string | null
          invoice_number?: string
          issued_at?: string
          issued_by?: string | null
          line_items?: NonNullable<Json>
          subtotal?: number
          tax_amount?: number
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "finance_invoices_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "finance_advertiser_account_summary"
            referencedColumns: ["advertiser_id"]
          },
          {
            foreignKeyName: "finance_invoices_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "finance_advertisers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_invoices_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaign_financial_summary"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "finance_invoices_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_journal_lines: {
        Row: {
          account_code: string
          created_at: string
          credit: number
          currency: string
          debit: number
          id: string
          journal_id: string
          line_memo: string | null
          line_number: number
          party_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_code: string
          created_at?: string
          credit?: number
          currency?: string
          debit?: number
          id?: string
          journal_id: string
          line_memo?: string | null
          line_number: number
          party_user_id?: string | null
        }
        Update: {
          account_code?: string
          created_at?: string
          credit?: number
          currency?: string
          debit?: number
          id?: string
          journal_id?: string
          line_memo?: string | null
          line_number?: number
          party_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "finance_journal_lines_journal_id_fkey"
            columns: ["journal_id"]
            isOneToOne: false
            referencedRelation: "finance_journals"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_journals: {
        Row: {
          actor_id: string | null
          created_at: string
          currency: string
          event_type: string
          id: string
          idempotency_key: string
          memo: string
          occurred_at: string
          request_hash: string | null
          source_id: string
          source_type: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          currency?: string
          event_type: string
          id?: string
          idempotency_key: string
          memo: string
          occurred_at?: string
          request_hash?: string | null
          source_id: string
          source_type: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          currency?: string
          event_type?: string
          id?: string
          idempotency_key?: string
          memo?: string
          occurred_at?: string
          request_hash?: string | null
          source_id?: string
          source_type?: string
        }
        Relationships: []
      }
      finance_payment_events: {
        Row: {
          calculated_amount: number
          campaign_id: string | null
          created_at: string
          currency: string
          direction: string
          id: string
          idempotency_key: string
          occurred_at: string
          payee_type: string
          payee_user_id: string | null
          payer_type: string
          payer_user_id: string | null
          payment_provider: string | null
          provider_reference: string | null
          receipt_object_path: string | null
          recorded_by: string | null
          settled_amount: number
        }
        ComputedFields: never
        Insert: {
          calculated_amount: number
          campaign_id?: string | null
          created_at?: string
          currency?: string
          direction: string
          id?: string
          idempotency_key: string
          occurred_at?: string
          payee_type: string
          payee_user_id?: string | null
          payer_type: string
          payer_user_id?: string | null
          payment_provider?: string | null
          provider_reference?: string | null
          receipt_object_path?: string | null
          recorded_by?: string | null
          settled_amount: number
        }
        Update: {
          calculated_amount?: number
          campaign_id?: string | null
          created_at?: string
          currency?: string
          direction?: string
          id?: string
          idempotency_key?: string
          occurred_at?: string
          payee_type?: string
          payee_user_id?: string | null
          payer_type?: string
          payer_user_id?: string | null
          payment_provider?: string | null
          provider_reference?: string | null
          receipt_object_path?: string | null
          recorded_by?: string | null
          settled_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "finance_payment_events_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaign_financial_summary"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "finance_payment_events_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_payment_status_events: {
        Row: {
          changed_by: string | null
          created_at: string
          effective_at: string
          id: string
          payment_event_id: string
          provider_status: string | null
          reason: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          effective_at?: string
          id?: string
          payment_event_id: string
          provider_status?: string | null
          reason?: string | null
          status: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          effective_at?: string
          id?: string
          payment_event_id?: string
          provider_status?: string | null
          reason?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_payment_status_events_payment_event_id_fkey"
            columns: ["payment_event_id"]
            isOneToOne: false
            referencedRelation: "finance_payment_events"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_platform_expenses: {
        Row: {
          amount: number
          created_at: string
          currency: string
          description: string
          expense_category: string
          id: string
          incurred_at: string
          receipt_object_path: string | null
          recorded_by: string | null
          tax_amount: number
          vendor_invoice_number: string | null
          vendor_name: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          description: string
          expense_category: string
          id?: string
          incurred_at: string
          receipt_object_path?: string | null
          recorded_by?: string | null
          tax_amount?: number
          vendor_invoice_number?: string | null
          vendor_name: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string
          expense_category?: string
          id?: string
          incurred_at?: string
          receipt_object_path?: string | null
          recorded_by?: string | null
          tax_amount?: number
          vendor_invoice_number?: string | null
          vendor_name?: string
        }
        Relationships: []
      }
      finance_reconciliation_batches: {
        Row: {
          closing_balance: number | null
          currency: string
          id: string
          idempotency_key: string | null
          imported_at: string
          imported_by: string | null
          opening_balance: number | null
          provider_name: string
          request_hash: string | null
          statement_date: string
          statement_object_path: string | null
          statement_reference: string | null
          total_credits: number
          total_debits: number
        }
        ComputedFields: never
        Insert: {
          closing_balance?: number | null
          currency?: string
          id?: string
          idempotency_key?: string | null
          imported_at?: string
          imported_by?: string | null
          opening_balance?: number | null
          provider_name: string
          request_hash?: string | null
          statement_date: string
          statement_object_path?: string | null
          statement_reference?: string | null
          total_credits?: number
          total_debits?: number
        }
        Update: {
          closing_balance?: number | null
          currency?: string
          id?: string
          idempotency_key?: string | null
          imported_at?: string
          imported_by?: string | null
          opening_balance?: number | null
          provider_name?: string
          request_hash?: string | null
          statement_date?: string
          statement_object_path?: string | null
          statement_reference?: string | null
          total_credits?: number
          total_debits?: number
        }
        Relationships: []
      }
      finance_reconciliation_items: {
        Row: {
          amount: number
          batch_id: string
          created_at: string
          direction: string
          external_reference: string | null
          id: string
          match_status: string
          notes: string | null
          payment_event_id: string | null
          transaction_date: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          batch_id: string
          created_at?: string
          direction: string
          external_reference?: string | null
          id?: string
          match_status: string
          notes?: string | null
          payment_event_id?: string | null
          transaction_date?: string | null
        }
        Update: {
          amount?: number
          batch_id?: string
          created_at?: string
          direction?: string
          external_reference?: string | null
          id?: string
          match_status?: string
          notes?: string | null
          payment_event_id?: string | null
          transaction_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "finance_reconciliation_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "finance_reconciliation_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_reconciliation_items_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "finance_reconciliation_summary"
            referencedColumns: ["batch_id"]
          },
          {
            foreignKeyName: "finance_reconciliation_items_payment_event_id_fkey"
            columns: ["payment_event_id"]
            isOneToOne: false
            referencedRelation: "finance_payment_events"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_tax_entries: {
        Row: {
          created_at: string
          currency: string
          direction: string
          id: string
          journal_id: string | null
          recorded_by: string | null
          source_id: string
          source_type: string
          tax_amount: number
          tax_period: string
          tax_rate: number
          tax_type: string
          taxable_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          direction: string
          id?: string
          journal_id?: string | null
          recorded_by?: string | null
          source_id: string
          source_type: string
          tax_amount: number
          tax_period: string
          tax_rate: number
          tax_type: string
          taxable_amount: number
        }
        Update: {
          created_at?: string
          currency?: string
          direction?: string
          id?: string
          journal_id?: string | null
          recorded_by?: string | null
          source_id?: string
          source_type?: string
          tax_amount?: number
          tax_period?: string
          tax_rate?: number
          tax_type?: string
          taxable_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "finance_tax_entries_journal_id_fkey"
            columns: ["journal_id"]
            isOneToOne: false
            referencedRelation: "finance_journals"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_requests: {
        Row: {
          created_at: string
          id: string
          requester_id: string
          target_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          requester_id: string
          target_id: string
        }
        Update: {
          created_at?: string
          id?: string
          requester_id?: string
          target_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follow_requests_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_following_id_fkey"
            columns: ["following_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hidden_content: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          user_id: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hidden_content_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      login_devices: {
        Row: {
          app_version: string | null
          device_id: string
          device_model: string | null
          device_name: string
          first_seen_at: string
          last_seen_at: string
          location_label: string | null
          location_shared: boolean
          os_name: string | null
          os_version: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          device_id: string
          device_model?: string | null
          device_name: string
          first_seen_at?: string
          last_seen_at?: string
          location_label?: string | null
          location_shared?: boolean
          os_name?: string | null
          os_version?: string | null
          user_id: string
        }
        Update: {
          app_version?: string | null
          device_id?: string
          device_model?: string | null
          device_name?: string
          first_seen_at?: string
          last_seen_at?: string
          location_label?: string | null
          location_shared?: boolean
          os_name?: string | null
          os_version?: string | null
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          media_type: string
          media_url: string | null
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          conversation_id: string
          created_at?: string
          id?: string
          media_type?: string
          media_url?: string | null
          read_at?: string | null
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          media_type?: string
          media_url?: string | null
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      not_interested_accounts: {
        Row: {
          created_at: string
          creator_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          creator_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          creator_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "not_interested_accounts_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "not_interested_accounts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          body: string | null
          created_at: string
          entity_id: string | null
          id: string
          is_read: boolean
          kind: string
          push_sent_at: string | null
          read_at: string | null
          recipient_id: string | null
          title: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          entity_id?: string | null
          id?: string
          is_read?: boolean
          kind: string
          push_sent_at?: string | null
          read_at?: string | null
          recipient_id?: never
          title?: never
          user_id: string
        }
        Update: {
          actor_id?: string | null
          body?: string | null
          created_at?: string
          entity_id?: string | null
          id?: string
          is_read?: boolean
          kind?: string
          push_sent_at?: string | null
          read_at?: string | null
          recipient_id?: never
          title?: never
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          product_id: string
          quantity: number
          status: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          product_id: string
          quantity?: number
          status?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_security_audit: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: number
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: never
          target_user_id?: string | null
        }
        Relationships: []
      }
      owner_staff_members: {
        Row: {
          created_at: string
          invited_by: string
          is_active: boolean
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          invited_by: string
          is_active?: boolean
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          invited_by?: string
          is_active?: boolean
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_owner_registry: {
        Row: {
          created_at: string
          note: string | null
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string | null
          owner_id: string
        }
        Update: {
          created_at?: string
          note?: string | null
          owner_id?: string
        }
        Relationships: []
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_tags: {
        Row: {
          created_at: string
          post_id: string
          tagged_by: string
          tagged_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          tagged_by: string
          tagged_user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          tagged_by?: string
          tagged_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_tags_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_tags_tagged_by_fkey"
            columns: ["tagged_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_tags_tagged_user_id_fkey"
            columns: ["tagged_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_views: {
        Row: {
          post_id: string
          viewed_at: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          post_id: string
          viewed_at?: string
          viewer_id: string
        }
        Update: {
          post_id?: string
          viewed_at?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_views_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          caption: string
          created_at: string
          id: string
          media_type: string
          media_url: string | null
          updated_at: string
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          id?: string
          media_type?: string
          media_url?: string | null
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          caption?: string
          created_at?: string
          id?: string
          media_type?: string
          media_url?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      prime_early_access_grants: {
        Row: {
          grant_reason: string
          granted_at: string
          launch_at: string
          signup_created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          grant_reason?: string
          granted_at?: string
          launch_at: string
          signup_created_at: string
          user_id: string
        }
        Update: {
          grant_reason?: string
          granted_at?: string
          launch_at?: string
          signup_created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      prime_entitlements: {
        Row: {
          amount_paise: number
          created_at: string
          ends_at: string | null
          id: string
          payment_provider: string | null
          plan_code: string
          provider_order_id: string | null
          provider_payment_id: string | null
          starts_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          created_at?: string
          ends_at?: string | null
          id?: string
          payment_provider?: string | null
          plan_code: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          starts_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          amount_paise?: number
          created_at?: string
          ends_at?: string | null
          id?: string
          payment_provider?: string | null
          plan_code?: string
          provider_order_id?: string | null
          provider_payment_id?: string | null
          starts_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      prime_feature_catalog: {
        Row: {
          available_at: string
          category: string
          created_at: string
          enabled: boolean
          feature_key: string
          title: string
        }
        ComputedFields: never
        Insert: {
          available_at?: string
          category: string
          created_at?: string
          enabled?: boolean
          feature_key: string
          title: string
        }
        Update: {
          available_at?: string
          category?: string
          created_at?: string
          enabled?: boolean
          feature_key?: string
          title?: string
        }
        Relationships: []
      }
      prime_launch_config: {
        Row: {
          free_until: string | null
          launch_at: string | null
          singleton: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          free_until?: string | null
          launch_at?: string | null
          singleton?: boolean
          updated_at?: string
        }
        Update: {
          free_until?: string | null
          launch_at?: string | null
          singleton?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          business_id: string
          created_at: string
          currency: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          price: number
          title: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          price?: number
          title: string
        }
        Update: {
          business_id?: string
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          price?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private_settings: {
        Row: {
          allow_comments_from: string
          allow_messages_from: string
          allow_tags: boolean
          created_at: string
          data_saver_enabled: boolean
          notifications_enabled: boolean
          preferred_language: string
          read_receipts_enabled: boolean
          show_activity_status: boolean
          theme_preference: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allow_comments_from?: string
          allow_messages_from?: string
          allow_tags?: boolean
          created_at?: string
          data_saver_enabled?: boolean
          notifications_enabled?: boolean
          preferred_language?: string
          read_receipts_enabled?: boolean
          show_activity_status?: boolean
          theme_preference?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_comments_from?: string
          allow_messages_from?: string
          allow_tags?: boolean
          created_at?: string
          data_saver_enabled?: boolean
          notifications_enabled?: boolean
          preferred_language?: string
          read_receipts_enabled?: boolean
          show_activity_status?: boolean
          theme_preference?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          allow_comments_from: string
          allow_messages_from: string
          allow_tags: boolean
          avatar_url: string | null
          bio: string | null
          created_at: string
          data_saver_enabled: boolean
          full_name: string | null
          id: string
          is_private: boolean
          notifications_enabled: boolean
          preferred_language: string
          read_receipts_enabled: boolean
          show_activity_status: boolean
          theme_preference: string
          updated_at: string
          username: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          allow_comments_from?: string
          allow_messages_from?: string
          allow_tags?: boolean
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          data_saver_enabled?: boolean
          full_name?: string | null
          id: string
          is_private?: boolean
          notifications_enabled?: boolean
          preferred_language?: string
          read_receipts_enabled?: boolean
          show_activity_status?: boolean
          theme_preference?: string
          updated_at?: string
          username?: string | null
          website?: string | null
        }
        Update: {
          allow_comments_from?: string
          allow_messages_from?: string
          allow_tags?: boolean
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          data_saver_enabled?: boolean
          full_name?: string | null
          id?: string
          is_private?: boolean
          notifications_enabled?: boolean
          preferred_language?: string
          read_receipts_enabled?: boolean
          show_activity_status?: boolean
          theme_preference?: string
          updated_at?: string
          username?: string | null
          website?: string | null
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string
          device_label: string | null
          expo_push_token: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_label?: string | null
          expo_push_token: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_label?: string | null
          expo_push_token?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reel_boost_requests: {
        Row: {
          created_at: string
          id: string
          objective: string
          post_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          objective?: string
          post_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          objective?: string
          post_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reel_boost_requests_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          reporter_id: string
          status: string
          target_id: string
          target_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          reporter_id: string
          status?: string
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string
          status?: string
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_posts: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_posts_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      stories: {
        Row: {
          audio_title: string | null
          audio_url: string | null
          created_at: string
          expires_at: string
          id: string
          media_type: string
          media_url: string
          overlay_text: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_title?: string | null
          audio_url?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url: string
          overlay_text?: string | null
          user_id: string
        }
        Update: {
          audio_title?: string | null
          audio_url?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          media_type?: string
          media_url?: string
          overlay_text?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      story_highlight_items: {
        Row: {
          added_at: string
          highlight_id: string
          story_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          highlight_id: string
          story_id: string
        }
        Update: {
          added_at?: string
          highlight_id?: string
          story_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_highlight_items_highlight_id_fkey"
            columns: ["highlight_id"]
            isOneToOne: false
            referencedRelation: "story_highlights"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "story_highlight_items_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_highlights: {
        Row: {
          cover_story_id: string | null
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cover_story_id?: string | null
          created_at?: string
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cover_story_id?: string | null
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_highlights_cover_story_id_fkey"
            columns: ["cover_story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_reactions: {
        Row: {
          created_at: string
          reaction: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reaction?: string
          story_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          reaction?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_reactions_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_replies: {
        Row: {
          body: string
          created_at: string
          id: string
          story_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          story_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          story_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_replies_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      story_views: {
        Row: {
          story_id: string
          viewed_at: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          story_id: string
          viewed_at?: string
          viewer_id: string
        }
        Update: {
          story_id?: string
          viewed_at?: string
          viewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_views_story_id_fkey"
            columns: ["story_id"]
            isOneToOne: false
            referencedRelation: "stories"
            referencedColumns: ["id"]
          },
        ]
      }
      student_profiles: {
        Row: {
          class_level: string
          declared_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          class_level: string
          declared_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          class_level?: string
          declared_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_notes: {
        Row: {
          content: string
          created_at: string
          id: string
          subject: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          subject: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          subject?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_tasks: {
        Row: {
          created_at: string
          due_date: string | null
          id: string
          is_done: boolean
          subject: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date?: string | null
          id?: string
          is_done?: boolean
          subject?: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          id?: string
          is_done?: boolean
          subject?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      study_tutor_daily_usage: {
        Row: {
          request_count: number
          usage_day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          request_count?: number
          usage_day?: string
          user_id: string
        }
        Update: {
          request_count?: number
          usage_day?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_plan_catalog: {
        Row: {
          created_at: string
          display_name: string
          duration_days: number
          enabled: boolean
          plan_code: string
          price_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          duration_days: number
          enabled?: boolean
          plan_code: string
          price_paise: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          duration_days?: number
          enabled?: boolean
          plan_code?: string
          price_paise?: number
          updated_at?: string
        }
        Relationships: []
      }
      support_requests: {
        Row: {
          admin_response: string | null
          category: string
          created_at: string
          description: string
          id: string
          referral_code: string | null
          resolved_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_response?: string | null
          category?: string
          created_at?: string
          description: string
          id?: string
          referral_code?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_response?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          referral_code?: string | null
          resolved_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_ledger: {
        Row: {
          amount: number
          created_at: string
          currency: string
          description: string | null
          entry_type: string
          id: string
          reference_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          description?: string | null
          entry_type: string
          id?: string
          reference_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string | null
          entry_type?: string
          id?: string
          reference_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      finance_advertiser_account_summary: {
        Row: {
          advertiser_id: string | null
          campaigns_count: number | null
          display_name: string | null
          owner_user_id: string | null
          total_agreed_budget: number | null
          total_paid_rupees: number | null
          total_pending_rupees: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      finance_campaign_financial_summary: {
        Row: {
          advertiser_id: string | null
          advertiser_user_id: string | null
          agreed_budget: number | null
          campaign_id: string | null
          campaign_name: string | null
          created_at: string | null
          creator_agreed_fees: number | null
          currency: string | null
          inbound_settled_rupees: number | null
          latest_status: string | null
          outbound_settled_rupees: number | null
          platform_fee_rate: number | null
          total_billable_days: number | null
          total_clicks: number | null
          total_impressions: number | null
          total_views: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "finance_campaigns_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "finance_advertiser_account_summary"
            referencedColumns: ["advertiser_id"]
          },
          {
            foreignKeyName: "finance_campaigns_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "finance_advertisers"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_creator_account_summary: {
        Row: {
          agreed_fee: number | null
          approved_expenses: number | null
          billable_days: number | null
          campaign_id: string | null
          campaign_name: string | null
          clicks: number | null
          creator_user_id: string | null
          currency: string | null
          impressions: number | null
          submitted_expenses: number | null
          total_paid_rupees: number | null
          views: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "finance_campaign_creators_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaign_financial_summary"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "finance_campaign_creators_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_invoice_summary: {
        Row: {
          advertiser_id: string | null
          campaign_id: string | null
          created_at: string | null
          currency: string | null
          due_at: string | null
          invoice_id: string | null
          invoice_number: string | null
          issued_at: string | null
          latest_status: string | null
          latest_status_at: string | null
          subtotal: number | null
          tax_amount: number | null
          total_amount: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "finance_invoices_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "finance_advertiser_account_summary"
            referencedColumns: ["advertiser_id"]
          },
          {
            foreignKeyName: "finance_invoices_advertiser_id_fkey"
            columns: ["advertiser_id"]
            isOneToOne: false
            referencedRelation: "finance_advertisers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finance_invoices_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaign_financial_summary"
            referencedColumns: ["campaign_id"]
          },
          {
            foreignKeyName: "finance_invoices_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "finance_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_platform_expense_summary: {
        Row: {
          expense_category: string | null
          expense_count: number | null
          expense_month: string | null
          total_amount: number | null
          total_tax_amount: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      finance_reconciliation_summary: {
        Row: {
          batch_id: string | null
          closing_balance: number | null
          duplicate_count: number | null
          imported_at: string | null
          item_count: number | null
          mismatch_count: number | null
          needs_review_count: number | null
          opening_balance: number | null
          provider_name: string | null
          statement_date: string | null
          statement_reference: string | null
          total_credits: number | null
          total_debits: number | null
          unmatched_count: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      finance_tax_period_summary: {
        Row: {
          direction: string | null
          entry_count: number | null
          tax_period: string | null
          tax_type: string | null
          total_tax_amount: number | null
          total_taxable_amount: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      admin_record_creator_earning: {
        Args: {
          p_amount_paise: number
          p_description?: string
          p_source_id: string
          p_source_type: string
          p_user_id: string
        }
        Returns: string
      }
      can_access_prime_feature: {
        Args: { p_feature_key: string }
        Returns: boolean
      }
      consume_study_tutor_quota: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      finance_assign_creator_atomic: {
        Args: {
          p_actor_user_id: string
          p_agreed_fee: number
          p_campaign_id: string
          p_creator_user_id: string
          p_deliverables: Json
        }
        Returns: string
      }
      finance_create_campaign_atomic: {
        Args: {
          p_actor_user_id: string
          p_advertiser_id: string
          p_agreed_budget: number
          p_campaign_name: string
          p_campaign_type: string
          p_destination_url: string
          p_objective: string
          p_planned_end_at: string
          p_planned_start_at: string
          p_platform_fee_rate: number
          p_promoted_creator_user_id: string
          p_promoted_target_name: string
          p_promotion_target_type: string
          p_terms: Json
        }
        Returns: string
      }
      finance_create_invoice_draft_atomic: {
        Args: {
          p_actor_user_id: string
          p_advertiser_id: string
          p_bill_to_snapshot: Json
          p_campaign_id: string
          p_invoice_file_path: string
          p_invoice_number: string
          p_line_items: Json
          p_subtotal: number
          p_tax_amount: number
          p_total_amount: number
        }
        Returns: string
      }
      finance_create_reconciliation_batch_atomic: {
        Args: {
          p_actor_user_id: string
          p_closing_balance: number
          p_idempotency_key: string
          p_items: Json
          p_opening_balance: number
          p_provider_name: string
          p_statement_date: string
          p_statement_object_path: string
          p_statement_reference: string
          p_total_credits: number
          p_total_debits: number
        }
        Returns: string
      }
      finance_post_journal_atomic: {
        Args: {
          p_actor_user_id: string
          p_event_type: string
          p_idempotency_key: string
          p_lines: Json
          p_memo: string
          p_source_id: string
          p_source_type: string
        }
        Returns: string
      }
      finance_record_delivery_atomic: {
        Args: {
          p_active_minutes: number
          p_actor_user_id: string
          p_billable_days: number
          p_campaign_id: string
          p_clicks: number
          p_content_post_id: string
          p_creator_user_id: string
          p_delivery_date: string
          p_external_reference: string
          p_impressions: number
          p_live_ended_at: string
          p_live_started_at: string
          p_proof_object_path: string
          p_views: number
        }
        Returns: string
      }
      finance_record_platform_expense_atomic: {
        Args: {
          p_actor_user_id: string
          p_amount: number
          p_description: string
          p_expense_category: string
          p_incurred_at: string
          p_receipt_object_path: string
          p_tax_amount: number
          p_vendor_invoice_number: string
          p_vendor_name: string
        }
        Returns: string
      }
      finance_record_tax_entry_atomic: {
        Args: {
          p_actor_user_id: string
          p_direction: string
          p_journal_id: string
          p_source_id: string
          p_source_type: string
          p_tax_amount: number
          p_tax_period: string
          p_tax_rate: number
          p_tax_type: string
          p_taxable_amount: number
        }
        Returns: string
      }
      finance_review_expense_atomic: {
        Args: {
          p_actor_user_id: string
          p_expense_id: string
          p_reason: string
          p_status: string
        }
        Returns: string
      }
      finance_set_campaign_status_atomic: {
        Args: {
          p_actor_user_id: string
          p_campaign_id: string
          p_reason: string
          p_status: string
        }
        Returns: string
      }
      finance_set_invoice_status_atomic: {
        Args: {
          p_actor_user_id: string
          p_invoice_id: string
          p_reason: string
          p_status: string
        }
        Returns: string
      }
      finance_submit_expense_atomic: {
        Args: {
          p_actor_user_id: string
          p_amount: number
          p_campaign_id: string
          p_description: string
          p_expense_category: string
          p_receipt_object_path: string
        }
        Returns: string
      }
      get_creator_wallet_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          available_paise: number
          paid_paise: number
          pending_paise: number
          requested_paise: number
          total_approved_paise: number
        }[]
      }
      get_incoming_follow_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          created_at: string
          full_name: string
          request_id: string
          requester_id: string
          username: string
        }[]
      }
      owner_revoke_staff_member: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      owner_set_staff_member: {
        Args: { p_active?: boolean; p_role: string; p_user_id: string }
        Returns: undefined
      }
      request_creator_payout: {
        Args: { p_amount_paise: number }
        Returns: string
      }
      request_private_follow: {
        Args: { p_target_id: string }
        Returns: boolean
      }
      respond_to_follow_request: {
        Args: { p_approve: boolean; p_request_id: string }
        Returns: undefined
      }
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
  private: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
