export type UserRole = 'student' | 'admin';

export type StudyYear =
  | '1st Year'
  | '2nd Year'
  | '3rd Year'
  | '4th Year'
  | 'Postgraduate'
  | 'Faculty';

export type ListingCategory =
  | 'Textbooks & Notes'
  | 'Calculators & Electronics'
  | 'Lab & Drawing Kits'
  | 'Bicycles & Mobility'
  | 'Hostel & Study Gear'
  | 'Sports & Instruments';

export type ListingCondition = 'New' | 'Like New' | 'Good' | 'Fair';

export type ListingType = 'Sell' | 'Exchange' | 'Rent' | 'Donate';

export type ListingStatus = 'active' | 'sold' | 'exchanged' | 'rented' | 'removed';

export type RequestType = 'purchase' | 'exchange' | 'rental';

export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'completed';

export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  college_name: string;
  department: string;
  study_year: StudyYear;
  role: UserRole;
  is_suspended: boolean;
  created_at: string;
}

export interface PublicSellerInfo {
  id: string;
  full_name: string;
  college_name: string;
  department: string;
  study_year: StudyYear;
}

export interface Listing {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  category: ListingCategory;
  price: number;
  original_price: number | null;
  condition: ListingCondition;
  listing_type: ListingType;
  exchange_preferences: string;
  image_urls: string[];
  status: ListingStatus;
  is_demo: boolean;
  created_at: string;
  seller?: PublicSellerInfo;
  is_favourited?: boolean;
}

export interface ChatMessage {
  id: string;
  request_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  created_at: string;
}

export interface ListingRequest {
  id: string;
  listing_id: string;
  sender_id: string;
  receiver_id: string;
  request_type: RequestType;
  offered_listing_id: string | null;
  message: string;
  status: RequestStatus;
  created_at: string;
  listing_title?: string;
  listing_price?: number;
  listing_image?: string;
  listing_type?: ListingType;
  offered_listing_title?: string | null;
  offered_listing_image?: string | null;
  sender_name?: string;
  sender_department?: string;
  sender_study_year?: string;
  receiver_name?: string;
  receiver_department?: string;
  message_count?: number;
  last_message?: string | null;
  last_message_at?: string | null;
}

export interface ListingReport {
  id: string;
  reporter_id: string;
  listing_id: string;
  reason: string;
  description: string;
  status: ReportStatus;
  created_at: string;
  listing_title?: string;
  listing_status?: ListingStatus;
  reporter_name?: string;
  seller_name?: string;
}

export interface AdminStats {
  totalUsers: number;
  suspendedUsers: number;
  totalListings: number;
  activeListings: number;
  completedTransactions: number;
  openReports: number;
  totalRequests: number;
  categoryBreakdown: Array<{ category: string; count: number }>;
}

export interface FairPriceEstimate {
  minPrice: number;
  recommendedPrice: number;
  maxPrice: number;
  savingsPercent: number;
  rationale: string;
}

export interface BarterMatchResult {
  listing: Listing;
  matchScore: number;
  matchReason: string;
}
