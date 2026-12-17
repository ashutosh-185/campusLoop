import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const rulesText = readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8'),
) as {
  entities: Record<
    string,
    {
      properties: Record<string, { maxLength?: number; enum?: string[]; pattern?: string }>;
      required?: string[];
    }
  >;
  firestore: Record<string, unknown>;
};

describe('Firestore Security Rules & Blueprint Verification (Eight Pillars + Dirty Dozen)', () => {
  it('enforces rules_version 2 and default-deny safety net', () => {
    assert.match(rulesText, /^rules_version = '2';/m);
    assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  });

  it('defines a match block for every collection declared in firebase-blueprint.json', () => {
    const expectedMatchers = [
      'match /users/{userId}',
      'match /publicProfiles/{userId}',
      'match /admins/{userId}',
      'match /favourites/{listingId}',
      'match /listings/{listingId}',
      'match /requests/{requestId}',
      'match /messages/{messageId}',
      'match /reports/{reportId}',
      'match /meta/{metaId}',
    ];
    assert.equal(Object.keys(blueprint.firestore).length, expectedMatchers.length);
    for (const matcher of expectedMatchers) {
      assert.ok(rulesText.includes(matcher), `Missing security rule block for ${matcher}`);
    }
  });

  it('enforces verified email, bootstrapped admin email, and explicit isValidId guards', () => {
    assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
    assert.match(rulesText, /ashutoshbaghel086@gmail\.com/);
    assert.match(rulesText, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  });

  it('protects PII on /users/{userId} against non-owner reads and role escalation', () => {
    assert.match(rulesText, /match \/users\/\{userId\}[\s\S]*allow get: if isValidId\(userId\) && \(isOwner\(userId\) \|\| isAdmin\(\)\);/);
    assert.match(rulesText, /incoming\(\)\.role == existing\(\)\.role/);
    assert.match(rulesText, /incoming\(\)\.is_suspended == existing\(\)\.is_suspended/);
  });

  it('prevents shadow fields, oversized image arrays, and reactivating removed listings', () => {
    assert.match(rulesText, /urls\.size\(\) <= 5/);
    assert.match(rulesText, /existing\(\)\.status != 'removed'/);
    assert.match(rulesText, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly/);
    assert.ok(rulesText.includes(`data.title.size() <= ${blueprint.entities.Listing.properties.title.maxLength}`));
    assert.ok(
      rulesText.includes(`data.description.size() <= ${blueprint.entities.Listing.properties.description.maxLength}`),
    );
  });

  it('locks terminal request states and enforces Master Gate on chat subcollection', () => {
    assert.match(rulesText, /!\(existing\(\)\.status in \['completed', 'rejected'\]\)/);
    assert.match(
      rulesText,
      /match \/messages\/\{messageId\}[\s\S]*get\(\/databases\/\$\(database\)\/documents\/requests\/\$\(requestId\)\)\.data\.status == 'accepted'/,
    );
    assert.match(rulesText, /incoming\(\)\.created_at == request\.time/);
    assert.match(rulesText, /incoming\(\)\.updated_at == request\.time/);
  });
});
