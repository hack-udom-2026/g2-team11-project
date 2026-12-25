import express from "express";
import { createServer } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";

const app = express();
app.use(express.json());

// routes here, all under /api/

const QUEST_TYPES = ["daily", "learning", "skill", "life", "challenge", "longterm"];
const DIFFICULTIES = ["easy", "medium", "hard"];
const EXP_TABLE = { easy: 50, medium: 100, hard: 200 };
const VERIFY_TABLE = { easy: "self", medium: "evidence", hard: "ai" };
const PRODUCT_TYPES = ["summary", "material", "template", "guide", "ebook", "course"];
const LICENSES = { personal: 1, educational: 1.5, commercial: 3, extended: 5 };
const THEMES = ["nebula", "aurora", "sunset", "ocean"];
const MONTHLY_BASE = 300;
const MONTHLY_BONUS_PER_QUEST = 20;
const MONTHLY_BONUS_MAX = 200;
const MONTHLY_MIN_QUESTS = 3;
const ANNIVERSARY_REWARD = 1000;
const ANNIVERSARY_DAYS = 365;

function levelNeed(level) {
  return 100 + (level - 1) * 50;
}

function nowMonth() {
  return new Date().toISOString().slice(0, 7);
}

function nowSql() {
  return new Date().toISOString().slice(0, 19).replace("T", " ");
}

function ageFrom(birthdate) {
  if (!birthdate) return null;
  const b = new Date(birthdate + "T00:00:00Z");
  if (Number.isNaN(b.getTime())) return null;
  return Math.floor((Date.now() - b.getTime()) / (365.25 * 86400000));
}

