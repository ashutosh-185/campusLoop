import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { ENV } from './env.ts';
import { hashPassword } from '../services/authService.ts';

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(ENV.DATA_DIR, { recursive: true });
  fs.mkdirSync(ENV.UPLOADS_DIR, { recursive: true });

  const dbPath = path.join(ENV.DATA_DIR, 'campusloop.db');
  const db = new DatabaseSync(dbPath);

  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      college_name TEXT NOT NULL,
      department TEXT NOT NULL,
      study_year TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
      is_suspended INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS listings (
      id TEXT PRIMARY KEY,
      seller_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL DEFAULT 0 CHECK (price >= 0),
      original_price REAL,
      condition TEXT NOT NULL CHECK (condition IN ('New', 'Like New', 'Good', 'Fair')),
      listing_type TEXT NOT NULL CHECK (listing_type IN ('Sell', 'Exchange', 'Rent', 'Donate')),
      exchange_preferences TEXT NOT NULL DEFAULT '',
      image_urls TEXT NOT NULL DEFAULT '[]',
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'sold', 'exchanged', 'rented', 'removed')),
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_listings_seller ON listings(seller_id);
    CREATE INDEX IF NOT EXISTS idx_listings_category ON listings(category);
    CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
    CREATE INDEX IF NOT EXISTS idx_listings_type ON listings(listing_type);

    CREATE TABLE IF NOT EXISTS favourites (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, listing_id)
    );

    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      receiver_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      request_type TEXT NOT NULL CHECK (request_type IN ('purchase', 'exchange', 'rental')),
      offered_listing_id TEXT REFERENCES listings(id) ON DELETE SET NULL,
      message TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'completed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_requests_sender ON requests(sender_id);
    CREATE INDEX IF NOT EXISTS idx_requests_receiver ON requests(receiver_id);

    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      listing_id TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
      reason TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_messages_request_created ON messages(request_id, created_at);
  `);

  seedDemoData(db);
  convertDemoListingsToSell(db);
  dbInstance = db;
  return db;
}

function convertDemoListingsToSell(db: DatabaseSync): void {
  db.prepare(`
    UPDATE listings
    SET
      listing_type = 'Sell',
      price = CASE
        WHEN id = '22222222-2222-4222-8222-222222222204' AND price = 450 THEN 4200
        WHEN id = '22222222-2222-4222-8222-222222222206' AND price = 0 THEN 250
        ELSE price
      END
    WHERE is_demo = 1 AND listing_type <> 'Sell'
  `).run();
}

function seedDemoData(db: DatabaseSync): void {
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM profiles').get() as { count: number };
  if (existingUsers.count > 0) return;

  const studentPass = hashPassword('Student@123');
  const adminPass = hashPassword('Admin@123');

  const users = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      full_name: 'Aarav Sharma',
      email: 'aarav@campus.edu',
      password_hash: studentPass,
      college_name: 'National Institute of Engineering',
      department: 'Computer Science & Engineering',
      study_year: '3rd Year',
      role: 'student',
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      full_name: 'Priya Nair',
      email: 'priya@campus.edu',
      password_hash: studentPass,
      college_name: 'National Institute of Engineering',
      department: 'Mechanical Engineering',
      study_year: '2nd Year',
      role: 'student',
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      full_name: 'Rohan Kulkarni',
      email: 'rohan@campus.edu',
      password_hash: studentPass,
      college_name: 'National Institute of Engineering',
      department: 'Electronics & Communication',
      study_year: '4th Year',
      role: 'student',
    },
    {
      id: '11111111-1111-4111-8111-111111111199',
      full_name: 'Campus Admin',
      email: 'admin@campus.edu',
      password_hash: adminPass,
      college_name: 'National Institute of Engineering',
      department: 'Student Affairs & Moderation',
      study_year: 'Faculty',
      role: 'admin',
    },
  ];

  const insertUser = db.prepare(`
    INSERT INTO profiles (id, full_name, email, password_hash, college_name, department, study_year, role)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const u of users) {
    insertUser.run(u.id, u.full_name, u.email, u.password_hash, u.college_name, u.department, u.study_year, u.role);
  }

  const demoListings = [
    {
      id: '22222222-2222-4222-8222-222222222201',
      seller_id: users[2].id,
      title: 'Casio FX-991EX ClassWiz Scientific Calculator',
      description:
        'Used for two semesters in Electronics labs. Includes original hard slide-on cover, crisp high-res natural textbook display, and fresh solar/battery backup. Allowed in all university semester exams.',
      category: 'Calculators & Electronics',
      price: 850,
      original_price: 1450,
      condition: 'Like New',
      listing_type: 'Sell',
      exchange_preferences: 'Open to swapping for Arduino starter kit or 4th-year embedded systems books',
      image_urls: JSON.stringify(['/src/assets/images/product_calculator_1794645501155.jpg']),
      status: 'active',
      created_at: '2026-11-13 10:15:00',
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      seller_id: users[1].id,
      title: 'Precision Engineering Drawing Kit & White Lab Coat (Size M)',
      description:
        'Complete first-year Mechanical & Civil workshop bundle: velvet-lined brass drafting compass set, divider, scale, plus freshly laundered cotton lab coat with zero stains.',
      category: 'Lab & Drawing Kits',
      price: 600,
      original_price: 1300,
      condition: 'Like New',
      listing_type: 'Sell',
      exchange_preferences: 'Pickup near Mechanical Engineering Block',
      image_urls: JSON.stringify(['/src/assets/images/product_labcoat_kit_1794645501919.jpg']),
      status: 'active',
      created_at: '2026-11-12 16:40:00',
    },
    {
      id: '22222222-2222-4222-8222-222222222203',
      seller_id: users[0].id,
      title: 'Cormen Algorithms + Digital Systems Textbook Bundle (3 Books)',
      description:
        'Clean hardcover copies of Introduction to Algorithms, Digital Systems Engineering, and Electrical Engineering Principles. Minimal pencil highlights, tight bindings.',
      category: 'Textbooks & Notes',
      price: 1100,
      original_price: 2800,
      condition: 'Good',
      listing_type: 'Sell',
      exchange_preferences: 'Pickup near Central Library Steps',
      image_urls: JSON.stringify(['/src/assets/images/product_textbooks_1794645499572.jpg']),
      status: 'active',
      created_at: '2026-11-11 14:20:00',
    },
    {
      id: '22222222-2222-4222-8222-222222222204',
      seller_id: users[2].id,
      title: 'Campus Commuter Hybrid Bicycle (7-Speed Matte Teal)',
      description:
        'Lightweight aluminum frame commuter bicycle ideal for riding between Hostel Block C and the Academic Complex. Recently serviced brakes, rear rack, and combo U-lock included.',
      category: 'Bicycles & Mobility',
      price: 4200,
      original_price: 11500,
      condition: 'Good',
      listing_type: 'Sell',
      exchange_preferences: 'Available for inspection near Hostel Block C cycle stand',
      image_urls: JSON.stringify(['/src/assets/images/product_bicycle_1794645502025.jpg']),
      status: 'active',
      created_at: '2026-11-10 09:00:00',
    },
    {
      id: '22222222-2222-4222-8222-222222222205',
      seller_id: users[0].id,
      title: 'Articulated Matte Navy LED Hostel Study Lamp',
      description:
        'Three-stage warm-to-daylight eye-care LED desk lamp with aluminum arm. Great for late-night exam prep without disturbing roommates.',
      category: 'Hostel & Study Gear',
      price: 520,
      original_price: 1100,
      condition: 'Like New',
      listing_type: 'Sell',
      exchange_preferences: 'Pickup at Hostel Block A reception',
      image_urls: JSON.stringify(['/src/assets/images/product_desk_lamp_1794645500799.jpg']),
      status: 'active',
      created_at: '2026-11-09 19:30:00',
    },
    {
      id: '22222222-2222-4222-8222-222222222206',
      seller_id: users[1].id,
      title: '1st Year Engineering Physics & Calculus Reference Pack',
      description:
        'Clean Stewart Calculus study guide, laminated formula sheets, and Engineering Mechanics solved question bank for incoming first-year students.',
      category: 'Textbooks & Notes',
      price: 250,
      original_price: 950,
      condition: 'Good',
      listing_type: 'Sell',
      exchange_preferences: 'Pickup near Library Gate',
      image_urls: JSON.stringify(['/src/assets/images/hero_campus_essentials_1794645500107.jpg']),
      status: 'active',
      created_at: '2026-11-08 11:05:00',
    },
  ];

  const insertListing = db.prepare(`
    INSERT INTO listings (
      id, seller_id, title, description, category, price, original_price,
      condition, listing_type, exchange_preferences, image_urls, status, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);

  for (const item of demoListings) {
    insertListing.run(
      item.id,
      item.seller_id,
      item.title,
      item.description,
      item.category,
      item.price,
      item.original_price,
      item.condition,
      item.listing_type,
      item.exchange_preferences,
      item.image_urls,
      item.status,
      item.created_at,
    );
  }

  // Seed one sample exchange request between Aarav and Priya so the dashboard & exchange hub feel alive immediately
  db.prepare(`
    INSERT INTO requests (id, listing_id, sender_id, receiver_id, request_type, offered_listing_id, message, status)
    VALUES (?, ?, ?, ?, 'exchange', ?, ?, 'pending')
  `).run(
    crypto.randomUUID(),
    demoListings[1].id,
    users[0].id,
    users[1].id,
    demoListings[4].id,
    'Hi Priya! Would you like to swap your lab coat & drawing kit for my articulated LED study lamp? We can meet outside the Mechanical Block after 4 PM.',
  );

  // Seed one sample favourite for Aarav
  db.prepare(`
    INSERT INTO favourites (id, user_id, listing_id) VALUES (?, ?, ?)
  `).run(crypto.randomUUID(), users[0].id, demoListings[0].id);
}
