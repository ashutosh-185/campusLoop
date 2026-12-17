import type {
  BarterMatchResult,
  ChatMessage,
  FairPriceEstimate,
  Listing,
  ListingCategory,
  ListingCondition,
  ListingType,
  RequestStatus,
} from '../types/index';

export const LISTING_CATEGORIES: ListingCategory[] = [
  'Textbooks & Notes',
  'Calculators & Electronics',
  'Lab & Drawing Kits',
  'Bicycles & Mobility',
  'Hostel & Study Gear',
  'Sports & Instruments',
];

export const LISTING_CONDITIONS: ListingCondition[] = ['New', 'Like New', 'Good', 'Fair'];

export const LISTING_TYPES: ListingType[] = ['Sell', 'Exchange', 'Rent', 'Donate'];

export const STUDY_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate',
  'Faculty',
] as const;

export const DEFAULT_ALLOWED_DOMAINS: string[] = [];

/**
 * Validates that an email address is syntactically well-formed
 * (supports any personal or college email such as Gmail, Outlook, Yahoo, or .edu).
 */
export function isValidEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === normalized.length - 1) {
    return false;
  }

  const localPart = normalized.slice(0, atIndex);
  const domain = normalized.slice(atIndex + 1);
  if (!localPart || /\s/.test(localPart) || /\s/.test(domain)) {
    return false;
  }
  if (!domain.includes('.') || domain.startsWith('.') || domain.endsWith('.') || domain.includes('..')) {
    return false;
  }
  return true;
}

/**
 * Checks whether an email is valid and, when allowedDomains is non-empty (and does not contain '*'),
 * belongs to an approved college domain.
 */
export function isApprovedCollegeEmail(
  email: string,
  allowedDomains: string[] = DEFAULT_ALLOWED_DOMAINS,
): boolean {
  if (!isValidEmail(email)) {
    return false;
  }

  if (allowedDomains.length === 0 || allowedDomains.includes('*')) {
    return true;
  }

  const normalized = email.trim().toLowerCase();
  const domain = normalized.slice(normalized.lastIndexOf('@') + 1);

  return allowedDomains.some((rawAllowed) => {
    const allowed = rawAllowed.trim().toLowerCase().replace(/^\./, '');
    if (!allowed) return false;
    return domain === allowed || domain.endsWith(`.${allowed}`);
  });
}

/**
 * Validates password strength for student accounts.
 * Requires at least 8 chars, 1 uppercase, 1 lowercase, and 1 digit.
 */
export function validatePasswordStrength(password: string): {
  valid: boolean;
  message: string;
} {
  if (!password || password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must include at least one uppercase letter.' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must include at least one lowercase letter.' };
  }
  if (!/\d/.test(password)) {
    return { valid: false, message: 'Password must include at least one number.' };
  }
  return { valid: true, message: 'Strong password' };
}

const CATEGORY_RETENTION: Record<ListingCategory, number> = {
  'Calculators & Electronics': 0.72,
  'Bicycles & Mobility': 0.68,
  'Lab & Drawing Kits': 0.62,
  'Sports & Instruments': 0.65,
  'Hostel & Study Gear': 0.58,
  'Textbooks & Notes': 0.5,
};

const CONDITION_FACTOR: Record<ListingCondition, number> = {
  New: 0.9,
  'Like New': 0.78,
  Good: 0.62,
  Fair: 0.44,
};

/**
 * Estimates a fair student-to-student second-hand price range
 * based on category retention and item condition.
 */
export function calculateFairPriceSuggestion(params: {
  originalPrice: number;
  category: ListingCategory;
  condition: ListingCondition;
}): FairPriceEstimate {
  const { originalPrice, category, condition } = params;
  if (!Number.isFinite(originalPrice) || originalPrice <= 0) {
    return {
      minPrice: 0,
      recommendedPrice: 0,
      maxPrice: 0,
      savingsPercent: 0,
      rationale: 'Enter an original retail price above 0 to calculate a student fair price.',
    };
  }

  const baseRetention = CATEGORY_RETENTION[category] ?? 0.6;
  const conditionMult = CONDITION_FACTOR[condition] ?? 0.6;
  const blended = originalPrice * ((baseRetention + conditionMult) / 2);

  const recommendedPrice = Math.max(10, Math.round(blended / 10) * 10);
  const minPrice = Math.max(10, Math.round((recommendedPrice * 0.85) / 10) * 10);
  const maxPrice = Math.max(recommendedPrice, Math.round((recommendedPrice * 1.15) / 10) * 10);
  const savingsPercent = Math.max(
    5,
    Math.min(90, Math.round(((originalPrice - recommendedPrice) / originalPrice) * 100)),
  );

  return {
    minPrice,
    recommendedPrice,
    maxPrice,
    savingsPercent,
    rationale: `${condition} ${category.toLowerCase()} typically trade at ${100 - savingsPercent}% of retail on campus.`,
  };
}