async function hashPassword(password, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: enc.encode(salt), iterations: 10000, hash: "SHA-256" },
    key,
    256
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function makePasswordHash(password) {
  const salt = [...crypto.getRandomValues(new Uint8Array(16))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const hash = await hashPassword(password, salt);
  return `${salt}:${hash}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored).split(":");
  const hash = await hashPassword(password, parts[0]);
  return hash === parts[1];
}

function makeToken() {
  return crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "");
}

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    display_name: u.display_name || u.username,
    bio: u.bio || "",
    birthdate: u.birthdate,
    role: u.role,
    world_theme: u.world_theme,
    interests: JSON.parse(u.interests || "[]"),
    exp: u.exp,
    level: u.level,
    coins: u.coins,
    skill_points: u.skill_points,
    onboarded: !!u.onboarded,
    created_at: u.created_at,
    age: ageFrom(u.birthdate),
  };
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    display_name TEXT,
    bio TEXT DEFAULT '',
    birthdate TEXT,
    role TEXT DEFAULT 'user',
    world_theme TEXT DEFAULT 'nebula',
    interests TEXT DEFAULT '[]',
    exp INTEGER DEFAULT 0,
    level INTEGER DEFAULT 1,
    coins INTEGER DEFAULT 0,
    skill_points INTEGER DEFAULT 0,
    onboarded INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS quests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    type TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    exp_reward INTEGER NOT NULL,
    verification TEXT NOT NULL,
    min_age INTEGER DEFAULT 0,
    max_age INTEGER DEFAULT 120,
    created_by INTEGER,
    source TEXT DEFAULT 'member',
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    quest_id INTEGER NOT NULL,
    status TEXT DEFAULT 'in_progress',
    evidence TEXT DEFAULT '',
    note TEXT DEFAULT '',
    submitted_at TEXT,
    decided_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    tier INTEGER NOT NULL,
    parent_id INTEGER,
    req_level INTEGER NOT NULL,
    description TEXT DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS user_skills (
    user_id INTEGER NOT NULL,
    skill_id INTEGER NOT NULL,
    unlocked_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, skill_id)
  )`,
  `CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS reactions (
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    PRIMARY KEY (post_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS friends (
    user_id INTEGER NOT NULL,
    friend_id INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    PRIMARY KEY (user_id, friend_id)
  )`,
  `CREATE TABLE IF NOT EXISTS groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    created_by INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS group_members (
    group_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    PRIMARY KEY (group_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    type TEXT NOT NULL,
    description TEXT DEFAULT '',
    outline TEXT DEFAULT '',
    price INTEGER NOT NULL,
    status TEXT DEFAULT 'active',
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    buyer_id INTEGER NOT NULL,
    license_type TEXT NOT NULL,
    price_paid INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now')),
    UNIQUE (product_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    reason TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS achievements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    exp_bonus INTEGER DEFAULT 50
  )`,
  `CREATE TABLE IF NOT EXISTS user_achievements (
    user_id INTEGER NOT NULL,
    achievement_id INTEGER NOT NULL,
    earned_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, achievement_id)
  )`,
  `CREATE TABLE IF NOT EXISTS companion_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    sender TEXT NOT NULL,
    agent TEXT DEFAULT 'companion',
    content TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
];

async function seed() {
  const count = await env.DB.prepare("SELECT COUNT(*) c FROM users").first();
  if (count.c > 0) return;
  const adminHash = await makePasswordHash("admin123");
  const natHash = await makePasswordHash("1234");
  const tonklaHash = await makePasswordHash("1234");
  const mintHash = await makePasswordHash("1234");
  const stmts = [
    env.DB.prepare(`INSERT INTO users (id, username, password_hash, display_name, bio, birthdate, role, world_theme, interests, exp, level, coins, skill_points, onboarded, created_at) VALUES
      (1, 'admin', ?, 'แอดมินใหญ่', 'ผู้ดูแลระบบ LEVEL UP', '1990-05-10', 'admin', 'nebula', '[]', 120, 8, 5000, 2, 1, datetime('now', '-400 days')),
      (2, 'nat', ?, 'นภัส', 'นักอ่านตัวยง กำลังพิชิตต้นไม้สกิลชีวิต', '2008-03-12', 'user', 'aurora', '["academic","life","creative"]', 180, 6, 1200, 1, 1, datetime('now', '-400 days')),
      (3, 'tonkla', ?, 'ต้นกล้า', 'สายเทคโนโลยี ฝึกโค้ดทุกวัน', '2003-11-02', 'user', 'nebula', '["technology","business"]', 60, 4, 800, 2, 1, datetime('now', '-30 days')),
      (4, 'mint', ?, 'มิ้นท์', 'มือใหม่หัดเล่น เป้าหมายปีนี้อ่าน 12 เล่ม', '2010-07-22', 'user', 'sunset', '["academic","social"]', 10, 3, 350, 1, 1, datetime('now', '-5 days'))`)
      .bind(adminHash, natHash, tonklaHash, mintHash),
    env.DB.prepare(`INSERT INTO quests (id, title, description, type, difficulty, exp_reward, verification, min_age, max_age, created_by, source) VALUES
      (1, 'อ่านหนังสือ 30 นาที', 'เลือกหนังสือที่ชอบแล้วอ่านต่อเนื่อง 30 นาที แล้วจดสั้น ๆ ว่าอ่านถึงตรงไหน', 'daily', 'easy', 50, 'self', 0, 120, NULL, 'ai'),
      (2, 'ดื่มน้ำให้ครบ 8 แก้ว', 'ดื่มน้ำให้ครบ 8 แก้วภายในวันนี้ เพื่อสุขภาพที่ดี', 'daily', 'easy', 50, 'self', 0, 120, NULL, 'ai'),
      (3, 'ทบทวนบทเรียน 1 ชั่วโมง', 'เปิดสมุดหรือชีทของวิชาที่ยากที่สุด แล้วทบทวนต่อเนื่อง 1 ชั่วโมง เขียนสรุปสั้น ๆ ด้วย', 'learning', 'medium', 100, 'evidence', 6, 120, NULL, 'ai'),
      (4, 'ท่องคำศัพท์ภาษาอังกฤษ 20 คำ', 'ท่องคำศัพท์ใหม่ 20 คำ แล้วลองแต่งประโยคเอง 3 ประโยค', 'learning', 'easy', 50, 'self', 6, 120, NULL, 'ai'),
      (5, 'ออกกำลังกาย 20 นาที', 'เลือกท่าที่ชอบ ยืดเหยียด วิดีโอออกกำลังกาย หรือออกไปเดินเล่นก็ได้', 'life', 'easy', 50, 'self', 0, 120, NULL, 'ai'),
      (6, 'จัดห้องนอนให้เรียบร้อย', 'เก็บโต๊ะ พับเสื้อผ้า และปัดฝุ่น ให้ห้องพร้อมสำหรับวันใหม่', 'life', 'easy', 50, 'self', 0, 120, 2, 'member'),
      (7, 'ฝึกเขียนโค้ด 1 ชั่วโมง', 'เลือกภาษาที่อยากเรียนแล้วฝึกต่อเนื่อง 1 ชั่วโมง แนบลิงก์หรือคำอธิบายสิ่งที่ทำได้', 'skill', 'hard', 200, 'ai', 12, 120, NULL, 'ai'),
      (8, 'อัปโหลดภาพวาด 1 ชิ้น', 'วาดภาพอะไรก็ได้ 1 ชิ้นแล้วโพสต์ลงชุมชน พร้อมแคปชันอธิบายแรงบันดาลใจ', 'skill', 'medium', 100, 'evidence', 0, 120, 2, 'member'),
      (9, 'ทำอาหาร 1 เมนู', 'ลงมือทำอาหาร 1 เมนูด้วยตัวเอง ตั้งแต่เตรียมของจนจานเสร็จ แล้วเล่าว่าทำอะไร', 'life', 'medium', 100, 'evidence', 8, 120, NULL, 'ai'),
      (10, 'วิ่งให้ได้ 3 กิโลเมตร', 'วิ่งหรือจ็อกกิ้งรวม 3 กม. ภายในครั้งเดียว จดเวลาที่ใช้ด้วย', 'challenge', 'hard', 200, 'ai', 10, 120, NULL, 'ai'),
      (11, 'อ่านจบหนังสือ 1 เล่มภายใน 30 วัน', 'เลือกหนังสือ 1 เล่ม กำหนดเป้าอ่านจบใน 30 วัน แนบชื่อเล่มและบทเรียนที่ได้', 'longterm', 'hard', 200, 'ai', 8, 120, NULL, 'ai'),
      (12, 'ออมเงิน 10 เปอร์เซ็นต์ของค่าขนม', 'คำนวณค่าขนมที่ได้รับแล้วออมไว้ 10% บันทึกจำนวนเงินที่ออมได้', 'challenge', 'medium', 100, 'evidence', 13, 120, 3, 'member'),
      (13, 'ช่วยงานบ้านต่อเนื่อง 7 วัน', 'เลือกงานบ้าน 1 อย่างแล้วทำทุกวัน 7 วัน จดบันทึกว่าทำวันไหนบ้าง', 'longterm', 'medium', 100, 'evidence', 6, 120, NULL, 'ai')`),
    env.DB.prepare(`INSERT INTO skills (id, name, category, tier, parent_id, req_level, description) VALUES
      (1, 'การจัดการเวลา', 'life', 1, NULL, 1, 'วางแผนวันแบบนักผจญภัย'),
      (2, 'สมดุลชีวิต', 'life', 2, 1, 3, 'จัดสมดุลเรียน เล่น พักผ่อน'),
      (3, 'วินัยส่วนตัว', 'life', 3, 2, 5, 'รักษานิสัยที่ดีได้ยาวนาน'),
      (4, 'อ่านจับใจความ', 'academic', 1, NULL, 1, 'อ่านหนังสือให้เข้าใจเร็ว'),
      (5, 'จดบันทึกอย่างมืออาชีพ', 'academic', 2, 4, 3, 'สรุปเนื้อหาเป็นชีทของตัวเอง'),
      (6, 'คิดวิเคราะห์', 'academic', 3, 5, 5, 'แยกแยะข้อมูลจริงปลอม'),
      (7, 'การสื่อสารมืออาชีพ', 'professional', 1, NULL, 1, 'พูดจาชัดเจน ตรงประเด็น'),
      (8, 'การนำเสนอ', 'professional', 2, 7, 3, 'นำเสนองานให้น่าจดจำ'),
      (9, 'ภาวะผู้นำ', 'professional', 3, 8, 5, 'นำทีมได้ทั้งในเกมและชีวิตจริง'),
      (10, 'พื้นฐานการเงิน', 'business', 1, NULL, 1, 'รู้จักรายรับรายจ่ายของตัวเอง'),
      (11, 'การวางแผนธุรกิจ', 'business', 2, 10, 3, 'ร่างไอเดียธุรกิจเป็นแผน'),
      (12, 'การตลาดดิจิทัล', 'business', 3, 11, 5, 'โปรโมตผลงานในโลกออนไลน์'),
      (13, 'ความคิดสร้างสรรค์', 'creative', 1, NULL, 1, 'ผลิตไอเดียใหม่ได้ไม่รู้จบ'),
      (14, 'การวาดภาพเบื้องต้น', 'creative', 2, 13, 3, 'วาดลายเส้นพื้นฐานให้สวย'),
      (15, 'ศิลปะการเล่าเรื่อง', 'creative', 3, 14, 5, 'เล่าเรื่องให้คนฟังอิน'),
      (16, 'พื้นฐานคอมพิวเตอร์', 'technology', 1, NULL, 1, 'ใช้เครื่องมือดิจิทัลได้คล่อง'),
      (17, 'เขียนโปรแกรมเบื้องต้น', 'technology', 2, 16, 3, 'สั่งคอมพิวเตอร์ทำงานตามใจ'),
      (18, 'โปรเจกต์ครั้งแรก', 'technology', 3, 17, 5, 'สร้างผลงานจริง 1 ชิ้น'),
      (19, 'การฟังอย่างลึกซึ้ง', 'social', 1, NULL, 1, 'ฟังเพื่อนให้เข้าใจจริง ๆ'),
      (20, 'การทำงานเป็นทีม', 'social', 2, 19, 3, 'ร่วมมือกับผู้อื่นอย่างมีคุณภาพ'),
      (21, 'การสร้างเครือข่าย', 'social', 3, 20, 5, 'สร้างคอนเนกชันที่มีคุณค่า')`),
    env.DB.prepare(`INSERT INTO user_skills (user_id, skill_id) VALUES (2,1),(2,2),(2,4),(2,13),(2,19),(3,1),(3,16),(4,4),(1,7),(1,10)`),
    env.DB.prepare(`INSERT INTO attempts (user_id, quest_id, status, evidence, note, submitted_at, decided_at, created_at) VALUES
      (2, 1, 'approved', 'อ่านหนังสือคนจนเก่งมาก จบ 3 บท', 'ยืนยันด้วยตนเอง', datetime('now'), datetime('now'), datetime('now', '-2 days')),
      (2, 3, 'approved', 'ทบทวนฟิสิกส์ บทที่ 4 เรื่องแรง ทำโจทย์ 20 ข้อ ถูก 17 ข้อ', 'ผู้สร้างเควสอนุมัติ', datetime('now'), datetime('now'), datetime('now', '-1 days')),
      (2, 5, 'approved', 'ทำวิดีโอออกกำลังกาย 20 นาที เหงื่อแตกพอดี', 'ยืนยันด้วยตนเอง', datetime('now'), datetime('now'), datetime('now')),
      (2, 11, 'approved', 'อ่านจบ The Alchemist ใน 25 วัน ได้บทเรียนเรื่องการตามความฝัน', 'AI ตรวจสอบผ่าน (ความน่าเชื่อถือ 3/3)', datetime('now', '-35 days'), datetime('now', '-35 days'), datetime('now', '-35 days')),
      (3, 4, 'approved', 'ท่องคำศัพท์ 20 คำ แต่งประโยคได้ 3 ประโยค', 'ยืนยันด้วยตนเอง', datetime('now'), datetime('now'), datetime('now', '-1 days')),
      (4, 9, 'submitted', 'ทำไข่เจียวหมูสับ รสเด็ด ใช้เวลา 40 นาที', '', datetime('now'), NULL, datetime('now')),
      (4, 2, 'in_progress', '', '', NULL, NULL, datetime('now'))`),
    env.DB.prepare(`INSERT INTO posts (id, user_id, content, created_at) VALUES
      (1, 2, 'เพิ่งอ่านจบ The Alchemist ครบ 30 วันพอดี! เควสหนังสือ 1 เล่มผ่านฉลุย +200 EXP ใครมีเล่มต่อไปแนะนำมั่ง', datetime('now', '-2 days')),
      (2, 3, 'สัปดาห์นี้ฝึกโค้ด JavaScript ครบ 5 ชั่วโมงแล้ว ใครอยากตั้งกลุ่มฝึกด้วยกันทักมาเลย', datetime('now', '-1 days')),
      (3, 4, 'วันนี้ทำเควสทำอาหารสำเร็จ! ไข่เจียวไม่ไหม้อีกต่อไป ใครมีเมนูง่าย ๆ แนะนำหน่อย', datetime('now')),
      (4, 1, 'ยินดีต้อนรับนักผจญภัยทุกคนสู่ LEVEL UP มีเควสไหนอยากให้เพิ่ม คอมเมนต์ไว้ได้เลย', datetime('now', '-3 days'))`),
    env.DB.prepare(`INSERT INTO comments (post_id, user_id, content, created_at) VALUES
      (1, 3, 'เก่งมาก! เล่มต่อไปแนะนำ Sapiens', datetime('now', '-2 days')),
      (1, 4, 'ขอยืมวิธีตั้งใจอ่านหน่อย', datetime('now', '-1 days')),
      (2, 2, 'สนใจ! เพิ่งปลดล็อกสกิลเขียนโปรแกรมเบื้องต้น', datetime('now', '-1 days')),
      (3, 2, 'เก่งมาก ต่อไปลองเมนูข้าวผัดดูสิ', datetime('now'))`),
    env.DB.prepare(`INSERT INTO reactions (post_id, user_id) VALUES (1,3),(1,4),(1,1),(2,2),(2,4),(3,2),(3,3)`),
    env.DB.prepare(`INSERT INTO friends (user_id, friend_id, status) VALUES (2, 3, 'accepted'), (4, 2, 'pending')`),
    env.DB.prepare(`INSERT INTO groups (id, name, description, created_by) VALUES
      (1, 'ชุมชนนักอ่าน', 'รีวิวหนังสือ แชร์เป้าหมายการอ่าน และเควสหนังสือระยะยาว', 2),
      (2, 'กิลด์โค้ดเดอร์', 'ฝึกโค้ดด้วยกันทุกสัปดาห์ แชร์โปรเจกต์และช่วยกันแก้บั๊ก', 3)`),
    env.DB.prepare(`INSERT INTO group_members (group_id, user_id) VALUES (1,2),(1,4),(2,3),(2,2)`),
    env.DB.prepare(`INSERT INTO products (id, seller_id, title, type, description, outline, price, created_at) VALUES
      (1, 2, 'สรุปฟิสิกส์ ม.ปลาย เล่มเดียวจบ', 'summary', 'สรุปสูตรและแนวคิดหลักของฟิสิกส์ ม.4-6 ทุกบท อ่านก่อนสอบแล้วเห็นภาพรวมทันที มีตัวอย่างโจทย์ที่ออกสอบบ่อย ๆ พร้อมวิธีคิดเร็ว', 'บทที่ 1 การเคลื่อนที่ บทที่ 2 แรง บทที่ 3 งานและพลังงาน บทที่ 4 คลื่น บทที่ 5 ไฟฟ้า', 180, datetime('now', '-20 days')),
      (2, 3, 'คอร์สพื้นฐาน JavaScript เด็กทำได้', 'course', 'คอร์สออนไลน์ 12 บท สอนตั้งแต่ตัวแปรจนทำเกมทายตัวเลขได้ ทุกบทมีแบบฝึกหัดและเฉลย เรียนจบทำโปรเจกต์แรกของตัวเองได้', 'บทที่ 1-3 พื้นฐาน บทที่ 4-8 ฟังก์ชันและเงื่อนไข บทที่ 9-12 โปรเจกต์เกมทายตัวเลข', 480, datetime('now', '-15 days')),
      (3, 4, 'เทมเพลตจัดตารางเรียนแบบนักเกม', 'template', 'เทมเพลตตารางเรียนและตารางเควสรายสัปดาห์ ออกแบบสวยแบบ RPG พร้อมช่องเช็ก EXP รายวัน ใช้ได้ทั้งกระดาษและแอปจดบันทึก', '', 150, datetime('now', '-10 days')),
      (4, 2, 'อีบุ๊ก 7 นิสัยของนักผจญภัย', 'ebook', 'รวม 7 นิสัยที่ช่วยให้ทำเควสระยะยาวสำเร็จ เขียนจากประสบการณ์จริงของผู้เล่นเลเวลสูง อ่านสนุก จบได้ใน 1 ชั่วโมง', 'นิสัยที่ 1 ตื่นมาพร้อมเควส นิสัยที่ 2 กฎ 2 นาที ไปจนถึงนิสัยที่ 7 เลเวลอัปทุกสัปดาห์', 260, datetime('now', '-8 days')),
      (5, 1, 'ไกด์เริ่มต้นจัดการเงินค่าขนม', 'guide', 'คู่มือสั้น ๆ สำหรับวัยเรียน สอนแยกเงินออม เงินใช้ เงินลงทุน พร้อมตัวอย่างการคำนวณจากเงิน 100 บาทต่อวัน', 'ส่วนที่ 1 รู้จักเงินของตัวเอง ส่วนที่ 2 กฎ 50-30-20 ส่วนที่ 3 เริ่มออมอย่างไร', 200, datetime('now', '-5 days')),
      (6, 3, 'ชีทสรุปสูตรคณิตศาสตร์ ม.3', 'material', 'ชีทสรุปสูตรคณิต ม.3 เทอม 2 ครอบคลุมพีทาโกรัส สถิติ และความน่าจะเป็น ตัวหนังสือใหญ่อ่านง่าย', 'หัวข้อ 1 พีทาโกรัส หัวข้อ 2 สถิติ หัวข้อ 3 ความน่าจะเป็น', 160, datetime('now', '-3 days'))`),
    env.DB.prepare(`INSERT INTO purchases (product_id, buyer_id, license_type, price_paid, created_at) VALUES (1, 3, 'personal', 180, datetime('now', '-10 days'))`),
    env.DB.prepare(`INSERT INTO reviews (product_id, user_id, rating, comment, created_at) VALUES (1, 3, 5, 'สรุปกระชับ อ่านก่อนสอบแล้วเข้าใจทันที คุ้มค่ามาก', datetime('now', '-9 days'))`),
    env.DB.prepare(`INSERT INTO transactions (user_id, amount, reason, created_at) VALUES
      (2, 300, 'รางวัลรายเดือน', datetime('now', '-35 days')),
      (3, -180, 'ซื้อ: สรุปฟิสิกส์ ม.ปลาย เล่มเดียวจบ', datetime('now', '-10 days')),
      (2, 180, 'ขาย: สรุปฟิสิกส์ ม.ปลาย เล่มเดียวจบ', datetime('now', '-10 days'))`),
    env.DB.prepare(`INSERT INTO achievements (code, name, description, exp_bonus) VALUES
      ('first_quest', 'ภารกิจแรกสำเร็จ', 'ทำเควสผ่านเป็นครั้งแรก', 50),
      ('quest_10', 'นักผจญภัยตัวจริง', 'ทำเควสผ่านครบ 10 ครั้ง', 50),
      ('level_5', 'เลเวล 5', 'อัปเลเวลถึง 5', 50),
      ('level_10', 'เลเวล 10', 'อัปเลเวลถึง 10', 50),
      ('skill_3', 'นักสะสมสกิล', 'ปลดล็อกครบ 3 สกิล', 50),
      ('first_post', 'เสียงแรกในชุมชน', 'โพสต์ครั้งแรกในชุมชน', 50),
      ('first_friend', 'เพื่อนร่วมผจญภัย', 'มีเพื่อนคนแรก', 50),
      ('first_purchase', 'นักสะสมความรู้', 'ซื้อสินค้าครั้งแรกในมาร์เก็ตเพลส', 50),
      ('first_sale', 'ผู้สร้างความรู้', 'ขายสินค้าได้ครั้งแรก', 50),
      ('monthly_claim', 'ผู้เล่นต่อเนื่อง', 'รับรางวัลรายเดือนครั้งแรก', 50)`),
    env.DB.prepare(`INSERT INTO user_achievements (user_id, achievement_id) VALUES
      (2, 1), (2, 6), (2, 7), (2, 3), (2, 5),
      (3, 1), (3, 8)`),
  ];
  await env.DB.batch(stmts);
}

let initPromise = null;
function ready() {
  if (!initPromise) {
    initPromise = (async () => {
      for (const sql of SCHEMA) await env.DB.prepare(sql).run();
      await seed();
    })();
  }
  return initPromise;
}

app.use((req, res, next) => {
  ready().then(() => next()).catch((err) => next(err));
});

async function currentUser(req) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7);
  const row = await env.DB.prepare(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?"
  ).bind(token).first();
  return row || null;
}

function requireAuth(req, res, next) {
  currentUser(req).then((user) => {
    if (!user) return res.status(401).json({ error: "กรุณาเข้าสู่ระบบก่อน" });
    req.user = user;
    next();
  }).catch(next);
}

function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") return res.status(403).json({ error: "สำหรับแอดมินเท่านั้น" });
  next();
}

async function awardExp(userId, amount) {
  const u = await env.DB.prepare("SELECT exp, level, skill_points FROM users WHERE id = ?").bind(userId).first();
  let exp = u.exp + amount;
  let level = u.level;
  let points = u.skill_points;
  let gained = 0;
  while (exp >= levelNeed(level)) {
    exp -= levelNeed(level);
    level += 1;
    points += 1;
    gained += 1;
  }
  await env.DB.prepare("UPDATE users SET exp = ?, level = ?, skill_points = ? WHERE id = ?")
    .bind(exp, level, points, userId).run();
  if (level >= 5) await grantAchievement(userId, "level_5");
  if (level >= 10) await grantAchievement(userId, "level_10");
  return { level, exp, gained_levels: gained };
}

async function grantAchievement(userId, code) {
  const a = await env.DB.prepare("SELECT id, exp_bonus FROM achievements WHERE code = ?").bind(code).first();
  if (!a) return null;
  const exists = await env.DB.prepare(
    "SELECT 1 FROM user_achievements WHERE user_id = ? AND achievement_id = ?"
  ).bind(userId, a.id).first();
  if (exists) return null;
  await env.DB.prepare("INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)")
    .bind(userId, a.id).run();
  if (a.exp_bonus) await awardExp(userId, a.exp_bonus);
  return code;
}

async function grantCoins(userId, amount, reason) {
  await env.DB.prepare("UPDATE users SET coins = coins + ? WHERE id = ?").bind(amount, userId).run();
  await env.DB.prepare("INSERT INTO transactions (user_id, amount, reason) VALUES (?, ?, ?)")
    .bind(userId, amount, reason).run();
}

async function checkQuestAchievements(userId) {
  const row = await env.DB.prepare(
    "SELECT COUNT(*) c FROM attempts WHERE user_id = ? AND status = 'approved'"
  ).bind(userId).first();
  if (row.c >= 1) await grantAchievement(userId, "first_quest");
  if (row.c >= 10) await grantAchievement(userId, "quest_10");
}

function verifyEvidenceAI(evidence) {
  const text = String(evidence || "").trim();
  let score = 0;
  const notes = [];
  if (text.length >= 40) score += 1;
  else notes.push("หลักฐานสั้นเกินไป (ควรมีอย่างน้อย 40 ตัวอักษร)");
  if (text.length >= 80) score += 1;
  else notes.push("ควรอธิบายรายละเอียดเพิ่มเติม (80 ตัวอักษรขึ้นไป)");
  if (/\d/.test(text)) score += 1;
  else notes.push("ควรระบุตัวเลข เช่น เวลา จำนวนครั้ง หรือระยะทาง");
  const approve = score >= 2;
  return {
    approve,
    note: approve
      ? `AI ตรวจสอบผ่าน (ความน่าเชื่อถือ ${score}/3)`
      : `AI ปฏิเสธ: ${notes.join(" ; ")} (คะแนน ${score}/3)`,
  };
}

function evaluateProductAI(input, sellerLevel) {
  const base = { summary: 80, material: 150, template: 120, guide: 150, ebook: 200, course: 300 };
  const demand = { summary: 0.9, material: 1.0, template: 1.15, guide: 1.0, ebook: 1.1, course: 1.2 };
  const desc = String(input.description || "").trim();
  const outline = String(input.outline || "").trim();
  let quality = 0;
  const breakdown = [];
  if (desc.length >= 100) { quality += 1; breakdown.push("คำอธิบายระยะละเอียด +15%"); }
  if (desc.length >= 200) { quality += 1; breakdown.push("คำอธิบายครบถ้วน +15%"); }
  if (outline.length > 0) { quality += 1; breakdown.push("มีเค้าโครงเนื้อหา +15%"); }
  if (sellerLevel >= 5) { quality += 1; breakdown.push("ผู้ขายเลเวล 5 ขึ้นไป น่าเชื่อถือ +15%"); }
  let price = Math.round(base[input.type] * demand[input.type] * (1 + quality * 0.15));
  price = Math.max(50, Math.min(2000, price));
  return {
    price,
    breakdown: [
      `ราคาพื้นฐานของประเภทนี้ ${base[input.type]} เหรียญ`,
      `ความต้องการตลาด x${demand[input.type]}`,
      ...breakdown,
      `ราคาที่แนะนำ ${price} เหรียญ`,
    ],
  };
}

app.get("/api/health", (req, res) => {
  res.json({ ok: true, name: "LEVEL UP API" });
});

app.post("/api/auth/register", async (req, res) => {
  const { username, password } = req.body || {};
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(String(username || ""))) {
    return res.status(400).json({ error: "ชื่อผู้ใช้ต้องเป็นตัวอักษรอังกฤษหรือตัวเลข 3-20 ตัว" });
  }
  if (String(password || "").length < 4) {
    return res.status(400).json({ error: "รหัสผ่านต้องมีอย่างน้อย 4 ตัวอักษร" });
  }
  const exists = await env.DB.prepare("SELECT 1 FROM users WHERE username = ?").bind(username).first();
  if (exists) return res.status(409).json({ error: "ชื่อผู้ใช้นี้ถูกใช้แล้ว" });
  const hash = await makePasswordHash(password);
  await env.DB.prepare("INSERT INTO users (username, password_hash, display_name) VALUES (?, ?, ?)")
    .bind(username, hash, username).run();
  const user = await env.DB.prepare("SELECT * FROM users WHERE username = ?").bind(username).first();
  const token = makeToken();
  await env.DB.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)").bind(token, user.id).run();
  res.status(201).json({ token, user: publicUser(user) });
});

app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body || {};
  const user = await env.DB.prepare("SELECT * FROM users WHERE username = ?")
    .bind(String(username || "")).first();
  if (!user) return res.status(401).json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
  const ok = await verifyPassword(String(password || ""), user.password_hash);
  if (!ok) return res.status(401).json({ error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" });
  const token = makeToken();
  await env.DB.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)").bind(token, user.id).run();
  res.json({ token, user: publicUser(user) });
});

app.post("/api/auth/logout", requireAuth, async (req, res) => {
  const token = (req.headers.authorization || "").slice(7);
  await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
  res.status(204).end();
});

app.get("/api/me", requireAuth, async (req, res) => {
  const me = publicUser(req.user);
  const skills = await env.DB.prepare("SELECT COUNT(*) c FROM user_skills WHERE user_id = ?")
    .bind(me.id).first();
  const better = await env.DB.prepare("SELECT COUNT(*) c FROM users WHERE exp > ?")
    .bind(req.user.exp).first();
  const friends = await env.DB.prepare(
    "SELECT COUNT(*) c FROM friends WHERE (user_id = ? OR friend_id = ?) AND status = 'accepted'"
  ).bind(me.id, me.id).first();
  res.json({
    user: me,
    next_level_exp: levelNeed(me.level),
    unlocked_skills: skills.c,
    global_rank: better.c + 1,
    friends: friends.c,
  });
});

app.post("/api/me/onboarding", requireAuth, async (req, res) => {
  const { display_name, birthdate, interests } = req.body || {};
  if (!display_name || String(display_name).trim().length < 2) {
    return res.status(400).json({ error: "กรุณาใส่ชื่อที่แสดง 2 ตัวอักษรขึ้นไป" });
  }
  const b = new Date(String(birthdate || "") + "T00:00:00Z");
  if (!birthdate || Number.isNaN(b.getTime()) || b.getTime() > Date.now()) {
    return res.status(400).json({ error: "กรุณาใส่วันเกิดให้ถูกต้อง" });
  }
  const list = Array.isArray(interests) ? interests.filter((i) => typeof i === "string").slice(0, 7) : [];
  await env.DB.prepare("UPDATE users SET display_name = ?, birthdate = ?, interests = ?, onboarded = 1 WHERE id = ?")
    .bind(String(display_name).trim(), birthdate, JSON.stringify(list), req.user.id).run();
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(req.user.id).first();
  res.json({ user: publicUser(user) });
});

app.put("/api/me", requireAuth, async (req, res) => {
  const { display_name, bio, world_theme } = req.body || {};
  const u = req.user;
  const name = display_name !== undefined ? String(display_name).trim() : u.display_name;
  const newBio = bio !== undefined ? String(bio).slice(0, 300) : u.bio;
  const theme = world_theme !== undefined && THEMES.includes(world_theme) ? world_theme : u.world_theme;
  if (name.length < 2) return res.status(400).json({ error: "ชื่อที่แสดงต้องมี 2 ตัวอักษรขึ้นไป" });
  await env.DB.prepare("UPDATE users SET display_name = ?, bio = ?, world_theme = ? WHERE id = ?")
    .bind(name, newBio, theme, u.id).run();
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(u.id).first();
  res.json({ user: publicUser(user) });
});

app.post("/api/me/password", requireAuth, async (req, res) => {
  const { old_password, new_password } = req.body || {};
  const ok = await verifyPassword(String(old_password || ""), req.user.password_hash);
  if (!ok) return res.status(400).json({ error: "รหัสผ่านเดิมไม่ถูกต้อง" });
  if (String(new_password || "").length < 4) {
    return res.status(400).json({ error: "รหัสผ่านใหม่ต้องมีอย่างน้อย 4 ตัวอักษร" });
  }
  const hash = await makePasswordHash(new_password);
  await env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(hash, req.user.id).run();
  res.json({ ok: true });
});

app.get("/api/quests", requireAuth, async (req, res) => {
  const filter = req.query.filter === "created" ? "created" : "available";
  const type = QUEST_TYPES.includes(req.query.type) ? req.query.type : null;
  const age = ageFrom(req.user.birthdate);
  let sql = `SELECT q.*, u.display_name creator_name, u.username creator_username FROM quests q LEFT JOIN users u ON u.id = q.created_by WHERE 1=1`;
  const binds = [];
  if (filter === "created") {
    sql += " AND q.created_by = ?";
    binds.push(req.user.id);
  }
  if (type) {
    sql += " AND q.type = ?";
    binds.push(type);
  }
  sql += " ORDER BY q.id DESC";
  const rows = await env.DB.prepare(sql).bind(...binds).all();
  const attempts = await env.DB.prepare(
    "SELECT id, quest_id, status FROM attempts WHERE user_id = ?"
  ).bind(req.user.id).all();
  const myMap = {};
  for (const a of attempts.results) myMap[a.quest_id] = a;
  const items = rows.results
    .filter((q) => {
      if (filter !== "available") return true;
      if (age !== null && (age < q.min_age || age > q.max_age)) return false;
      return true;
    })
    .map((q) => ({
      ...q,
      creator_name: q.source === "ai" ? "AI" : (q.creator_name || "AI"),
      my_attempt: myMap[q.id] || null,
    }));
  res.json(items);
});

app.post("/api/quests", requireAuth, async (req, res) => {
  const { title, description, type, difficulty, min_age, max_age } = req.body || {};
  if (!title || String(title).trim().length < 3 || String(title).length > 120) {
    return res.status(400).json({ error: "ชื่อเควสต้องมี 3-120 ตัวอักษร" });
  }
  if (!QUEST_TYPES.includes(type)) return res.status(400).json({ error: "ประเภทเควสไม่ถูกต้อง" });
  if (!DIFFICULTIES.includes(difficulty)) return res.status(400).json({ error: "ระดับความยากไม่ถูกต้อง" });
  const minAge = Math.max(0, Math.min(100, parseInt(min_age, 10) || 0));
  const maxAge = Math.max(minAge, Math.min(120, parseInt(max_age, 10) || 120));
  const source = req.user.role === "admin" ? "admin" : "member";
  const result = await env.DB.prepare(
    "INSERT INTO quests (title, description, type, difficulty, exp_reward, verification, min_age, max_age, created_by, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(
    String(title).trim(),
    String(description || "").slice(0, 1000),
    type,
    difficulty,
    EXP_TABLE[difficulty],
    VERIFY_TABLE[difficulty],
    minAge,
    maxAge,
    req.user.id,
    source
  ).run();
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(result.meta.last_row_id).first();
  res.status(201).json(quest);
});

app.get("/api/quests/:id", requireAuth, async (req, res) => {
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(req.params.id).first();
  if (!quest) return res.status(404).json({ error: "ไม่พบเควสนี้" });
  const creator = quest.created_by
    ? await env.DB.prepare("SELECT display_name, username FROM users WHERE id = ?").bind(quest.created_by).first()
    : null;
  const mine = await env.DB.prepare(
    "SELECT * FROM attempts WHERE user_id = ? AND quest_id = ? ORDER BY id DESC LIMIT 1"
  ).bind(req.user.id, quest.id).first();
  const isOwner = quest.created_by === req.user.id || req.user.role === "admin";
  let pending = [];
  if (isOwner && quest.verification === "evidence") {
    const rows = await env.DB.prepare(
      "SELECT a.*, u.display_name, u.username FROM attempts a JOIN users u ON u.id = a.user_id WHERE a.quest_id = ? AND a.status = 'submitted' ORDER BY a.id"
    ).bind(quest.id).all();
    pending = rows.results;
  }
  res.json({
    quest,
    creator_name: quest.source === "ai" ? "AI" : (creator ? creator.display_name : "AI"),
    creator_username: creator ? creator.username : null,
    my_attempt: mine || null,
    is_owner: isOwner,
    pending,
  });
});

app.post("/api/quests/:id/join", requireAuth, async (req, res) => {
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(req.params.id).first();
  if (!quest) return res.status(404).json({ error: "ไม่พบเควสนี้" });
  const age = ageFrom(req.user.birthdate);
  if (age !== null && (age < quest.min_age || age > quest.max_age)) {
    return res.status(403).json({ error: `เควสนี้สำหรับอายุ ${quest.min_age}-${quest.max_age} ปี` });
  }
  const existing = await env.DB.prepare(
    "SELECT * FROM attempts WHERE user_id = ? AND quest_id = ? AND status IN ('in_progress','submitted','approved')"
  ).bind(req.user.id, quest.id).first();
  if (existing) return res.status(409).json({ error: "คุณรับเควสนี้อยู่แล้ว" });
  await env.DB.prepare("INSERT INTO attempts (user_id, quest_id) VALUES (?, ?)")
    .bind(req.user.id, quest.id).run();
  const attempt = await env.DB.prepare(
    "SELECT * FROM attempts WHERE user_id = ? AND quest_id = ? AND status = 'in_progress' ORDER BY id DESC LIMIT 1"
  ).bind(req.user.id, quest.id).first();
  res.status(201).json(attempt);
});

app.post("/api/quests/:id/submit", requireAuth, async (req, res) => {
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(req.params.id).first();
  if (!quest) return res.status(404).json({ error: "ไม่พบเควสนี้" });
  const attempt = await env.DB.prepare(
    "SELECT * FROM attempts WHERE user_id = ? AND quest_id = ? AND status = 'in_progress' ORDER BY id DESC LIMIT 1"
  ).bind(req.user.id, quest.id).first();
  if (!attempt) return res.status(409).json({ error: "ยังไม่ได้รับเควสนี้ หรือส่งผลไปแล้ว" });
  const evidence = String((req.body || {}).evidence || "").slice(0, 2000);
  let status = "submitted";
  let note = "";
  let expResult = null;
  if (quest.verification === "self") {
    status = "approved";
    note = "ยืนยันด้วยตนเอง";
  } else if (quest.verification === "ai") {
    const result = verifyEvidenceAI(evidence);
    status = result.approve ? "approved" : "rejected";
    note = result.note;
  } else {
    note = "รอผู้สร้างเควสหรือแอดมินตรวจสอบ";
  }
  await env.DB.prepare(
    "UPDATE attempts SET status = ?, evidence = ?, note = ?, submitted_at = ?, decided_at = ? WHERE id = ?"
  ).bind(status, evidence, note, nowSql(), status !== "submitted" ? nowSql() : null, attempt.id).run();
  if (status === "approved") {
    expResult = await awardExp(req.user.id, quest.exp_reward);
    await checkQuestAchievements(req.user.id);
  }
  const updated = await env.DB.prepare("SELECT * FROM attempts WHERE id = ?").bind(attempt.id).first();
  res.json({
    attempt: updated,
    exp_gained: status === "approved" ? quest.exp_reward : 0,
    exp_result: expResult,
    quest_title: quest.title,
  });
});

app.post("/api/quests/:id/abandon", requireAuth, async (req, res) => {
  await env.DB.prepare(
    "DELETE FROM attempts WHERE user_id = ? AND quest_id = ? AND status = 'in_progress'"
  ).bind(req.user.id, req.params.id).run();
  res.status(204).end();
});

app.post("/api/attempts/:id/decision", requireAuth, async (req, res) => {
  const attempt = await env.DB.prepare("SELECT * FROM attempts WHERE id = ?").bind(req.params.id).first();
  if (!attempt) return res.status(404).json({ error: "ไม่พบรายการนี้" });
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(attempt.quest_id).first();
  const isOwner = quest.created_by === req.user.id || req.user.role === "admin";
  if (!isOwner) return res.status(403).json({ error: "เฉพาะผู้สร้างเควสหรือแอดมินเท่านั้น" });
  if (attempt.status !== "submitted") return res.status(409).json({ error: "รายการนี้ไม่ได้อยู่ในสถานะรอตรวจ" });
  const approve = !!(req.body || {}).approve;
  const note = String((req.body || {}).note || "ตรวจสอบโดยผู้สร้างเควส").slice(0, 500);
  const status = approve ? "approved" : "rejected";
  await env.DB.prepare("UPDATE attempts SET status = ?, note = ?, decided_at = ? WHERE id = ?")
    .bind(status, note, nowSql(), attempt.id).run();
  let expResult = null;
  if (approve) {
    expResult = await awardExp(attempt.user_id, quest.exp_reward);
    await checkQuestAchievements(attempt.user_id);
  }
  res.json({ attempt_id: attempt.id, status, exp_result: expResult });
});

app.get("/api/skills", requireAuth, async (req, res) => {
  const skills = await env.DB.prepare("SELECT * FROM skills ORDER BY category, tier, id").all();
  const mine = await env.DB.prepare("SELECT skill_id FROM user_skills WHERE user_id = ?")
    .bind(req.user.id).all();
  const set = new Set(mine.results.map((r) => r.skill_id));
  res.json({
    skill_points: req.user.skill_points,
    skills: skills.results.map((s) => ({ ...s, unlocked: set.has(s.id) })),
  });
});

app.post("/api/skills/:id/unlock", requireAuth, async (req, res) => {
  const skill = await env.DB.prepare("SELECT * FROM skills WHERE id = ?").bind(req.params.id).first();
  if (!skill) return res.status(404).json({ error: "ไม่พบสกิลนี้" });
  const has = await env.DB.prepare(
    "SELECT 1 FROM user_skills WHERE user_id = ? AND skill_id = ?"
  ).bind(req.user.id, skill.id).first();
  if (has) return res.status(409).json({ error: "ปลดล็อกสกิลนี้ไปแล้ว" });
  if (req.user.skill_points < 1) {
    return res.status(400).json({ error: "แต้มสกิลไม่พอ (อัปเลเวลเพื่อรับแต้มเพิ่ม)" });
  }
  if (req.user.level < skill.req_level) {
    return res.status(400).json({ error: `ต้องมีเลเวล ${skill.req_level} ขึ้นไป` });
  }
  if (skill.parent_id) {
    const parent = await env.DB.prepare(
      "SELECT 1 FROM user_skills WHERE user_id = ? AND skill_id = ?"
    ).bind(req.user.id, skill.parent_id).first();
    if (!parent) return res.status(400).json({ error: "ต้องปลดล็อกสกิลก่อนหน้าก่อน" });
  }
  await env.DB.prepare("INSERT INTO user_skills (user_id, skill_id) VALUES (?, ?)")
    .bind(req.user.id, skill.id).run();
  await env.DB.prepare("UPDATE users SET skill_points = skill_points - 1 WHERE id = ?")
    .bind(req.user.id).run();
  const count = await env.DB.prepare("SELECT COUNT(*) c FROM user_skills WHERE user_id = ?")
    .bind(req.user.id).first();
  if (count.c >= 3) await grantAchievement(req.user.id, "skill_3");
  res.json({ ok: true, skill_id: skill.id, skill_points_left: req.user.skill_points - 1 });
});

app.get("/api/posts", requireAuth, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT p.*, u.display_name, u.username, u.level,
      (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id) likes,
      (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) comments
    FROM posts p JOIN users u ON u.id = p.user_id ORDER BY p.id DESC LIMIT 50`
  ).all();
  const mine = await env.DB.prepare("SELECT post_id FROM reactions WHERE user_id = ?")
    .bind(req.user.id).all();
  const liked = new Set(mine.results.map((r) => r.post_id));
  res.json(rows.results.map((p) => ({ ...p, liked_by_me: liked.has(p.id) })));
});

