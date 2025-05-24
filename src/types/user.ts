// New interface for referrals made
export interface ReferralMade {
    referral_id: string; // The unique ID of the referral record itself
    referred_user_id: string; // The ID of the user who was referred
    date_joined: string; // Date when the referred user joined (ISO 8601 string)
    referred_username: string;
}

// Updated UserResponse interface
export interface UserResponse {
    user_id: string;
    referral_link: string;
    referred_by_id: string | null; // ID of the user who referred this user, or null
    referrals_made: ReferralMade[]; // Array of referrals made by this user
    created_at: string; // ISO 8601 string
    updated_at: string | null; // ISO 8601 string or null
    // Removed net_worth and social_score as they are not in the new API response
    // Removed old 'referrals' field
}
  