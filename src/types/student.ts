/**
 * Canonical TypeScript types for the Student App
 * Mapped directly to Supabase table schemas
 */

// =============================================================================
// PROFILE
// =============================================================================

export interface Profile {
  id: string;
  user_id: string;
  email: string;
  phone_number: string | null;
  university: string | null;
  username: string | null;
  friend_code: string | null;
  avatar_url: string | null;
  show_on_map: boolean | null;
  share_location_with_friends: boolean | null;
  approximate_lat: number | null;
  approximate_lng: number | null;
  last_active_at: string | null;
  is_suspended: boolean;
  suspended_at: string | null;
  suspended_reason: string | null;
  created_at: string;
  updated_at: string;
}

// =============================================================================
// STUDENT PREFERENCES
// =============================================================================

export interface StudentPreferences {
  id: string;
  user_id: string;
  notify_new_deals: boolean | null;
  notify_favourite_deals: boolean | null;
  notify_updates: boolean | null;
  use_location: boolean | null;
  default_distance_km: number | null;
  created_at: string | null;
  updated_at: string | null;
}

// =============================================================================
// BUSINESS (for joins)
// =============================================================================

export interface Business {
  id: string;
  name: string;
  owner_user_id: string;
  category: string;
  address: string | null;
  city: string | null;
  postcode: string | null;
  postcode_prefix: string | null;
  postcode_area: string | null;
  latitude: number | null;
  longitude: number | null;
  phone_number: string | null;
  website_url: string | null;
  logo_url: string | null;
  banner_url: string | null;
  main_image_url: string | null;
  gallery_image_urls: string[] | null;
  tags: string[] | null;
  opening_hours: Record<string, unknown> | null;
  boost_credits: number;
  avg_ticket_value: number | null;
  avg_discount_percent: number | null;
  supports_orders: boolean;
  supports_bookings: boolean;
  is_verified: boolean | null;
  is_suspended: boolean;
  suspended_at: string | null;
  suspended_reason: string | null;
  loyalty_enabled: boolean;
  loyalty_stamps_required: number;
  loyalty_stamps_per_visit: number;
  loyalty_max_stamps_per_day: number | null;
  loyalty_reward_description: string | null;
  created_at: string;
  updated_at: string;
}

// =============================================================================
// DEAL
// =============================================================================

export interface Deal {
  id: string;
  business_id: string;
  title: string;
  description: string | null;
  category: string;
  image_url: string | null;
  image_alt: string | null;
  deal_image_url: string | null;
  image_urls: string[] | null;
  discount_type: string | null;
  discount_percent: number | null;
  discount_amount: number | null;
  original_price: number | null;
  discount_price: number | null;
  exclusions_text: string | null;
  tags: string[] | null;
  start_date: string | null;
  end_date: string | null;
  days_of_week: string[] | null;
  start_time: string | null;
  end_time: string | null;
  max_redemptions_per_student: number | null;
  max_total_redemptions: number | null;
  cooldown_days: number | null;
  average_order_value: number | null;
  fulfilment_type: string | null;
  delivery_url: string | null;
  is_boosted: boolean;
  is_featured: boolean;
  boost_expires_at: string | null;
  view_count: number;
  redemption_count: number;
  status: string;
  state: 'active' | 'paused' | 'expired' | null;
  created_at: string;
  updated_at: string;
}

/** Deal with joined Business data (common query response) */
export interface DealWithBusiness extends Deal {
  business: Business;
  /** Client-side computed distance in meters (not stored in DB) */
  distance_meters?: number | null;
}

// =============================================================================
// FAVOURITE
// =============================================================================

export interface Favourite {
  id: string;
  user_id: string;
  deal_id: string | null;
  business_id: string | null;
  created_at: string;
}

/** Favourite with joined Deal and Business data */
export interface FavouriteWithDeal extends Favourite {
  deal: DealWithBusiness | null;
}

// =============================================================================
// REDEMPTION
// =============================================================================

export interface Redemption {
  id: string;
  deal_id: string;
  student_user_id: string;
  business_id: string;
  redeemed_at: string;
  bill_amount: number | null;
  discount_amount: number | null;
  student_bill_amount: number | null;
  student_discount_amount: number | null;
  merchant_bill_amount: number | null;
  merchant_discount_amount: number | null;
  channel: string | null;
  last_action_at: string | null;
  created_at: string;
}

/** Redemption with joined Deal and Business data */
export interface RedemptionWithDeal extends Redemption {
  deal: Deal;
  business: Business;
}

// =============================================================================
// MERCHANT POST
// =============================================================================

export interface MerchantPost {
  id: string;
  business_id: string;
  caption: string | null;
  media_url: string;
  media_type: 'image' | 'video';
  video_duration_seconds: number | null;
  deal_id: string | null;
  category: string | null;
  city: string;
  reaction_count: number;
  created_at: string;
  updated_at: string;
}

/** Post with joined Business and optional Deal data */
export interface MerchantPostWithBusiness extends MerchantPost {
  business: Business;
  deal: Deal | null;
}

// =============================================================================
// POST REACTION (Saved Posts)
// =============================================================================

export interface PostReaction {
  id: string;
  post_id: string;
  user_id: string;
  emoji: string;
  created_at: string;
}

/** Reaction with joined Post data (for "Saved" section) */
export interface PostReactionWithPost extends PostReaction {
  merchant_post: MerchantPostWithBusiness;
}

// =============================================================================
// SUPPORT REQUEST
// =============================================================================

export interface SupportRequest {
  id: string;
  student_user_id: string | null;
  business_id: string | null;
  subject: string;
  message: string;
  role: string | null;
  status: 'open' | 'resolved';
  admin_response: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

// =============================================================================
// DELETION REQUEST
// =============================================================================

export interface DeletionRequest {
  id: string;
  user_id: string;
  role: string;
  reason: string | null;
  status: 'pending' | 'approved' | 'rejected';
  processed_at: string | null;
  processed_by: string | null;
  created_at: string;
}

// =============================================================================
// LOYALTY PROGRESS
// =============================================================================

export interface LoyaltyProgress {
  id: string;
  business_id: string;
  student_user_id: string;
  stamps_count: number;
  rewards_redeemed: number;
  last_stamp_at: string | null;
  last_reward_redeemed_at: string | null;
  created_at: string;
}

/** Loyalty progress with joined Business data */
export interface LoyaltyProgressWithBusiness extends LoyaltyProgress {
  business: Business;
}

// =============================================================================
// STAMP WALLET (alternative loyalty system)
// =============================================================================

export interface StampWallet {
  id: string;
  business_id: string;
  user_id: string;
  stamps_earned: number;
  rewards_claimed: number;
  last_redeemed_at: string | null;
  created_at: string;
}

// =============================================================================
// FRIENDSHIP
// =============================================================================

export interface Friendship {
  id: string;
  user_id_a: string;
  user_id_b: string;
  created_at: string;
}

export interface FriendRequest {
  id: string;
  sender_user_id: string;
  receiver_user_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  updated_at: string;
}

/** Friend request with sender profile */
export interface FriendRequestWithProfile extends FriendRequest {
  sender: Profile;
}

// =============================================================================
// AREAS
// =============================================================================

export interface Area {
  id: string;
  postcode_area: string;
  friendly_name: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// =============================================================================
// CATEGORIES
// =============================================================================

export interface Category {
  id: string;
  name: string;
  display_name: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategoryConfig {
  slug: string;
  display_name: string;
  icon: string | null;
  supports_menu: boolean;
  supports_orders: boolean;
  supports_bookings: boolean;
  display_order: number;
  is_active: boolean;
  created_at: string;
}