app.post("/api/posts", requireAuth, async (req, res) => {
  const content = String((req.body || {}).content || "").trim();
  if (content.length < 1 || content.length > 500) {
    return res.status(400).json({ error: "โพสต์ต้องมี 1-500 ตัวอักษร" });
  }
  const result = await env.DB.prepare("INSERT INTO posts (user_id, content) VALUES (?, ?)")
    .bind(req.user.id, content).run();
  await grantAchievement(req.user.id, "first_post");
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(result.meta.last_row_id).first();
  res.status(201).json(post);
});

app.post("/api/posts/:id/like", requireAuth, async (req, res) => {
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  const has = await env.DB.prepare(
    "SELECT 1 FROM reactions WHERE post_id = ? AND user_id = ?"
  ).bind(post.id, req.user.id).first();
  if (has) {
    await env.DB.prepare("DELETE FROM reactions WHERE post_id = ? AND user_id = ?")
      .bind(post.id, req.user.id).run();
    return res.json({ liked: false });
  }
  await env.DB.prepare("INSERT INTO reactions (post_id, user_id) VALUES (?, ?)")
    .bind(post.id, req.user.id).run();
  res.json({ liked: true });
});

app.get("/api/posts/:id/comments", requireAuth, async (req, res) => {
  const rows = await env.DB.prepare(
    "SELECT c.*, u.display_name, u.username FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? ORDER BY c.id"
  ).bind(req.params.id).all();
  res.json(rows.results);
});

