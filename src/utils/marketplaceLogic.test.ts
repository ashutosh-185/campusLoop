import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFairPriceSuggestion,
  canAccessRequestChat,
  canSendRequestChatMessage,
  findSmartBarterMatches,
  formatCurrency,
  isApprovedCollegeEmail,
  isValidEmail,
  mergeChatMessageIdempotent,
  validateChatMessage,
  validateListingInput,
  validatePasswordStrength,
} from './marketplaceLogic';
import type { ChatMessage, Listing } from '../types/index';

test('isValidEmail and isApprovedCollegeEmail accept personal and college emails by default', () => {
  assert.equal(isValidEmail('student@gmail.com'), true);
  assert.equal(isValidEmail('user@outlook.com'), true);
  assert.equal(isValidEmail('aarav@campus.edu'), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isApprovedCollegeEmail('student@gmail.com'), true);
  assert.equal(isApprovedCollegeEmail('priya@cs.iit.ac.in'), true);
  assert.equal(isApprovedCollegeEmail('random@gmail.com', ['campus.edu', 'edu']), false);
  assert.equal(isApprovedCollegeEmail('student@mit.edu', ['campus.edu', 'edu']), true);
});

test('validatePasswordStrength enforces complexity rules', () => {
  assert.equal(validatePasswordStrength('short').valid, false);
  assert.equal(validatePasswordStrength('alllowercase1').valid, false);
  assert.equal(validatePasswordStrength('NoNumbersHere').valid, false);
  assert.equal(validatePasswordStrength('Campus2026').valid, true);
});

test('calculateFairPriceSuggestion produces reasonable bounds and savings', () => {
  const estimate = calculateFairPriceSuggestion({
    originalPrice: 1500,
    category: 'Calculators & Electronics',
    condition: 'Like New',
  });
  assert.ok(estimate.recommendedPrice > 0 && estimate.recommendedPrice < 1500);
  assert.ok(estimate.minPrice <= estimate.recommendedPrice);
  assert.ok(estimate.maxPrice >= estimate.recommendedPrice);
  assert.ok(estimate.savingsPercent >= 10);
});

test('validateListingInput catches missing or invalid listing fields', () => {
  const bad = validateListingInput({
    title: 'Hi',
    description: 'Too short',
    category: 'Unknown',
    price: 0,
    condition: 'Good',
    listing_type: 'Sell',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.title);
  assert.ok(bad.errors.description);
  assert.ok(bad.errors.category);
  assert.ok(bad.errors.price);

  const donateValid = validateListingInput({
    title: 'Engineering Physics Notes',
    description: 'Complete handwritten first-year notes with solved tutorials.',
    category: 'Textbooks & Notes',
    price: 0,
    condition: 'Good',
    listing_type: 'Donate',
  });
  assert.equal(donateValid.valid, true);
});

test('findSmartBarterMatches ranks matching exchange items above non-matching ones', () => {
  const target: Listing = {
    id: 'l-1',
    seller_id: 'u-1',
    title: 'Casio FX-991EX Scientific Calculator',
    description: 'Mint condition engineering calculator.',
    category: 'Calculators & Electronics',
    price: 850,
    original_price: 1450,
    condition: 'Like New',
    listing_type: 'Exchange',
    exchange_preferences: 'Engineering drawing kit or textbooks',
    image_urls: [],
    status: 'active',
    is_demo: false,
    created_at: '2026-01-01T00:00:00Z',
  };

  const candidates: Listing[] = [
    {
      ...target,
      id: 'l-2',
      seller_id: 'u-2',
      title: 'Precision Engineering Drawing Kit',
      description: 'Complete compass and drafting kit.',
      category: 'Lab & Drawing Kits',
      price: 800,
      listing_type: 'Exchange',
      exchange_preferences: 'Scientific calculator',
    },
    {
      ...target,
      id: 'l-3',
      seller_id: 'u-3',
      title: 'Study Desk Lamp',
      description: 'Warm LED lamp.',
      category: 'Hostel & Study Gear',
      price: 300,
      listing_type: 'Sell',
      exchange_preferences: '',
    },
  ];

  const matches = findSmartBarterMatches(target, candidates);
  assert.equal(matches[0].listing.id, 'l-2');
  assert.ok(matches[0].matchScore >= 70);
});

test('formatCurrency formats Sell, Rent, and Donate clearly', () => {
  assert.equal(formatCurrency(850, 'Sell'), '₹850');
  assert.equal(formatCurrency(400, 'Rent'), '₹400/mo');
  assert.equal(formatCurrency(0, 'Donate'), 'Free');
});

test('chat access and sending require accepted request status', () => {
  assert.equal(canAccessRequestChat('pending'), false);
  assert.equal(canAccessRequestChat('rejected'), false);
  assert.equal(canAccessRequestChat('accepted'), true);
  assert.equal(canAccessRequestChat('completed'), true);

  assert.equal(canSendRequestChatMessage('pending'), false);
  assert.equal(canSendRequestChatMessage('rejected'), false);
  assert.equal(canSendRequestChatMessage('accepted'), true);
  assert.equal(canSendRequestChatMessage('completed'), false);
});

test('validateChatMessage enforces non-empty and length bounds', () => {
  assert.equal(validateChatMessage('   ').valid, false);
  assert.equal(validateChatMessage('a'.repeat(1001)).valid, false);
  const ok = validateChatMessage('  Meet near Central Library at 4 PM?  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.cleaned, 'Meet near Central Library at 4 PM?');
});

test('mergeChatMessageIdempotent prevents duplicate message IDs on reconnect', () => {
  const m1: ChatMessage = {
    id: 'msg-1',
    request_id: 'req-1',
    sender_id: 'u-1',
    sender_name: 'Aarav',
    body: 'Hi there',
    created_at: '2026-11-14T10:00:00.000Z',
  };
  const m2: ChatMessage = {
    id: 'msg-2',
    request_id: 'req-1',
    sender_id: 'u-2',
    sender_name: 'Priya',
    body: 'Sure, library at 5 PM works!',
    created_at: '2026-11-14T10:01:00.000Z',
  };

  const afterFirst = mergeChatMessageIdempotent([], m1);
  const afterDuplicate = mergeChatMessageIdempotent(afterFirst, m1);
  const afterSecond = mergeChatMessageIdempotent(afterDuplicate, m2);

  assert.equal(afterDuplicate.length, 1);
  assert.equal(afterSecond.length, 2);
  assert.equal(afterSecond[1].id, 'msg-2');
});
