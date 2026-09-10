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
      api_logs: {
        Row: {
          action: string
          created_at: string
          duration_ms: number | null
          error: string | null
          id: string
          order_id: string | null
          provider_id: string | null
          request_body: Json | null
          request_method: string
          request_url: string
          response_body: Json | null
          response_status: number | null
        }
        Insert: {
          action?: string
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: string
          order_id?: string | null
          provider_id?: string | null
          request_body?: Json | null
          request_method?: string
          request_url: string
          response_body?: Json | null
          response_status?: number | null
        }
        Update: {
          action?: string
          created_at?: string
          duration_ms?: number | null
          error?: string | null
          id?: string
          order_id?: string | null
          provider_id?: string | null
          request_body?: Json | null
          request_method?: string
          request_url?: string
          response_body?: Json | null
          response_status?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "api_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "api_logs_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "smm_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_inquiries: {
        Row: {
          admin_notes: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          responded_at: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          responded_at?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          responded_at?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      markup_settings: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          markup_percent: number
          max_price: number | null
          min_price: number
          scope: string
          service_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          markup_percent?: number
          max_price?: number | null
          min_price?: number
          scope?: string
          service_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          markup_percent?: number
          max_price?: number | null
          min_price?: number
          scope?: string
          service_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "markup_settings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          cost: number
          created_at: string
          id: string
          link: string
          platform: string
          quantity: number
          service: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cost?: number
          created_at?: string
          id?: string
          link: string
          platform?: string
          quantity?: number
          service: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cost?: number
          created_at?: string
          id?: string
          link?: string
          platform?: string
          quantity?: number
          service?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pricing_plans: {
        Row: {
          badge: string | null
          created_at: string
          cta_text: string
          description: string
          features: Json
          id: string
          is_active: boolean
          is_highlighted: boolean
          name: string
          period: string
          price: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          badge?: string | null
          created_at?: string
          cta_text?: string
          description?: string
          features?: Json
          id?: string
          is_active?: boolean
          is_highlighted?: boolean
          name: string
          period?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          badge?: string | null
          created_at?: string
          cta_text?: string
          description?: string
          features?: Json
          id?: string
          is_active?: boolean
          is_highlighted?: boolean
          name?: string
          period?: string
          price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          referred_by: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          referred_by?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          referred_by?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      provider_catalog_services: {
        Row: {
          cancel: boolean
          category: string
          created_at: string
          currency: string
          external_service_id: string
          fetched_at: string
          id: string
          max_order: number
          min_order: number
          name: string
          provider_id: string
          rate: number
          raw: Json | null
          refill: boolean
          type: string | null
          updated_at: string
        }
        Insert: {
          cancel?: boolean
          category?: string
          created_at?: string
          currency?: string
          external_service_id: string
          fetched_at?: string
          id?: string
          max_order?: number
          min_order?: number
          name: string
          provider_id: string
          rate?: number
          raw?: Json | null
          refill?: boolean
          type?: string | null
          updated_at?: string
        }
        Update: {
          cancel?: boolean
          category?: string
          created_at?: string
          currency?: string
          external_service_id?: string
          fetched_at?: string
          id?: string
          max_order?: number
          min_order?: number
          name?: string
          provider_id?: string
          rate?: number
          raw?: Json | null
          refill?: boolean
          type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_catalog_services_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "smm_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_orders: {
        Row: {
          attempt_number: number
          charge: number
          cost_from_provider: number
          created_at: string
          error_message: string | null
          external_order_id: string | null
          external_service_id: string
          id: string
          order_id: string
          profit: number
          provider_id: string
          remains: number | null
          service_mapping_id: string | null
          start_count: number | null
          status: string
          updated_at: string
        }
        Insert: {
          attempt_number?: number
          charge?: number
          cost_from_provider?: number
          created_at?: string
          error_message?: string | null
          external_order_id?: string | null
          external_service_id: string
          id?: string
          order_id: string
          profit?: number
          provider_id: string
          remains?: number | null
          service_mapping_id?: string | null
          start_count?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempt_number?: number
          charge?: number
          cost_from_provider?: number
          created_at?: string
          error_message?: string | null
          external_order_id?: string | null
          external_service_id?: string
          id?: string
          order_id?: string
          profit?: number
          provider_id?: string
          remains?: number | null
          service_mapping_id?: string | null
          start_count?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_orders_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_orders_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "smm_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_orders_service_mapping_id_fkey"
            columns: ["service_mapping_id"]
            isOneToOne: false
            referencedRelation: "service_mappings"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_performance: {
        Row: {
          avg_delivery_seconds: number
          completed_orders: number
          created_at: string
          drop_rate: number
          failed_orders: number
          id: string
          last_calculated_at: string
          provider_id: string
          score: number
          service_mapping_id: string | null
          total_orders: number
          updated_at: string
        }
        Insert: {
          avg_delivery_seconds?: number
          completed_orders?: number
          created_at?: string
          drop_rate?: number
          failed_orders?: number
          id?: string
          last_calculated_at?: string
          provider_id: string
          score?: number
          service_mapping_id?: string | null
          total_orders?: number
          updated_at?: string
        }
        Update: {
          avg_delivery_seconds?: number
          completed_orders?: number
          created_at?: string
          drop_rate?: number
          failed_orders?: number
          id?: string
          last_calculated_at?: string
          provider_id?: string
          score?: number
          service_mapping_id?: string | null
          total_orders?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "provider_performance_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "smm_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "provider_performance_service_mapping_id_fkey"
            columns: ["service_mapping_id"]
            isOneToOne: false
            referencedRelation: "service_mappings"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          commission_amount: number
          commission_rate: number
          created_at: string
          id: string
          order_id: string | null
          referred_user_id: string
          referrer_id: string
          status: string
          updated_at: string
        }
        Insert: {
          commission_amount?: number
          commission_rate?: number
          created_at?: string
          id?: string
          order_id?: string | null
          referred_user_id: string
          referrer_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          commission_amount?: number
          commission_rate?: number
          created_at?: string
          id?: string
          order_id?: string | null
          referred_user_id?: string
          referrer_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      refill_history: {
        Row: {
          created_at: string
          external_refill_id: string | null
          id: string
          order_id: string
          provider_id: string
          provider_order_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          external_refill_id?: string | null
          id?: string
          order_id: string
          provider_id: string
          provider_order_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          external_refill_id?: string | null
          id?: string
          order_id?: string
          provider_id?: string
          provider_order_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "refill_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refill_history_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "smm_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refill_history_provider_order_id_fkey"
            columns: ["provider_order_id"]
            isOneToOne: false
            referencedRelation: "provider_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      service_mappings: {
        Row: {
          created_at: string
          external_service_id: string
          id: string
          internal_service_id: string
          is_active: boolean
          markup_percent: number
          provider_id: string
          provider_price: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          external_service_id: string
          id?: string
          internal_service_id: string
          is_active?: boolean
          markup_percent?: number
          provider_id: string
          provider_price?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          external_service_id?: string
          id?: string
          internal_service_id?: string
          is_active?: boolean
          markup_percent?: number
          provider_id?: string
          provider_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_mappings_internal_service_id_fkey"
            columns: ["internal_service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_mappings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "smm_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          is_active: boolean
          max_order: number
          min_order: number
          name: string
          platform: string
          price: number
          quality: string
          rating: number
          sort_order: number
          speed: string
          unit: string
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          max_order?: number
          min_order?: number
          name: string
          platform: string
          price?: number
          quality?: string
          rating?: number
          sort_order?: number
          speed?: string
          unit?: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          max_order?: number
          min_order?: number
          name?: string
          platform?: string
          price?: number
          quality?: string
          rating?: number
          sort_order?: number
          speed?: string
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: string
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          id?: string
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          id?: string
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      smm_providers: {
        Row: {
          api_key_encrypted: string
          api_url: string
          balance: number | null
          created_at: string
          currency: string
          id: string
          name: string
          priority: string
          slug: string
          status: string
          updated_at: string
        }
        Insert: {
          api_key_encrypted: string
          api_url: string
          balance?: number | null
          created_at?: string
          currency?: string
          id?: string
          name: string
          priority?: string
          slug: string
          status?: string
          updated_at?: string
        }
        Update: {
          api_key_encrypted?: string
          api_url?: string
          balance?: number | null
          created_at?: string
          currency?: string
          id?: string
          name?: string
          priority?: string
          slug?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      social_boost_orders: {
        Row: {
          activation_data: Json | null
          cost_ngn: number
          created_at: string
          external_id: string | null
          id: string
          identifier: string | null
          kind: string
          label: string | null
          metadata: Json | null
          provider: string
          qr_code: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          activation_data?: Json | null
          cost_ngn?: number
          created_at?: string
          external_id?: string | null
          id?: string
          identifier?: string | null
          kind: string
          label?: string | null
          metadata?: Json | null
          provider: string
          qr_code?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activation_data?: Json | null
          cost_ngn?: number
          created_at?: string
          external_id?: string | null
          id?: string
          identifier?: string | null
          kind?: string
          label?: string | null
          metadata?: Json | null
          provider?: string
          qr_code?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscription_authorizations: {
        Row: {
          authorization_code: string
          card_brand: string | null
          created_at: string
          email: string | null
          id: string
          last4: string | null
          provider: string
          updated_at: string
          user_id: string
        }
        Insert: {
          authorization_code: string
          card_brand?: string | null
          created_at?: string
          email?: string | null
          id?: string
          last4?: string | null
          provider?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          authorization_code?: string
          card_brand?: string | null
          created_at?: string
          email?: string | null
          id?: string
          last4?: string | null
          provider?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          amount: number
          auto_renew: boolean
          billing_period: string
          cancelled_at: string | null
          created_at: string
          current_period_end: string | null
          id: string
          last_error: string | null
          payment_reference: string | null
          plan_id: string | null
          plan_name: string
          provider: string
          started_at: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          auto_renew?: boolean
          billing_period?: string
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          last_error?: string | null
          payment_reference?: string | null
          plan_id?: string | null
          plan_name: string
          provider?: string
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          auto_renew?: boolean
          billing_period?: string
          cancelled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          last_error?: string | null
          payment_reference?: string | null
          plan_id?: string | null
          plan_name?: string
          provider?: string
          started_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "pricing_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      tmp_match: {
        Row: {
          coverage: number | null
          exact_alts: number | null
          jaccard: number | null
          kind: string | null
          loose_alts: number | null
          platform: string | null
          sf_id: string | null
          strong_alts: number | null
          verdict: string | null
          vp_category: string | null
          vp_core: string | null
          vp_id: string | null
          vp_max: number | null
          vp_min: number | null
          vp_name: string | null
          vp_price_ngn: number | null
        }
        Insert: {
          coverage?: number | null
          exact_alts?: number | null
          jaccard?: number | null
          kind?: string | null
          loose_alts?: number | null
          platform?: string | null
          sf_id?: string | null
          strong_alts?: number | null
          verdict?: string | null
          vp_category?: string | null
          vp_core?: string | null
          vp_id?: string | null
          vp_max?: number | null
          vp_min?: number | null
          vp_name?: string | null
          vp_price_ngn?: number | null
        }
        Update: {
          coverage?: number | null
          exact_alts?: number | null
          jaccard?: number | null
          kind?: string | null
          loose_alts?: number | null
          platform?: string | null
          sf_id?: string | null
          strong_alts?: number | null
          verdict?: string | null
          vp_category?: string | null
          vp_core?: string | null
          vp_id?: string | null
          vp_max?: number | null
          vp_min?: number | null
          vp_name?: string | null
          vp_price_ngn?: number | null
        }
        Relationships: []
      }
      tmp_pairs: {
        Row: {
          coverage: number | null
          jaccard: number | null
          shared: number | null
          sid: string | null
          vid: string | null
        }
        Insert: {
          coverage?: number | null
          jaccard?: number | null
          shared?: number | null
          sid?: string | null
          vid?: string | null
        }
        Update: {
          coverage?: number | null
          jaccard?: number | null
          shared?: number | null
          sid?: string | null
          vid?: string | null
        }
        Relationships: []
      }
      tmp_sf_norm: {
        Row: {
          cancel: boolean | null
          category: string | null
          core: string | null
          external_service_id: string | null
          id: string | null
          kind: string | null
          max_order: number | null
          min_order: number | null
          name: string | null
          norm: string | null
          platform: string | null
          rate: number | null
          refill: boolean | null
        }
        Insert: {
          cancel?: boolean | null
          category?: string | null
          core?: string | null
          external_service_id?: string | null
          id?: string | null
          kind?: string | null
          max_order?: number | null
          min_order?: number | null
          name?: string | null
          norm?: string | null
          platform?: string | null
          rate?: number | null
          refill?: boolean | null
        }
        Update: {
          cancel?: boolean | null
          category?: string | null
          core?: string | null
          external_service_id?: string | null
          id?: string | null
          kind?: string | null
          max_order?: number | null
          min_order?: number | null
          name?: string | null
          norm?: string | null
          platform?: string | null
          rate?: number | null
          refill?: boolean | null
        }
        Relationships: []
      }
      tmp_sf_tok: {
        Row: {
          id: string | null
          t: string | null
        }
        Insert: {
          id?: string | null
          t?: string | null
        }
        Update: {
          id?: string | null
          t?: string | null
        }
        Relationships: []
      }
      tmp_vp_norm: {
        Row: {
          category: string | null
          core: string | null
          id: string | null
          kind: string | null
          max_order: number | null
          min_order: number | null
          name: string | null
          norm: string | null
          platform: string | null
          price: number | null
        }
        Insert: {
          category?: string | null
          core?: string | null
          id?: string | null
          kind?: string | null
          max_order?: number | null
          min_order?: number | null
          name?: string | null
          norm?: string | null
          platform?: string | null
          price?: number | null
        }
        Update: {
          category?: string | null
          core?: string | null
          id?: string | null
          kind?: string | null
          max_order?: number | null
          min_order?: number | null
          name?: string | null
          norm?: string | null
          platform?: string | null
          price?: number | null
        }
        Relationships: []
      }
      tmp_vp_tok: {
        Row: {
          id: string | null
          t: string | null
        }
        Insert: {
          id?: string | null
          t?: string | null
        }
        Update: {
          id?: string | null
          t?: string | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          method: string
          provider_payment_id: string | null
          reference: string | null
          status: string
          type: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          method?: string
          provider_payment_id?: string | null
          reference?: string | null
          status?: string
          type?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          method?: string
          provider_payment_id?: string | null
          reference?: string | null
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_api_keys: {
        Row: {
          api_key_hash: string
          created_at: string
          id: string
          is_active: boolean
          last_used_at: string | null
          name: string
          rate_limit: number
          requests_today: number
          updated_at: string
          user_id: string
        }
        Insert: {
          api_key_hash: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          name?: string
          rate_limit?: number
          requests_today?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          api_key_hash?: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          name?: string
          rate_limit?: number
          requests_today?: number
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
      volume_discount_tiers: {
        Row: {
          created_at: string
          discount_percent: number
          id: string
          is_active: boolean
          label: string
          max_spend: number | null
          min_spend: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          discount_percent?: number
          id?: string
          is_active?: boolean
          label: string
          max_spend?: number | null
          min_spend?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          discount_percent?: number
          id?: string
          is_active?: boolean
          label?: string
          max_spend?: number | null
          min_spend?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_api_key: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      resolve_referrer: {
        Args: { _code: string; _new_user: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