app.post("/api/posts/:id/comments", requireAuth, async (req, res) => {
  const content = String((req.body || {}).content || "").trim();
  if (content.length < 1 || content.length > 300) {
    return res.status(400).json({ error: "คอมเมนต์ต้องมี 1-300 ตัวอักษร" });
  }
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  const result = await env.DB.prepare("INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)")
    .bind(post.id, req.user.id, content).run();
  const comment = await env.DB.prepare("SELECT * FROM comments WHERE id = ?")
    .bind(result.meta.last_row_id).first();
  res.status(201).json(comment);
});

app.get("/api/users/search", requireAuth, async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 1) return res.json([]);
  const rows = await env.DB.prepare(
    "SELECT id, username, display_name, level FROM users WHERE id != ? AND (username LIKE ? OR display_name LIKE ?) LIMIT 20"
  ).bind(req.user.id, `%${q}%`, `%${q}%`).all();
  const rels = await env.DB.prepare(
    "SELECT * FROM friends WHERE user_id = ? OR friend_id = ?"
  ).bind(req.user.id, req.user.id).all();
  const relMap = {};
  for (const r of rels.results) {
    const other = r.user_id === req.user.id ? r.friend_id : r.user_id;
    relMap[other] = r.user_id === req.user.id ? `out_${r.status}` : `in_${r.status}`;
  }
  res.json(rows.results.map((u) => ({ ...u, relation: relMap[u.id] || "none" })));
});

