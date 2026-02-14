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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      announcement: {
        Row: {
          audience: string
          body: string
          created_at: string
          id: string
          title: string
        }
        Insert: {
          audience: string
          body: string
          created_at?: string
          id?: string
          title: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      areas: {
        Row: {
          created_at: string
          friendly_name: string | null
          id: string
          is_active: boolean
          postcode_area: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          friendly_name?: string | null
          id?: string
          is_active?: boolean
          postcode_area: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          friendly_name?: string | null
          id?: string
          is_active?: boolean
          postcode_area?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action_type: string
          admin_user_id: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json | null
        }
        Insert: {
          action_type: string
          admin_user_id: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
        }
        Update: {
          action_type?: string
          admin_user_id?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
        }
        Relationships: []
      }
      blocked_friend: {
        Row: {
          blocked_user_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          blocked_user_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          blocked_user_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      boost_transaction: {
        Row: {
          amount_paid: number | null
          business_id: string
          created_at: string
          credits: number
          currency: string | null
          id: string
          related_deal_id: string | null
          type: string
        }
        Insert: {
          amount_paid?: number | null
          business_id: string
          created_at?: string
          credits: number
          currency?: string | null
          id?: string
          related_deal_id?: string | null
          type: string
        }
        Update: {
          amount_paid?: number | null
          business_id?: string
          created_at?: string
          credits?: number
          currency?: string | null
          id?: string
          related_deal_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "boost_transaction_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boost_transaction_related_deal_id_fkey"
            columns: ["related_deal_id"]
            isOneToOne: false
            referencedRelation: "deal"
            referencedColumns: ["id"]
          },
        ]
      }
      business: {
        Row: {
          address: string | null
          avg_discount_percent: number | null
          avg_ticket_value: number | null
          banner_url: string | null
          boost_credits: number
          category: string
          city: string | null
          created_at: string
          gallery_image_urls: string[] | null
          geo: unknown
          id: string
          is_suspended: boolean
          is_verified: boolean | null
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          loyalty_enabled: boolean
          loyalty_max_stamps_per_day: number | null
          loyalty_reward_description: string | null
          loyalty_stamps_per_visit: number
          loyalty_stamps_required: number
          main_image_url: string | null
          name: string
          opening_hours: Json | null
          owner_user_id: string
          phone_number: string | null
          postcode: string | null
          postcode_area: string | null
          postcode_prefix: string | null
          supports_bookings: boolean
          supports_orders: boolean
          suspended_at: string | null
          suspended_reason: string | null
          tags: string[] | null
          updated_at: string
          website_url: string | null
        }
        Insert: {
          address?: string | null
          avg_discount_percent?: number | null
          avg_ticket_value?: number | null
          banner_url?: string | null
          boost_credits?: number
          category?: string
          city?: string | null
          created_at?: string
          gallery_image_urls?: string[] | null
          geo?: unknown
          id?: string
          is_suspended?: boolean
          is_verified?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          loyalty_enabled?: boolean
          loyalty_max_stamps_per_day?: number | null
          loyalty_reward_description?: string | null
          loyalty_stamps_per_visit?: number
          loyalty_stamps_required?: number
          main_image_url?: string | null
          name: string
          opening_hours?: Json | null
          owner_user_id: string
          phone_number?: string | null
          postcode?: string | null
          postcode_area?: string | null
          postcode_prefix?: string | null
          supports_bookings?: boolean
          supports_orders?: boolean
          suspended_at?: string | null
          suspended_reason?: string | null
          tags?: string[] | null
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          address?: string | null
          avg_discount_percent?: number | null
          avg_ticket_value?: number | null
          banner_url?: string | null
          boost_credits?: number
          category?: string
          city?: string | null
          created_at?: string
          gallery_image_urls?: string[] | null
          geo?: unknown
          id?: string
          is_suspended?: boolean
          is_verified?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          loyalty_enabled?: boolean
          loyalty_max_stamps_per_day?: number | null
          loyalty_reward_description?: string | null
          loyalty_stamps_per_visit?: number
          loyalty_stamps_required?: number
          main_image_url?: string | null
          name?: string
          opening_hours?: Json | null
          owner_user_id?: string
          phone_number?: string | null
          postcode?: string | null
          postcode_area?: string | null
          postcode_prefix?: string | null
          supports_bookings?: boolean
          supports_orders?: boolean
          suspended_at?: string | null
          suspended_reason?: string | null
          tags?: string[] | null
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_business_category"
            columns: ["category"]
            isOneToOne: false
            referencedRelation: "category_config"
            referencedColumns: ["slug"]
          },
        ]
      }
      business_follow: {
        Row: {
          business_id: string
          created_at: string
          id: string
          student_user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          student_user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          student_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_follow_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
        ]
      }
      business_order_settings: {
        Row: {
          accepts_delivery: boolean
          accepts_pickup: boolean
          business_id: string
          created_at: string
          delivery_fee: number | null
          delivery_radius_km: number | null
          id: string
          max_orders_per_slot: number | null
          minimum_order_amount: number | null
          ordering_enabled: boolean
          ordering_notes: string | null
          prep_time_minutes: number
          updated_at: string
        }
        Insert: {
          accepts_delivery?: boolean
          accepts_pickup?: boolean
          business_id: string
          created_at?: string
          delivery_fee?: number | null
          delivery_radius_km?: number | null
          id?: string
          max_orders_per_slot?: number | null
          minimum_order_amount?: number | null
          ordering_enabled?: boolean
          ordering_notes?: string | null
          prep_time_minutes?: number
          updated_at?: string
        }
        Update: {
          accepts_delivery?: boolean
          accepts_pickup?: boolean
          business_id?: string
          created_at?: string
          delivery_fee?: number | null
          delivery_radius_km?: number | null
          id?: string
          max_orders_per_slot?: number | null
          minimum_order_amount?: number | null
          ordering_enabled?: boolean
          ordering_notes?: string | null
          prep_time_minutes?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_order_settings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
        ]
      }
      business_qr_codes: {
        Row: {
          active: boolean
          business_id: string
          code: string
          created_at: string
          id: string
        }
        Insert: {
          active?: boolean
          business_id: string
          code: string
          created_at?: string
          id?: string
        }
        Update: {
          active?: boolean
          business_id?: string
          code?: string
          created_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_qr_codes_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          display_name: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      category_config: {
        Row: {
          created_at: string
          display_name: string
          display_order: number
          icon: string | null
          is_active: boolean
          slug: string
          supports_bookings: boolean
          supports_menu: boolean
          supports_orders: boolean
        }
        Insert: {
          created_at?: string
          display_name: string
          display_order?: number
          icon?: string | null
          is_active?: boolean
          slug: string
          supports_bookings?: boolean
          supports_menu?: boolean
          supports_orders?: boolean
        }
        Update: {
          created_at?: string
          display_name?: string
          display_order?: number
          icon?: string | null
          is_active?: boolean
          slug?: string
          supports_bookings?: boolean
          supports_menu?: boolean
          supports_orders?: boolean
        }
        Relationships: []
      }
      deal: {
        Row: {
          average_order_value: number | null
          boost_expires_at: string | null
          business_id: string
          category: string
          cooldown_days: number | null
          created_at: string
          days_of_week: number[] | null
          deal_image_url: string | null
          delivery_url: string | null
          description: string | null
          discount_amount: number | null
          discount_percent: number | null
          discount_price: number | null
          discount_type: string | null
          end_date: string | null
          end_time: string | null
          exclusions_text: string | null
          fulfilment_type: string | null
          id: string
          image_alt: string | null
          image_url: string | null
          image_urls: string[] | null
          is_boosted: boolean
          is_featured: boolean
          max_redemptions_per_student: number | null
          max_total_redemptions: number | null
          original_price: number | null
          redemption_count: number
          start_date: string | null
          start_time: string | null
          state: Database["public"]["Enums"]["deal_state"] | null
          status: string
          tags: string[] | null
          title: string
          updated_at: string
          view_count: number
        }
        Insert: {
          average_order_value?: number | null
          boost_expires_at?: string | null
          business_id: string
          category: string
          cooldown_days?: number | null
          created_at?: string
          days_of_week?: number[] | null
          deal_image_url?: string | null
          delivery_url?: string | null
          description?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          discount_price?: number | null
          discount_type?: string | null
          end_date?: string | null
          end_time?: string | null
          exclusions_text?: string | null
          fulfilment_type?: string | null
          id?: string
          image_alt?: string | null
          image_url?: string | null
          image_urls?: string[] | null
          is_boosted?: boolean
          is_featured?: boolean
          max_redemptions_per_student?: number | null
          max_total_redemptions?: number | null
          original_price?: number | null
          redemption_count?: number
          start_date?: string | null
          start_time?: string | null
          state?: Database["public"]["Enums"]["deal_state"] | null
          status?: string
          tags?: string[] | null
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          average_order_value?: number | null
          boost_expires_at?: string | null
          business_id?: string
          category?: string
          cooldown_days?: number | null
          created_at?: string
          days_of_week?: number[] | null
          deal_image_url?: string | null
          delivery_url?: string | null
          description?: string | null
          discount_amount?: number | null
          discount_percent?: number | null
          discount_price?: number | null
          discount_type?: string | null
          end_date?: string | null
          end_time?: string | null
          exclusions_text?: string | null
          fulfilment_type?: string | null
          id?: string
          image_alt?: string | null
          image_url?: string | null
          image_urls?: string[] | null
          is_boosted?: boolean
          is_featured?: boolean
          max_redemptions_per_student?: number | null
          max_total_redemptions?: number | null
          original_price?: number | null
          redemption_count?: number
          start_date?: string | null
          start_time?: string | null
          state?: Database["public"]["Enums"]["deal_state"] | null
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "deal_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_merchant_roi: {
        Row: {
          bill_total: number | null
          business_id: string
          created_at: string
          deal_id: string
          discount_total: number | null
          id: string
          notes: string | null
          original_total: number | null
          period: string
          updated_at: string
        }
        Insert: {
          bill_total?: number | null
          business_id: string
          created_at?: string
          deal_id: string
          discount_total?: number | null
          id?: string
          notes?: string | null
          original_total?: number | null
          period?: string
          updated_at?: string
        }
        Update: {
          bill_total?: number | null
          business_id?: string
          created_at?: string
          deal_id?: string
          discount_total?: number | null
          id?: string
          notes?: string | null
          original_total?: number | null
          period?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_merchant_roi_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_merchant_roi_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deal"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_report: {
        Row: {
          business_id: string
          created_at: string
          deal_id: string
          details: string | null
          id: string
          reason: string
          status: string
          student_user_id: string
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          deal_id: string
          details?: string | null
          id?: string
          reason: string
          status?: string
          student_user_id: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          deal_id?: string
          details?: string | null
          id?: string
          reason?: string
          status?: string
          student_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deal_report_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_report_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deal"
            referencedColumns: ["id"]
          },
        ]
      }
      deletion_request: {
        Row: {
          created_at: string
          id: string
          processed_at: string | null
          processed_by: string | null
          reason: string | null
          role: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          reason?: string | null
          role: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          processed_at?: string | null
          processed_by?: string | null
          reason?: string | null
          role?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      event_log: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          event_type: string
          id: string
          metadata: Json | null
          role: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event_type: string
          id?: string
          metadata?: Json | null
          role?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event_type?: string
          id?: string
          metadata?: Json | null
          role?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      favourite: {
        Row: {
          business_id: string | null
          created_at: string
          deal_id: string | null
          id: string
          user_id: string
        }
        Insert: {
          business_id?: string | null
          created_at?: string
          deal_id?: string | null
          id?: string
          user_id: string
        }
        Update: {
          business_id?: string | null
          created_at?: string
          deal_id?: string | null
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favourite_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favourite_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deal"
            referencedColumns: ["id"]
          },
        ]
      }
      food_order: {
        Row: {
          accepted_at: string | null
          business_id: string
          collected_at: string | null
          created_at: string
          deal_id: string | null
          discount_amount: number
          id: string
          notes: string | null
          pickup_time: string | null
          ready_at: string | null
          ready_in_minutes: number | null
          redemption_id: string | null
          rejection_reason: string | null
          status: string
          student_user_id: string
          subtotal: number
          total: number
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          business_id: string
          collected_at?: string | null
          created_at?: string
          deal_id?: string | null
          discount_amount?: number
          id?: string
          notes?: string | null
          pickup_time?: string | null
          ready_at?: string | null
          ready_in_minutes?: number | null
          redemption_id?: string | null
          rejection_reason?: string | null
          status?: string
          student_user_id: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          business_id?: string
          collected_at?: string | null
          created_at?: string
          deal_id?: string | null
          discount_amount?: number
          id?: string
          notes?: string | null
          pickup_time?: string | null
          ready_at?: string | null
          ready_in_minutes?: number | null
          redemption_id?: string | null
          rejection_reason?: string | null
          status?: string
          student_user_id?: string
          subtotal?: number
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_order_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_order_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deal"
            referencedColumns: ["id"]
          },
        ]
      }
      friend_request: {
        Row: {
          created_at: string
          id: string
          receiver_user_id: string
          sender_user_id: string
          status: Database["public"]["Enums"]["friend_request_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          receiver_user_id: string
          sender_user_id: string
          status?: Database["public"]["Enums"]["friend_request_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          receiver_user_id?: string
          sender_user_id?: string
          status?: Database["public"]["Enums"]["friend_request_status"]
          updated_at?: string
        }
        Relationships: []
      }
      friendship: {
        Row: {
          created_at: string
          id: string
          user_id_a: string
          user_id_b: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id_a: string
          user_id_b: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id_a?: string
          user_id_b?: string
        }
        Relationships: []
      }
      global_settings: {
        Row: {
          description: string | null
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          description?: string | null
          id?: string
          setting_key: string
          setting_value: Json
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      loyalty_progress: {
        Row: {
          business_id: string
          created_at: string
          id: string
          last_reward_redeemed_at: string | null
          last_stamp_at: string | null
          rewards_redeemed: number
          stamps_count: number
          student_user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          last_reward_redeemed_at?: string | null
          last_stamp_at?: string | null
          rewards_redeemed?: number
          stamps_count?: number
          student_user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          last_reward_redeemed_at?: string | null
          last_stamp_at?: string | null
          rewards_redeemed?: number
          stamps_count?: number
          student_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_progress_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_item: {
        Row: {
          business_id: string
          category: string | null
          created_at: string
          description: string | null
          id: string
          is_available: boolean
          name: string
          position: number | null
          price: number
          section_name: string
          tags: string[] | null
          updated_at: string
        }
        Insert: {
          business_id: string
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_available?: boolean
          name: string
          position?: number | null
          price: number
          section_name: string
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_available?: boolean
          name?: string
          position?: number | null
          price?: number
          section_name?: string
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_item_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_lead: {
        Row: {
          assigned_admin_id: string | null
          category: string | null
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          instagram: string | null
          last_contacted_at: string | null
          lead_score: number
          linked_business_id: string | null
          name: string
          next_follow_up_at: string | null
          phone: string | null
          postcode_area: string | null
          rejection_notes: string | null
          rejection_reason: string | null
          source: string | null
          stage: string
          updated_at: string
          website: string | null
        }
        Insert: {
          assigned_admin_id?: string | null
          category?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          instagram?: string | null
          last_contacted_at?: string | null
          lead_score?: number
          linked_business_id?: string | null
          name: string
          next_follow_up_at?: string | null
          phone?: string | null
          postcode_area?: string | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          source?: string | null
          stage?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          assigned_admin_id?: string | null
          category?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          instagram?: string | null
          last_contacted_at?: string | null
          lead_score?: number
          linked_business_id?: string | null
          name?: string
          next_follow_up_at?: string | null
          phone?: string | null
          postcode_area?: string | null
          rejection_notes?: string | null
          rejection_reason?: string | null
          source?: string | null
          stage?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchant_lead_linked_business_id_fkey"
            columns: ["linked_business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_lead_activity: {
        Row: {
          activity_type: string
          created_at: string
          created_by: string
          id: string
          lead_id: string
          metadata: Json | null
          note: string | null
        }
        Insert: {
          activity_type: string
          created_at?: string
          created_by: string
          id?: string
          lead_id: string
          metadata?: Json | null
          note?: string | null
        }
        Update: {
          activity_type?: string
          created_at?: string
          created_by?: string
          id?: string
          lead_id?: string
          metadata?: Json | null
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchant_lead_activity_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "merchant_lead"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_onboarding_task: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          is_completed: boolean
          label: string
          lead_id: string
          note: string | null
          task_key: string
        }
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          label: string
          lead_id: string
          note?: string | null
          task_key: string
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          is_completed?: boolean
          label?: string
          lead_id?: string
          note?: string | null
          task_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_onboarding_task_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "merchant_lead"
            referencedColumns: ["id"]
          },
        ]
      }
      merchant_post: {
        Row: {
          business_id: string
          caption: string | null
          category: string | null
          city: string
          created_at: string
          deal_id: string | null
          id: string
          media_type: string
          media_url: string
          reaction_count: number
          updated_at: string
          video_duration_seconds: number | null
        }
        Insert: {
          business_id: string
          caption?: string | null
          category?: string | null
          city: string
          created_at?: string
          deal_id?: string | null
          id?: string
          media_type?: string
          media_url: string
          reaction_count?: number
          updated_at?: string
          video_duration_seconds?: number | null
        }
        Update: {
          business_id?: string
          caption?: string | null
          category?: string | null
          city?: string
          created_at?: string
          deal_id?: string | null
          id?: string
          media_type?: string
          media_url?: string
          reaction_count?: number
          updated_at?: string
          video_duration_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "merchant_post_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_post_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deal"
            referencedColumns: ["id"]
          },
        ]
      }
      notification: {
        Row: {
          body: string | null
          business_id: string | null
          created_at: string
          deal_id: string | null
          id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          body?: string | null
          business_id?: string | null
          created_at?: string
          deal_id?: string | null
          id?: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          business_id?: string | null
          created_at?: string
          deal_id?: string | null
          id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deal"
            referencedColumns: ["id"]
          },
        ]
      }
      order_item: {
        Row: {
          id: string
          line_total: number
          menu_item_id: string
          name: string
          order_id: string
          quantity: number
          unit_price: number
        }
        Insert: {
          id?: string
          line_total?: number
          menu_item_id: string
          name: string
          order_id: string
          quantity?: number
          unit_price: number
        }
        Update: {
          id?: string
          line_total?: number
          menu_item_id?: string
          name?: string
          order_id?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_item_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_item"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_item_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "food_order"
            referencedColumns: ["id"]
          },
        ]
      }
      post_reaction: {
        Row: {
          created_at: string
          emoji: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_reaction_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "merchant_post"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active_moment: string | null
          active_moment_updated_at: string | null
          approximate_lat: number | null
          approximate_lng: number | null
          avatar_url: string | null
          created_at: string
          email: string
          friend_code: string | null
          id: string
          is_suspended: boolean
          last_active_at: string | null
          phone_number: string | null
          share_location_with_friends: boolean | null
          show_on_map: boolean | null
          suspended_at: string | null
          suspended_reason: string | null
          university: string | null
          updated_at: string
          user_id: string
          username: string | null
        }
        Insert: {
          active_moment?: string | null
          active_moment_updated_at?: string | null
          approximate_lat?: number | null
          approximate_lng?: number | null
          avatar_url?: string | null
          created_at?: string
          email: string
          friend_code?: string | null
          id?: string
          is_suspended?: boolean
          last_active_at?: string | null
          phone_number?: string | null
          share_location_with_friends?: boolean | null
          show_on_map?: boolean | null
          suspended_at?: string | null
          suspended_reason?: string | null
          university?: string | null
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          active_moment?: string | null
          active_moment_updated_at?: string | null
          approximate_lat?: number | null
          approximate_lng?: number | null
          avatar_url?: string | null
          created_at?: string
          email?: string
          friend_code?: string | null
          id?: string
          is_suspended?: boolean
          last_active_at?: string | null
          phone_number?: string | null
          share_location_with_friends?: boolean | null
          show_on_map?: boolean | null
          suspended_at?: string | null
          suspended_reason?: string | null
          university?: string | null
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      promo_code: {
        Row: {
          business_id: string
          code: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
        }
        Insert: {
          business_id: string
          code: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
        }
        Update: {
          business_id?: string
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "promo_code_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
        ]
      }
      redemption: {
        Row: {
          bill_amount: number | null
          business_id: string
          channel: string | null
          created_at: string
          deal_id: string
          discount_amount: number | null
          id: string
          last_action_at: string | null
          merchant_bill_amount: number | null
          merchant_discount_amount: number | null
          redeemed_at: string
          student_bill_amount: number | null
          student_discount_amount: number | null
          student_user_id: string
        }
        Insert: {
          bill_amount?: number | null
          business_id: string
          channel?: string | null
          created_at?: string
          deal_id: string
          discount_amount?: number | null
          id?: string
          last_action_at?: string | null
          merchant_bill_amount?: number | null
          merchant_discount_amount?: number | null
          redeemed_at?: string
          student_bill_amount?: number | null
          student_discount_amount?: number | null
          student_user_id: string
        }
        Update: {
          bill_amount?: number | null
          business_id?: string
          channel?: string | null
          created_at?: string
          deal_id?: string
          discount_amount?: number | null
          id?: string
          last_action_at?: string | null
          merchant_bill_amount?: number | null
          merchant_discount_amount?: number | null
          redeemed_at?: string
          student_bill_amount?: number | null
          student_discount_amount?: number | null
          student_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "redemption_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "redemption_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deal"
            referencedColumns: ["id"]
          },
        ]
      }
      spatial_ref_sys: {
        Row: {
          auth_name: string | null
          auth_srid: number | null
          proj4text: string | null
          srid: number
          srtext: string | null
        }
        Insert: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid: number
          srtext?: string | null
        }
        Update: {
          auth_name?: string | null
          auth_srid?: number | null
          proj4text?: string | null
          srid?: number
          srtext?: string | null
        }
        Relationships: []
      }
      stamp_wallet: {
        Row: {
          business_id: string
          created_at: string
          id: string
          last_redeemed_at: string | null
          rewards_claimed: number
          stamps_earned: number
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          last_redeemed_at?: string | null
          rewards_claimed?: number
          stamps_earned?: number
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          last_redeemed_at?: string | null
          rewards_claimed?: number
          stamps_earned?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stamp_wallet_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
            referencedColumns: ["id"]
          },
        ]
      }
      student_preferences: {
        Row: {
          created_at: string | null
          default_distance_km: number | null
          id: string
          notify_favourite_deals: boolean | null
          notify_new_deals: boolean | null
          notify_updates: boolean | null
          updated_at: string | null
          use_location: boolean | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          default_distance_km?: number | null
          id?: string
          notify_favourite_deals?: boolean | null
          notify_new_deals?: boolean | null
          notify_updates?: boolean | null
          updated_at?: string | null
          use_location?: boolean | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          default_distance_km?: number | null
          id?: string
          notify_favourite_deals?: boolean | null
          notify_new_deals?: boolean | null
          notify_updates?: boolean | null
          updated_at?: string | null
          use_location?: boolean | null
          user_id?: string
        }
        Relationships: []
      }
      support_request: {
        Row: {
          admin_response: string | null
          business_id: string | null
          created_at: string
          id: string
          message: string
          resolved_at: string | null
          role: string | null
          status: string
          student_user_id: string | null
          subject: string
          updated_at: string
        }
        Insert: {
          admin_response?: string | null
          business_id?: string | null
          created_at?: string
          id?: string
          message: string
          resolved_at?: string | null
          role?: string | null
          status?: string
          student_user_id?: string | null
          subject: string
          updated_at?: string
        }
        Update: {
          admin_response?: string | null
          business_id?: string | null
          created_at?: string
          id?: string
          message?: string
          resolved_at?: string | null
          role?: string | null
          status?: string
          student_user_id?: string | null
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_request_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "business"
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
    }
    Views: {
      geography_columns: {
        Row: {
          coord_dimension: number | null
          f_geography_column: unknown
          f_table_catalog: unknown
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        Relationships: []
      }
      geometry_columns: {
        Row: {
          coord_dimension: number | null
          f_geometry_column: unknown
          f_table_catalog: string | null
          f_table_name: unknown
          f_table_schema: unknown
          srid: number | null
          type: string | null
        }
        Insert: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Update: {
          coord_dimension?: number | null
          f_geometry_column?: unknown
          f_table_catalog?: string | null
          f_table_name?: unknown
          f_table_schema?: unknown
          srid?: number | null
          type?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      _postgis_deprecate: {
        Args: { newname: string; oldname: string; version: string }
        Returns: undefined
      }
      _postgis_index_extent: {
        Args: { col: string; tbl: unknown }
        Returns: unknown
      }
      _postgis_pgsql_version: { Args: never; Returns: string }
      _postgis_scripts_pgsql_version: { Args: never; Returns: string }
      _postgis_selectivity: {
        Args: { att_name: string; geom: unknown; mode?: string; tbl: unknown }
        Returns: number
      }
      _postgis_stats: {
        Args: { ""?: string; att_name: string; tbl: unknown }
        Returns: string
      }
      _st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_crosses: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      _st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      _st_intersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      _st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      _st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      _st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_sortablehash: { Args: { geom: unknown }; Returns: number }
      _st_touches: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      _st_voronoi: {
        Args: {
          clip?: unknown
          g1: unknown
          return_polygons?: boolean
          tolerance?: number
        }
        Returns: unknown
      }
      _st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      accept_friend_request: { Args: { request_id: string }; Returns: boolean }
      addauth: { Args: { "": string }; Returns: boolean }
      addgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              new_dim: number
              new_srid_in: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              schema_name: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              new_dim: number
              new_srid: number
              new_type: string
              table_name: string
              use_typmod?: boolean
            }
            Returns: string
          }
      disablelongtransactions: { Args: never; Returns: string }
      dropgeometrycolumn:
        | {
            Args: {
              catalog_name: string
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | {
            Args: {
              column_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { column_name: string; table_name: string }; Returns: string }
      dropgeometrytable:
        | {
            Args: {
              catalog_name: string
              schema_name: string
              table_name: string
            }
            Returns: string
          }
        | { Args: { schema_name: string; table_name: string }; Returns: string }
        | { Args: { table_name: string }; Returns: string }
      enablelongtransactions: { Args: never; Returns: string }
      equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      generate_friend_code: { Args: never; Returns: string }
      geometry: { Args: { "": string }; Returns: unknown }
      geometry_above: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_below: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_cmp: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_contained_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_contains_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_distance_box: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_distance_centroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      geometry_eq: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_ge: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_gt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_le: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_left: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_lt: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overabove: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overbelow: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overlaps_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overleft: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_overright: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_right: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_same_3d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geometry_within: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      geomfromewkt: { Args: { "": string }; Returns: unknown }
      get_category_config: {
        Args: { p_category: string }
        Returns: {
          created_at: string
          display_name: string
          display_order: number
          icon: string | null
          is_active: boolean
          slug: string
          supports_bookings: boolean
          supports_menu: boolean
          supports_orders: boolean
        }
        SetofOptions: {
          from: "*"
          to: "category_config"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_user_by_friend_code: {
        Args: { code: string }
        Returns: {
          avatar_url: string
          user_id: string
          username: string
        }[]
      }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_visible_friends: {
        Args: never
        Returns: {
          approximate_lat: number
          approximate_lng: number
          avatar_url: string
          last_active_at: string
          user_id: string
          username: string
        }[]
      }
      gettransactionid: { Args: never; Returns: unknown }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      longtransactionsenabled: { Args: never; Returns: boolean }
      nearby_businesses: {
        Args: {
          center_lat: number
          center_lng: number
          limit_count?: number
          radius_km?: number
        }
        Returns: {
          address: string
          avg_discount_percent: number
          avg_ticket_value: number
          banner_url: string
          boost_credits: number
          category: string
          city: string
          distance_meters: number
          id: string
          is_suspended: boolean
          is_verified: boolean
          latitude: number
          logo_url: string
          longitude: number
          loyalty_enabled: boolean
          main_image_url: string
          name: string
          opening_hours: Json
          owner_user_id: string
          phone_number: string
          postcode: string
          postcode_area: string
          postcode_prefix: string
          supports_bookings: boolean
          supports_orders: boolean
          tags: string[]
          website_url: string
        }[]
      }
      populate_geometry_columns:
        | { Args: { tbl_oid: unknown; use_typmod?: boolean }; Returns: number }
        | { Args: { use_typmod?: boolean }; Returns: string }
      postgis_constraint_dims: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_srid: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: number
      }
      postgis_constraint_type: {
        Args: { geomcolumn: string; geomschema: string; geomtable: string }
        Returns: string
      }
      postgis_extensions_upgrade: { Args: never; Returns: string }
      postgis_full_version: { Args: never; Returns: string }
      postgis_geos_version: { Args: never; Returns: string }
      postgis_lib_build_date: { Args: never; Returns: string }
      postgis_lib_revision: { Args: never; Returns: string }
      postgis_lib_version: { Args: never; Returns: string }
      postgis_libjson_version: { Args: never; Returns: string }
      postgis_liblwgeom_version: { Args: never; Returns: string }
      postgis_libprotobuf_version: { Args: never; Returns: string }
      postgis_libxml_version: { Args: never; Returns: string }
      postgis_proj_version: { Args: never; Returns: string }
      postgis_scripts_build_date: { Args: never; Returns: string }
      postgis_scripts_installed: { Args: never; Returns: string }
      postgis_scripts_released: { Args: never; Returns: string }
      postgis_svn_version: { Args: never; Returns: string }
      postgis_type_name: {
        Args: {
          coord_dimension: number
          geomname: string
          use_new_name?: boolean
        }
        Returns: string
      }
      postgis_version: { Args: never; Returns: string }
      postgis_wagyu_version: { Args: never; Returns: string }
      redeem_loyalty_reward: {
        Args: { p_business_id: string }
        Returns: {
          business_id: string
          created_at: string
          id: string
          last_reward_redeemed_at: string | null
          last_stamp_at: string | null
          rewards_redeemed: number
          stamps_count: number
          student_user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "loyalty_progress"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      search_users_by_username: {
        Args: { search_term: string }
        Returns: {
          avatar_url: string
          user_id: string
          username: string
        }[]
      }
      st_3dclosestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3ddistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dintersects: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_3dlongestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmakebox: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_3dmaxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_3dshortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_addpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_angle:
        | { Args: { line1: unknown; line2: unknown }; Returns: number }
        | {
            Args: { pt1: unknown; pt2: unknown; pt3: unknown; pt4?: unknown }
            Returns: number
          }
      st_area:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_asencodedpolyline: {
        Args: { geom: unknown; nprecision?: number }
        Returns: string
      }
      st_asewkt: { Args: { "": string }; Returns: string }
      st_asgeojson:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | {
            Args: {
              geom_column?: string
              maxdecimaldigits?: number
              pretty_bool?: boolean
              r: Record<string, unknown>
            }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_asgml:
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
            }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
        | {
            Args: {
              geog: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown
              id?: string
              maxdecimaldigits?: number
              nprefix?: string
              options?: number
              version: number
            }
            Returns: string
          }
      st_askml:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; nprefix?: string }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_aslatlontext: {
        Args: { geom: unknown; tmpl?: string }
        Returns: string
      }
      st_asmarc21: { Args: { format?: string; geom: unknown }; Returns: string }
      st_asmvtgeom: {
        Args: {
          bounds: unknown
          buffer?: number
          clip_geom?: boolean
          extent?: number
          geom: unknown
        }
        Returns: unknown
      }
      st_assvg:
        | {
            Args: { geog: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | {
            Args: { geom: unknown; maxdecimaldigits?: number; rel?: number }
            Returns: string
          }
        | { Args: { "": string }; Returns: string }
      st_astext: { Args: { "": string }; Returns: string }
      st_astwkb:
        | {
            Args: {
              geom: unknown
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
        | {
            Args: {
              geom: unknown[]
              ids: number[]
              prec?: number
              prec_m?: number
              prec_z?: number
              with_boxes?: boolean
              with_sizes?: boolean
            }
            Returns: string
          }
      st_asx3d: {
        Args: { geom: unknown; maxdecimaldigits?: number; options?: number }
        Returns: string
      }
      st_azimuth:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: number }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_boundingdiagonal: {
        Args: { fits?: boolean; geom: unknown }
        Returns: unknown
      }
      st_buffer:
        | {
            Args: { geom: unknown; options?: string; radius: number }
            Returns: unknown
          }
        | {
            Args: { geom: unknown; quadsegs: number; radius: number }
            Returns: unknown
          }
      st_centroid: { Args: { "": string }; Returns: unknown }
      st_clipbybox2d: {
        Args: { box: unknown; geom: unknown }
        Returns: unknown
      }
      st_closestpoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_collect: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_concavehull: {
        Args: {
          param_allow_holes?: boolean
          param_geom: unknown
          param_pctconvex: number
        }
        Returns: unknown
      }
      st_contains: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_containsproperly: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_coorddim: { Args: { geometry: unknown }; Returns: number }
      st_coveredby:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_covers:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_crosses: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_curvetoline: {
        Args: { flags?: number; geom: unknown; tol?: number; toltype?: number }
        Returns: unknown
      }
      st_delaunaytriangles: {
        Args: { flags?: number; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_difference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_disjoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_distance:
        | {
            Args: { geog1: unknown; geog2: unknown; use_spheroid?: boolean }
            Returns: number
          }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
      st_distancesphere:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: number }
        | {
            Args: { geom1: unknown; geom2: unknown; radius: number }
            Returns: number
          }
      st_distancespheroid: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_dwithin: {
        Args: {
          geog1: unknown
          geog2: unknown
          tolerance: number
          use_spheroid?: boolean
        }
        Returns: boolean
      }
      st_equals: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_expand:
        | { Args: { box: unknown; dx: number; dy: number }; Returns: unknown }
        | {
            Args: { box: unknown; dx: number; dy: number; dz?: number }
            Returns: unknown
          }
        | {
            Args: {
              dm?: number
              dx: number
              dy: number
              dz?: number
              geom: unknown
            }
            Returns: unknown
          }
      st_force3d: { Args: { geom: unknown; zvalue?: number }; Returns: unknown }
      st_force3dm: {
        Args: { geom: unknown; mvalue?: number }
        Returns: unknown
      }
      st_force3dz: {
        Args: { geom: unknown; zvalue?: number }
        Returns: unknown
      }
      st_force4d: {
        Args: { geom: unknown; mvalue?: number; zvalue?: number }
        Returns: unknown
      }
      st_generatepoints:
        | { Args: { area: unknown; npoints: number }; Returns: unknown }
        | {
            Args: { area: unknown; npoints: number; seed: number }
            Returns: unknown
          }
      st_geogfromtext: { Args: { "": string }; Returns: unknown }
      st_geographyfromtext: { Args: { "": string }; Returns: unknown }
      st_geohash:
        | { Args: { geog: unknown; maxchars?: number }; Returns: string }
        | { Args: { geom: unknown; maxchars?: number }; Returns: string }
      st_geomcollfromtext: { Args: { "": string }; Returns: unknown }
      st_geometricmedian: {
        Args: {
          fail_if_not_converged?: boolean
          g: unknown
          max_iter?: number
          tolerance?: number
        }
        Returns: unknown
      }
      st_geometryfromtext: { Args: { "": string }; Returns: unknown }
      st_geomfromewkt: { Args: { "": string }; Returns: unknown }
      st_geomfromgeojson:
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": Json }; Returns: unknown }
        | { Args: { "": string }; Returns: unknown }
      st_geomfromgml: { Args: { "": string }; Returns: unknown }
      st_geomfromkml: { Args: { "": string }; Returns: unknown }
      st_geomfrommarc21: { Args: { marc21xml: string }; Returns: unknown }
      st_geomfromtext: { Args: { "": string }; Returns: unknown }
      st_gmltosql: { Args: { "": string }; Returns: unknown }
      st_hasarc: { Args: { geometry: unknown }; Returns: boolean }
      st_hausdorffdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_hexagon: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_hexagongrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_interpolatepoint: {
        Args: { line: unknown; point: unknown }
        Returns: number
      }
      st_intersection: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_intersects:
        | { Args: { geog1: unknown; geog2: unknown }; Returns: boolean }
        | { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_isvaliddetail: {
        Args: { flags?: number; geom: unknown }
        Returns: Database["public"]["CompositeTypes"]["valid_detail"]
        SetofOptions: {
          from: "*"
          to: "valid_detail"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      st_length:
        | { Args: { geog: unknown; use_spheroid?: boolean }; Returns: number }
        | { Args: { "": string }; Returns: number }
      st_letters: { Args: { font?: Json; letters: string }; Returns: unknown }
      st_linecrossingdirection: {
        Args: { line1: unknown; line2: unknown }
        Returns: number
      }
      st_linefromencodedpolyline: {
        Args: { nprecision?: number; txtin: string }
        Returns: unknown
      }
      st_linefromtext: { Args: { "": string }; Returns: unknown }
      st_linelocatepoint: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_linetocurve: { Args: { geometry: unknown }; Returns: unknown }
      st_locatealong: {
        Args: { geometry: unknown; leftrightoffset?: number; measure: number }
        Returns: unknown
      }
      st_locatebetween: {
        Args: {
          frommeasure: number
          geometry: unknown
          leftrightoffset?: number
          tomeasure: number
        }
        Returns: unknown
      }
      st_locatebetweenelevations: {
        Args: { fromelevation: number; geometry: unknown; toelevation: number }
        Returns: unknown
      }
      st_longestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makebox2d: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makeline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_makevalid: {
        Args: { geom: unknown; params: string }
        Returns: unknown
      }
      st_maxdistance: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: number
      }
      st_minimumboundingcircle: {
        Args: { inputgeom: unknown; segs_per_quarter?: number }
        Returns: unknown
      }
      st_mlinefromtext: { Args: { "": string }; Returns: unknown }
      st_mpointfromtext: { Args: { "": string }; Returns: unknown }
      st_mpolyfromtext: { Args: { "": string }; Returns: unknown }
      st_multilinestringfromtext: { Args: { "": string }; Returns: unknown }
      st_multipointfromtext: { Args: { "": string }; Returns: unknown }
      st_multipolygonfromtext: { Args: { "": string }; Returns: unknown }
      st_node: { Args: { g: unknown }; Returns: unknown }
      st_normalize: { Args: { geom: unknown }; Returns: unknown }
      st_offsetcurve: {
        Args: { distance: number; line: unknown; params?: string }
        Returns: unknown
      }
      st_orderingequals: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_overlaps: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: boolean
      }
      st_perimeter: {
        Args: { geog: unknown; use_spheroid?: boolean }
        Returns: number
      }
      st_pointfromtext: { Args: { "": string }; Returns: unknown }
      st_pointm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
        }
        Returns: unknown
      }
      st_pointz: {
        Args: {
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_pointzm: {
        Args: {
          mcoordinate: number
          srid?: number
          xcoordinate: number
          ycoordinate: number
          zcoordinate: number
        }
        Returns: unknown
      }
      st_polyfromtext: { Args: { "": string }; Returns: unknown }
      st_polygonfromtext: { Args: { "": string }; Returns: unknown }
      st_project: {
        Args: { azimuth: number; distance: number; geog: unknown }
        Returns: unknown
      }
      st_quantizecoordinates: {
        Args: {
          g: unknown
          prec_m?: number
          prec_x: number
          prec_y?: number
          prec_z?: number
        }
        Returns: unknown
      }
      st_reduceprecision: {
        Args: { geom: unknown; gridsize: number }
        Returns: unknown
      }
      st_relate: { Args: { geom1: unknown; geom2: unknown }; Returns: string }
      st_removerepeatedpoints: {
        Args: { geom: unknown; tolerance?: number }
        Returns: unknown
      }
      st_segmentize: {
        Args: { geog: unknown; max_segment_length: number }
        Returns: unknown
      }
      st_setsrid:
        | { Args: { geog: unknown; srid: number }; Returns: unknown }
        | { Args: { geom: unknown; srid: number }; Returns: unknown }
      st_sharedpaths: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_shortestline: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_simplifypolygonhull: {
        Args: { geom: unknown; is_outer?: boolean; vertex_fraction: number }
        Returns: unknown
      }
      st_split: { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
      st_square: {
        Args: { cell_i: number; cell_j: number; origin?: unknown; size: number }
        Returns: unknown
      }
      st_squaregrid: {
        Args: { bounds: unknown; size: number }
        Returns: Record<string, unknown>[]
      }
      st_srid:
        | { Args: { geog: unknown }; Returns: number }
        | { Args: { geom: unknown }; Returns: number }
      st_subdivide: {
        Args: { geom: unknown; gridsize?: number; maxvertices?: number }
        Returns: unknown[]
      }
      st_swapordinates: {
        Args: { geom: unknown; ords: unknown }
        Returns: unknown
      }
      st_symdifference: {
        Args: { geom1: unknown; geom2: unknown; gridsize?: number }
        Returns: unknown
      }
      st_symmetricdifference: {
        Args: { geom1: unknown; geom2: unknown }
        Returns: unknown
      }
      st_tileenvelope: {
        Args: {
          bounds?: unknown
          margin?: number
          x: number
          y: number
          zoom: number
        }
        Returns: unknown
      }
      st_touches: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_transform:
        | {
            Args: { from_proj: string; geom: unknown; to_proj: string }
            Returns: unknown
          }
        | {
            Args: { from_proj: string; geom: unknown; to_srid: number }
            Returns: unknown
          }
        | { Args: { geom: unknown; to_proj: string }; Returns: unknown }
      st_triangulatepolygon: { Args: { g1: unknown }; Returns: unknown }
      st_union:
        | { Args: { geom1: unknown; geom2: unknown }; Returns: unknown }
        | {
            Args: { geom1: unknown; geom2: unknown; gridsize: number }
            Returns: unknown
          }
      st_voronoilines: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_voronoipolygons: {
        Args: { extend_to?: unknown; g1: unknown; tolerance?: number }
        Returns: unknown
      }
      st_within: { Args: { geom1: unknown; geom2: unknown }; Returns: boolean }
      st_wkbtosql: { Args: { wkb: string }; Returns: unknown }
      st_wkttosql: { Args: { "": string }; Returns: unknown }
      st_wrapx: {
        Args: { geom: unknown; move: number; wrap: number }
        Returns: unknown
      }
      unlockrows: { Args: { "": string }; Returns: number }
      updategeometrysrid: {
        Args: {
          catalogn_name: string
          column_name: string
          new_srid_in: number
          schema_name: string
          table_name: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "student" | "business" | "admin" | "customer"
      deal_state: "draft" | "scheduled" | "active" | "paused" | "expired"
      friend_request_status: "pending" | "accepted" | "declined" | "cancelled"
    }
    CompositeTypes: {
      geometry_dump: {
        path: number[] | null
        geom: unknown
      }
      valid_detail: {
        valid: boolean | null
        reason: string | null
        location: unknown
      }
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
      app_role: ["student", "business", "admin", "customer"],
      deal_state: ["draft", "scheduled", "active", "paused", "expired"],
      friend_request_status: ["pending", "accepted", "declined", "cancelled"],
    },
  },
} as const
