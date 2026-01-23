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
      [_ in never]: never
    }
    Functions: {
      accept_friend_request: { Args: { request_id: string }; Returns: boolean }
      generate_friend_code: { Args: never; Returns: string }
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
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
    }
    Enums: {
      app_role: "student" | "business" | "admin" | "customer"
      deal_state: "draft" | "scheduled" | "active" | "paused" | "expired"
      friend_request_status: "pending" | "accepted" | "declined" | "cancelled"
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
      app_role: ["student", "business", "admin", "customer"],
      deal_state: ["draft", "scheduled", "active", "paused", "expired"],
      friend_request_status: ["pending", "accepted", "declined", "cancelled"],
    },
  },
} as const