app.get("/api/friends", requireAuth, async (req, res) => {
  const friends = await env.DB.prepare(
    `SELECT u.id, u.username, u.display_name, u.level FROM users u WHERE u.id IN (
      SELECT friend_id FROM friends WHERE user_id = ? AND status = 'accepted'
      UNION SELECT user_id FROM friends WHERE friend_id = ? AND status = 'accepted'
    )`
  ).bind(req.user.id, req.user.id).all();
  const incoming = await env.DB.prepare(
    `SELECT u.id, u.username, u.display_name, u.level FROM friends f JOIN users u ON u.id = f.user_id
     WHERE f.friend_id = ? AND f.status = 'pending'`
  ).bind(req.user.id).all();
  const outgoing = await env.DB.prepare(
    `SELECT u.id, u.username, u.display_name, u.level FROM friends f JOIN users u ON u.id = f.friend_id
     WHERE f.user_id = ? AND f.status = 'pending'`
  ).bind(req.user.id).all();
  res.json({ friends: friends.results, incoming: incoming.results, outgoing: outgoing.results });
});

app.post("/api/friends/:id", requireAuth, async (req, res) => {
  const target = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(req.params.id).first();
  if (!target) return res.status(404).json({ error: "ไม่พบผู้ใช้นี้" });
  if (target.id === req.user.id) return res.status(400).json({ error: "ไม่สามารถเพิ่มตัวเองเป็นเพื่อนได้" });
  const reverse = await env.DB.prepare(
    "SELECT * FROM friends WHERE user_id = ? AND friend_id = ?"
  ).bind(target.id, req.user.id).first();
  if (reverse && reverse.status === "pending") {
    await env.DB.prepare("UPDATE friends SET status = 'accepted' WHERE user_id = ? AND friend_id = ?")
      .bind(target.id, req.user.id).run();
    await grantAchievement(req.user.id, "first_friend");
    await grantAchievement(target.id, "first_friend");
    return res.json({ status: "accepted" });
  }
  const exists = await env.DB.prepare(
    "SELECT 1 FROM friends WHERE user_id = ? AND friend_id = ?"
  ).bind(req.user.id, target.id).first();
  if (exists) return res.status(409).json({ error: "มีความสัมพันธ์กับผู้ใช้นี้อยู่แล้ว" });
  await env.DB.prepare("INSERT INTO friends (user_id, friend_id) VALUES (?, ?)")
    .bind(req.user.id, target.id).run();
  res.status(201).json({ status: "pending" });
});