/**
 * Validates listing fields on both client and server.
 */
export function validateListingInput(input: {
  title?: string;
  description?: string;
  category?: string;
  price?: number;
  condition?: string;
  listing_type?: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  const title = (input.title || '').trim();
  if (title.length < 3 || title.length > 120) {
    errors.title = 'Title must be between 3 and 120 characters.';
  }

  const description = (input.description || '').trim();
  if (description.length < 10 || description.length > 2000) {
    errors.description = 'Description must be at least 10 characters.';
  }

  if (!LISTING_CATEGORIES.includes(input.category as ListingCategory)) {
    errors.category = 'Select a valid campus category.';
  }

  if (!LISTING_CONDITIONS.includes(input.condition as ListingCondition)) {
    errors.condition = 'Select a valid item condition.';
  }

  if (!LISTING_TYPES.includes(input.listing_type as ListingType)) {
    errors.listing_type = 'Select a valid listing type.';
  }

  const price = Number(input.price ?? 0);
  if (Number.isNaN(price) || price < 0) {
    errors.price = 'Price cannot be negative.';
  } else if (input.listing_type !== 'Donate' && input.listing_type !== 'Exchange' && price <= 0) {
    errors.price = 'Sell and Rent listings require a price greater than 0.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Smart Barter Matching: ranks active listings that make strong barter pairs
 * with the target listing based on exchange preferences, category affinity, and price proximity.
 */
export function findSmartBarterMatches(
  target: Listing,
  candidates: Listing[],
  limit = 3,
): BarterMatchResult[] {
  const targetPrefs = (target.exchange_preferences || '').toLowerCase();
  const targetTitleWords = target.title
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3);

  const scored: BarterMatchResult[] = [];

  for (const candidate of candidates) {
    if (candidate.id === target.id || candidate.seller_id === target.seller_id) continue;
    if (candidate.status !== 'active') continue;

    let score = 20;
    const reasons: string[] = [];

    if (candidate.listing_type === 'Exchange') {
      score += 25;
      reasons.push('Open to exchange');
    }

    const candidateText = `${candidate.title} ${candidate.description} ${candidate.category}`.toLowerCase();
    const candidatePrefs = (candidate.exchange_preferences || '').toLowerCase();

    if (targetPrefs && candidateText.split(/\W+/).some((w) => w.length > 3 && targetPrefs.includes(w))) {
      score += 30;
      reasons.push('Matches exchange preferences');
    }

    if (candidatePrefs && targetTitleWords.some((w) => candidatePrefs.includes(w))) {
      score += 20;
      reasons.push('Seller seeks similar item');
    }

    if (candidate.category === target.category) {
      score += 10;
      reasons.push('Same study category');
    }

    if (target.price > 0 && candidate.price > 0) {
      const ratio = Math.min(target.price, candidate.price) / Math.max(target.price, candidate.price);
      if (ratio >= 0.7) {
        score += 15;
        reasons.push('Balanced value range');
      }
    }

    if (reasons.length > 0) {
      scored.push({
        listing: candidate,
        matchScore: Math.min(98, score),
        matchReason: reasons.slice(0, 2).join(' · '),
      });
    }
  }

  return scored
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, limit);
}

/**
 * Formats currency consistently in INR (₹) for student affordability context.
 */
export function formatCurrency(amount: number, listingType?: ListingType): string {
  if (listingType === 'Donate' || amount === 0) {
    return 'Free';
  }
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(amount);
  return listingType === 'Rent' ? `₹${formatted}/mo` : `₹${formatted}`;
}

/**
 * Determines whether buyer-seller chat history can be viewed for a request status.
 * Chat unlocks once a request is accepted and remains readable when completed.
 */
export function canAccessRequestChat(status: RequestStatus): boolean {
  return status === 'accepted' || status === 'completed';
}

/**
 * Determines whether new chat messages can be sent for a request status.
 */
export function canSendRequestChatMessage(status: RequestStatus): boolean {
  return status === 'accepted';
}

/**
 * Validates and trims a buyer-seller chat message before persistence/broadcast.
 */
export function validateChatMessage(body: string): {
  valid: boolean;
  cleaned: string;
  error?: string;
} {
  const cleaned = String(body || '').trim();
  if (!cleaned) {
    return { valid: false, cleaned: '', error: 'Please enter a message.' };
  }
  if (cleaned.length > 1000) {
    return {
      valid: false,
      cleaned,
      error: 'Message cannot exceed 1000 characters.',
    };
  }
  return { valid: true, cleaned };
}

/**
 * Merges a newly received chat message into state idempotently by message ID.
 */
export function mergeChatMessageIdempotent(
  existing: ChatMessage[],
  incoming: ChatMessage,
): ChatMessage[] {
  if (existing.some((msg) => msg.id === incoming.id)) {
    return existing;
  }
  return [...existing, incoming];
}