app.post("/api/friends/:id/accept", requireAuth, async (req, res) => {
  const row = await env.DB.prepare(
    "SELECT * FROM friends WHERE user_id = ? AND friend_id = ? AND status = 'pending'"
  ).bind(req.params.id, req.user.id).first();
  if (!row) return res.status(404).json({ error: "ไม่พบคำขอเพื่อนนี้" });
  await env.DB.prepare("UPDATE friends SET status = 'accepted' WHERE user_id = ? AND friend_id = ?")
    .bind(req.params.id, req.user.id).run();
  await grantAchievement(req.user.id, "first_friend");
  await grantAchievement(row.user_id, "first_friend");
  res.json({ status: "accepted" });
});

app.post("/api/friends/:id/remove", requireAuth, async (req, res) => {
  await env.DB.prepare(
    "DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)"
  ).bind(req.user.id, req.params.id, req.params.id, req.user.id).run();
  res.status(204).end();
});

app.get("/api/groups", requireAuth, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT g.*, u.display_name creator_name,
      (SELECT COUNT(*) FROM group_members m WHERE m.group_id = g.id) members
    FROM groups g LEFT JOIN users u ON u.id = g.created_by ORDER BY g.id`
  ).all();
  const mine = await env.DB.prepare("SELECT group_id FROM group_members WHERE user_id = ?")
    .bind(req.user.id).all();
  const joined = new Set(mine.results.map((r) => r.group_id));
  res.json(rows.results.map((g) => ({ ...g, joined_by_me: joined.has(g.id) })));
});

app.post("/api/groups", requireAuth, async (req, res) => {
  const name = String((req.body || {}).name || "").trim();
  const description = String((req.body || {}).description || "").slice(0, 300);
  if (name.length < 3 || name.length > 60) return res.status(400).json({ error: "ชื่อกลุ่มต้องมี 3-60 ตัวอักษร" });
  const result = await env.DB.prepare("INSERT INTO groups (name, description, created_by) VALUES (?, ?, ?)")
    .bind(name, description, req.user.id).run();
  await env.DB.prepare("INSERT INTO group_members (group_id, user_id) VALUES (?, ?)")
    .bind(result.meta.last_row_id, req.user.id).run();
  res.status(201).json({ ok: true });
});

app.post("/api/groups/:id/join", requireAuth, async (req, res) => {
  const group = await env.DB.prepare("SELECT * FROM groups WHERE id = ?").bind(req.params.id).first();
  if (!group) return res.status(404).json({ error: "ไม่พบกลุ่มนี้" });
  const has = await env.DB.prepare(
    "SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?"
  ).bind(group.id, req.user.id).first();
  if (has) {
    await env.DB.prepare("DELETE FROM group_members WHERE group_id = ? AND user_id = ?")
      .bind(group.id, req.user.id).run();
    return res.json({ joined: false });
  }
  await env.DB.prepare("INSERT INTO group_members (group_id, user_id) VALUES (?, ?)")
    .bind(group.id, req.user.id).run();
  res.json({ joined: true });
});

app.get("/api/leaderboard", requireAuth, async (req, res) => {
  const global = await env.DB.prepare(
    "SELECT id, username, display_name, level, exp FROM users ORDER BY exp DESC, id LIMIT 20"
  ).all();
  const skill = await env.DB.prepare(
    `SELECT u.id, u.username, u.display_name, u.level, COUNT(*) skills
    FROM user_skills us JOIN users u ON u.id = us.user_id GROUP BY u.id ORDER BY skills DESC, u.id LIMIT 20`
  ).all();
  const community = await env.DB.prepare(
    `SELECT u.id, u.username, u.display_name, u.level,
      (SELECT COUNT(*) FROM posts WHERE user_id = u.id) * 3
      + (SELECT COUNT(*) FROM comments WHERE post_id IN (SELECT id FROM posts WHERE user_id = u.id))
      + (SELECT COUNT(*) FROM reactions WHERE post_id IN (SELECT id FROM posts WHERE user_id = u.id)) * 2 AS score
    FROM users u ORDER BY score DESC, u.id LIMIT 20`
  ).all();
  const better = await env.DB.prepare("SELECT COUNT(*) c FROM users WHERE exp > ?")
    .bind(req.user.exp).first();
  res.json({
    global: global.results,
    skill: skill.results,
    community: community.results,
    my_global_rank: better.c + 1,
  });
});

app.get("/api/products", requireAuth, async (req, res) => {
  const q = String(req.query.q || "").trim();
  const type = PRODUCT_TYPES.includes(req.query.type) ? req.query.type : null;
  let sql = `SELECT p.*, u.display_name seller_name, u.username seller_username, u.level seller_level,
    (SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = p.id) rating,
    (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) reviews,
    (SELECT COUNT(*) FROM purchases x WHERE x.product_id = p.id) sold
  FROM products p JOIN users u ON u.id = p.seller_id WHERE p.status = 'active'`;
  const binds = [];
  if (q) {
    sql += " AND p.title LIKE ?";
    binds.push(`%${q}%`);
  }
  if (type) {
    sql += " AND p.type = ?";
    binds.push(type);
  }
  sql += " ORDER BY p.id DESC";
  const rows = await env.DB.prepare(sql).bind(...binds).all();
  res.json(rows.results);
});

app.post("/api/products/evaluate", requireAuth, async (req, res) => {
  const input = req.body || {};
  const title = String(input.title || "").trim();
  const desc = String(input.description || "").trim();
  if (title.length < 3) return res.status(400).json({ error: "กรุณาใส่ชื่อสินค้าก่อน" });
  if (!PRODUCT_TYPES.includes(input.type)) return res.status(400).json({ error: "ประเภทสินค้าไม่ถูกต้อง" });
  if (desc.length < 50) {
    return res.status(400).json({ error: "คำอธิบายต้องมีอย่างน้อย 50 ตัวอักษร เพื่อให้ AI ประเมินคุณภาพได้" });
  }
  const result = evaluateProductAI(input, req.user.level);
  res.json(result);
});

app.post("/api/products", requireAuth, async (req, res) => {
  const input = req.body || {};
  const title = String(input.title || "").trim();
  const desc = String(input.description || "").trim();
  const outline = String(input.outline || "").slice(0, 1000);
  if (title.length < 3 || title.length > 120) return res.status(400).json({ error: "ชื่อสินค้าต้องมี 3-120 ตัวอักษร" });
  if (!PRODUCT_TYPES.includes(input.type)) return res.status(400).json({ error: "ประเภทสินค้าไม่ถูกต้อง" });
  if (desc.length < 50) return res.status(400).json({ error: "คำอธิบายต้องมีอย่างน้อย 50 ตัวอักษร" });
  const price = Math.max(50, Math.min(2000, parseInt(input.price, 10) || 50));
  const result = await env.DB.prepare(
    "INSERT INTO products (seller_id, title, type, description, outline, price) VALUES (?, ?, ?, ?, ?, ?)"
  ).bind(req.user.id, title, input.type, desc, outline, price).run();
  const product = await env.DB.prepare("SELECT * FROM products WHERE id = ?")
    .bind(result.meta.last_row_id).first();
  res.status(201).json(product);
});

app.get("/api/products/mine", requireAuth, async (req, res) => {
  const products = await env.DB.prepare(
    `SELECT p.*, (SELECT COUNT(*) FROM purchases x WHERE x.product_id = p.id) sold,
      (SELECT COALESCE(SUM(price_paid), 0) FROM purchases x WHERE x.product_id = p.id) revenue,
      (SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = p.id) rating
    FROM products p WHERE p.seller_id = ? ORDER BY p.id DESC`
  ).bind(req.user.id).all();
  const sales = await env.DB.prepare(
    `SELECT x.*, p.title FROM purchases x JOIN products p ON p.id = x.product_id
     WHERE p.seller_id = ? ORDER BY x.id DESC LIMIT 50`
  ).bind(req.user.id).all();
  const reviews = await env.DB.prepare(
    `SELECT r.*, p.title, u.display_name FROM reviews r
     JOIN products p ON p.id = r.product_id JOIN users u ON u.id = r.user_id
     WHERE p.seller_id = ? ORDER BY r.id DESC LIMIT 50`
  ).bind(req.user.id).all();
  res.json({ products: products.results, sales: sales.results, reviews: reviews.results });
});

app.get("/api/purchases", requireAuth, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT x.*, p.title, p.type, p.status, u.display_name seller_name FROM purchases x
    JOIN products p ON p.id = x.product_id JOIN users u ON u.id = p.seller_id
    WHERE x.buyer_id = ? ORDER BY x.id DESC`
  ).bind(req.user.id).all();
  res.json(rows.results);
});

app.get("/api/products/:id", requireAuth, async (req, res) => {
  const product = await env.DB.prepare(
    `SELECT p.*, u.display_name seller_name, u.username seller_username, u.level seller_level,
      (SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = p.id) rating,
      (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) reviews,
      (SELECT COUNT(*) FROM purchases x WHERE x.product_id = p.id) sold
    FROM products p JOIN users u ON u.id = p.seller_id WHERE p.id = ?`
  ).bind(req.params.id).first();
  if (!product || product.status !== "active") return res.status(404).json({ error: "ไม่พบสินค้านี้" });
  const reviews = await env.DB.prepare(
    `SELECT r.*, u.display_name, u.username FROM reviews r JOIN users u ON u.id = r.user_id
     WHERE r.product_id = ? ORDER BY r.id DESC`
  ).bind(product.id).all();
  const myPurchase = await env.DB.prepare(
    "SELECT license_type, price_paid, created_at FROM purchases WHERE product_id = ? AND buyer_id = ? ORDER BY id DESC"
  ).bind(product.id, req.user.id).all();
  res.json({ product, reviews: reviews.results, my_purchases: myPurchase.results });
});

app.post("/api/products/:id/purchase", requireAuth, async (req, res) => {
  const product = await env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(req.params.id).first();
  if (!product || product.status !== "active") return res.status(404).json({ error: "ไม่พบสินค้านี้" });
  const license = String((req.body || {}).license || "");
  if (!LICENSES[license]) return res.status(400).json({ error: "ประเภทสัญญาอนุญาตไม่ถูกต้อง" });
  if (product.seller_id === req.user.id) return res.status(400).json({ error: "ไม่สามารถซื้อสินค้าของตัวเองได้" });
  const price = Math.round(product.price * LICENSES[license]);
  if (req.user.coins < price) {
    return res.status(400).json({ error: `เหรียญไม่พอ ต้องใช้ ${price} เหรียญ (มีอยู่ ${req.user.coins})` });
  }
  const dup = await env.DB.prepare(
    "SELECT 1 FROM purchases WHERE product_id = ? AND buyer_id = ? AND license_type = ?"
  ).bind(product.id, req.user.id, license).first();
  if (dup) return res.status(409).json({ error: "คุณซื้อสินค้านี้ด้วยสัญญานี้ไปแล้ว" });
  await env.DB.prepare(
    "INSERT INTO purchases (product_id, buyer_id, license_type, price_paid) VALUES (?, ?, ?, ?)"
  ).bind(product.id, req.user.id, license, price).run();
  await env.DB.prepare("UPDATE users SET coins = coins - ? WHERE id = ?").bind(price, req.user.id).run();
  await env.DB.prepare("UPDATE users SET coins = coins + ? WHERE id = ?").bind(price, product.seller_id).run();
  await env.DB.prepare("INSERT INTO transactions (user_id, amount, reason) VALUES (?, ?, ?)")
    .bind(req.user.id, -price, `ซื้อ: ${product.title}`).run();
  await env.DB.prepare("INSERT INTO transactions (user_id, amount, reason) VALUES (?, ?, ?)")
    .bind(product.seller_id, price, `ขาย: ${product.title}`).run();
  await grantAchievement(req.user.id, "first_purchase");
  await grantAchievement(product.seller_id, "first_sale");
  res.status(201).json({ ok: true, price_paid: price, license });
});

app.post("/api/products/:id/reviews", requireAuth, async (req, res) => {
  const product = await env.DB.prepare("SELECT * FROM products WHERE id = ?").bind(req.params.id).first();
  if (!product) return res.status(404).json({ error: "ไม่พบสินค้านี้" });
  const bought = await env.DB.prepare(
    "SELECT 1 FROM purchases WHERE product_id = ? AND buyer_id = ?"
  ).bind(product.id, req.user.id).first();
  if (!bought) return res.status(403).json({ error: "รีวิวได้เฉพาะสินค้าที่เคยซื้อ" });
  const rating = parseInt((req.body || {}).rating, 10);
  const comment = String((req.body || {}).comment || "").slice(0, 300);
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ error: "คะแนนต้องเป็น 1-5" });
  await env.DB.prepare(
    "INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?) ON CONFLICT (product_id, user_id) DO UPDATE SET rating = excluded.rating, comment = excluded.comment"
  ).bind(product.id, req.user.id, rating, comment).run();
  res.status(201).json({ ok: true });
});

app.get("/api/wallet", requireAuth, async (req, res) => {
  const month = nowMonth();
  const tx = await env.DB.prepare(
    "SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 50"
  ).bind(req.user.id).all();
  const approvedThisMonth = await env.DB.prepare(
    "SELECT COUNT(*) c FROM attempts WHERE user_id = ? AND status = 'approved' AND substr(decided_at, 1, 7) = ?"
  ).bind(req.user.id, month).first();
  const claimedThisMonth = await env.DB.prepare(
    "SELECT 1 FROM transactions WHERE user_id = ? AND reason = 'รางวัลรายเดือน' AND substr(created_at, 1, 7) = ?"
  ).bind(req.user.id, month).first();
  const claimedAnniversary = await env.DB.prepare(
    "SELECT 1 FROM transactions WHERE user_id = ? AND reason = 'รางวัลครบรอบ 1 ปี'"
  ).bind(req.user.id).first();
  const joined = new Date((req.user.created_at || "") + "Z");
  const days = Number.isNaN(joined.getTime()) ? 0 : Math.floor((Date.now() - joined.getTime()) / 86400000);
  res.json({
    balance: req.user.coins,
    transactions: tx.results,
    monthly: {
      approved_this_month: approvedThisMonth.c,
      required: MONTHLY_MIN_QUESTS,
      eligible: approvedThisMonth.c >= MONTHLY_MIN_QUESTS && !claimedThisMonth,
      claimed: !!claimedThisMonth,
    },
    anniversary: {
      days_since_join: days,
      required_days: ANNIVERSARY_DAYS,
      eligible: days >= ANNIVERSARY_DAYS && !claimedAnniversary,
      claimed: !!claimedAnniversary,
    },
  });
});

app.post("/api/wallet/claim/monthly", requireAuth, async (req, res) => {
  const month = nowMonth();
  const approved = await env.DB.prepare(
    "SELECT COUNT(*) c FROM attempts WHERE user_id = ? AND status = 'approved' AND substr(decided_at, 1, 7) = ?"
  ).bind(req.user.id, month).first();
  if (approved.c < MONTHLY_MIN_QUESTS) {
    return res.status(400).json({
      error: `ต้องทำเควสผ่านอย่างน้อย ${MONTHLY_MIN_QUESTS} อันในเดือนนี้ (ตอนนี้ ${approved.c})`,
    });
  }
  const claimed = await env.DB.prepare(
    "SELECT 1 FROM transactions WHERE user_id = ? AND reason = 'รางวัลรายเดือน' AND substr(created_at, 1, 7) = ?"
  ).bind(req.user.id, month).first();
  if (claimed) return res.status(409).json({ error: "รับรางวัลรายเดือนของเดือนนี้ไปแล้ว" });
  const amount = MONTHLY_BASE + Math.min(approved.c * MONTHLY_BONUS_PER_QUEST, MONTHLY_BONUS_MAX);
  await grantCoins(req.user.id, amount, "รางวัลรายเดือน");
  await grantAchievement(req.user.id, "monthly_claim");
  res.json({ amount });
});

app.post("/api/wallet/claim/anniversary", requireAuth, async (req, res) => {
  const joined = new Date((req.user.created_at || "") + "Z");
  const days = Number.isNaN(joined.getTime()) ? 0 : Math.floor((Date.now() - joined.getTime()) / 86400000);
  if (days < ANNIVERSARY_DAYS) {
    return res.status(400).json({ error: `ต้องเป็นสมาชิกครบ ${ANNIVERSARY_DAYS} วัน (ตอนนี้ ${days} วัน)` });
  }
  const claimed = await env.DB.prepare(
    "SELECT 1 FROM transactions WHERE user_id = ? AND reason = 'รางวัลครบรอบ 1 ปี'"
  ).bind(req.user.id).first();
  if (claimed) return res.status(409).json({ error: "รับรางวัลครบรอบไปแล้ว" });
  await grantCoins(req.user.id, ANNIVERSARY_REWARD, "รางวัลครบรอบ 1 ปี");
  res.json({ amount: ANNIVERSARY_REWARD });
});

app.get("/api/achievements", requireAuth, async (req, res) => {
  const all = await env.DB.prepare("SELECT * FROM achievements ORDER BY id").all();
  const mine = await env.DB.prepare(
    "SELECT achievement_id, earned_at FROM user_achievements WHERE user_id = ?"
  ).bind(req.user.id).all();
  const map = {};
  for (const m of mine.results) map[m.achievement_id] = m.earned_at;
  res.json(all.results.map((a) => ({ ...a, earned_at: map[a.id] || null })));
});

app.get("/api/companion", requireAuth, async (req, res) => {
  const rows = await env.DB.prepare(
    "SELECT * FROM companion_messages WHERE user_id = ? ORDER BY id DESC LIMIT 60"
  ).bind(req.user.id).all();
  res.json(rows.results.reverse());
});

async function companionReply(user, message) {
  const text = String(message || "").trim();
  const lower = text.toLowerCase();
  const u = publicUser(user);
  if (/เควส/.test(text)) {
    const age = u.age;
    const rows = await env.DB.prepare(
      `SELECT q.* FROM quests q WHERE q.id NOT IN (
        SELECT quest_id FROM attempts WHERE user_id = ? AND status IN ('in_progress','submitted','approved')
      ) ORDER BY q.id LIMIT 6`
    ).bind(user.id).all();
    const list = rows.results
      .filter((q) => age === null || (age >= q.min_age && age <= q.max_age))
      .slice(0, 3)
      .map((q) => `- ${q.title} (${q.exp_reward} EXP)`)
      .join("\n");
    return {
      agent: "quest",
      content: `เควสที่เหมาะกับคุณตอนนี้:\n${list || "คุณรับเควสที่เหมาะสุดไปหมดแล้ว ลองสร้างเควสของตัวเองดูสิ"}\nเปิดหน้าศูนย์เควสเพื่อรับได้เลย`,
    };
  }
  if (/สกิล|ต้นไม้/.test(text)) {
    const rows = await env.DB.prepare(
      `SELECT s.* FROM skills s WHERE s.id NOT IN (SELECT skill_id FROM user_skills WHERE user_id = ?)
       AND s.req_level <= ? AND (s.parent_id IS NULL OR s.parent_id IN (SELECT skill_id FROM user_skills WHERE user_id = ?))
       ORDER BY s.tier LIMIT 3`
    ).bind(user.id, u.level, user.id).all();
    const list = rows.results.map((s) => `- ${s.name} (${s.category})`).join("\n");
    return {
      agent: "skill",
      content: `คุณมี ${u.skill_points} แต้มสกิล และเลเวล ${u.level}\nสกิลที่ปลดล็อกได้ตอนนี้:\n${list || "ยังไม่มีสกิลที่ปลดล็อกได้ ลองอัปเลเวลก่อนนะ"}`,
    };
  }
  if (/เลเวล|exp|เอ็กซ์/.test(lower)) {
    const remaining = Math.max(1, Math.ceil((levelNeed(u.level) - u.exp) / 50));
    return {
      agent: "progression",
      content: `ตอนนี้คุณเลเวล ${u.level} มี EXP ${u.exp}/${levelNeed(u.level)}\nทำเควสง่าย ๆ อีกประมาณ ${remaining} อันก็อัปเลเวลแล้ว อัป 1 เลเวลได้ 1 แต้มสกิล`,
    };
  }
  if (/เหรียญ|เงิน|กระเป๋า|รายเดือน|ครบรอบ/.test(text)) {
    const month = nowMonth();
    const approved = await env.DB.prepare(
      "SELECT COUNT(*) c FROM attempts WHERE user_id = ? AND status = 'approved' AND substr(decided_at, 1, 7) = ?"
    ).bind(user.id, month).first();
    return {
      agent: "economy",
      content: `ยอดเหรียญของคุณ: ${u.coins} เหรียญ\nกติกา: ทำเควสได้ EXP อย่างเดียว ไม่ได้เหรียญ รางวัลเหรียญมาจากรางวัลรายเดือน (ทำเควสผ่าน 3 อันต่อเดือน = 300 เหรียญ + โบนัสจาก AI สูงสุด 200) และรางวัลครบรอบ 1 ปี (1,000 เหรียญ)\nเดือนนี้คุณผ่านไปแล้ว ${approved.c}/3 เควส`,
    };
  }
  if (/ขาย|ราคา|ตั้งราคา|มาร์เก็ต/.test(text)) {
    return {
      agent: "marketplace",
      content: `อยากขายความรู้ใช่ไหม? ขั้นตอนมีแค่ 3 ขั้น:\n1. เตรียมชื่อ คำอธิบาย (อย่างน้อย 50 ตัวอักษร) และเค้าโครงเนื้อหา\n2. ให้ AI ประเมินราคา (ดูจากคุณภาพ ความครบถ้วน ความต้องการตลาด)\n3. ตั้งขายแล้วรอรายได้\nผู้ซื้อเลือกสัญญาได้ 4 แบบ ตั้งแต่ใช้ส่วนตัว (ราคาปกติ) ถึง Extended (x5)`,
    };
  }
  if (/เพื่อน|ชุมชน|กลุ่ม/.test(text)) {
    const groups = await env.DB.prepare("SELECT COUNT(*) c FROM groups").first();
    return {
      agent: "community",
      content: `ชุมชนตอนนี้มี ${groups.c} กลุ่ม\nลองไปหน้าชุมชนเพื่อเพิ่มเพื่อน โพสต์เรื่องราว หรือเข้ากลุ่มที่สนใจ การมีส่วนร่วมช่วยเพิ่มยศชุมชนของคุณด้วยนะ`,
    };
  }
  if (/เรียน|คอร์ส|อยากรู้/.test(text)) {
    const courses = await env.DB.prepare(
      "SELECT title, price FROM products WHERE type IN ('course','ebook','guide') AND status = 'active' ORDER BY id DESC LIMIT 3"
    ).all();
    const list = courses.results.map((c) => `- ${c.title} (${c.price} เหรียญ)`).join("\n");
    return {
      agent: "learning",
      content: `แนะนำเนื้อหาเรียนรู้จากมาร์เก็ตเพลส:\n${list || "ยังไม่มีคอร์สตอนนี้"}\nหรือลองเควสประเภทการเรียนรู้ในศูนย์เควสก็ได้ ได้ทั้งความรู้และ EXP`,
    };
  }
  if (/ตรวจ|ยืนยัน|หลักฐาน/.test(text)) {
    return {
      agent: "verification",
      content: `กติกาการยืนยันเควส:\n- เควสง่าย = ยืนยันด้วยตัวเองได้เลย\n- เควสกลาง = ส่งหลักฐานให้ผู้สร้างเควสหรือแอดมินตรวจ\n- เควสยาก = AI ตรวจทันทีที่ส่ง เขียนหลักฐานให้ละเอียด มีตัวเลข อย่างน้อย 80 ตัวอักษร จะได้ผ่านแน่นอน`,
    };
  }
  if (/สวัสดี|hello|hi|ใคร|เป็นไง/.test(lower)) {
    return {
      agent: "companion",
      content: `สวัสดีจ้า ฉันคือ Nova คอมพาเนียนของคุณ ${u.display_name}\nวันนี้คุณเลเวล ${u.level} มี ${u.coins} เหรียญ และ ${u.skill_points} แต้มสกิล\nถามฉันได้เรื่อง เควส สกิล เลเวล เหรียญ มาร์เก็ตเพลส หรือชุมชน ตลอด 24 ชั่วโมงเลย`,
    };
  }
  return {
    agent: "companion",
    content: `ฉันคือ Nova ผู้ช่วยของนักผจญภัย\nลองถามเรื่องนี้ดูสิ:\n- "แนะนำเควสหน่อย"\n- "สกิลไหนปลดล็อกได้บ้าง"\n- "ทำยังไงให้มีเหรียญ"\n- "อยากขายคอร์สต้องทำยังไง"\nตอนนี้คุณเลเวล ${u.level} EXP ${u.exp}/${levelNeed(u.level)} อย่าลืมรับเควสวันนี้นะ`,
  };
}

app.post("/api/companion", requireAuth, async (req, res) => {
  const message = String((req.body || {}).message || "").trim();
  if (message.length < 1 || message.length > 500) {
    return res.status(400).json({ error: "ข้อความต้องมี 1-500 ตัวอักษร" });
  }
  await env.DB.prepare("INSERT INTO companion_messages (user_id, sender, content) VALUES (?, 'user', ?)")
    .bind(req.user.id, message).run();
  const reply = await companionReply(req.user, message);
  await env.DB.prepare("INSERT INTO companion_messages (user_id, sender, agent, content) VALUES (?, 'nova', ?, ?)")
    .bind(req.user.id, reply.agent, reply.content).run();
  res.json(reply);
});

app.get("/api/admin/stats", requireAuth, requireAdmin, async (req, res) => {
  const one = async (sql) => (await env.DB.prepare(sql).first()).c;
  res.json({
    users: await one("SELECT COUNT(*) c FROM users"),
    quests: await one("SELECT COUNT(*) c FROM quests"),
    attempts_pending: await one("SELECT COUNT(*) c FROM attempts WHERE status = 'submitted'"),
    attempts_approved: await one("SELECT COUNT(*) c FROM attempts WHERE status = 'approved'"),
    products: await one("SELECT COUNT(*) c FROM products WHERE status = 'active'"),
    purchases: await one("SELECT COUNT(*) c FROM purchases"),
    posts: await one("SELECT COUNT(*) c FROM posts"),
    coins_total: await one("SELECT COALESCE(SUM(coins), 0) c FROM users"),
  });
});

app.get("/api/admin/attempts", requireAuth, requireAdmin, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT a.*, q.title quest_title, q.exp_reward, u.display_name, u.username
    FROM attempts a JOIN quests q ON q.id = a.quest_id JOIN users u ON u.id = a.user_id
    WHERE a.status = 'submitted' ORDER BY a.id`
  ).all();
  res.json(rows.results);
});

app.get("/api/admin/users", requireAuth, requireAdmin, async (req, res) => {
  const rows = await env.DB.prepare(
    "SELECT id, username, display_name, role, level, exp, coins, created_at FROM users ORDER BY id"
  ).all();
  res.json(rows.results);
});

app.post("/api/admin/users/:id/grant", requireAuth, requireAdmin, async (req, res) => {
  const target = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(req.params.id).first();
  if (!target) return res.status(404).json({ error: "ไม่พบผู้ใช้นี้" });
  const amount = parseInt((req.body || {}).amount, 10);
  if (!(amount >= 1 && amount <= 10000)) return res.status(400).json({ error: "จำนวนเหรียญต้องเป็น 1-10000" });
  const reason = `แอดมินมอบเหรียญ: ${String((req.body || {}).reason || "-").slice(0, 100)}`;
  await grantCoins(target.id, amount, reason);
  res.json({ ok: true, amount });
});

app.post("/api/admin/users/:id/role", requireAuth, requireAdmin, async (req, res) => {
  const role = (req.body || {}).role === "admin" ? "admin" : "user";
  await env.DB.prepare("UPDATE users SET role = ? WHERE id = ?").bind(role, req.params.id).run();
  res.json({ ok: true, role });
});

app.get("/api/admin/products", requireAuth, requireAdmin, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT p.*, u.display_name seller_name, (SELECT COUNT(*) FROM purchases x WHERE x.product_id = p.id) sold
    FROM products p JOIN users u ON u.id = p.seller_id ORDER BY p.id`
  ).all();
  res.json(rows.results);
});

app.post("/api/admin/products/:id/remove", requireAuth, requireAdmin, async (req, res) => {
  await env.DB.prepare("UPDATE products SET status = 'removed' WHERE id = ?").bind(req.params.id).run();
  res.json({ ok: true });
});

app.use("/api", (req, res) => {
  res.status(404).json({ error: "ไม่พบ API นี้" });
});

app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "รูปแบบ JSON ไม่ถูกต้อง" });
  }
  console.error(err);
  res.status(500).json({ error: "เกิดข้อผิดพลาดในเซิร์ฟเวอร์" });
});

createServer(app).listen(8080);
export default httpServerHandler({ port: 8080 });
