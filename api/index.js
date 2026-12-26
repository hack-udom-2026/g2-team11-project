import express from "express";
import { createServer } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";
import {
  CURRENCY,
  PROGRESSION,
  levelNeed,
  applyLevelGain,
  QUEST_EXP,
  DIFFICULTIES,
  verifyMethodFor,
  normalizeVerifyMethod,
  isXenSourceAllowed,
  XEN_LIMITS,
  XEN_MONTHLY,
  XEN_ANNIVERSARY,
  KEYS,
} from "./config.js";

const app = express();
app.use(express.json());

// routes here, all under /api/

const QUEST_TYPES = ["daily", "learning", "skill", "life", "challenge", "longterm"];
const QUEST_STRUCTURES = ["main", "side", "special", "boss"];
const QUEST_DURATIONS = ["daily", "weekly", "long_term"];
const SKILL_DOMAINS = ["life", "academic", "professional", "business", "creative", "technology", "social"];
const KNOWLEDGE_DOMAINS = SKILL_DOMAINS;
const GENS = [
  { gen: 1, name: "FOUNDATION", label: "ปูรากฐาน", min: 6, max: 12 },
  { gen: 2, name: "DISCOVERY", label: "สำรวจตัวตน", min: 13, max: 17 },
  { gen: 3, name: "DEVELOPMENT", label: "พัฒนาตัวเอง", min: 18, max: 22 },
  { gen: 4, name: "INDEPENDENCE", label: "อยู่อย่างอิสระ", min: 23, max: 29 },
  { gen: 5, name: "MASTERY", label: "เชี่ยวชาญ", min: 30, max: 44 },
  { gen: 6, name: "LEGACY", label: "ส่งต่อความรู้", min: 45, max: 120 },
];
const GEN_PREVIEWS = {
  gen_alpha: { label: "Gen Alpha", min: 6, max: 12 },
  gen_z: { label: "Gen Z", min: 13, max: 27 },
  gen_y: { label: "Gen Y", min: 28, max: 43 },
  gen_x: { label: "Gen X", min: 44, max: 59 },
  boomer: { label: "Boomer", min: 60, max: 120 },
};

function genOf(age) {
  if (age === null || age === undefined) return null;
  return GENS.find((g) => age >= g.min && age <= g.max) || null;
}

function normalizeGenPreview(raw) {
  const key = String(raw || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const aliases = {
    gen_alpha: "gen_alpha", genalpha: "gen_alpha",
    gen_z: "gen_z", genz: "gen_z",
    gen_y: "gen_y", geny: "gen_y",
    gen_x: "gen_x", genx: "gen_x",
    boomer: "boomer",
  };
  const k = aliases[key];
  return k && GEN_PREVIEWS[k] ? k : null;
}

function genTagsFromAgeRange(minAge, maxAge) {
  const lo = Number(minAge) || 0;
  const hi = Number(maxAge) || 120;
  return Object.keys(GEN_PREVIEWS)
    .filter((k) => GEN_PREVIEWS[k].min <= hi && GEN_PREVIEWS[k].max >= lo)
    .join(",");
}

function parseCsvList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  return String(value || "").split(",").map((v) => v.trim()).filter(Boolean);
}

const SEED_QUESTS = [
  { id: 1, title: "อ่านหนังสือ 30 นาที", description: "เลือกหนังสือที่ชอบแล้วอ่านต่อเนื่อง 30 นาที จด 3 ประโยคที่ได้เรียนรู้", type: "daily", difficulty: "easy", structure: "side", duration: "daily", domain: "academic", gen_tags: "gen_alpha,gen_z,gen_y" },
  { id: 2, title: "ทบทวนบทเรียน 1 ชั่วโมง", description: "เปิดสมุดหรือชีทวิชาที่ยากที่สุด ทบทวนต่อเนื่อง 1 ชั่วโมง แล้วเขียนสรุปสั้น ๆ", type: "learning", difficulty: "medium", structure: "side", duration: "weekly", domain: "academic", gen_tags: "gen_z,gen_y" },
  { id: 3, title: "ท่องคำศัพท์ภาษาอังกฤษ 20 คำ", description: "ท่องคำศัพท์ใหม่ 20 คำ แล้วแต่งประโยคของตัวเอง 3 ประโยค", type: "learning", difficulty: "easy", structure: "side", duration: "daily", domain: "academic", gen_tags: "gen_alpha,gen_z" },
  { id: 4, title: "สรุปความรู้ 1 หัวข้อเป็นโน้ตของตัวเอง", description: "เลือกหัวข้อที่อยากรู้ ศึกษาจากอย่างน้อย 2 แหล่ง แล้วเขียนสรุปด้วยภาษาตัวเองพร้อมตัวอย่าง", type: "learning", difficulty: "medium", structure: "main", duration: "weekly", domain: "academic", gen_tags: "gen_z,gen_y,gen_x" },
  { id: 5, title: "อ่านจบหนังสือ 1 เล่มใน 30 วัน", description: "เลือกหนังสือ 1 เล่ม วางแผนอ่านให้จบภายใน 30 วัน แนบชื่อเล่มและบทเรียนสำคัญที่ได้", type: "longterm", difficulty: "hard", structure: "boss", duration: "long_term", domain: "academic", gen_tags: "gen_y,gen_x,boomer" },
  { id: 6, title: "ดื่มน้ำให้ครบ 8 แก้ว", description: "ดื่มน้ำให้ครบ 8 แก้วภายในวันนี้ จดเวลาที่ดื่มเพื่อติดตามนิสัย", type: "daily", difficulty: "easy", structure: "side", duration: "daily", domain: "life", gen_tags: "gen_alpha,gen_z,gen_y" },
  { id: 7, title: "จัดโต๊ะทำงานให้โล่ง 10 นาที", description: "เก็บของบนโต๊ะทำงานหรือโต๊ะเรียนให้เป็นระเบียบ ใช้เวลา 10 นาที แล้วถ่ายรูปก่อน-หลัง", type: "life", difficulty: "easy", structure: "side", duration: "daily", domain: "life", gen_tags: "gen_alpha,gen_z,gen_x" },
  { id: 8, title: "ทำอาหาร 1 เมนูด้วยตัวเอง", description: "ลงมือทำอาหาร 1 เมนูตั้งแต่เตรียมวัตถุดิบจนเสร็จ แล้วเล่าว่าทำอย่างไร", type: "life", difficulty: "medium", structure: "side", duration: "weekly", domain: "life", gen_tags: "gen_y,gen_x,boomer" },
  { id: 9, title: "ช่วยงานบ้านต่อเนื่อง 7 วัน", description: "เลือกงานบ้าน 1 อย่างแล้วทำทุกวัน 7 วัน จดบันทึกว่าทำวันไหนบ้าง", type: "longterm", difficulty: "medium", structure: "main", duration: "weekly", domain: "life", gen_tags: "gen_alpha,gen_x,boomer" },
  { id: 10, title: "นอนหลับสม่ำเสมอ 7 คืนติดต่อกัน", description: "เข้านอนและตื่นเวลาเดียวกัน 7 คืนติดต่อกัน บันทึกเวลาเข้านอนและความรู้สึกหลังตื่น", type: "longterm", difficulty: "hard", structure: "main", duration: "long_term", domain: "life", gen_tags: "gen_alpha,gen_z,gen_y,gen_x,boomer" },
  { id: 11, title: "เขียนอีเมลขอความร่วมมือ 1 ฉบับ", description: "ร่างอีเมลหรือข้อความขอความร่วมมือจากครู เพื่อนร่วมงาน หรือผู้เชี่ยวชาญอย่างสุภาพและชัดเจน", type: "skill", difficulty: "easy", structure: "side", duration: "weekly", domain: "professional", gen_tags: "gen_z,gen_y,gen_x" },
  { id: 12, title: "อัปเดตเรซูเม่หรือโปรไฟล์ทำงาน", description: "เพิ่มประสบการณ์ ทักษะ หรือผลงานล่าสุดลงเรซูเม่หรือโปรไฟล์ทำงานให้เป็นปัจจุบัน", type: "skill", difficulty: "medium", structure: "side", duration: "weekly", domain: "professional", gen_tags: "gen_z,gen_y,gen_x" },
  { id: 13, title: "ซ้อมนำเสนองาน 3 นาที", description: "เตรียมสไลด์หรือโน้ต 1 หน้า แล้วซ้อมพูดนำเสนอ 3 นาที อัดคลิปหรือจับเวลาเพื่อตรวจความชัดเจน", type: "skill", difficulty: "medium", structure: "side", duration: "weekly", domain: "professional", gen_tags: "gen_y,gen_x,gen_z" },
  { id: 14, title: "ขอฟีดแบ็กงาน 1 ชิ้นจากคนรอบตัว", description: "ส่งงาน 1 ชิ้นให้เพื่อน ครู หรือหัวหน้าดู แล้วจดข้อเสนอแนะ 2 ข้อที่จะนำไปปรับปรุง", type: "skill", difficulty: "medium", structure: "main", duration: "daily", domain: "professional", gen_tags: "gen_z,gen_y,gen_x" },
  { id: 15, title: "วางแผนเป้าหมายอาชีพ 90 วัน", description: "เขียนเป้าหมายอาชีพใน 90 วัน แยกเป็น milestones รายเดือน พร้อมทักษะที่ต้องฝึก", type: "longterm", difficulty: "hard", structure: "boss", duration: "long_term", domain: "professional", gen_tags: "gen_y,gen_x,boomer" },
  { id: 16, title: "บันทึกรายรับรายจ่าย 3 วันติด", description: "จดทุกครั้งที่ใช้จ่ายและรับเงินเป็นเวลา 3 วัน แล้วสรุปรายการที่ใช้มากที่สุด", type: "life", difficulty: "easy", structure: "side", duration: "daily", domain: "business", gen_tags: "gen_z,gen_y,gen_x" },
  { id: 17, title: "เปรียบเทียบราคาสินค้า 3 ร้านก่อนซื้อ", description: "เลือกสินค้าที่อยากซื้อ เปรียบเทียบราคาและคุณสมบัติจาก 3 ร้าน แล้วบันทึกเหตุผลที่เลือก", type: "life", difficulty: "easy", structure: "side", duration: "daily", domain: "business", gen_tags: "gen_y,gen_x,boomer" },
  { id: 18, title: "ออมเงิน 10% ของรายรับวันนี้", description: "แบ่งรายรับหรือค่าขนมวันนี้ 10% เก็บเข้าที่ออม พร้อมจดจำนวนเงิน", type: "life", difficulty: "easy", structure: "side", duration: "weekly", domain: "business", gen_tags: "gen_alpha,gen_z,gen_y,gen_x,boomer" },
  { id: 19, title: "ร่างไอเดียธุรกิจ 1 หน้า", description: "เขียนปัญหา ลูกค้าเป้าหมาย วิธีแก้ปัญหา และรายได้ของไอเดียธุรกิจ 1 ไอเดียให้จบใน 1 หน้า", type: "skill", difficulty: "medium", structure: "main", duration: "weekly", domain: "business", gen_tags: "gen_y,gen_x" },
  { id: 20, title: "ทำแคมเปญโปรโมตผลงานออนไลน์ 7 วัน", description: "วางแผนและโพสต์โปรโมตผลงานหรือธุรกิจเล็ก ๆ ต่อเนื่อง 7 วัน พร้อมสรุปผลตอบรับ", type: "longterm", difficulty: "hard", structure: "boss", duration: "long_term", domain: "business", gen_tags: "gen_z,gen_y" },
  { id: 21, title: "ออกแบบโปสเตอร์หรือวาดภาพ 1 ชิ้น", description: "สร้างสรรค์โปสเตอร์หรือภาพวาด 1 ชิ้นตามธีมที่ชอบ แล้วอธิบายแนวคิดสั้น ๆ", type: "skill", difficulty: "medium", structure: "side", duration: "weekly", domain: "creative", gen_tags: "gen_alpha,gen_z,gen_y" },
  { id: 22, title: "ถ่ายภาพตามธีมแสงเช้า 1 รูป", description: "ถ่ายภาพ 1 รูปที่สื่อถึงแสงเช้าหรือบรรยากาศเริ่มต้นวัน แล้วแนบแคปชันสั้น ๆ", type: "life", difficulty: "easy", structure: "side", duration: "daily", domain: "creative", gen_tags: "gen_alpha,gen_z,gen_y,gen_x,boomer" },
  { id: 23, title: "เขียนเรื่องสั้น 300 คำ", description: "เขียนเรื่องสั้นจบใน 300 คำจากไอเดียที่คุณสนใจ แล้วอ่านทวนเพื่อขัดเกลา 1 รอบ", type: "skill", difficulty: "medium", structure: "side", duration: "weekly", domain: "creative", gen_tags: "gen_z,gen_y,gen_x" },
  { id: 24, title: "อัดคลิปสั้นเล่าเรื่อง 60 วินาที", description: "ทำคลิปความยาว 60 วินาทีเล่าเรื่องหรือสอนทักษะที่ถนัด พร้อมคำบรรยายหรือซับไตเติล", type: "challenge", difficulty: "hard", structure: "main", duration: "weekly", domain: "creative", gen_tags: "gen_z,gen_alpha" },
  { id: 25, title: "สร้างคอลเลกชันแรงบันดาลใจ 10 ชิ้น", description: "รวบรวมภาพ เพลง หรือข้อความสร้างแรงบันดาลใจ 10 ชิ้น แล้วบันทึกว่าชิ้นไหนช่วยคุณได้มากที่สุด", type: "longterm", difficulty: "medium", structure: "side", duration: "long_term", domain: "creative", gen_tags: "gen_z,gen_y,gen_x,boomer" },
  { id: 26, title: "เรียนฟีเจอร์ใหม่ของแอปทำงาน 15 นาที", description: "เลือกแอปที่ใช้ทำงานหรือเรียน ลองใช้ฟีเจอร์ใหม่ 1 อย่างเป็นเวลา 15 นาที แล้วจดสิ่งที่ได้", type: "skill", difficulty: "easy", structure: "side", duration: "daily", domain: "technology", gen_tags: "gen_y,gen_z,gen_x,boomer" },
  { id: 27, title: "เขียนโค้ดหรือสคริปต์แก้ปัญหา 1 อย่าง", description: "เขียนโค้ดหรือสคริปต์เล็ก ๆ แก้ปัญหาที่เจอจริง 1 อย่าง พร้อมแนบลิงก์หรือคำอธิบายวิธีทำงาน", type: "skill", difficulty: "hard", structure: "main", duration: "weekly", domain: "technology", gen_tags: "gen_z,gen_y" },
  { id: 28, title: "จัดระเบียบไฟล์และสำรองข้อมูลสำคัญ", description: "จัดโฟลเดอร์ไฟล์ทำงานให้ค้นหาง่าย และสำรองข้อมูลสำคัญ 1 ชุดไปยังอุปกรณ์หรือคลาวด์", type: "skill", difficulty: "medium", structure: "side", duration: "weekly", domain: "technology", gen_tags: "gen_x,boomer,gen_y,gen_z" },
  { id: 29, title: "เปิดการยืนยันตัวตนสองขั้นตอน (2FA)", description: "เปิด 2FA ให้บัญชีอีเมลหรือโซเชียลหลัก 1 บัญชี และบันทึกวิธีสำรองรหัสกู้คืน", type: "life", difficulty: "easy", structure: "side", duration: "daily", domain: "technology", gen_tags: "gen_x,boomer,gen_y" },
  { id: 30, title: "สร้างโปรเจกต์เล็กโดยใช้ AI ช่วย 1 ชิ้น", description: "ใช้เครื่องมือ AI ช่วยคิดและลงมือทำโปรเจกต์เล็ก 1 ชิ้นให้เสร็จ พร้อมเล่าว่า AI ช่วยตรงไหน", type: "longterm", difficulty: "hard", structure: "boss", duration: "long_term", domain: "technology", gen_tags: "gen_z,gen_y" },
  { id: 31, title: "ทักทายเพื่อนเก่า 1 คน", description: "ส่งข้อความทักทายเพื่อนที่ไม่ได้คุยมานาน ถามไถ่สารทุกข์สุกดิบและนัดคุยกัน", type: "life", difficulty: "easy", structure: "side", duration: "daily", domain: "social", gen_tags: "gen_z,gen_y,gen_x,boomer" },
  { id: 32, title: "สอนหรือแนะนำทักษะให้เพื่อน 1 อย่าง", description: "เลือกทักษะที่คุณถนัด อธิบายหรือสอนเพื่อน 1 คนจนเขาลองทำตามได้ แล้วสรุปสิ่งที่เพื่อนเรียนรู้", type: "challenge", difficulty: "medium", structure: "side", duration: "weekly", domain: "social", gen_tags: "gen_z,gen_y,gen_x" },
  { id: 33, title: "ฟังเพื่อนเล่าปัญหาโดยไม่ขัดจังหวะ 10 นาที", description: "ตั้งใจฟังเพื่อนหรือคนในครอบครัวเล่าเรื่อง 10 นาทีโดยไม่ขัดจังหวะ แล้วถามยืนยันความเข้าใจ 1 ข้อ", type: "life", difficulty: "easy", structure: "side", duration: "daily", domain: "social", gen_tags: "gen_alpha,gen_z,gen_y,gen_x,boomer" },
  { id: 34, title: "ร่วมกิจกรรมกลุ่มหรือชมรม 1 ครั้ง", description: "เข้าร่วมกิจกรรมของชมรม กลุ่มเรียน หรือกิจกรรมชุมชน 1 ครั้ง แล้วจดสิ่งที่ได้เรียนรู้หรือคนที่ได้พบ", type: "challenge", difficulty: "medium", structure: "main", duration: "weekly", domain: "social", gen_tags: "gen_alpha,gen_z,gen_y" },
  { id: 35, title: "อาสาช่วยงานชุมชนหรือเพื่อนบ้าน 1 ครั้ง", description: "เสนอตัวช่วยงานชุมชน วัด โรงเรียน หรือเพื่อนบ้าน 1 ครั้ง ใช้เวลาอย่างน้อย 1 ชั่วโมง แล้วเล่าผลลัพธ์", type: "longterm", difficulty: "hard", structure: "boss", duration: "long_term", domain: "social", gen_tags: "gen_x,boomer,gen_y" },
];

const LEGACY_SEED_TITLES = [
  "ออกกำลังกาย 20 นาที",
  "จัดห้องนอนให้เรียบร้อย",
  "ฝึกเขียนโค้ด 1 ชั่วโมง",
  "อัปโหลดภาพวาด 1 ชิ้น",
  "ทำอาหาร 1 เมนู",
  "วิ่งให้ได้ 3 กิโลเมตร",
  "อ่านจบหนังสือ 1 เล่มภายใน 30 วัน",
  "ออมเงิน 10 เปอร์เซ็นต์ของค่าขนม",
  "สอนหรือแนะนำเพื่อน 1 ทักษะที่คุณถนัด",
  "สรุปความรู้ 1 หัวข้อให้เป็นของตัวเอง",
];

const SEED_POSTS = [
  { id: 1, user_id: 2, title: "กิจวัตร 10 นาทีที่ช่วยให้วันวุ่น ๆ สงบขึ้น", content: "ลองเริ่มวันด้วยการเก็บที่นอน ดื่มน้ำ 1 แก้ว แล้วเขียน 3 สิ่งที่ต้องทำวันนี้ก่อนเปิดโทรศัพท์ ทำต่อกัน 7 วันแล้วรู้สึกว่าวันไม่วุ่นเท่าเดิมเลย ใครมีกิจวัตรเช้า ๆ แนะนำได้เลย", type: "article", category: "life", tags: "routine,life", visibility: "public", poll_options: "", created_modifier: "-3 days" },
  { id: 2, user_id: 4, title: "ตื่นเช้าแล้วง่วงสาย ๆ ทำยังไงดี?", content: "ตื่น 6 โมงเช้าได้ แต่พอ 10 โมงสมองเริ่มเบลอตลอด อยากขอเทคนิคจากเพื่อน ๆ ว่าทำยังไงให้นอนพอและตื่นมาสดใส", type: "question", category: "life", tags: "sleep,habit", visibility: "public", poll_options: "", created_modifier: "-18 hours" },
  { id: 3, user_id: 2, title: "ผ่านเควสช่วยงานบ้าน 7 วันติด!", content: "เริ่มจากล้างจานวันละ 10 นาทีแล้วค่อยเพิ่มจัดโต๊ะกับกวาดบ้าน สนุกกว่าที่คิดเพราะได้ติ๊กช่อง EXP ทุกวัน ใครกำลังทำเควสชีวิตอยู่มาแชร์กัน", type: "flex", category: "life", tags: "quest,habit", visibility: "public", poll_options: "", created_modifier: "-2 days" },
  { id: 4, user_id: 2, title: "อ่านหนังสือ 30 นาทีให้จำได้จริงด้วย 3 ขั้นตอน", content: "ขั้นแรกอ่านแบบจับใจความก่อน ขั้นสองจด 3 ประโยคด้วยภาษาตัวเอง ขั้นสามเล่าที่อ่านให้เพื่อนฟังสั้น ๆ วิธีนี้ช่วยให้จำได้ดีขึ้นเยอะเลย", type: "article", category: "academic", tags: "reading,study", visibility: "public", poll_options: "", created_modifier: "-1 days" },
  { id: 5, user_id: 4, title: "ช่วงเวลาไหนอ่านหนังสือติดที่สุด?", content: "อยากรู้ว่าเพื่อน ๆ ชอบอ่านหนังสือช่วงไหนของวัน ช่วยโหวตหน่อยว่าแบบไหนอ่านรวดที่สุด", type: "poll", category: "academic", tags: "reading,poll", visibility: "public", poll_options: "เช้าตรู่ก่อนไปเรียน\nช่วงพักกลางวัน\nก่อนนอน", created_modifier: "-10 hours" },
  { id: 6, user_id: 2, title: "อ่านจบ The Alchemist ใน 25 วัน!", content: "เควสอ่านจบ 1 เล่มใน 30 วันผ่านแล้ว อ่านวันละ 20 หน้าตอนเช้า บทเรียนที่ได้คือลงมือทำตามความฝันทีละขั้น ใครมีเล่มต่อไปแนะนำได้เลย", type: "flex", category: "academic", tags: "reading,quest", visibility: "public", poll_options: "", created_modifier: "-5 hours" },
  { id: 7, user_id: 3, title: "ไม่มีประสบการณ์ทำงาน จะเริ่มทำพอร์ตโฟลิโอยังไงดี?", content: "กำลังหาโอกาสฝึกงานแต่ไม่รู้จะใส่ผลงานอะไรลงพอร์ตโฟลิโอ แนะนำโปรเจกต์เล็ก ๆ ที่ทำเองหรือผลงานจากวิชาเรียนได้ไหม", type: "question", category: "professional", tags: "portfolio,career", visibility: "public", poll_options: "", created_modifier: "-20 hours" },
  { id: 8, user_id: 1, title: "เขียนอีเมลขอความร่วมมือให้ได้คำตอบไวขึ้น", content: "เริ่มจากบอกวัตถุประสงค์ในบรรทัดแรก ระบุสิ่งที่อยากให้อีกฝ่ายทำชัดเจน ใส่กำหนดเวลาที่ مناسب และปิดท้ายด้วยคำขอบคุณ สั้นและสุภาพช่วยให้ได้คำตอบเร็วขึ้นมาก", type: "article", category: "professional", tags: "email,communication", visibility: "public", poll_options: "", created_modifier: "-4 days" },
  { id: 9, user_id: 2, title: "ซ้อมนำเสนอ 3 นาทีผ่านเควสแรก!", content: "เมื่อก่อนกลัวการพูดหน้าห้องมาก พอลองอัดคลิปซ้อม 3 นาทีแล้วดูย้อนหลังก็เห็นจุดที่ต้องแก้ ครั้งนี้ผ่านเควสได้แล้ว ใครอยากฝึกนำเสนอมาเริ่มด้วยกัน", type: "flex", category: "professional", tags: "presentation,quest", visibility: "public", poll_options: "", created_modifier: "-2 days" },
  { id: 10, user_id: 3, title: "บันทึกรายรับรายจ่าย 3 วันแรก เห็นอะไรบ้าง", content: "จดทุกครั้งที่จ่ายจริง ๆ แล้วตกใจกับค่าขนมและเครื่องดื่มเล็ก ๆ น้อย ๆ ที่รวมกันเยอะมาก ต่อไปจะลองตั้งงบรายวันดู ใครมีวิธีจดค่าใช้จ่ายง่าย ๆ แชร์หน่อย", type: "article", category: "business", tags: "money,habit", visibility: "public", poll_options: "", created_modifier: "-3 days" },
  { id: 11, user_id: 4, title: "มือใหม่เริ่มออมเงินยังไงไม่ให้อดอยาก?", content: "อยากเริ่มออมแต่กลัวเงินไม่พอใช้ปลายเดือน ขอวิธีแบ่งเงินแบบที่ทำได้จริงสำหรับนักเรียนนักศึกษาหน่อย", type: "question", category: "business", tags: "saving,money", visibility: "public", poll_options: "", created_modifier: "-12 hours" },
  { id: 12, user_id: 1, title: "ไอเดียธุรกิจเล็ก ๆ จากของใกล้ตัว", content: "ลองมองปัญหาที่เจอทุกวัน เช่น ใบปลิวโรงเรียนที่หายง่าย หรือร้านใกล้บ้านที่ยังไม่รับออร์เดอร์ออนไลน์ แล้วคิดบริการเล็ก ๆ ที่ช่วยแก้ปัญหาได้ นี่คือจุดเริ่มต้นธุรกิจที่ดีมาก", type: "idea", category: "business", tags: "business,idea", visibility: "public", poll_options: "", created_modifier: "-5 days" },
  { id: 13, user_id: 4, title: "วาดโปสเตอร์ธีมแสงเช้าส่งเป็นชิ้นแรก!", content: "เลือกสีส้มกับฟ้าอ่อนเป็นหลัก แล้วใช้เส้นแสงเฉียง ๆ สื่อบรรยากาศเช้า ใช้เวลา 2 ชั่วโมงแต่สนุกมาก อยากได้คำแนะนำเรื่ององค์ประกอบภาพเพิ่มเติมค่ะ", type: "flex", category: "creative", tags: "art,poster", visibility: "public", poll_options: "", created_modifier: "-1 days" },
  { id: 14, user_id: 2, title: "แชร์ไอเดียตอนคิดงานสร้างสรรค์ไม่ออกจากกัน", content: "เวลาคิดงานไม่ออกผมมักจะเปิดเพลงเปลี่ยนอารมณ์ หรือสุ่มคำศัพท์ขึ้นมาคนละเรื่องแล้วจับมาผูกกัน บางครั้งก็ได้ไอเดียใหม่จนน่าประหลาดใจ ใครมีวิธีจุดไอเดียตอนสมองตันบ้างแชร์กันหน่อย", type: "discussion", category: "creative", tags: "creative,ideas", visibility: "public", poll_options: "", created_modifier: "-14 hours" },
  { id: 15, user_id: 3, title: "เขียนเรื่องสั้น 300 คำ เริ่มจากตรงไหนดี?", content: "อยากลองเขียนเรื่องสั้นสั้น ๆ แต่ไม่รู้จะเริ่มจากตัวละครหรือเหตุการณ์ก่อน ขอเทคนิคสำหรับมือใหม่หน่อยครับ", type: "question", category: "creative", tags: "writing,story", visibility: "public", poll_options: "", created_modifier: "-22 hours" },
  { id: 16, user_id: 3, title: "มือใหม่ควรเริ่มเรียนโค้ดด้วยภาษาไหนดี?", content: "สับสนมากระหว่าง Python กับ JavaScript อยากฟังความเห็นจากคนที่เรียนมาแล้วจริง ๆ ว่าควรเริ่มต้นตัวไหนและเพราะอะไร", type: "discussion", category: "technology", tags: "code,beginner", visibility: "public", poll_options: "", created_modifier: "-20 hours" },
  { id: 17, user_id: 3, title: "สร้างหน้าเว็บแรกด้วย HTML/CSS สำเร็จ!", content: "เริ่มจากหน้าโปรไฟล์ง่าย ๆ มีรูปกับรายการโปรเจกต์ ไม่ถึงหนึ่งวันก็เห็นผลลัพธ์บนหน้าจอแล้ว มั่นใจขึ้นเยอะเลย ต่อไปจะลองทำปุ่มโต้ตอบด้วย JavaScript", type: "flex", category: "technology", tags: "web,project", visibility: "public", poll_options: "", created_modifier: "-6 hours" },
  { id: 18, user_id: 2, title: "เปิด 2FA ให้บัญชีหลักแล้วรู้สึกปลอดภัยขึ้นเยอะ", content: "ใช้เวลาไม่ถึง 5 นาทีก็ตั้งค่าเสร็จ แนะนำให้บันทึกรหัสสำรองไว้ในที่ปลอดภัยด้วย ใครยังไม่เคยเปิดลองทำตามเควสในระบบวันนี้เลย", type: "article", category: "technology", tags: "security,tips", visibility: "public", poll_options: "", created_modifier: "-4 days" },
  { id: 19, user_id: 2, title: "ทำยังไงให้เพื่อนสนิทคุยกันเข้าใจมากขึ้น?", content: "บางทีคุยกันคนละความหมายแล้วเข้าใจผิดบ่อย อยากฟังวิธีสื่อสารกับเพื่อนที่ช่วยลดการเข้าใจผิดได้จริง", type: "discussion", category: "social", tags: "friends,communication", visibility: "public", poll_options: "", created_modifier: "-16 hours" },
  { id: 20, user_id: 4, title: "ไปช่วยงานชุมชนแล้วได้อะไรกลับมาเยอะมาก", content: "วันนี้ไปช่วยจัดของที่วัดกับเพื่อนบ้าน ได้รู้จักคนใหม่ ๆ และรู้สึกว่าการช่วยเล็ก ๆ ของเรามีความหมายมาก ใครสนใจเควสอาสาสมัครลองไปทำดูนะ", type: "flex", category: "social", tags: "volunteer,community", visibility: "public", poll_options: "", created_modifier: "-7 hours" },
  { id: 21, user_id: 3, title: "เป็นคนฟังไม่เก่ง อยากฝึกฟังให้ดีขึ้นทำยังไง?", content: "เวลาคุยกับเพื่อนชอบเผลอรีบเสนอวิธีแก้ปัญหาแทนที่จะรับฟังก่อน อยากฝึกการฟังอย่างลึกซึ้ง มีแบบฝึกหรือเทคนิคอะไรแนะนำไหม", type: "question", category: "social", tags: "listening,softskill", visibility: "public", poll_options: "", created_modifier: "-9 hours" },
];
const PRODUCT_TYPES = ["summary", "material", "template", "guide", "ebook", "course"];
const LICENSES = { personal: 1, educational: 1.5, commercial: 3, extended: 5 };
const THEMES = ["nebula", "aurora", "sunset", "ocean"];
const POST_TYPES = ["general", "flex", "discussion", "question", "article", "poll", "photo", "video", "idea", "review", "challenge"];
const POST_CATEGORIES = [...SKILL_DOMAINS];
const GROUP_VISIBILITIES = ["public", "private"];
const VISIBILITIES = ["public", "members", "followers", "friends", "private"];
const REACTION_TYPES = ["like", "celebrate", "insight", "support", "wow"];
const VOTE_TYPES = ["discussion", "question", "idea"];
const FEEDS = ["foryou", "following", "latest", "popular", "trending"];
const RANK_WEIGHTS = {
  popular: { reaction: 2, comment: 3, vote: 2, bookmark: 1 },
  trending: { reaction: 4, comment: 3, vote: 2, bookmark: 1, halfLifeHours: 24 },
};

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

// แปลงข้อมูลผู้ใช้เป็นรูปร่าง "ปลอดภัยต่อสาธารณะ"
// ห้ามมี birthdate / password_hash / identity_ref / รายละเอียดการยืนยันตัวตน
async function shapeUser(u) {
  if (!u) return null;
  const profile = await env.DB.prepare(
    "SELECT display_name, username, avatar_url, bio, world_theme, active_title_id FROM profiles WHERE user_id = ?"
  ).bind(u.id).first();
  const wallet = await env.DB.prepare("SELECT balance FROM xen_wallets WHERE user_id = ?")
    .bind(u.id).first();
  const ident = await env.DB.prepare("SELECT verification_status FROM user_identities WHERE user_id = ?")
    .bind(u.id).first();
  let activeTitle = null;
  if (profile && profile.active_title_id) {
    activeTitle = await env.DB.prepare("SELECT id, name FROM rewards_catalog WHERE id = ?")
      .bind(profile.active_title_id).first();
  }
  return {
    id: u.id,
    username: (profile && profile.username) || u.username,
    display_name: (profile && (profile.display_name || profile.username)) || u.username,
    avatar_url: (profile && profile.avatar_url) || "",
    bio: (profile && profile.bio) || u.bio || "",
    world_theme: (profile && profile.world_theme) || u.world_theme || "nebula",
    role: u.role,
    level: u.level,
    exp: u.exp,
    xen: wallet ? wallet.balance : 0,
    skill_points: u.skill_points,
    verified: !!(ident && ident.verification_status === "verified"),
    active_title: activeTitle ? { id: activeTitle.id, name: activeTitle.name } : null,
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
    email TEXT,
    status TEXT DEFAULT 'active',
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
  `CREATE TABLE IF NOT EXISTS profiles (
    user_id INTEGER PRIMARY KEY,
    display_name TEXT NOT NULL,
    username TEXT NOT NULL,
    active_title_id INTEGER,
    avatar_url TEXT DEFAULT '',
    visibility TEXT DEFAULT 'public',
    bio TEXT DEFAULT '',
    world_theme TEXT DEFAULT 'nebula',
    interests TEXT DEFAULT '[]'
  )`,
  `CREATE TABLE IF NOT EXISTS user_identities (
    user_id INTEGER PRIMARY KEY,
    verification_status TEXT DEFAULT 'unverified',
    verified_at TEXT,
    identity_ref TEXT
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
    structure TEXT DEFAULT 'side',
    duration TEXT DEFAULT 'daily',
    domain TEXT DEFAULT 'general',
    created_by INTEGER,
    source TEXT DEFAULT 'member',
    status TEXT DEFAULT 'active',
    visibility TEXT DEFAULT 'public',
    gen_tags TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS user_skill_preferences (
    user_id INTEGER NOT NULL,
    skill_domain TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    focus_weight REAL NOT NULL DEFAULT 1,
    updated_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, skill_domain)
  )`,
  `CREATE TABLE IF NOT EXISTS quest_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    quest_id INTEGER NOT NULL,
    status TEXT DEFAULT 'in_progress',
    evidence TEXT DEFAULT '',
    note TEXT DEFAULT '',
    submitted_at TEXT,
    decided_at TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    legacy_attempt_id INTEGER UNIQUE
  )`,
  `CREATE TABLE IF NOT EXISTS quest_verifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    submission_id INTEGER NOT NULL,
    method TEXT NOT NULL,
    reviewer_id INTEGER,
    decision TEXT NOT NULL,
    reason TEXT DEFAULT '',
    verified_at TEXT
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
    title TEXT DEFAULT '',
    content TEXT NOT NULL,
    type TEXT DEFAULT 'general',
    category TEXT DEFAULT 'general',
    tags TEXT DEFAULT '',
    media_url TEXT DEFAULT '',
    visibility TEXT DEFAULT 'public',
    poll_options TEXT DEFAULT '',
    pinned INTEGER DEFAULT 0,
    deleted INTEGER DEFAULT 0,
    edited_at TEXT,
    group_id INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    parent_id INTEGER,
    deleted INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS reactions (
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    type TEXT DEFAULT 'like',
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
    domain TEXT DEFAULT 'life',
    visibility TEXT DEFAULT 'public',
    created_by INTEGER,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS group_members (
    group_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    PRIMARY KEY (group_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS post_votes (
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    value INTEGER NOT NULL,
    PRIMARY KEY (post_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS poll_votes (
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    option_index INTEGER NOT NULL,
    PRIMARY KEY (post_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS bookmarks (
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (post_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS user_follows (
    follower_id INTEGER NOT NULL,
    followed_id INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (follower_id, followed_id)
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
  `CREATE TABLE IF NOT EXISTS xen_wallets (
    user_id INTEGER PRIMARY KEY,
    balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0),
    updated_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS xen_ledger_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    allowed_source TEXT NOT NULL,
    source_ref TEXT DEFAULT '',
    idempotency_key TEXT UNIQUE NOT NULL,
    note TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS user_progress_dimensions (
    user_id INTEGER NOT NULL,
    dimension_type TEXT NOT NULL,
    ref_id INTEGER NOT NULL DEFAULT 0,
    exp INTEGER NOT NULL DEFAULT 0,
    level INTEGER NOT NULL DEFAULT 1,
    rank TEXT,
    PRIMARY KEY (user_id, dimension_type, ref_id)
  )`,
  `CREATE TABLE IF NOT EXISTS progression_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    source_type TEXT NOT NULL,
    source_id INTEGER,
    dimension_type TEXT NOT NULL,
    delta_exp INTEGER NOT NULL,
    idempotency_key TEXT UNIQUE NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS rewards_catalog (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    reward_type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    icon_url TEXT DEFAULT '',
    criteria_json TEXT DEFAULT '{}',
    exp_bonus INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS user_rewards (
    user_id INTEGER NOT NULL,
    reward_id INTEGER NOT NULL,
    source_event_id INTEGER,
    unlocked_at TEXT DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, reward_id)
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_id INTEGER,
    action TEXT NOT NULL,
    target_type TEXT DEFAULT '',
    target_id TEXT DEFAULT '',
    metadata_json TEXT DEFAULT '{}',
    created_at TEXT DEFAULT (datetime('now'))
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
    env.DB.prepare(`INSERT INTO users (id, username, password_hash, email, status, display_name, bio, birthdate, role, world_theme, interests, exp, level, coins, skill_points, onboarded, created_at) VALUES
      (1, 'admin', ?, NULL, 'active', 'แอดมินใหญ่', 'ผู้ดูแลระบบ LEVEL UP', '1990-05-10', 'admin', 'nebula', '[]', 120, 8, 0, 2, 1, datetime('now', '-400 days')),
      (2, 'nat', ?, NULL, 'active', 'นภัส', 'นักอ่านตัวยง กำลังพิชิตต้นไม้สกิลชีวิต', '2008-03-12', 'user', 'aurora', '["academic","life","creative"]', 180, 6, 0, 1, 1, datetime('now', '-400 days')),
      (3, 'tonkla', ?, NULL, 'active', 'ต้นกล้า', 'สายเทคโนโลยี ฝึกโค้ดทุกวัน', '2003-11-02', 'user', 'nebula', '["technology","business"]', 60, 4, 0, 2, 1, datetime('now', '-30 days')),
      (4, 'mint', ?, NULL, 'active', 'มิ้นท์', 'มือใหม่หัดเล่น เป้าหมายปีนี้อ่าน 12 เล่ม', '2010-07-22', 'user', 'sunset', '["academic","social"]', 10, 3, 0, 1, 1, datetime('now', '-5 days'))`)
      .bind(adminHash, natHash, tonklaHash, mintHash),
    env.DB.prepare(`INSERT INTO profiles (user_id, display_name, username, active_title_id, avatar_url, visibility, bio, world_theme, interests) VALUES
      (1, 'แอดมินใหญ่', 'admin', NULL, '', 'public', 'ผู้ดูแลระบบ LEVEL UP', 'nebula', '[]'),
      (2, 'นภัส', 'nat', NULL, '', 'public', 'นักอ่านตัวยง กำลังพิชิตต้นไม้สกิลชีวิต', 'aurora', '["academic","life","creative"]'),
      (3, 'ต้นกล้า', 'tonkla', NULL, '', 'public', 'สายเทคโนโลยี ฝึกโค้ดทุกวัน', 'nebula', '["technology","business"]'),
      (4, 'มิ้นท์', 'mint', NULL, '', 'public', 'มือใหม่หัดเล่น เป้าหมายปีนี้อ่าน 12 เล่ม', 'sunset', '["academic","social"]')`),
    env.DB.prepare(`INSERT INTO user_identities (user_id, verification_status, verified_at, identity_ref) VALUES
      (1, 'verified', datetime('now', '-30 days'), 'REF-ADMIN-0001'),
      (2, 'verified', datetime('now', '-25 days'), 'REF-NAT-0002'),
      (3, 'unverified', NULL, NULL),
      (4, 'unverified', NULL, NULL)`),
    env.DB.prepare(`INSERT INTO xen_wallets (user_id, balance, updated_at) VALUES
      (1, 5000, datetime('now')),
      (2, 1200, datetime('now')),
      (3, 800, datetime('now')),
      (4, 350, datetime('now'))`),
    env.DB.prepare(`INSERT INTO xen_ledger_entries (user_id, amount, allowed_source, source_ref, idempotency_key, note, created_at) VALUES
      (1, 5000, 'migration_opening', 'legacy_coins', 'xen:migrate:coins:user:1', 'ยอดยกมาจากระบบเหรียญเดิม (รวมกิจกรรมย้อนหลัง)', datetime('now', '-400 days')),
      (2, 1200, 'migration_opening', 'legacy_coins', 'xen:migrate:coins:user:2', 'ยอดยกมาจากระบบเหรียญเดิม (รวมกิจกรรมย้อนหลัง)', datetime('now', '-400 days')),
      (3, 800, 'migration_opening', 'legacy_coins', 'xen:migrate:coins:user:3', 'ยอดยกมาจากระบบเหรียญเดิม (รวมกิจกรรมย้อนหลัง)', datetime('now', '-30 days')),
      (4, 350, 'migration_opening', 'legacy_coins', 'xen:migrate:coins:user:4', 'ยอดยกมาจากระบบเหรียญเดิม (รวมกิจกรรมย้อนหลัง)', datetime('now', '-5 days'))`),
    ...SEED_QUESTS.map((q) =>
      env.DB.prepare(
        "INSERT INTO quests (id, title, description, type, difficulty, exp_reward, verification, min_age, max_age, structure, duration, domain, created_by, source, status, visibility, gen_tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 'ai', 'active', 'public', ?)"
      ).bind(
        q.id, q.title, q.description, q.type, q.difficulty,
        QUEST_EXP[q.difficulty], verifyMethodFor(q.difficulty),
        0, 120, q.structure, q.duration, q.domain, q.gen_tags
      )
    ),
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
    env.DB.prepare(`INSERT INTO quest_submissions (user_id, quest_id, status, evidence, note, submitted_at, decided_at, created_at) VALUES
      (2, 1, 'approved', 'อ่านหนังสือคนจนเก่งมาก จบ 3 บท', 'ยืนยันด้วยตนเอง (self-check)', datetime('now'), datetime('now'), datetime('now', '-2 days')),
      (2, 3, 'approved', 'ทบทวนฟิสิกส์ บทที่ 4 เรื่องแรง ทำโจทย์ 20 ข้อ ถูก 17 ข้อ', 'ผู้สร้างเควสอนุมัติ', datetime('now'), datetime('now'), datetime('now', '-1 days')),
      (2, 5, 'approved', 'ทำวิดีโอออกกำลังกาย 20 นาที เหงื่อแตกพอดี', 'ยืนยันด้วยตนเอง (self-check)', datetime('now'), datetime('now'), datetime('now')),
      (2, 11, 'approved', 'อ่านจบ The Alchemist ใน 25 วัน ได้บทเรียนเรื่องการตามความฝัน', 'ผู้สร้างเควสอนุมัติ (AI ช่วยประเมินหลักฐานไว้ก่อน: น่าเชื่อถือ 3/3)', datetime('now', '-35 days'), datetime('now', '-35 days'), datetime('now', '-35 days')),
      (3, 4, 'approved', 'ท่องคำศัพท์ 20 คำ แต่งประโยคได้ 3 ประโยค', 'ยืนยันด้วยตนเอง (self-check)', datetime('now'), datetime('now'), datetime('now', '-1 days')),
      (4, 9, 'submitted', 'ทำไข่เจียวหมูสับ รสเด็ด ใช้เวลา 40 นาที', 'รอผู้สร้างเควสหรือแอดมินตรวจสอบ', datetime('now'), NULL, datetime('now')),
      (4, 2, 'in_progress', '', '', NULL, NULL, datetime('now'))`),
    ...SEED_POSTS.map((p) =>
      env.DB.prepare(
        `INSERT INTO posts (id, user_id, title, content, type, category, tags, media_url, visibility, poll_options, group_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?, NULL, datetime('now', ?))`
      ).bind(p.id, p.user_id, p.title, p.content, p.type, p.category, p.tags, p.visibility, p.poll_options, p.created_modifier)
    ),
    env.DB.prepare(`INSERT INTO comments (post_id, user_id, content, parent_id, created_at) VALUES
      (1, 3, 'ทำตามแล้วรู้สึกวันเป็นระเบียบขึ้นจริง ๆ โดยเฉพาะการไม่จับมือถือตอนเช้า', NULL, datetime('now', '-2 days')),
      (1, 4, 'ขอลองเอากิจวัตร 10 นาทีไปใช้พรุ่งนี้ค่ะ', NULL, datetime('now', '-1 days')),
      (2, 2, 'ลองขยับตัวยืดเส้น 5 นาทีก่อนเริ่มงานดูไหมครับ ช่วยได้เยอะเลย', NULL, datetime('now', '-12 hours')),
      (4, 4, 'ขั้นตอนที่ 3 เล่าให้เพื่อนฟังนี่ตัวช่วยจริง ๆ ค่ะ', NULL, datetime('now', '-20 hours')),
      (5, 2, 'ส่วนตัวชอบอ่านช่วงเช้าตรู่ก่อนจับมือถือที่สุดเลย', NULL, datetime('now', '-8 hours')),
      (7, 1, 'แนะนำให้ใส่โปรเจกต์จากวิชาเรียนกับงานอดิเรกที่ทำจนเสร็จก่อน ไม่ต้องรอประสบการณ์ทำงาน', NULL, datetime('now', '-16 hours')),
      (7, 2, 'ทำเป็นหน้าเดียวสรุปสิ่งที่ทำ ใช้เครื่องมืออะไร และผลลัพธ์เป็นอย่างไรก็พอครับ', NULL, datetime('now', '-15 hours')),
      (10, 2, 'เทคนิคคือจดทันทีตอนจ่าย อย่ามาจดย้อนหลังตอนสิ้นวัน จะเห็นตัวเลขจริงกว่า', NULL, datetime('now', '-2 days')),
      (13, 2, 'องค์ประกอบภาพดีมาก ลองเพิ่มพื้นที่ว่างรอบตัวอักษรอีกนิดจะอ่านง่ายขึ้นนะ', NULL, datetime('now', '-20 hours')),
      (16, 2, 'เริ่มที่ Python ครับ อ่านง่าย เหมาะกับพื้นฐานแรก', NULL, datetime('now', '-18 hours')),
      (16, 1, 'ถ้าอยากทำเว็บไปก่อน แนะนำ JavaScript มากกว่า', NULL, datetime('now', '-16 hours')),
      (19, 3, 'ลองสรุปสิ่งที่เพื่อนพูดกลับไปหนึ่งประโยคก่อนเสนอความเห็น ช่วยลดเข้าใจผิดได้เยอะ', NULL, datetime('now', '-10 hours'))`),
    env.DB.prepare(`INSERT INTO reactions (post_id, user_id, type) VALUES
      (1,3,'like'),(1,4,'like'),(2,2,'support'),(3,4,'celebrate'),(4,3,'like'),(4,1,'insight'),
      (6,3,'celebrate'),(7,2,'support'),(8,4,'like'),(10,4,'like'),(13,3,'wow'),(16,2,'like'),
      (16,4,'like'),(17,2,'celebrate'),(19,4,'like'),(20,1,'like'),(21,2,'support')`),
    env.DB.prepare(`INSERT INTO friends (user_id, friend_id, status) VALUES (2, 3, 'accepted'), (4, 2, 'pending')`),
    env.DB.prepare(`INSERT INTO post_votes (post_id, user_id, value) VALUES (16,2,1),(16,4,1),(16,1,-1)`),
    env.DB.prepare(`INSERT INTO poll_votes (post_id, user_id, option_index) VALUES (5,2,2),(5,3,1),(5,1,2)`),
    env.DB.prepare(`INSERT INTO bookmarks (post_id, user_id) VALUES (5,3),(7,2),(16,4)`),
    env.DB.prepare(`INSERT INTO user_follows (follower_id, followed_id) VALUES (3,2),(4,2),(4,3)`),
    env.DB.prepare(`INSERT INTO groups (id, name, description, domain, visibility, created_by) VALUES
      (1, 'ชุมชนนักอ่าน', 'รีวิวหนังสือ แชร์เป้าหมายการอ่าน และเควสหนังสือระยะยาว', 'academic', 'public', 2),
      (2, 'กิลด์โค้ดเดอร์', 'ฝึกโค้ดด้วยกันทุกสัปดาห์ แชร์โปรเจกต์และช่วยกันแก้บั๊ก', 'technology', 'public', 3)`),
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
    env.DB.prepare(`INSERT INTO user_rewards (user_id, reward_id, unlocked_at)
      SELECT 2, id, datetime('now', '-30 days') FROM rewards_catalog WHERE code IN ('first_quest', 'first_post', 'first_friend', 'level_5', 'skill_3', 'badge_first_quest', 'badge_skill_3')`),
    env.DB.prepare(`INSERT INTO user_rewards (user_id, reward_id, unlocked_at)
      SELECT 3, id, datetime('now', '-10 days') FROM rewards_catalog WHERE code IN ('first_quest', 'first_purchase', 'badge_first_quest')`),
  ];
  await env.DB.batch(stmts);
}

// Sync seeded quests idempotently for both fresh and existing databases.
async function ensureSeedQuests() {
  const existing = await env.DB.prepare("SELECT id, title FROM quests").all();
  const byTitle = new Map();
  for (const row of existing.results) {
    if (!byTitle.has(row.title)) byTitle.set(row.title, row);
  }
  for (const q of SEED_QUESTS) {
    const exp = QUEST_EXP[q.difficulty];
    const verification = verifyMethodFor(q.difficulty);
    const found = byTitle.get(q.title);
    if (found) {
      await env.DB.prepare(
        `UPDATE quests SET description = ?, type = ?, difficulty = ?, exp_reward = ?, verification = ?,
         min_age = 0, max_age = 120, structure = ?, duration = ?, domain = ?, source = 'ai',
         status = 'active', visibility = 'public', gen_tags = ? WHERE id = ?`
      ).bind(q.description, q.type, q.difficulty, exp, verification, q.structure, q.duration, q.domain, q.gen_tags, found.id).run();
    } else {
      await env.DB.prepare(
        `INSERT INTO quests (title, description, type, difficulty, exp_reward, verification, min_age, max_age,
         structure, duration, domain, created_by, source, status, visibility, gen_tags)
         VALUES (?, ?, ?, ?, ?, ?, 0, 120, ?, ?, ?, NULL, 'ai', 'active', 'public', ?)`
      ).bind(q.title, q.description, q.type, q.difficulty, exp, verification, q.structure, q.duration, q.domain, q.gen_tags).run();
    }
  }
  const newTitles = new Set(SEED_QUESTS.map((q) => q.title));
  const legacyOnly = LEGACY_SEED_TITLES.filter((title) => !newTitles.has(title));
  if (legacyOnly.length) {
    const placeholders = legacyOnly.map(() => "?").join(",");
    await env.DB.prepare(
      `UPDATE quests SET status = 'archived' WHERE title IN (${placeholders}) AND status = 'active'`
    ).bind(...legacyOnly).run();
  }
}

// Sync the 21 balanced community posts (3 per domain) for fresh and existing DBs.
async function ensureSeedPosts() {
  await env.DB.prepare("UPDATE posts SET category = 'academic' WHERE category = 'education'").run();
  await env.DB.prepare("UPDATE posts SET category = 'life' WHERE category = 'lifestyle'").run();
  await env.DB.prepare("UPDATE posts SET category = 'social' WHERE category IN ('general', 'gaming', 'entertainment')").run();
  for (const p of SEED_POSTS) {
    let target = null;
    if (p.id <= 8) {
      target = await env.DB.prepare("SELECT id FROM posts WHERE id = ?").bind(p.id).first();
    }
    if (!target) {
      target = await env.DB.prepare("SELECT id FROM posts WHERE title = ? AND deleted = 0 LIMIT 1").bind(p.title).first();
    }
    if (target) {
      await env.DB.prepare(
        `UPDATE posts SET user_id = ?, title = ?, content = ?, type = ?, category = ?, tags = ?,
         media_url = '', visibility = ?, poll_options = ?, deleted = 0 WHERE id = ?`
      ).bind(p.user_id, p.title, p.content, p.type, p.category, p.tags, p.visibility, p.poll_options, target.id).run();
    } else {
      await env.DB.prepare(
        `INSERT INTO posts (user_id, title, content, type, category, tags, media_url, visibility, poll_options, group_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, '', ?, ?, NULL, datetime('now', ?))`
      ).bind(p.user_id, p.title, p.content, p.type, p.category, p.tags, p.visibility, p.poll_options, p.created_modifier).run();
    }
  }
  await env.DB.prepare("UPDATE groups SET domain = 'academic', visibility = 'public' WHERE id = 1 AND name = 'ชุมชนนักอ่าน'").run();
  await env.DB.prepare("UPDATE groups SET domain = 'technology', visibility = 'public' WHERE id = 2 AND name = 'กิลด์โค้ดเดอร์'").run();
}

// นิยามรางวัลทั้งหมด (achievement / title / badge) — รันทุกครั้งแบบ idempotent
const REWARD_DEFS = [
  ["first_quest", "achievement", "ภารกิจแรกสำเร็จ", "ทำเควสผ่านเป็นครั้งแรก", "", 50],
  ["quest_10", "achievement", "นักผจญภัยตัวจริง", "ทำเควสผ่านครบ 10 ครั้ง", "", 50],
  ["level_5", "achievement", "เลเวล 5", "อัปเลเวลถึง 5", "", 50],
  ["level_10", "achievement", "เลเวล 10", "อัปเลเวลถึง 10", "", 50],
  ["skill_3", "achievement", "นักสะสมสกิล", "ปลดล็อกครบ 3 สกิล", "", 50],
  ["first_post", "achievement", "เสียงแรกในชุมชน", "โพสต์ครั้งแรกในชุมชน", "", 50],
  ["first_friend", "achievement", "เพื่อนร่วมผจญภัย", "มีเพื่อนคนแรก", "", 50],
  ["first_purchase", "achievement", "นักสะสมความรู้", "ซื้อสินค้าครั้งแรกในมาร์เก็ตเพลส", "", 50],
  ["first_sale", "achievement", "ผู้สร้างความรู้", "ขายสินค้าได้ครั้งแรก", "", 50],
  ["monthly_claim", "achievement", "ผู้เล่นต่อเนื่อง", "รับรางวัลรายเดือนครั้งแรก", "", 50],
  ["title_level_3", "title", "นักผจญภัยฝึกหัด", "อัปเลเวลถึง 3", "", 0],
  ["title_level_5", "title", "นักสำรวจเส้นทางใหม่", "อัปเลเวลถึง 5", "", 0],
  ["title_level_10", "title", "ผู้เชี่ยวชาญแห่งการเติบโต", "อัปเลเวลถึง 10", "", 0],
  ["title_verified", "title", "พลเมืองยืนยันตัวจริง", "ผ่านการยืนยันตัวตน", "", 0],
  ["badge_first_quest", "badge", "เหรียญเควสแรก", "ผ่านเควสแรกสำเร็จ", "🎖️", 0],
  ["badge_quest_10", "badge", "สายเควสตัวจริง", "ผ่านเควสครบ 10 ครั้ง", "⚔️", 0],
  ["badge_skill_3", "badge", "นักสะสมสกิล", "ปลดล็อกสกิลครบ 3", "🧠", 0],
  ["badge_first_sale", "badge", "ผู้สร้างรายได้", "ขายสินค้าแรกสำเร็จ", "💠", 0],
  ["badge_verified", "badge", "ตรวจสอบตัวตนแล้ว", "ยืนยันตัวตนกับระบบสำเร็จ", "✅", 0],
];

async function ensureRewards() {
  const stmts = REWARD_DEFS.map((r) =>
    env.DB.prepare(
      "INSERT OR IGNORE INTO rewards_catalog (code, reward_type, name, description, icon_url, criteria_json, exp_bonus) VALUES (?, ?, ?, ?, ?, '{}', ?)"
    ).bind(r[0], r[1], r[2], r[3], r[4], r[5])
  );
  await env.DB.batch(stmts);
}

const MIGRATIONS = [
  "ALTER TABLE posts ADD COLUMN title TEXT DEFAULT ''",
  "ALTER TABLE posts ADD COLUMN type TEXT DEFAULT 'general'",
  "ALTER TABLE posts ADD COLUMN category TEXT DEFAULT 'general'",
  "ALTER TABLE posts ADD COLUMN tags TEXT DEFAULT ''",
  "ALTER TABLE posts ADD COLUMN media_url TEXT DEFAULT ''",
  "ALTER TABLE posts ADD COLUMN visibility TEXT DEFAULT 'public'",
  "ALTER TABLE posts ADD COLUMN poll_options TEXT DEFAULT ''",
  "ALTER TABLE posts ADD COLUMN pinned INTEGER DEFAULT 0",
  "ALTER TABLE posts ADD COLUMN deleted INTEGER DEFAULT 0",
  "ALTER TABLE posts ADD COLUMN edited_at TEXT",
  "ALTER TABLE comments ADD COLUMN parent_id INTEGER",
  "ALTER TABLE comments ADD COLUMN deleted INTEGER DEFAULT 0",
  "ALTER TABLE reactions ADD COLUMN type TEXT DEFAULT 'like'",
  "ALTER TABLE quests ADD COLUMN structure TEXT DEFAULT 'side'",
  "ALTER TABLE quests ADD COLUMN duration TEXT DEFAULT 'daily'",
  "ALTER TABLE quests ADD COLUMN domain TEXT DEFAULT 'general'",
  // คอลัมน์ใหม่ของ v2 (ฐานข้อมูลเดิมจะ ALTER เพิ่ม / ฐานใหม่มีอยู่แล้วใน SCHEMA)
  "ALTER TABLE users ADD COLUMN email TEXT",
  "ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active'",
  "ALTER TABLE quests ADD COLUMN status TEXT DEFAULT 'active'",
  "ALTER TABLE quests ADD COLUMN visibility TEXT DEFAULT 'public'",
  "ALTER TABLE quests ADD COLUMN gen_tags TEXT DEFAULT ''",
  "ALTER TABLE posts ADD COLUMN group_id INTEGER",
  "ALTER TABLE groups ADD COLUMN domain TEXT DEFAULT 'life'",
  "ALTER TABLE groups ADD COLUMN visibility TEXT DEFAULT 'public'",
];

// การย้ายข้อมูลเดิม (run ทุกครั้งแบบ idempotent — ใช้ INSERT OR IGNORE / UPDATE แบบไม่ทับของใหม่)
const BACKFILL_SQL = [
  // profiles / identities / wallets จาก users
  `INSERT OR IGNORE INTO profiles (user_id, display_name, username, avatar_url, visibility, bio, world_theme, interests)
   SELECT id, COALESCE(display_name, username), username, '', 'public', COALESCE(bio, ''), COALESCE(world_theme, 'nebula'), COALESCE(interests, '[]') FROM users`,
  `INSERT OR IGNORE INTO user_identities (user_id, verification_status) SELECT id, 'unverified' FROM users`,
  `INSERT OR IGNORE INTO xen_wallets (user_id, balance) SELECT id, COALESCE(coins, 0) FROM users`,
  // ยอด XEN เปิดบัญชี = เหรียญเดิม (มี idempotency_key กันซ้ำ)
  `INSERT OR IGNORE INTO xen_ledger_entries (user_id, amount, allowed_source, source_ref, idempotency_key, note, created_at)
   SELECT id, COALESCE(coins, 0), 'migration_opening', 'legacy_coins', 'xen:migrate:coins:user:' || id,
     'ยอดยกมาจากระบบเหรียญเดิม (migration)', datetime('now')
   FROM users WHERE COALESCE(coins, 0) > 0`,
  // เปลี่ยนค่า verification เก่า (self/evidence/ai) เป็น self_check/manual_review
  `UPDATE quests SET verification = 'self_check' WHERE verification = 'self'`,
  `UPDATE quests SET verification = 'manual_review' WHERE verification IN ('evidence', 'ai')`,
  // รางวัล: ย้าย achievements เดิมเข้า rewards_catalog (ฐานใหม่ไม่มีตารางเก่า จะ error แล้วข้าม)
  `INSERT OR IGNORE INTO rewards_catalog (code, reward_type, name, description, icon_url, criteria_json, exp_bonus)
   SELECT a.code, 'achievement', a.name, a.description, '', '{}', COALESCE(a.exp_bonus, 0) FROM achievements a`,
  `INSERT OR IGNORE INTO user_rewards (user_id, reward_id, unlocked_at)
   SELECT ua.user_id, rc.id, ua.earned_at
   FROM user_achievements ua
   JOIN achievements a ON a.id = ua.achievement_id
   JOIN rewards_catalog rc ON rc.code = a.code`,
  // submissions: ย้าย attempts เดิมเข้า quest_submissions (กันซ้ำด้วย legacy_attempt_id UNIQUE)
  `INSERT OR IGNORE INTO quest_submissions (user_id, quest_id, status, evidence, note, submitted_at, decided_at, created_at, legacy_attempt_id)
   SELECT a.user_id, a.quest_id, a.status, a.evidence, a.note, a.submitted_at, a.decided_at, a.created_at, a.id FROM attempts a`,
];

async function backfill() {
  for (const sql of BACKFILL_SQL) {
    try { await env.DB.prepare(sql).run(); } catch (err) {}
  }
  // สร้าง quest_verifications ให้ submission ที่ตัดสินแล้วแต่ยังไม่มีบันทึกการตรวจ
  try {
    await env.DB.prepare(
      `INSERT INTO quest_verifications (submission_id, method, reviewer_id, decision, reason, verified_at)
       SELECT s.id, COALESCE(q.verification, 'manual_review'), NULL, s.status, COALESCE(s.note, ''), s.decided_at
       FROM quest_submissions s JOIN quests q ON q.id = s.quest_id
       WHERE s.status IN ('approved', 'rejected') AND s.decided_at IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM quest_verifications v WHERE v.submission_id = s.id)`
    ).run();
  } catch (err) {}

  // มิติความก้าวหน้า: overall สะท้อน users เดิม, skill/learning จากเควสที่ผ่าน, achievement จากรางวัลที่ได้
  try {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO user_progress_dimensions (user_id, dimension_type, ref_id, exp, level)
       SELECT id, 'overall_level', 0, COALESCE(exp, 0), COALESCE(level, 1) FROM users`
    ).run();
    const dims = [
      ["skill", `SELECT s.user_id uid, COALESCE(SUM(q.exp_reward), 0) e FROM quest_submissions s JOIN quests q ON q.id = s.quest_id WHERE s.status = 'approved' AND q.type = 'skill' GROUP BY s.user_id`],
      ["learning", `SELECT s.user_id uid, COALESCE(SUM(q.exp_reward), 0) e FROM quest_submissions s JOIN quests q ON q.id = s.quest_id WHERE s.status = 'approved' AND q.type = 'learning' GROUP BY s.user_id`],
      ["achievement", `SELECT ur.user_id uid, COALESCE(SUM(rc.exp_bonus), 0) e FROM user_rewards ur JOIN rewards_catalog rc ON rc.id = ur.reward_id GROUP BY ur.user_id`],
    ];
    for (const [type, sql] of dims) {
      const rows = await env.DB.prepare(sql).all();
      for (const r of rows.results) {
        const res = applyLevelGain(r.e, 1);
        await env.DB.prepare(
          "INSERT OR IGNORE INTO user_progress_dimensions (user_id, dimension_type, ref_id, exp, level) VALUES (?, ?, 0, ?, ?)"
        ).bind(r.uid, type, res.exp, res.level).run();
      }
    }
  } catch (err) {}

  // ประวัติ progression_events ย้อนหลัง (append-only, กันซ้ำด้วย idempotency_key)
  try {
    await env.DB.prepare(
      `INSERT OR IGNORE INTO progression_events (user_id, source_type, source_id, dimension_type, delta_exp, idempotency_key, created_at)
       SELECT s.user_id, 'quest_submission', s.id, 'overall_level', q.exp_reward,
         'quest_submission:' || s.id || ':overall', COALESCE(s.decided_at, s.created_at)
       FROM quest_submissions s JOIN quests q ON q.id = s.quest_id WHERE s.status = 'approved'`
    ).run();
    await env.DB.prepare(
      `INSERT OR IGNORE INTO progression_events (user_id, source_type, source_id, dimension_type, delta_exp, idempotency_key, created_at)
       SELECT s.user_id, 'quest_submission', s.id, 'skill', q.exp_reward,
         'quest_submission:' || s.id || ':skill', COALESCE(s.decided_at, s.created_at)
       FROM quest_submissions s JOIN quests q ON q.id = s.quest_id WHERE s.status = 'approved' AND q.type = 'skill'`
    ).run();
    await env.DB.prepare(
      `INSERT OR IGNORE INTO progression_events (user_id, source_type, source_id, dimension_type, delta_exp, idempotency_key, created_at)
       SELECT s.user_id, 'quest_submission', s.id, 'learning', q.exp_reward,
         'quest_submission:' || s.id || ':learning', COALESCE(s.decided_at, s.created_at)
       FROM quest_submissions s JOIN quests q ON q.id = s.quest_id WHERE s.status = 'approved' AND q.type = 'learning'`
    ).run();
    await env.DB.prepare(
      `INSERT OR IGNORE INTO progression_events (user_id, source_type, source_id, dimension_type, delta_exp, idempotency_key, created_at)
       SELECT ur.user_id, 'reward', ur.reward_id, 'achievement', COALESCE(rc.exp_bonus, 0),
         'reward:' || ur.reward_id || ':user:' || ur.user_id || ':achievement', COALESCE(ur.unlocked_at, datetime('now'))
       FROM user_rewards ur JOIN rewards_catalog rc ON rc.id = ur.reward_id WHERE COALESCE(rc.exp_bonus, 0) > 0`
    ).run();
    await env.DB.prepare(
      `INSERT OR IGNORE INTO progression_events (user_id, source_type, source_id, dimension_type, delta_exp, idempotency_key, created_at)
       SELECT ur.user_id, 'reward', ur.reward_id, 'overall_level', COALESCE(rc.exp_bonus, 0),
         'reward:' || ur.reward_id || ':user:' || ur.user_id || ':overall', COALESCE(ur.unlocked_at, datetime('now'))
       FROM user_rewards ur JOIN rewards_catalog rc ON rc.id = ur.reward_id WHERE COALESCE(rc.exp_bonus, 0) > 0`
    ).run();
  } catch (err) {}
}

let initPromise = null;
function ready() {
  if (!initPromise) {
    initPromise = (async () => {
      for (const sql of SCHEMA) await env.DB.prepare(sql).run();
      for (const sql of MIGRATIONS) {
        try { await env.DB.prepare(sql).run(); } catch (err) {}
      }
      await ensureRewards();
      await seed();
      await ensureSeedQuests();
      await ensureSeedPosts();
      await backfill();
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

// ============================================================
// ระบบความก้าวหน้า (EXP) — append-only + idempotency
// ============================================================

// บันทึก progression_event (ถ้า idempotency_key ซ้ำ = ไม่ให้ EXP อีก)
async function insertProgressionEvent(evt) {
  const r = await env.DB.prepare(
    "INSERT OR IGNORE INTO progression_events (user_id, source_type, source_id, dimension_type, delta_exp, idempotency_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(evt.userId, evt.sourceType, evt.sourceId ?? null, evt.dimensionType, evt.deltaExp, evt.idempotencyKey, evt.createdAt || nowSql()).run();
  return (r.meta.changes || 0) > 0;
}

async function bumpDimension(userId, dimensionType, deltaExp) {
  await env.DB.prepare(
    "INSERT OR IGNORE INTO user_progress_dimensions (user_id, dimension_type, ref_id, exp, level) VALUES (?, ?, 0, 0, 1)"
  ).bind(userId, dimensionType).run();
  const row = await env.DB.prepare(
    "SELECT exp, level FROM user_progress_dimensions WHERE user_id = ? AND dimension_type = ? AND ref_id = 0"
  ).bind(userId, dimensionType).first();
  const res = applyLevelGain(row.exp + deltaExp, row.level);
  await env.DB.prepare(
    "UPDATE user_progress_dimensions SET exp = ?, level = ? WHERE user_id = ? AND dimension_type = ? AND ref_id = 0"
  ).bind(res.exp, res.level, userId, dimensionType).run();
  return res;
}

// มิติ overall_level = เลเวลหลัก (เก็บใน users คู่กับ user_progress_dimensions)
async function awardExp(userId, amount, meta) {
  const inserted = await insertProgressionEvent({
    ...meta, userId, dimensionType: "overall_level", deltaExp: amount,
  });
  if (!inserted) return { duplicate: true };
  await env.DB.prepare(
    "INSERT OR IGNORE INTO user_progress_dimensions (user_id, dimension_type, ref_id, exp, level) VALUES (?, 'overall_level', 0, 0, 1)"
  ).bind(userId).run();
  const u = await env.DB.prepare("SELECT exp, level, skill_points FROM users WHERE id = ?").bind(userId).first();
  const res = applyLevelGain(u.exp + amount, u.level);
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET exp = ?, level = ?, skill_points = ? WHERE id = ?")
      .bind(res.exp, res.level, u.skill_points + res.gained, userId),
    env.DB.prepare("UPDATE user_progress_dimensions SET exp = ?, level = ? WHERE user_id = ? AND dimension_type = 'overall_level' AND ref_id = 0")
      .bind(res.exp, res.level, userId),
  ]);
  if (res.gained > 0) await checkLevelRewards(userId, res.level);
  return { level: res.level, exp: res.exp, gained_levels: res.gained, duplicate: false };
}

// มิติรอง (skill / learning / achievement)
async function awardDimensionExp(userId, dimensionType, amount, meta) {
  const inserted = await insertProgressionEvent({
    ...meta, userId, dimensionType, deltaExp: amount,
  });
  if (!inserted) return { duplicate: true };
  const res = await bumpDimension(userId, dimensionType, amount);
  return { level: res.level, exp: res.exp, gained_levels: res.gained, duplicate: false };
}

// EXP จากการผ่านเควส: ลงมิติ overall + (ถ้าเป็นเควสสกิล/การเรียนรู้) มิตินั้นด้วย
async function awardQuestExp(userId, quest, submissionId) {
  const base = { sourceType: "quest_submission", sourceId: submissionId, createdAt: nowSql() };
  const overall = await awardExp(userId, quest.exp_reward, {
    ...base, idempotencyKey: KEYS.questSubmission(submissionId, "overall"),
  });
  let dimension = null;
  if (quest.type === "skill" || quest.type === "learning") {
    dimension = await awardDimensionExp(userId, quest.type, quest.exp_reward, {
      ...base, idempotencyKey: KEYS.questSubmission(submissionId, quest.type),
    });
  }
  return { overall, dimension };
}

// ============================================================
// ระบบรางวัล (achievement / title / badge) — showcase only
// ============================================================
async function grantReward(userId, code) {
  const r = await env.DB.prepare("SELECT * FROM rewards_catalog WHERE code = ?").bind(code).first();
  if (!r) return null;
  const ins = await env.DB.prepare(
    "INSERT OR IGNORE INTO user_rewards (user_id, reward_id, unlocked_at) VALUES (?, ?, ?)"
  ).bind(userId, r.id, nowSql()).run();
  if ((ins.meta.changes || 0) === 0) return null; // มีรางวัลนี้อยู่แล้ว
  let expResult = null;
  if (r.exp_bonus > 0) {
    expResult = await awardExp(userId, r.exp_bonus, {
      sourceType: "reward", sourceId: r.id, idempotencyKey: KEYS.reward(r.id, userId, "overall"),
    });
    await awardDimensionExp(userId, "achievement", r.exp_bonus, {
      sourceType: "reward", sourceId: r.id, idempotencyKey: KEYS.reward(r.id, userId, "achievement"),
    });
  }
  return { reward: r, exp_result: expResult };
}

async function checkLevelRewards(userId, level) {
  const thresholds = [
    [3, "title_level_3"], [5, "level_5"], [5, "title_level_5"],
    [10, "level_10"], [10, "title_level_10"],
  ];
  for (const [min, code] of thresholds) {
    if (level >= min) await grantReward(userId, code);
  }
}

async function checkQuestRewards(userId) {
  const row = await env.DB.prepare(
    "SELECT COUNT(*) c FROM quest_submissions WHERE user_id = ? AND status = 'approved'"
  ).bind(userId).first();
  if (row.c >= 1) { await grantReward(userId, "first_quest"); await grantReward(userId, "badge_first_quest"); }
  if (row.c >= 10) { await grantReward(userId, "quest_10"); await grantReward(userId, "badge_quest_10"); }
}

// ============================================================
// ระบบ XEN — กระเป๋า + บัญชีแยกประเภท append-only + idempotency
// กติกาเหล็ก: เควสให้ EXP เท่านั้น ห้ามเขียน XEN จากเควสเด็ดขาด
// ============================================================
async function ensureWallet(userId) {
  await env.DB.prepare("INSERT OR IGNORE INTO xen_wallets (user_id, balance) VALUES (?, 0)").bind(userId).run();
  return env.DB.prepare("SELECT balance FROM xen_wallets WHERE user_id = ?").bind(userId).first();
}

async function getXenBalance(userId) {
  const w = await env.DB.prepare("SELECT balance FROM xen_wallets WHERE user_id = ?").bind(userId).first();
  return w ? w.balance : 0;
}

async function postXen({ userId, amount, source, idempotencyKey, note = "", sourceRef = "" }) {
  if (!isXenSourceAllowed(source)) {
    throw Object.assign(
      new Error(`แหล่งที่มาของ XEN ไม่ได้รับอนุญาต: ${source} (เควสให้ EXP เท่านั้น ไม่ให้ XEN)`),
      { status: 400 }
    );
  }
  const ins = await env.DB.prepare(
    "INSERT OR IGNORE INTO xen_ledger_entries (user_id, amount, allowed_source, source_ref, idempotency_key, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).bind(userId, amount, source, sourceRef, idempotencyKey, note, nowSql()).run();
  if ((ins.meta.changes || 0) === 0) return { duplicate: true };
  const wallet = await ensureWallet(userId);
  const balance = wallet.balance + amount;
  if (balance < 0) throw Object.assign(new Error("ยอด XEN ไม่พอ"), { status: 400 });
  await env.DB.prepare("UPDATE xen_wallets SET balance = ?, updated_at = ? WHERE user_id = ?")
    .bind(balance, nowSql(), userId).run();
  return { duplicate: false, balance };
}

async function isVerifiedUser(userId) {
  const row = await env.DB.prepare("SELECT verification_status FROM user_identities WHERE user_id = ?")
    .bind(userId).first();
  return !!(row && row.verification_status === "verified");
}

// ============================================================
// audit log — ทุกการอนุมัติ/แอดมิน/ธุรกรรม XEN ต้องบันทึก
// ============================================================
async function auditLog(actorId, action, targetType, targetId, metadata) {
  await env.DB.prepare(
    "INSERT INTO audit_logs (actor_id, action, target_type, target_id, metadata_json) VALUES (?, ?, ?, ?, ?)"
  ).bind(actorId ?? null, action, targetType || "", String(targetId ?? ""), JSON.stringify(metadata || {})).run();
}

// AI ช่วยประเมินหลักฐาน (เป็น "คำแนะนำ" ให้ผู้ตรวจเท่านั้น ไม่ใช่การตัดสิน)
function aiEvidenceAdvice(evidence) {
  const text = String(evidence || "").trim();
  let score = 0;
  const notes = [];
  if (text.length >= 40) score += 1;
  else notes.push("หลักฐานสั้นไป (ควรมีอย่างน้อย 40 ตัวอักษร)");
  if (text.length >= 80) score += 1;
  else notes.push("ควรอธิบายละเอียดขึ้น (80 ตัวอักษรขึ้นไป)");
  if (/\d/.test(text)) score += 1;
  else notes.push("ควรระบุตัวเลข เช่น เวลา จำนวนครั้ง หรือระยะทาง");
  return score >= 2
    ? `AI แนะนำ: หลักฐานน่าเชื่อถือ (${score}/3)`
    : `AI แนะนำ: ${notes.join(" ; ")} (${score}/3)`;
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
      `ราคาพื้นฐานของประเภทนี้ ${base[input.type]} XEN`,
      `ความต้องการตลาด x${demand[input.type]}`,
      ...breakdown,
      `ราคาที่แนะนำ ${price} XEN`,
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
  const result = await env.DB.prepare("INSERT INTO users (username, password_hash, display_name) VALUES (?, ?, ?)")
    .bind(username, hash, username).run();
  const userId = result.meta.last_row_id;
  // สร้างชุดข้อมูล v2: profiles (สาธารณะ) / identities (ส่วนตัว) / wallets (XEN) / มิติความก้าวหน้า
  await env.DB.batch([
    env.DB.prepare("INSERT INTO profiles (user_id, display_name, username) VALUES (?, ?, ?)")
      .bind(userId, username, username),
    env.DB.prepare("INSERT INTO user_identities (user_id, verification_status) VALUES (?, 'unverified')").bind(userId),
    env.DB.prepare("INSERT INTO xen_wallets (user_id, balance) VALUES (?, 0)").bind(userId),
    env.DB.prepare("INSERT INTO user_progress_dimensions (user_id, dimension_type, ref_id, exp, level) VALUES (?, 'overall_level', 0, 0, 1)").bind(userId),
  ]);
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(userId).first();
  const token = makeToken();
  await env.DB.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)").bind(token, user.id).run();
  res.status(201).json({ token, user: await shapeUser(user) });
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
  res.json({ token, user: await shapeUser(user) });
});

app.post("/api/auth/logout", requireAuth, async (req, res) => {
  const token = (req.headers.authorization || "").slice(7);
  await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
  res.status(204).end();
});

function parseInterests(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

// Persisted per-domain focus preferences (ON/OFF + weight) for skill-driven ranking.
async function ensureSkillPreferences(user) {
  const rows = await env.DB.prepare(
    "SELECT skill_domain, is_active, focus_weight FROM user_skill_preferences WHERE user_id = ?"
  ).bind(user.id).all();
  const map = {};
  for (const r of rows.results) {
    map[r.skill_domain] = {
      skill_domain: r.skill_domain,
      is_active: !!r.is_active,
      focus_weight: Number(r.focus_weight),
    };
  }
  const interests = parseInterests(user.interests);
  const hasInterests = interests.length > 0;
  for (const domain of SKILL_DOMAINS) {
    if (!map[domain]) {
      const active = hasInterests ? interests.includes(domain) : true;
      const weight = active ? 1 : 0;
      await env.DB.prepare(
        `INSERT OR IGNORE INTO user_skill_preferences (user_id, skill_domain, is_active, focus_weight, updated_at)
         VALUES (?, ?, ?, ?, ?)`
      ).bind(user.id, domain, active ? 1 : 0, weight, nowSql()).run();
      map[domain] = { skill_domain: domain, is_active: active, focus_weight: weight };
    }
  }
  return map;
}

function skillPreferenceList(map) {
  return SKILL_DOMAINS.map((domain) => map[domain]);
}

// สรุปมิติความก้าวหน้าทั้ง 4 ของผู้ใช้ (Option A: Multi-Dimensional Progression)
async function dimensionSummary(userId) {
  const rows = await env.DB.prepare(
    "SELECT dimension_type, exp, level FROM user_progress_dimensions WHERE user_id = ? AND ref_id = 0"
  ).bind(userId).all();
  const map = {};
  for (const r of rows.results) map[r.dimension_type] = r;
  const out = {};
  for (const d of PROGRESSION.dimensions) {
    const r = map[d] || { exp: 0, level: 1 };
    out[d] = { exp: r.exp, level: r.level, next_level_exp: levelNeed(r.level) };
  }
  return out;
}

async function rewardsSummary(userId) {
  const rows = await env.DB.prepare(
    `SELECT rc.reward_type, COUNT(*) c FROM user_rewards ur JOIN rewards_catalog rc ON rc.id = ur.reward_id
     WHERE ur.user_id = ? GROUP BY rc.reward_type`
  ).bind(userId).all();
  const totals = await env.DB.prepare(
    "SELECT reward_type, COUNT(*) c FROM rewards_catalog GROUP BY reward_type"
  ).all();
  const earned = { achievement: 0, title: 0, badge: 0 };
  const total = { achievement: 0, title: 0, badge: 0 };
  for (const r of rows.results) earned[r.reward_type] = r.c;
  for (const r of totals.results) total[r.reward_type] = r.c;
  return { earned, total };
}

app.get("/api/me", requireAuth, async (req, res) => {
  const me = await shapeUser(req.user);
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
    dimensions: await dimensionSummary(me.id),
    rewards: await rewardsSummary(me.id),
    currency: CURRENCY.code,
    unlocked_skills: skills.c,
    global_rank: better.c + 1,
    friends: friends.c,
    generation: genOf(me.age),
  });
});

// รายละเอียดมิติความก้าวหน้า (การ์ด 4 ใบบนแดชบอร์ด)
app.get("/api/me/progress", requireAuth, async (req, res) => {
  const dims = await dimensionSummary(req.user.id);
  const unlocked = await env.DB.prepare(
    "SELECT COUNT(*) c FROM user_skills WHERE user_id = ?"
  ).bind(req.user.id).first();
  const learning = await env.DB.prepare(
    `SELECT COUNT(*) c FROM quest_submissions s JOIN quests q ON q.id = s.quest_id
     WHERE s.user_id = ? AND s.status = 'approved' AND q.type = 'learning'`
  ).bind(req.user.id).first();
  const skill = await env.DB.prepare(
    `SELECT COUNT(*) c FROM quest_submissions s JOIN quests q ON q.id = s.quest_id
     WHERE s.user_id = ? AND s.status = 'approved' AND q.type = 'skill'`
  ).bind(req.user.id).first();
  res.json({
    dimensions: dims,
    extra: {
      overall_level: { global_rank: null },
      skill: { unlocked_skills: unlocked.c, skill_points: req.user.skill_points, approved_skill_quests: skill.c },
      achievement: await rewardsSummary(req.user.id),
      learning: { approved_learning_quests: learning.c },
    },
  });
});

// Activity timeline — จาก progression_events จริง
app.get("/api/me/activity", requireAuth, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT e.id, e.source_type, e.source_id, e.dimension_type, e.delta_exp, e.created_at,
       q.title AS quest_title, rc.name AS reward_name, rc.reward_type, rc.icon_url AS reward_icon
     FROM progression_events e
     LEFT JOIN quest_submissions s ON s.id = e.source_id AND e.source_type = 'quest_submission'
     LEFT JOIN quests q ON q.id = s.quest_id
     LEFT JOIN rewards_catalog rc ON rc.id = e.source_id AND e.source_type = 'reward'
     WHERE e.user_id = ? ORDER BY e.created_at DESC, e.id DESC LIMIT 20`
  ).bind(req.user.id).all();
  res.json(rows.results.map((e) => ({
    id: e.id,
    kind: e.source_type === "quest_submission" ? "quest" : "reward",
    dimension_type: e.dimension_type,
    delta_exp: e.delta_exp,
    quest_title: e.quest_title || null,
    reward_name: e.reward_name || null,
    reward_type: e.reward_type || null,
    reward_icon: e.reward_icon || null,
    created_at: e.created_at,
  })));
});

// โปรไฟล์สาธารณะ — ห้ามมีข้อมูลส่วนตัว (birthdate / identity_ref / email / ยอด XEN)
app.get("/api/profiles/:username", requireAuth, async (req, res) => {
  const u = await env.DB.prepare("SELECT * FROM users WHERE username = ?")
    .bind(String(req.params.username || "")).first();
  if (!u) return res.status(404).json({ error: "ไม่พบผู้ใช้นี้" });
  const profile = await env.DB.prepare("SELECT avatar_url, active_title_id FROM profiles WHERE user_id = ?")
    .bind(u.id).first();
  let activeTitle = null;
  if (profile && profile.active_title_id) {
    activeTitle = await env.DB.prepare("SELECT name FROM rewards_catalog WHERE id = ?")
      .bind(profile.active_title_id).first();
  }
  const verified = await isVerifiedUser(u.id);
  const skills = await env.DB.prepare("SELECT COUNT(*) c FROM user_skills WHERE user_id = ?")
    .bind(u.id).first();
  const rewards = await rewardsSummary(u.id);
  res.json({
    username: u.username,
    display_name: u.display_name || u.username,
    avatar_url: (profile && profile.avatar_url) || "",
    bio: u.bio || "",
    level: u.level,
    active_title: activeTitle ? activeTitle.name : null,
    verified,
    unlocked_skills: skills.c,
    rewards,
    created_at: u.created_at,
  });
});

// ยืนยันตัวตน (ระบบจำลอง KYC สำหรับแฮ็กกาธอน — ข้อมูลส่วนตัวเก็บใน user_identities เท่านั้น)
app.post("/api/me/identity/verify", requireAuth, async (req, res) => {
  const ref = String((req.body || {}).identity_ref || "").trim();
  if (ref.length < 4 || ref.length > 60) {
    return res.status(400).json({ error: "กรุณาใส่รหัสอ้างอิงตัวตน เช่น เลขบัตรประชาชนหรือรหัสนักเรียน (4-60 ตัวอักษร)" });
  }
  const now = nowSql();
  await env.DB.prepare(
    `INSERT INTO user_identities (user_id, verification_status, verified_at, identity_ref) VALUES (?, 'verified', ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET verification_status = 'verified', verified_at = excluded.verified_at, identity_ref = excluded.identity_ref`
  ).bind(req.user.id, now, ref).run();
  await auditLog(req.user.id, "identity.verified", "user", req.user.id, { method: "simulated_kyc" });
  await grantReward(req.user.id, "title_verified");
  await grantReward(req.user.id, "badge_verified");
  res.json({ ok: true, verified: true });
});

// ตั้งยศที่ใช้แสดง (เฉพาะยศที่ตัวเองปลดล็อกแล้ว)
app.post("/api/me/title", requireAuth, async (req, res) => {
  const rewardId = parseInt((req.body || {}).reward_id, 10);
  const owned = await env.DB.prepare(
    `SELECT rc.id, rc.name FROM user_rewards ur JOIN rewards_catalog rc ON rc.id = ur.reward_id
     WHERE ur.user_id = ? AND rc.reward_type = 'title' AND rc.id = ?`
  ).bind(req.user.id, rewardId).first();
  if (!owned) return res.status(400).json({ error: "คุณยังไม่มียศนี้ (ต้องปลดล็อกจากรางวัลก่อน)" });
  await env.DB.prepare("UPDATE profiles SET active_title_id = ? WHERE user_id = ?")
    .bind(owned.id, req.user.id).run();
  res.json({ ok: true, active_title: { id: owned.id, name: owned.name } });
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
  const name = String(display_name).trim();
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET display_name = ?, birthdate = ?, interests = ?, onboarded = 1 WHERE id = ?")
      .bind(name, birthdate, JSON.stringify(list), req.user.id),
    env.DB.prepare("UPDATE profiles SET display_name = ?, username = ?, interests = ? WHERE user_id = ?")
      .bind(name, req.user.username, JSON.stringify(list), req.user.id),
  ]);
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(req.user.id).first();
  res.json({ user: await shapeUser(user) });
});

app.put("/api/me", requireAuth, async (req, res) => {
  const { display_name, bio, world_theme, avatar_url } = req.body || {};
  const u = req.user;
  const name = display_name !== undefined ? String(display_name).trim() : u.display_name;
  const newBio = bio !== undefined ? String(bio).slice(0, 300) : u.bio;
  const theme = world_theme !== undefined && THEMES.includes(world_theme) ? world_theme : u.world_theme;
  let avatar = avatar_url !== undefined ? String(avatar_url || "").trim() : null;
  if (avatar && !/^https?:\/\//i.test(avatar)) {
    return res.status(400).json({ error: "ลิงก์รูปโปรไฟล์ต้องขึ้นต้นด้วย http หรือ https" });
  }
  if (avatar) avatar = avatar.slice(0, 500);
  if (name.length < 2) return res.status(400).json({ error: "ชื่อที่แสดงต้องมี 2 ตัวอักษรขึ้นไป" });
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET display_name = ?, bio = ?, world_theme = ? WHERE id = ?")
      .bind(name, newBio, theme, u.id),
    env.DB.prepare("UPDATE profiles SET display_name = ?, bio = ?, world_theme = ?" + (avatar !== null ? ", avatar_url = ?" : "") + " WHERE user_id = ?")
      .bind(...(avatar !== null ? [name, newBio, theme, avatar, u.id] : [name, newBio, theme, u.id])),
  ]);
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(u.id).first();
  res.json({ user: await shapeUser(user) });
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

// แปลงเควสเป็นชื่อฟิลด์มาตรฐาน API (duration_type / dev_domain / creator_id)
function questApiShape(q) {
  if (!q) return q;
  return {
    ...q,
    verification: normalizeVerifyMethod(q.verification),
    duration_type: q.duration,
    dev_domain: q.domain,
    creator_id: q.created_by,
    gen_tags: parseCsvList(q.gen_tags),
  };
}

app.get("/api/quests", requireAuth, async (req, res) => {
  const filter = req.query.filter === "created" ? "created" : "available";
  const type = QUEST_TYPES.includes(req.query.type) ? req.query.type : null;
  const domain = KNOWLEDGE_DOMAINS.includes(req.query.domain) ? req.query.domain : null;
  const age = ageFrom(req.user.birthdate);
  const previewKey = req.user.role === "admin" ? normalizeGenPreview(req.query.preview_gen) : null;
  const previewRange = previewKey ? GEN_PREVIEWS[previewKey] : null;
  let sql = `SELECT q.*, u.display_name creator_name, u.username creator_username,
    (SELECT COUNT(*) FROM quest_submissions s WHERE s.quest_id = q.id) AS engagement_count
    FROM quests q LEFT JOIN users u ON u.id = q.created_by WHERE 1=1`;
  const binds = [];
  if (filter === "created") {
    sql += " AND q.created_by = ?";
    binds.push(req.user.id);
  } else {
    sql += " AND q.status = 'active' AND q.visibility = 'public'";
  }
  if (type) {
    sql += " AND q.type = ?";
    binds.push(type);
  }
  if (domain) {
    sql += " AND q.domain = ?";
    binds.push(domain);
  }
  sql += " ORDER BY q.id DESC";
  const rows = await env.DB.prepare(sql).bind(...binds).all();
  const submissions = await env.DB.prepare(
    "SELECT id, quest_id, status FROM quest_submissions WHERE user_id = ?"
  ).bind(req.user.id).all();
  const myMap = {};
  for (const s of submissions.results) myMap[s.quest_id] = s;
  const prefMap = filter === "available" ? await ensureSkillPreferences(req.user) : {};
  let items = rows.results
    .filter((q) => {
      if (filter !== "available") return true;
      if (previewRange) {
        const tags = parseCsvList(q.gen_tags);
        if (tags.length) return tags.includes(previewKey);
        return q.min_age <= previewRange.max && q.max_age >= previewRange.min;
      }
      if (age !== null && (age < q.min_age || age > q.max_age)) return false;
      return true;
    })
    .map((q) => questApiShape({
      ...q,
      creator_name: q.source === "ai" ? "AI" : (q.creator_name || "AI"),
      my_submission: myMap[q.id] || null,
    }));

  const sortMode = req.query.sort || "recommended";
  if (filter === "available" && sortMode === "recommended") {
    const weights = SKILL_DOMAINS.map((d) => (prefMap[d] && prefMap[d].is_active ? Number(prefMap[d].focus_weight) : 0));
    const maxWeight = Math.max(0, ...weights);
    const maxEngagement = Math.max(0, ...items.map((q) => Number(q.engagement_count) || 0));
    const now = Date.now();
    items = items.map((q) => {
      const pref = prefMap[q.domain];
      const rawWeight = pref && pref.is_active ? Number(pref.focus_weight) : 0;
      const skillWeight = maxWeight > 0 ? rawWeight / maxWeight : 0;
      let recency = 0.5;
      if (q.created_at) {
        const ts = new Date(String(q.created_at).replace(" ", "T") + "Z").getTime();
        if (!Number.isNaN(ts)) recency = Math.max(0, Math.min(1, 1 - (now - ts) / (30 * 86400000)));
      }
      const engagement = maxEngagement > 0 ? (Number(q.engagement_count) || 0) / maxEngagement : 0;
      const discovery = 1 - skillWeight;
      const score = 0.45 * skillWeight + 0.25 * recency + 0.20 * engagement + 0.10 * discovery;
      return {
        ...q,
        skill_weight: Number(skillWeight.toFixed(4)),
        recency_score: Number(recency.toFixed(4)),
        engagement_score: Number(engagement.toFixed(4)),
        discovery_score: Number(discovery.toFixed(4)),
        recommend_score: Number(score.toFixed(4)),
        preview_gen: previewKey,
      };
    }).sort((a, b) => b.recommend_score - a.recommend_score || b.id - a.id);
  }
  res.json(items);
});

app.post("/api/quests", requireAuth, async (req, res) => {
  const { title, description, type, difficulty, min_age, max_age } = req.body || {};
  if (!title || String(title).trim().length < 3 || String(title).length > 120) {
    return res.status(400).json({ error: "ชื่อเควสต้องมี 3-120 ตัวอักษร" });
  }
  if (!QUEST_TYPES.includes(type)) return res.status(400).json({ error: "ประเภทเควสไม่ถูกต้อง" });
  if (!DIFFICULTIES.includes(difficulty)) return res.status(400).json({ error: "ระดับความยากไม่ถูกต้อง" });
  const structure = QUEST_STRUCTURES.includes((req.body || {}).structure) ? req.body.structure : "side";
  const duration = QUEST_DURATIONS.includes((req.body || {}).duration_type || (req.body || {}).duration)
    ? (req.body || {}).duration_type || (req.body || {}).duration
    : (type === "longterm" ? "long_term" : "daily");
  const domain = KNOWLEDGE_DOMAINS.includes((req.body || {}).dev_domain || (req.body || {}).domain)
    ? (req.body || {}).dev_domain || (req.body || {}).domain
    : "life";
  const minAge = Math.max(0, Math.min(100, parseInt(min_age, 10) || 0));
  const maxAge = Math.max(minAge, Math.min(120, parseInt(max_age, 10) || 120));
  const rawGenTags = parseCsvList((req.body || {}).gen_tags);
  const genTags = rawGenTags.length
    ? rawGenTags.filter((tag) => GEN_PREVIEWS[tag]).join(",")
    : genTagsFromAgeRange(minAge, maxAge);
  const source = req.user.role === "admin" ? "admin" : "member";
  const result = await env.DB.prepare(
    "INSERT INTO quests (title, description, type, difficulty, exp_reward, verification, min_age, max_age, structure, duration, domain, created_by, source, status, visibility, gen_tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 'public', ?)"
  ).bind(
    String(title).trim(),
    String(description || "").slice(0, 1000),
    type,
    difficulty,
    QUEST_EXP[difficulty],
    verifyMethodFor(difficulty),
    minAge,
    maxAge,
    structure,
    duration,
    domain,
    req.user.id,
    source,
    genTags
  ).run();
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(result.meta.last_row_id).first();
  res.status(201).json(questApiShape(quest));
});

app.get("/api/quests/:id", requireAuth, async (req, res) => {
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(req.params.id).first();
  if (!quest) return res.status(404).json({ error: "ไม่พบเควสนี้" });
  const creator = quest.created_by
    ? await env.DB.prepare("SELECT display_name, username FROM users WHERE id = ?").bind(quest.created_by).first()
    : null;
  const mine = await env.DB.prepare(
    "SELECT * FROM quest_submissions WHERE user_id = ? AND quest_id = ? ORDER BY id DESC LIMIT 1"
  ).bind(req.user.id, quest.id).first();
  const isOwner = quest.created_by === req.user.id || req.user.role === "admin";
  let pending = [];
  if (isOwner && normalizeVerifyMethod(quest.verification) === "manual_review") {
    const rows = await env.DB.prepare(
      "SELECT s.*, u.display_name, u.username FROM quest_submissions s JOIN users u ON u.id = s.user_id WHERE s.quest_id = ? AND s.status = 'submitted' ORDER BY s.id"
    ).bind(quest.id).all();
    pending = rows.results.map((s) => ({ ...s, ai_advice: aiEvidenceAdvice(s.evidence) }));
  }
  res.json({
    quest: questApiShape(quest),
    creator_name: quest.source === "ai" ? "AI" : (creator ? creator.display_name : "AI"),
    creator_username: creator ? creator.username : null,
    my_submission: mine || null,
    is_owner: isOwner,
    pending,
  });
});

app.post("/api/quests/:id/join", requireAuth, async (req, res) => {
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(req.params.id).first();
  if (!quest) return res.status(404).json({ error: "ไม่พบเควสนี้" });
  if (quest.status !== "active") return res.status(403).json({ error: "เควสนี้ไม่เปิดรับอยู่ในขณะนี้" });
  const age = ageFrom(req.user.birthdate);
  if (age !== null && (age < quest.min_age || age > quest.max_age)) {
    return res.status(403).json({ error: `เควสนี้สำหรับอายุ ${quest.min_age}-${quest.max_age} ปี` });
  }
  const existing = await env.DB.prepare(
    "SELECT * FROM quest_submissions WHERE user_id = ? AND quest_id = ? AND status IN ('in_progress','submitted','approved')"
  ).bind(req.user.id, quest.id).first();
  if (existing) return res.status(409).json({ error: "คุณรับเควสนี้อยู่แล้ว" });
  const result = await env.DB.prepare("INSERT INTO quest_submissions (user_id, quest_id) VALUES (?, ?)")
    .bind(req.user.id, quest.id).run();
  const submission = await env.DB.prepare("SELECT * FROM quest_submissions WHERE id = ?")
    .bind(result.meta.last_row_id).first();
  res.status(201).json(submission);
});

app.post("/api/quests/:id/submit", requireAuth, async (req, res) => {
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(req.params.id).first();
  if (!quest) return res.status(404).json({ error: "ไม่พบเควสนี้" });
  const submission = await env.DB.prepare(
    "SELECT * FROM quest_submissions WHERE user_id = ? AND quest_id = ? AND status = 'in_progress' ORDER BY id DESC LIMIT 1"
  ).bind(req.user.id, quest.id).first();
  if (!submission) return res.status(409).json({ error: "ยังไม่ได้รับเควสนี้ หรือส่งผลไปแล้ว" });
  const evidence = String((req.body || {}).evidence || "").slice(0, 2000);
  const method = normalizeVerifyMethod(quest.verification);
  let status = "submitted";
  let note = "รอผู้สร้างเควสหรือแอดมินตรวจสอบ";
  let aiAdvice = null;
  let expResult = null;
  if (method === "self_check") {
    // เควสง่ายเท่านั้นที่ยืนยันด้วยตนเองได้
    status = "approved";
    note = "ยืนยันด้วยตนเอง (self-check)";
  } else {
    if (evidence.trim().length < 10) {
      return res.status(400).json({ error: "กรุณาอธิบายหลักฐานอย่างน้อย 10 ตัวอักษร เพื่อให้ผู้ตรวจพิจารณาได้" });
    }
    aiAdvice = aiEvidenceAdvice(evidence);
    note = quest.difficulty === "hard"
      ? `รอผู้สร้างเควสหรือแอดมินตรวจสอบ · ${aiAdvice}`
      : "รอผู้สร้างเควสหรือแอดมินตรวจสอบ";
  }
  await env.DB.prepare(
    "UPDATE quest_submissions SET status = ?, evidence = ?, note = ?, submitted_at = ?, decided_at = ? WHERE id = ?"
  ).bind(status, evidence, note, nowSql(), status !== "submitted" ? nowSql() : null, submission.id).run();
  if (status === "approved") {
    expResult = await awardQuestExp(req.user.id, quest, submission.id);
    await checkQuestRewards(req.user.id);
  }
  const updated = await env.DB.prepare("SELECT * FROM quest_submissions WHERE id = ?").bind(submission.id).first();
  res.json({
    submission: updated,
    exp_gained: status === "approved" ? quest.exp_reward : 0,
    exp_result: expResult,
    ai_advice: aiAdvice,
    quest_title: quest.title,
  });
});

app.post("/api/quests/:id/abandon", requireAuth, async (req, res) => {
  await env.DB.prepare(
    "DELETE FROM quest_submissions WHERE user_id = ? AND quest_id = ? AND status = 'in_progress'"
  ).bind(req.user.id, req.params.id).run();
  res.status(204).end();
});

// การตรวจเควส (manual_review) — ผู้สร้างเควสหรือแอดมินเท่านั้น และห้ามอนุมัติตัวเอง
async function submissionDecision(req, res) {
  const submission = await env.DB.prepare("SELECT * FROM quest_submissions WHERE id = ?")
    .bind(req.params.id).first();
  if (!submission) return res.status(404).json({ error: "ไม่พบรายการนี้" });
  const quest = await env.DB.prepare("SELECT * FROM quests WHERE id = ?").bind(submission.quest_id).first();
  const isOwner = quest.created_by === req.user.id || req.user.role === "admin";
  if (!isOwner) return res.status(403).json({ error: "เฉพาะผู้สร้างเควสหรือแอดมินเท่านั้น" });
  if (submission.status !== "submitted") return res.status(409).json({ error: "รายการนี้ไม่ได้อยู่ในสถานะรอตรวจ" });
  // กฎเหล็ก: ผู้ทำเควส (ผู้ส่ง) อนุมัติผลงานตัวเองไม่ได้ ไม่ว่าจะเป็นผู้สร้างเควสหรือแอดมินก็ตาม
  if (req.user.id === submission.user_id) {
    return res.status(403).json({ error: "ผู้ทำเควสไม่สามารถอนุมัติผลงานของตัวเองได้ ต้องให้ผู้อื่นตรวจสอบ" });
  }
  const approve = !!(req.body || {}).approve;
  const note = String((req.body || {}).note || "ตรวจสอบโดยผู้สร้างเควส").slice(0, 500);
  const status = approve ? "approved" : "rejected";
  const now = nowSql();
  await env.DB.batch([
    env.DB.prepare("UPDATE quest_submissions SET status = ?, note = ?, decided_at = ? WHERE id = ?")
      .bind(status, note, now, submission.id),
    env.DB.prepare(
      "INSERT INTO quest_verifications (submission_id, method, reviewer_id, decision, reason, verified_at) VALUES (?, 'manual_review', ?, ?, ?, ?)"
    ).bind(submission.id, req.user.id, status, note, now),
    env.DB.prepare(
      "INSERT INTO audit_logs (actor_id, action, target_type, target_id, metadata_json) VALUES (?, ?, 'quest_submission', ?, ?)"
    ).bind(req.user.id, approve ? "quest.approved" : "quest.rejected", String(submission.id),
      JSON.stringify({ quest_id: quest.id, submitter_id: submission.user_id, note })),
  ]);
  let expResult = null;
  if (approve) {
    expResult = await awardQuestExp(submission.user_id, quest, submission.id);
    await checkQuestRewards(submission.user_id);
  }
  res.json({ submission_id: submission.id, status, exp_result: expResult });
}

app.post("/api/quest-submissions/:id/decision", requireAuth, submissionDecision);
app.post("/api/attempts/:id/decision", requireAuth, submissionDecision);

app.get("/api/skills", requireAuth, async (req, res) => {
  const skills = await env.DB.prepare("SELECT * FROM skills ORDER BY category, tier, id").all();
  const mine = await env.DB.prepare("SELECT skill_id FROM user_skills WHERE user_id = ?")
    .bind(req.user.id).all();
  const set = new Set(mine.results.map((r) => r.skill_id));
  const dims = await dimensionSummary(req.user.id);
  const prefMap = await ensureSkillPreferences(req.user);
  res.json({
    skill_points: req.user.skill_points,
    dimension: dims.skill,
    preferences: skillPreferenceList(prefMap),
    skills: skills.results.map((s) => ({
      ...s,
      unlocked: set.has(s.id),
      focus_active: !!(prefMap[s.category] && prefMap[s.category].is_active),
      focus_weight: prefMap[s.category] ? Number(prefMap[s.category].focus_weight) : 0,
    })),
  });
});

app.get("/api/skill-preferences", requireAuth, async (req, res) => {
  const prefMap = await ensureSkillPreferences(req.user);
  const list = skillPreferenceList(prefMap);
  res.json({ domains: SKILL_DOMAINS, preferences: list, skill_preferences: list });
});

async function saveSkillPreference(req, res) {
  const domain = String(req.params.domain || "").trim();
  if (!SKILL_DOMAINS.includes(domain)) {
    return res.status(400).json({ error: "ไม่พบ skill domain นี้" });
  }
  const currentMap = await ensureSkillPreferences(req.user);
  const current = currentMap[domain];
  const body = req.body || {};
  const hasActive = body.is_active !== undefined;
  const active = hasActive
    ? (body.is_active === true || body.is_active === 1 || body.is_active === "1" || body.is_active === "true")
    : !!current.is_active;
  let weight;
  if (body.focus_weight !== undefined) {
    weight = Number(body.focus_weight);
    if (!Number.isFinite(weight)) weight = active ? 1 : 0;
  } else if (hasActive) {
    weight = active ? 1 : 0;
  } else {
    weight = Number(current.focus_weight);
  }
  weight = Math.max(0, Math.min(1, weight));
  await env.DB.prepare(
    `INSERT INTO user_skill_preferences (user_id, skill_domain, is_active, focus_weight, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id, skill_domain) DO UPDATE SET
       is_active = excluded.is_active,
       focus_weight = excluded.focus_weight,
       updated_at = excluded.updated_at`
  ).bind(req.user.id, domain, active ? 1 : 0, weight, nowSql()).run();
  const after = await ensureSkillPreferences(req.user);
  const updated = after[domain];
  const payload = {
    skill_domain: domain,
    is_active: !!updated.is_active,
    focus_weight: Number(updated.focus_weight),
  };
  res.json({ ...payload, preference: payload, preferences: skillPreferenceList(after) });
}

app.put("/api/skill-preferences/:domain", requireAuth, saveSkillPreference);
app.post("/api/skill-preferences/:domain", requireAuth, saveSkillPreference);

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
  if (count.c >= 3) {
    await grantReward(req.user.id, "skill_3");
    await grantReward(req.user.id, "badge_skill_3");
  }
  res.json({ ok: true, skill_id: skill.id, skill_points_left: req.user.skill_points - 1 });
});

const POST_SELECT = `SELECT p.*, u.display_name, u.username, u.level,
  (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id) AS reactions_total,
  (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.deleted = 0) AS comments_total,
  (SELECT COUNT(*) FROM post_votes v WHERE v.post_id = p.id AND v.value = 1) AS upvotes,
  (SELECT COUNT(*) FROM post_votes v WHERE v.post_id = p.id AND v.value = -1) AS downvotes,
  (SELECT COUNT(*) FROM bookmarks b WHERE b.post_id = p.id) AS bookmarks_total,
  (SELECT r.type FROM reactions r WHERE r.post_id = p.id AND r.user_id = ?) AS my_reaction,
  (SELECT v.value FROM post_votes v WHERE v.post_id = p.id AND v.user_id = ?) AS my_vote,
  (SELECT 1 FROM bookmarks b WHERE b.post_id = p.id AND b.user_id = ?) AS my_bookmark,
  (SELECT 1 FROM user_follows f WHERE f.followed_id = p.user_id AND f.follower_id = ?) AS following_author,
  (SELECT pv.option_index FROM poll_votes pv WHERE pv.post_id = p.id AND pv.user_id = ?) AS my_poll_vote
  FROM posts p JOIN users u ON u.id = p.user_id`;

const VISIBILITY_SQL = `(p.visibility IN ('public','members') OR p.user_id = ?
  OR (p.visibility = 'followers' AND EXISTS (SELECT 1 FROM user_follows f WHERE f.followed_id = p.user_id AND f.follower_id = ?))
  OR (p.visibility = 'friends' AND EXISTS (SELECT 1 FROM friends fr WHERE fr.status = 'accepted' AND ((fr.user_id = p.user_id AND fr.friend_id = ?) OR (fr.user_id = ? AND fr.friend_id = p.user_id)))))`;

function rankScoreSql(w) {
  return `(SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id) * ${w.reaction} + (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.deleted = 0) * ${w.comment} + ((SELECT COUNT(*) FROM post_votes v WHERE v.post_id = p.id AND v.value = 1) - (SELECT COUNT(*) FROM post_votes v WHERE v.post_id = p.id AND v.value = -1)) * ${w.vote} + (SELECT COUNT(*) FROM bookmarks b WHERE b.post_id = p.id) * ${w.bookmark}`;
}

function trendingScoreSql() {
  return `(${rankScoreSql(RANK_WEIGHTS.trending)}) * 1.0 / (1 + (CAST(strftime('%s','now') AS INTEGER) - CAST(strftime('%s', p.created_at) AS INTEGER)) / 3600.0 / ${RANK_WEIGHTS.trending.halfLifeHours})`;
}

async function fetchPost(id, viewer) {
  return env.DB.prepare(POST_SELECT + " WHERE p.deleted = 0 AND p.id = ?")
    .bind(viewer, viewer, viewer, viewer, viewer, id).first();
}

async function canViewPost(post, viewer) {
  if (!post || post.deleted) return false;
  const vis = post.visibility || "public";
  if (post.group_id) {
    const group = await env.DB.prepare("SELECT * FROM groups WHERE id = ?").bind(post.group_id).first();
    if (!group) return false;
    if (group.visibility !== "private") return true;
    if (post.user_id === viewer) return true;
    const member = await env.DB.prepare(
      "SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?"
    ).bind(post.group_id, viewer).first();
    return !!member;
  }
  if (vis === "public" || vis === "members") return true;
  if (post.user_id === viewer) return true;
  if (vis === "followers") {
    const row = await env.DB.prepare("SELECT 1 FROM user_follows WHERE followed_id = ? AND follower_id = ?").bind(post.user_id, viewer).first();
    return !!row;
  }
  if (vis === "friends") {
    const row = await env.DB.prepare("SELECT 1 FROM friends WHERE status = 'accepted' AND ((user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?))").bind(post.user_id, viewer, viewer, post.user_id).first();
    return !!row;
  }
  return false;
}

function shapePost(p, reactionCounts, pollCounts) {
  const counts = { like: 0, celebrate: 0, insight: 0, support: 0, wow: 0, ...(reactionCounts || {}) };
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return {
    id: p.id,
    user_id: p.user_id,
    username: p.username,
    display_name: p.display_name,
    level: p.level,
    title: p.title || "",
    content: p.content,
    type: p.type || "general",
    category: p.category || "general",
    tags: String(p.tags || "").split(",").map((s) => s.trim()).filter(Boolean),
    media_url: p.media_url || "",
    visibility: p.visibility || "public",
    group_id: p.group_id || null,
    pinned: !!p.pinned,
    poll_options: String(p.poll_options || "").split("\n").map((s) => s.trim()).filter(Boolean),
    poll_counts: pollCounts || {},
    created_at: p.created_at,
    edited_at: p.edited_at || null,
    reaction_counts: counts,
    reaction_total: total,
    likes: total,
    liked_by_me: !!p.my_reaction,
    my_reaction: p.my_reaction || null,
    comment_count: p.comments_total || 0,
    comments: p.comments_total || 0,
    upvotes: p.upvotes || 0,
    downvotes: p.downvotes || 0,
    my_vote: p.my_vote === null || p.my_vote === undefined ? 0 : p.my_vote,
    my_bookmark: !!p.my_bookmark,
    my_poll_vote: p.my_poll_vote === null || p.my_poll_vote === undefined ? null : p.my_poll_vote,
    following_author: !!p.following_author,
  };
}

async function reactionAndPollCounts(ids) {
  const reactionMap = {};
  const pollMap = {};
  if (!ids.length) return { reactionMap, pollMap };
  const marks = ids.map(() => "?").join(",");
  const rx = await env.DB.prepare(
    `SELECT post_id, type, COUNT(*) c FROM reactions WHERE post_id IN (${marks}) GROUP BY post_id, type`
  ).bind(...ids).all();
  for (const r of rx.results) (reactionMap[r.post_id] = reactionMap[r.post_id] || {})[r.type || "like"] = r.c;
  const pv = await env.DB.prepare(
    `SELECT post_id, option_index, COUNT(*) c FROM poll_votes WHERE post_id IN (${marks}) GROUP BY post_id, option_index`
  ).bind(...ids).all();
  for (const r of pv.results) (pollMap[r.post_id] = pollMap[r.post_id] || {})[r.option_index] = r.c;
  return { reactionMap, pollMap };
}

function parsePollOptions(raw) {
  const options = String(raw || "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (options.length < 2 || options.length > 6) return { error: "โพลล์ต้องมี 2-6 ตัวเลือก" };
  if (options.some((o) => o.length > 80)) return { error: "ตัวเลือกโพลล์ยาวเกินไป (สูงสุด 80 ตัวอักษร)" };
  return { options };
}

app.get("/api/posts", requireAuth, async (req, res) => {
  const viewer = req.user.id;
  const feed = FEEDS.includes(req.query.feed) ? req.query.feed : "foryou";
  const typeList = String(req.query.type || "").split(",").map((s) => s.trim()).filter((t) => POST_TYPES.includes(t));
  const type = typeList.length ? typeList : null;
  const category = POST_CATEGORIES.includes(req.query.category) ? req.query.category : null;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.max(1, Math.min(20, parseInt(req.query.limit, 10) || 10));
  const binds = [viewer, viewer, viewer, viewer, viewer];
  let sql = POST_SELECT + " WHERE p.deleted = 0 AND p.group_id IS NULL";
  if (feed === "following") {
    sql += ` AND (p.user_id = ? OR EXISTS (SELECT 1 FROM user_follows f WHERE f.followed_id = p.user_id AND f.follower_id = ?) OR EXISTS (SELECT 1 FROM friends fr WHERE fr.status = 'accepted' AND ((fr.user_id = p.user_id AND fr.friend_id = ?) OR (fr.user_id = ? AND fr.friend_id = p.user_id))))`;
    binds.push(viewer, viewer, viewer, viewer);
  }
  if (type) {
    sql += ` AND p.type IN (${typeList.map(() => "?").join(",")})`;
    binds.push(...typeList);
  }
  if (category) {
    sql += " AND p.category = ?";
    binds.push(category);
  }
  sql += " AND " + VISIBILITY_SQL;
  binds.push(viewer, viewer, viewer, viewer);
  const isForYou = feed === "foryou";
  if (isForYou) {
    sql += " ORDER BY p.id DESC";
  } else {
    if (feed === "popular") {
      sql += ` ORDER BY (${rankScoreSql(RANK_WEIGHTS.popular)}) DESC, p.id DESC`;
    } else if (feed === "trending") {
      sql += ` ORDER BY (${trendingScoreSql()}) DESC, p.id DESC`;
    } else {
      sql += " ORDER BY p.id DESC";
    }
    sql += " LIMIT ? OFFSET ?";
    binds.push(limit, (page - 1) * limit);
  }
  const rows = (await env.DB.prepare(sql).bind(...binds).all()).results;
  const { reactionMap, pollMap } = await reactionAndPollCounts(rows.map((r) => r.id));
  let posts = rows.map((p) => shapePost(p, reactionMap[p.id], pollMap[p.id]));

  if (isForYou) {
    const prefMap = await ensureSkillPreferences(req.user);
    const weights = SKILL_DOMAINS.map((d) => (prefMap[d] && prefMap[d].is_active ? Number(prefMap[d].focus_weight) : 0));
    const maxWeight = Math.max(0, ...weights);
    const engagementRaw = posts.map((p) =>
      (Number(p.reaction_total) || 0) +
      (Number(p.comment_count) || 0) * 2 +
      Math.max(0, (Number(p.upvotes) || 0) - (Number(p.downvotes) || 0))
    );
    const maxEngagement = Math.max(0, ...engagementRaw);
    const now = Date.now();
    posts = posts.map((p, idx) => {
      const pref = prefMap[p.category];
      const rawWeight = pref && pref.is_active ? Number(pref.focus_weight) : 0;
      const skillWeight = maxWeight > 0 ? rawWeight / maxWeight : 0;
      let recency = 0.5;
      if (p.created_at) {
        const ts = new Date(String(p.created_at).replace(" ", "T") + "Z").getTime();
        if (!Number.isNaN(ts)) recency = Math.max(0, Math.min(1, 1 - (now - ts) / (30 * 86400000)));
      }
      const engagement = maxEngagement > 0 ? engagementRaw[idx] / maxEngagement : 0;
      const discovery = 1 - skillWeight;
      const score = 0.45 * skillWeight + 0.25 * recency + 0.20 * engagement + 0.10 * discovery;
      return {
        ...p,
        skill_weight: Number(skillWeight.toFixed(4)),
        recency_score: Number(recency.toFixed(4)),
        engagement_score: Number(engagement.toFixed(4)),
        discovery_score: Number(discovery.toFixed(4)),
        recommend_score: Number(score.toFixed(4)),
      };
    }).sort((a, b) => b.recommend_score - a.recommend_score || b.id - a.id);
    posts = posts.slice((page - 1) * limit, page * limit);
  }
  res.json(posts);
});

app.post("/api/posts", requireAuth, async (req, res) => {
  const b = req.body || {};
  const type = POST_TYPES.includes(b.type) ? b.type : "general";
  const visibility = VISIBILITIES.includes(b.visibility) ? b.visibility : "public";
  const category = POST_CATEGORIES.includes(b.category) ? b.category : "life";
  const title = String(b.title || "").trim();
  const TITLE_REQUIRED = ["discussion", "question", "article", "review"];
  if (TITLE_REQUIRED.includes(type) && title.length < 3) {
    return res.status(400).json({ error: "โพสต์ชนิดนี้ต้องมีหัวข้อ 3 ตัวอักษรขึ้นไป" });
  }
  if (title.length > 160) return res.status(400).json({ error: "หัวข้อยาวเกินไป (สูงสุด 160 ตัวอักษร)" });
  const content = String(b.content || "").trim();
  if (content.length < 1 || content.length > 2000) {
    return res.status(400).json({ error: "เนื้อหาโพสต์ต้องมี 1-2000 ตัวอักษร" });
  }
  const tags = (Array.isArray(b.tags) ? b.tags : String(b.tags || "").split(","))
    .map((t) => String(t).trim()).filter(Boolean).slice(0, 5);
  if (tags.some((t) => t.length > 30)) return res.status(400).json({ error: "แท็กยาวเกินไป (สูงสุด 30 ตัวอักษร)" });
  let media = String(b.media_url || "").trim();
  if (media && !/^https?:\/\//i.test(media)) {
    return res.status(400).json({ error: "ลิงก์สื่อต้องขึ้นต้นด้วย http หรือ https" });
  }
  if (media.length > 500) media = media.slice(0, 500);
  let pollOptions = "";
  if (type === "poll") {
    const parsed = parsePollOptions(b.poll_options);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    pollOptions = parsed.options.join("\n");
  }
  const result = await env.DB.prepare(
    "INSERT INTO posts (user_id, title, content, type, category, tags, media_url, visibility, poll_options) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(req.user.id, title, content, type, category, tags.join(","), media, visibility, pollOptions).run();
  await grantReward(req.user.id, "first_post");
  const row = await fetchPost(result.meta.last_row_id, req.user.id);
  res.status(201).json(shapePost(row, {}, {}));
});

app.get("/api/posts/:id", requireAuth, async (req, res) => {
  const p = await fetchPost(req.params.id, req.user.id);
  if (!p) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  if (!(await canViewPost(p, req.user.id))) return res.status(403).json({ error: "โพสต์นี้ไม่เปิดให้คุณเข้าถึง" });
  const comments = await env.DB.prepare(
    "SELECT c.*, u.display_name, u.username, u.level FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? AND c.deleted = 0 ORDER BY c.id"
  ).bind(p.id).all();
  const { reactionMap, pollMap } = await reactionAndPollCounts([p.id]);
  res.json({ post: shapePost(p, reactionMap[p.id], pollMap[p.id]), comments: comments.results });
});

app.put("/api/posts/:id", requireAuth, async (req, res) => {
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post || post.deleted) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  if (post.user_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ error: "แก้ไขได้เฉพาะโพสต์ของตัวเอง" });
  }
  const b = req.body || {};
  const TITLE_REQUIRED = ["discussion", "question", "article", "review"];
  const title = b.title !== undefined ? String(b.title).trim() : post.title;
  if (TITLE_REQUIRED.includes(post.type) && title.length < 3) {
    return res.status(400).json({ error: "โพสต์ชนิดนี้ต้องมีหัวข้อ 3 ตัวอักษรขึ้นไป" });
  }
  if (title.length > 160) return res.status(400).json({ error: "หัวข้อยาวเกินไป (สูงสุด 160 ตัวอักษร)" });
  const content = b.content !== undefined ? String(b.content).trim() : post.content;
  if (content.length < 1 || content.length > 2000) {
    return res.status(400).json({ error: "เนื้อหาโพสต์ต้องมี 1-2000 ตัวอักษร" });
  }
  const category = POST_CATEGORIES.includes(b.category) ? b.category : post.category;
  const visibility = VISIBILITIES.includes(b.visibility) ? b.visibility : post.visibility;
  const tags = b.tags !== undefined
    ? (Array.isArray(b.tags) ? b.tags : String(b.tags).split(",")).map((t) => String(t).trim()).filter(Boolean).slice(0, 5)
    : String(post.tags || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (tags.some((t) => t.length > 30)) return res.status(400).json({ error: "แท็กยาวเกินไป (สูงสุด 30 ตัวอักษร)" });
  let media = b.media_url !== undefined ? String(b.media_url || "").trim() : (post.media_url || "");
  if (media && !/^https?:\/\//i.test(media)) {
    return res.status(400).json({ error: "ลิงก์สื่อต้องขึ้นต้นด้วย http หรือ https" });
  }
  let pollOptions = post.poll_options || "";
  if (post.type === "poll" && b.poll_options !== undefined) {
    const votes = await env.DB.prepare("SELECT COUNT(*) c FROM poll_votes WHERE post_id = ?").bind(post.id).first();
    if (votes.c > 0) return res.status(409).json({ error: "แก้ไขตัวเลือกโพลล์ไม่ได้ เพราะมีคนโหวตไปแล้ว" });
    const parsed = parsePollOptions(b.poll_options);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    pollOptions = parsed.options.join("\n");
  }
  await env.DB.prepare(
    "UPDATE posts SET title = ?, content = ?, category = ?, tags = ?, media_url = ?, visibility = ?, poll_options = ?, edited_at = ? WHERE id = ?"
  ).bind(title, content, category, tags.join(","), media, visibility, pollOptions, nowSql(), post.id).run();
  const row = await fetchPost(post.id, req.user.id);
  const { reactionMap, pollMap } = await reactionAndPollCounts([post.id]);
  res.json(shapePost(row, reactionMap[post.id], pollMap[post.id]));
});

app.delete("/api/posts/:id", requireAuth, async (req, res) => {
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post || post.deleted) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  if (post.user_id !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ error: "ลบได้เฉพาะโพสต์ของตัวเอง" });
  }
  await env.DB.prepare("UPDATE posts SET deleted = 1 WHERE id = ?").bind(post.id).run();
  res.status(204).end();
});

app.post("/api/posts/:id/react", requireAuth, async (req, res) => {
  const type = String((req.body || {}).type || "like");
  if (!REACTION_TYPES.includes(type)) return res.status(400).json({ error: "ประเภทรีแอ็กชันไม่ถูกต้อง" });
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post || post.deleted) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  if (!(await canViewPost(post, req.user.id))) return res.status(403).json({ error: "โพสต์นี้ไม่เปิดให้คุณเข้าถึง" });
  const cur = await env.DB.prepare("SELECT type FROM reactions WHERE post_id = ? AND user_id = ?").bind(post.id, req.user.id).first();
  if (cur && cur.type === type) {
    await env.DB.prepare("DELETE FROM reactions WHERE post_id = ? AND user_id = ?").bind(post.id, req.user.id).run();
    return res.json({ my_reaction: null });
  }
  if (cur) {
    await env.DB.prepare("UPDATE reactions SET type = ? WHERE post_id = ? AND user_id = ?").bind(type, post.id, req.user.id).run();
  } else {
    await env.DB.prepare("INSERT INTO reactions (post_id, user_id, type) VALUES (?, ?, ?)").bind(post.id, req.user.id, type).run();
  }
  res.json({ my_reaction: type });
});

app.post("/api/posts/:id/like", requireAuth, async (req, res) => {
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post || post.deleted) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  const has = await env.DB.prepare(
    "SELECT 1 FROM reactions WHERE post_id = ? AND user_id = ?"
  ).bind(post.id, req.user.id).first();
  if (has) {
    await env.DB.prepare("DELETE FROM reactions WHERE post_id = ? AND user_id = ?")
      .bind(post.id, req.user.id).run();
    return res.json({ liked: false });
  }
  await env.DB.prepare("INSERT INTO reactions (post_id, user_id, type) VALUES (?, ?, 'like')")
    .bind(post.id, req.user.id).run();
  res.json({ liked: true });
});

app.post("/api/posts/:id/vote", requireAuth, async (req, res) => {
  const value = parseInt((req.body || {}).value, 10);
  if (value !== 1 && value !== -1) return res.status(400).json({ error: "ค่าโหวตไม่ถูกต้อง" });
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post || post.deleted) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  if (!(await canViewPost(post, req.user.id))) return res.status(403).json({ error: "โพสต์นี้ไม่เปิดให้คุณเข้าถึง" });
  if (!VOTE_TYPES.includes(post.type)) return res.status(400).json({ error: "โพสต์ชนิดนี้ไม่เปิดให้โหวต" });
  const cur = await env.DB.prepare("SELECT value FROM post_votes WHERE post_id = ? AND user_id = ?").bind(post.id, req.user.id).first();
  if (cur && cur.value === value) {
    await env.DB.prepare("DELETE FROM post_votes WHERE post_id = ? AND user_id = ?").bind(post.id, req.user.id).run();
    return res.json({ my_vote: 0 });
  }
  if (cur) {
    await env.DB.prepare("UPDATE post_votes SET value = ? WHERE post_id = ? AND user_id = ?").bind(value, post.id, req.user.id).run();
  } else {
    await env.DB.prepare("INSERT INTO post_votes (post_id, user_id, value) VALUES (?, ?, ?)").bind(post.id, req.user.id, value).run();
  }
  res.json({ my_vote: value });
});

app.post("/api/posts/:id/bookmark", requireAuth, async (req, res) => {
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post || post.deleted) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  if (!(await canViewPost(post, req.user.id))) return res.status(403).json({ error: "โพสต์นี้ไม่เปิดให้คุณเข้าถึง" });
  const has = await env.DB.prepare("SELECT 1 FROM bookmarks WHERE post_id = ? AND user_id = ?").bind(post.id, req.user.id).first();
  if (has) {
    await env.DB.prepare("DELETE FROM bookmarks WHERE post_id = ? AND user_id = ?").bind(post.id, req.user.id).run();
    return res.json({ bookmarked: false });
  }
  await env.DB.prepare("INSERT INTO bookmarks (post_id, user_id) VALUES (?, ?)").bind(post.id, req.user.id).run();
  res.json({ bookmarked: true });
});

app.post("/api/posts/:id/poll", requireAuth, async (req, res) => {
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post || post.deleted) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  if (!(await canViewPost(post, req.user.id))) return res.status(403).json({ error: "โพสต์นี้ไม่เปิดให้คุณเข้าถึง" });
  if (post.type !== "poll") return res.status(400).json({ error: "โพสต์นี้ไม่ใช่โพลล์" });
  const options = String(post.poll_options || "").split("\n").map((s) => s.trim()).filter(Boolean);
  const option = parseInt((req.body || {}).option, 10);
  if (!(option >= 0 && option < options.length)) return res.status(400).json({ error: "ตัวเลือกไม่ถูกต้อง" });
  const cur = await env.DB.prepare("SELECT option_index FROM poll_votes WHERE post_id = ? AND user_id = ?").bind(post.id, req.user.id).first();
  if (cur && cur.option_index === option) {
    await env.DB.prepare("DELETE FROM poll_votes WHERE post_id = ? AND user_id = ?").bind(post.id, req.user.id).run();
    return res.json({ my_poll_vote: null });
  }
  if (cur) {
    await env.DB.prepare("UPDATE poll_votes SET option_index = ? WHERE post_id = ? AND user_id = ?").bind(option, post.id, req.user.id).run();
  } else {
    await env.DB.prepare("INSERT INTO poll_votes (post_id, user_id, option_index) VALUES (?, ?, ?)").bind(post.id, req.user.id, option).run();
  }
  res.json({ my_poll_vote: option });
});

app.get("/api/posts/:id/comments", requireAuth, async (req, res) => {
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post || post.deleted) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  if (!(await canViewPost(post, req.user.id))) return res.status(403).json({ error: "โพสต์นี้ไม่เปิดให้คุณเข้าถึง" });
  const rows = await env.DB.prepare(
    "SELECT c.*, u.display_name, u.username, u.level FROM comments c JOIN users u ON u.id = c.user_id WHERE c.post_id = ? AND c.deleted = 0 ORDER BY c.id"
  ).bind(post.id).all();
  res.json(rows.results);
});

app.post("/api/posts/:id/comments", requireAuth, async (req, res) => {
  const content = String((req.body || {}).content || "").trim();
  if (content.length < 1 || content.length > 300) {
    return res.status(400).json({ error: "คอมเมนต์ต้องมี 1-300 ตัวอักษร" });
  }
  const post = await env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(req.params.id).first();
  if (!post || post.deleted) return res.status(404).json({ error: "ไม่พบโพสต์นี้" });
  if (!(await canViewPost(post, req.user.id))) return res.status(403).json({ error: "โพสต์นี้ไม่เปิดให้คุณเข้าถึง" });
  let parentId = null;
  const parentRaw = (req.body || {}).parent_id ? parseInt((req.body || {}).parent_id, 10) : null;
  if (parentRaw) {
    const parent = await env.DB.prepare("SELECT * FROM comments WHERE id = ?").bind(parentRaw).first();
    if (!parent || parent.deleted || parent.post_id !== post.id) {
      return res.status(400).json({ error: "ไม่พบคอมเมนต์ที่ตอบกลับ" });
    }
    parentId = parent.id;
  }
  const result = await env.DB.prepare(
    "INSERT INTO comments (post_id, user_id, content, parent_id) VALUES (?, ?, ?, ?)"
  ).bind(post.id, req.user.id, content, parentId).run();
  const comment = await env.DB.prepare(
    "SELECT c.*, u.display_name, u.username, u.level FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?"
  ).bind(result.meta.last_row_id).first();
  res.status(201).json(comment);
});

app.post("/api/users/:id/follow", requireAuth, async (req, res) => {
  const target = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(req.params.id).first();
  if (!target) return res.status(404).json({ error: "ไม่พบผู้ใช้นี้" });
  if (target.id === req.user.id) return res.status(400).json({ error: "ไม่สามารถติดตามตัวเองได้" });
  const cur = await env.DB.prepare("SELECT 1 FROM user_follows WHERE follower_id = ? AND followed_id = ?").bind(req.user.id, target.id).first();
  if (cur) {
    await env.DB.prepare("DELETE FROM user_follows WHERE follower_id = ? AND followed_id = ?").bind(req.user.id, target.id).run();
    return res.json({ following: false });
  }
  await env.DB.prepare("INSERT INTO user_follows (follower_id, followed_id) VALUES (?, ?)").bind(req.user.id, target.id).run();
  res.json({ following: true });
});

app.get("/api/follows", requireAuth, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT u.id, u.username, u.display_name, u.level FROM user_follows f
    JOIN users u ON u.id = f.followed_id WHERE f.follower_id = ? ORDER BY f.created_at DESC, u.id LIMIT 50`
  ).bind(req.user.id).all();
  res.json(rows.results);
});

app.get("/api/community/overview", requireAuth, async (req, res) => {
  const viewer = req.user.id;
  const trending = await env.DB.prepare(
    `SELECT p.id, p.title, p.content, p.type, u.display_name,
      (SELECT COUNT(*) FROM reactions r WHERE r.post_id = p.id) AS reactions_total,
      (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.deleted = 0) AS comments_total
    FROM posts p JOIN users u ON u.id = p.user_id
    WHERE p.deleted = 0 AND p.group_id IS NULL AND p.visibility IN ('public','members')
    ORDER BY (${trendingScoreSql()}) DESC, p.id DESC LIMIT 5`
  ).all();
  const members = await env.DB.prepare(
    "SELECT id, username, display_name, level, created_at FROM users WHERE id != ? ORDER BY id DESC LIMIT 5"
  ).bind(viewer).all();
  const groups = await env.DB.prepare(
    "SELECT g.id, g.name, (SELECT COUNT(*) FROM group_members m WHERE m.group_id = g.id) members FROM groups g ORDER BY members DESC, g.id LIMIT 3"
  ).all();
  const mine = await env.DB.prepare("SELECT followed_id FROM user_follows WHERE follower_id = ?").bind(viewer).all();
  const following = new Set(mine.results.map((r) => r.followed_id));
  const top = await env.DB.prepare(
    "SELECT id, username, display_name, level, exp FROM users ORDER BY exp DESC, id LIMIT 5"
  ).all();
  res.json({
    trending: trending.results,
    new_members: members.results.map((u) => ({ ...u, following_by_me: following.has(u.id) })),
    top_members: top.results,
    groups: groups.results,
  });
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
  const mine = await env.DB.prepare("SELECT followed_id FROM user_follows WHERE follower_id = ?")
    .bind(req.user.id).all();
  const fset = new Set(mine.results.map((r) => r.followed_id));
  res.json(rows.results.map((u) => ({
    ...u,
    relation: relMap[u.id] || "none",
    following_by_me: fset.has(u.id),
  })));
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
    await grantReward(req.user.id, "first_friend");
    await grantReward(target.id, "first_friend");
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
  await grantReward(req.user.id, "first_friend");
  await grantReward(row.user_id, "first_friend");
  res.json({ status: "accepted" });
});

app.post("/api/friends/:id/remove", requireAuth, async (req, res) => {
  await env.DB.prepare(
    "DELETE FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)"
  ).bind(req.user.id, req.params.id, req.params.id, req.user.id).run();
  res.status(204).end();
});

app.get("/api/groups", requireAuth, async (req, res) => {
  const domain = KNOWLEDGE_DOMAINS.includes(req.query.domain) ? req.query.domain : null;
  let sql = `SELECT g.*, u.display_name creator_name,
      (SELECT COUNT(*) FROM group_members m WHERE m.group_id = g.id) members
    FROM groups g LEFT JOIN users u ON u.id = g.created_by`;
  const binds = [];
  if (domain) {
    sql += " WHERE g.domain = ?";
    binds.push(domain);
  }
  sql += " ORDER BY g.id";
  const rows = await env.DB.prepare(sql).bind(...binds).all();
  const mine = await env.DB.prepare("SELECT group_id FROM group_members WHERE user_id = ?")
    .bind(req.user.id).all();
  const joined = new Set(mine.results.map((r) => r.group_id));
  res.json(rows.results.map((g) => ({ ...g, joined_by_me: joined.has(g.id) })));
});

async function groupWithMeta(groupId, viewerId) {
  const group = await env.DB.prepare(
    `SELECT g.*, u.display_name creator_name,
      (SELECT COUNT(*) FROM group_members m WHERE m.group_id = g.id) members
     FROM groups g LEFT JOIN users u ON u.id = g.created_by WHERE g.id = ?`
  ).bind(groupId).first();
  if (!group) return null;
  const member = await env.DB.prepare(
    "SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?"
  ).bind(groupId, viewerId).first();
  return { ...group, joined_by_me: !!member };
}

app.post("/api/groups", requireAuth, async (req, res) => {
  const body = req.body || {};
  const name = String(body.name || "").trim();
  const description = String(body.description || "").slice(0, 300);
  const domain = KNOWLEDGE_DOMAINS.includes(body.domain) ? body.domain : "life";
  const visibility = GROUP_VISIBILITIES.includes(body.visibility) ? body.visibility : "public";
  if (name.length < 3 || name.length > 60) return res.status(400).json({ error: "ชื่อกลุ่มต้องมี 3-60 ตัวอักษร" });
  const result = await env.DB.prepare(
    "INSERT INTO groups (name, description, domain, visibility, created_by) VALUES (?, ?, ?, ?, ?)"
  ).bind(name, description, domain, visibility, req.user.id).run();
  const groupId = result.meta.last_row_id;
  await env.DB.prepare("INSERT INTO group_members (group_id, user_id) VALUES (?, ?)")
    .bind(groupId, req.user.id).run();
  res.status(201).json(await groupWithMeta(groupId, req.user.id));
});

app.get("/api/groups/:id/posts", requireAuth, async (req, res) => {
  const group = await env.DB.prepare("SELECT * FROM groups WHERE id = ?").bind(req.params.id).first();
  if (!group) return res.status(404).json({ error: "ไม่พบกลุ่มนี้" });
  const member = await env.DB.prepare(
    "SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?"
  ).bind(group.id, req.user.id).first();
  if (group.visibility === "private" && !member) {
    return res.status(403).json({ error: "กลุ่มนี้เป็นกลุ่มส่วนตัว ต้องเข้าร่วมก่อนจึงจะอ่านโพสต์ได้" });
  }
  const viewer = req.user.id;
  const rows = (await env.DB.prepare(
    POST_SELECT + " WHERE p.deleted = 0 AND p.group_id = ? ORDER BY p.id DESC LIMIT 100"
  ).bind(viewer, viewer, viewer, viewer, viewer, group.id).all()).results;
  const { reactionMap, pollMap } = await reactionAndPollCounts(rows.map((r) => r.id));
  res.json(rows.map((p) => shapePost(p, reactionMap[p.id], pollMap[p.id])));
});

app.post("/api/groups/:id/posts", requireAuth, async (req, res) => {
  const group = await env.DB.prepare("SELECT * FROM groups WHERE id = ?").bind(req.params.id).first();
  if (!group) return res.status(404).json({ error: "ไม่พบกลุ่มนี้" });
  const member = await env.DB.prepare(
    "SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?"
  ).bind(group.id, req.user.id).first();
  if (!member) return res.status(403).json({ error: "ต้องเข้าร่วมกลุ่มก่อนจึงจะโพสต์ได้" });
  const b = req.body || {};
  const type = POST_TYPES.includes(b.type) ? b.type : "general";
  const title = String(b.title || "").trim();
  const TITLE_REQUIRED = ["discussion", "question", "article", "review"];
  if (TITLE_REQUIRED.includes(type) && title.length < 3) {
    return res.status(400).json({ error: "โพสต์ชนิดนี้ต้องมีหัวข้อ 3 ตัวอักษรขึ้นไป" });
  }
  if (title.length > 160) return res.status(400).json({ error: "หัวข้อยาวเกินไป (สูงสุด 160 ตัวอักษร)" });
  const content = String(b.content || "").trim();
  if (content.length < 1 || content.length > 2000) {
    return res.status(400).json({ error: "เนื้อหาโพสต์ต้องมี 1-2000 ตัวอักษร" });
  }
  const tags = (Array.isArray(b.tags) ? b.tags : String(b.tags || "").split(","))
    .map((t) => String(t).trim()).filter(Boolean).slice(0, 5);
  if (tags.some((t) => t.length > 30)) return res.status(400).json({ error: "แท็กยาวเกินไป (สูงสุด 30 ตัวอักษร)" });
  let media = String(b.media_url || "").trim();
  if (media && !/^https?:\/\//i.test(media)) return res.status(400).json({ error: "ลิงก์สื่อต้องขึ้นต้นด้วย http หรือ https" });
  if (media.length > 500) media = media.slice(0, 500);
  let pollOptions = "";
  if (type === "poll") {
    const parsed = parsePollOptions(b.poll_options);
    if (parsed.error) return res.status(400).json({ error: parsed.error });
    pollOptions = parsed.options.join("\n");
  }
  const visibility = group.visibility === "private" ? "private" : "public";
  const result = await env.DB.prepare(
    "INSERT INTO posts (user_id, title, content, type, category, tags, media_url, visibility, poll_options, group_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).bind(req.user.id, title, content, type, group.domain, tags.join(","), media, visibility, pollOptions, group.id).run();
  await grantReward(req.user.id, "first_post");
  const row = await fetchPost(result.meta.last_row_id, req.user.id);
  res.status(201).json(shapePost(row, {}, {}));
});

app.get("/api/groups/:id", requireAuth, async (req, res) => {
  const group = await groupWithMeta(req.params.id, req.user.id);
  if (!group) return res.status(404).json({ error: "ไม่พบกลุ่มนี้" });
  res.json(group);
});

app.post("/api/groups/:id/join", requireAuth, async (req, res) => {
  const group = await env.DB.prepare("SELECT * FROM groups WHERE id = ?").bind(req.params.id).first();
  if (!group) return res.status(404).json({ error: "ไม่พบกลุ่มนี้" });
  const has = await env.DB.prepare(
    "SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?"
  ).bind(group.id, req.user.id).first();
  let joined;
  if (has) {
    await env.DB.prepare("DELETE FROM group_members WHERE group_id = ? AND user_id = ?")
      .bind(group.id, req.user.id).run();
    joined = false;
  } else {
    await env.DB.prepare("INSERT INTO group_members (group_id, user_id) VALUES (?, ?)")
      .bind(group.id, req.user.id).run();
    joined = true;
  }
  const count = await env.DB.prepare("SELECT COUNT(*) c FROM group_members WHERE group_id = ?")
    .bind(group.id).first();
  res.json({ group_id: group.id, joined, members: count.c });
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
  // Option C: การแลกเปลี่ยน XEN ต้องผ่านการยืนยันตัวตนทั้งผู้ซื้อและผู้ขาย
  if (!(await isVerifiedUser(req.user.id))) {
    return res.status(403).json({ error: "ต้องยืนยันตัวตนก่อนจึงซื้อขายด้วย XEN ได้ (ไปที่ หน้าตั้งค่า → ยืนยันตัวตน)" });
  }
  if (!(await isVerifiedUser(product.seller_id))) {
    return res.status(403).json({ error: "ผู้ขายรายนี้ยังไม่ผ่านการยืนยันตัวตน ระบบจึงไม่อนุญาตให้ทำธุรกรรม" });
  }
  const balance = await getXenBalance(req.user.id);
  if (balance < price) {
    return res.status(400).json({ error: `XEN ไม่พอ ต้องใช้ ${price} XEN (มีอยู่ ${balance} XEN)` });
  }
  const dup = await env.DB.prepare(
    "SELECT 1 FROM purchases WHERE product_id = ? AND buyer_id = ? AND license_type = ?"
  ).bind(product.id, req.user.id, license).first();
  if (dup) return res.status(409).json({ error: "คุณซื้อสินค้านี้ด้วยสัญญานี้ไปแล้ว" });
  const result = await env.DB.prepare(
    "INSERT INTO purchases (product_id, buyer_id, license_type, price_paid) VALUES (?, ?, ?, ?)"
  ).bind(product.id, req.user.id, license, price).run();
  const purchaseId = result.meta.last_row_id;
  const now = nowSql();
  try {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO xen_ledger_entries (user_id, amount, allowed_source, source_ref, idempotency_key, note, created_at) VALUES (?, ?, 'marketplace_purchase', ?, ?, ?, ?)"
      ).bind(req.user.id, -price, String(purchaseId), KEYS.purchase(purchaseId, "buyer"), `ซื้อ: ${product.title} (${license})`, now),
      env.DB.prepare("UPDATE xen_wallets SET balance = balance - ?, updated_at = ? WHERE user_id = ?")
        .bind(price, now, req.user.id),
      env.DB.prepare(
        "INSERT INTO xen_ledger_entries (user_id, amount, allowed_source, source_ref, idempotency_key, note, created_at) VALUES (?, ?, 'marketplace_sale', ?, ?, ?, ?)"
      ).bind(product.seller_id, price, String(purchaseId), KEYS.purchase(purchaseId, "seller"), `ขาย: ${product.title} (${license})`, now),
      env.DB.prepare("UPDATE xen_wallets SET balance = balance + ?, updated_at = ? WHERE user_id = ?")
        .bind(price, now, product.seller_id),
      env.DB.prepare(
        "INSERT INTO audit_logs (actor_id, action, target_type, target_id, metadata_json) VALUES (?, 'xen.marketplace_purchase', 'product', ?, ?)"
      ).bind(req.user.id, String(product.id), JSON.stringify({ purchase_id: purchaseId, price, license, buyer_id: req.user.id, seller_id: product.seller_id })),
    ]);
  } catch (err) {
    return res.status(400).json({ error: "XEN ไม่พอหรือธุรกรรมซ้ำ ลองอีกครั้ง" });
  }
  await grantReward(req.user.id, "first_purchase");
  await grantReward(product.seller_id, "first_sale");
  await grantReward(product.seller_id, "badge_first_sale");
  res.status(201).json({ ok: true, price_paid: price, license, balance: await getXenBalance(req.user.id) });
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
  const ledger = await env.DB.prepare(
    "SELECT id, amount, allowed_source, source_ref, note, created_at FROM xen_ledger_entries WHERE user_id = ? ORDER BY id DESC LIMIT 50"
  ).bind(req.user.id).all();
  const approvedThisMonth = await env.DB.prepare(
    "SELECT COUNT(*) c FROM quest_submissions WHERE user_id = ? AND status = 'approved' AND substr(decided_at, 1, 7) = ?"
  ).bind(req.user.id, month).first();
  const monthlyKey = KEYS.monthly(req.user.id, month);
  const claimedThisMonth = await env.DB.prepare(
    "SELECT 1 FROM xen_ledger_entries WHERE user_id = ? AND idempotency_key = ?"
  ).bind(req.user.id, monthlyKey).first();
  const claimedAnniversary = await env.DB.prepare(
    "SELECT 1 FROM xen_ledger_entries WHERE user_id = ? AND idempotency_key = ?"
  ).bind(req.user.id, KEYS.anniversary(req.user.id)).first();
  const joined = new Date((req.user.created_at || "") + "Z");
  const days = Number.isNaN(joined.getTime()) ? 0 : Math.floor((Date.now() - joined.getTime()) / 86400000);
  const sentToday = await env.DB.prepare(
    "SELECT COALESCE(SUM(-amount), 0) c FROM xen_ledger_entries WHERE user_id = ? AND allowed_source = 'p2p_transfer_out' AND substr(created_at, 1, 10) = date('now')"
  ).bind(req.user.id).first();
  res.json({
    currency: CURRENCY.code,
    balance: await getXenBalance(req.user.id),
    verified: await isVerifiedUser(req.user.id),
    ledger: ledger.results,
    monthly: {
      approved_this_month: approvedThisMonth.c,
      required: XEN_MONTHLY.min_quests,
      eligible: approvedThisMonth.c >= XEN_MONTHLY.min_quests && !claimedThisMonth,
      claimed: !!claimedThisMonth,
    },
    anniversary: {
      days_since_join: days,
      required_days: XEN_ANNIVERSARY.days,
      eligible: days >= XEN_ANNIVERSARY.days && !claimedAnniversary,
      claimed: !!claimedAnniversary,
    },
    transfer: {
      min: XEN_LIMITS.min_transfer,
      max_per_transfer: XEN_LIMITS.max_per_transfer,
      max_out_per_day: XEN_LIMITS.max_out_per_day,
      sent_today: sentToday.c,
    },
  });
});

app.post("/api/wallet/claim/monthly", requireAuth, async (req, res) => {
  const month = nowMonth();
  const approved = await env.DB.prepare(
    "SELECT COUNT(*) c FROM quest_submissions WHERE user_id = ? AND status = 'approved' AND substr(decided_at, 1, 7) = ?"
  ).bind(req.user.id, month).first();
  if (approved.c < XEN_MONTHLY.min_quests) {
    return res.status(400).json({
      error: `ต้องทำเควสผ่านอย่างน้อย ${XEN_MONTHLY.min_quests} อันในเดือนนี้ (ตอนนี้ ${approved.c})`,
    });
  }
  const amount = XEN_MONTHLY.base + Math.min(approved.c * XEN_MONTHLY.bonus_per_quest, XEN_MONTHLY.bonus_max);
  const r = await postXen({
    userId: req.user.id,
    amount,
    source: "monthly_stipend",
    idempotencyKey: KEYS.monthly(req.user.id, month),
    note: `รางวัลกิจกรรมรายเดือน ${month} (เควสผ่าน ${approved.c} อัน)`,
  });
  if (r.duplicate) return res.status(409).json({ error: "รับรางวัลรายเดือนของเดือนนี้ไปแล้ว" });
  await auditLog(req.user.id, "xen.monthly_stipend", "user", req.user.id, { month, amount });
  await grantReward(req.user.id, "monthly_claim");
  res.json({ amount, balance: r.balance });
});

app.post("/api/wallet/claim/anniversary", requireAuth, async (req, res) => {
  const joined = new Date((req.user.created_at || "") + "Z");
  const days = Number.isNaN(joined.getTime()) ? 0 : Math.floor((Date.now() - joined.getTime()) / 86400000);
  if (days < XEN_ANNIVERSARY.days) {
    return res.status(400).json({ error: `ต้องเป็นสมาชิกครบ ${XEN_ANNIVERSARY.days} วัน (ตอนนี้ ${days} วัน)` });
  }
  const r = await postXen({
    userId: req.user.id,
    amount: XEN_ANNIVERSARY.reward,
    source: "anniversary_reward",
    idempotencyKey: KEYS.anniversary(req.user.id),
    note: "รางวัลครบรอบ 1 ปี",
  });
  if (r.duplicate) return res.status(409).json({ error: "รับรางวัลครบรอบไปแล้ว" });
  await auditLog(req.user.id, "xen.anniversary_reward", "user", req.user.id, { amount: XEN_ANNIVERSARY.reward });
  res.json({ amount: XEN_ANNIVERSARY.reward, balance: r.balance });
});

// P2P โอน XEN — Option C: ต้องยืนยันตัวตนทั้งสองฝ่าย + anti-fraud + audit + idempotency
app.post("/api/xen/transfer", requireAuth, async (req, res) => {
  const { to_username, amount, note, idempotency_key } = req.body || {};
  const amt = parseInt(amount, 10);
  if (!(amt >= XEN_LIMITS.min_transfer && amt <= XEN_LIMITS.max_per_transfer)) {
    return res.status(400).json({ error: `จำนวน XEN ต่อครั้งต้องอยู่ระหว่าง ${XEN_LIMITS.min_transfer}-${XEN_LIMITS.max_per_transfer} XEN` });
  }
  const target = await env.DB.prepare("SELECT * FROM users WHERE username = ?")
    .bind(String(to_username || "").trim()).first();
  if (!target) return res.status(404).json({ error: "ไม่พบผู้รับด้วยชื่อผู้ใช้นี้" });
  if (target.id === req.user.id) return res.status(400).json({ error: "ไม่สามารถโอนให้ตัวเองได้" });
  if (!(await isVerifiedUser(req.user.id))) {
    return res.status(403).json({ error: "ต้องยืนยันตัวตนก่อนจึงโอน XEN ได้ (ไปที่ หน้าตั้งค่า → ยืนยันตัวตน)" });
  }
  if (!(await isVerifiedUser(target.id))) {
    return res.status(403).json({ error: "ผู้รับยังไม่ผ่านการยืนยันตัวตน จึงรับ XEN จากการโอนไม่ได้" });
  }
  const sentToday = await env.DB.prepare(
    "SELECT COALESCE(SUM(-amount), 0) c FROM xen_ledger_entries WHERE user_id = ? AND allowed_source = 'p2p_transfer_out' AND substr(created_at, 1, 10) = date('now')"
  ).bind(req.user.id).first();
  if (sentToday.c + amt > XEN_LIMITS.max_out_per_day) {
    return res.status(400).json({ error: `เกินวงเงินโอนออกต่อวัน (${XEN_LIMITS.max_out_per_day} XEN/วัน · วันนี้ใช้ไป ${sentToday.c} XEN แล้ว)` });
  }
  const balance = await getXenBalance(req.user.id);
  if (balance < amt) {
    return res.status(400).json({ error: `XEN ไม่พอ มีอยู่ ${balance} XEN (ต้องใช้ ${amt} XEN)` });
  }
  const transferId = String(idempotency_key || "").trim() || ("t-" + crypto.randomUUID());
  const outKey = KEYS.transfer(transferId, "out");
  const dup = await env.DB.prepare("SELECT 1 FROM xen_ledger_entries WHERE idempotency_key = ?").bind(outKey).first();
  if (dup) return res.status(409).json({ error: "รายการโอนนี้ถูกบันทึกไปแล้ว (idempotency key ซ้ำ) ยอดเงินไม่ถูกหักซ้ำ" });
  const safeNote = String(note || "").slice(0, 200);
  const now = nowSql();
  try {
    await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO xen_ledger_entries (user_id, amount, allowed_source, source_ref, idempotency_key, note, created_at) VALUES (?, ?, 'p2p_transfer_out', ?, ?, ?, ?)"
      ).bind(req.user.id, -amt, transferId, outKey, `โอนให้ @${target.username}${safeNote ? " · " + safeNote : ""}`, now),
      env.DB.prepare("UPDATE xen_wallets SET balance = balance - ?, updated_at = ? WHERE user_id = ?")
        .bind(amt, now, req.user.id),
      env.DB.prepare(
        "INSERT INTO xen_ledger_entries (user_id, amount, allowed_source, source_ref, idempotency_key, note, created_at) VALUES (?, ?, 'p2p_transfer_in', ?, ?, ?, ?)"
      ).bind(target.id, amt, transferId, KEYS.transfer(transferId, "in"), `รับโอนจาก @${req.user.username}${safeNote ? " · " + safeNote : ""}`, now),
      env.DB.prepare("UPDATE xen_wallets SET balance = balance + ?, updated_at = ? WHERE user_id = ?")
        .bind(amt, now, target.id),
      env.DB.prepare(
        "INSERT INTO audit_logs (actor_id, action, target_type, target_id, metadata_json) VALUES (?, 'xen.p2p_transfer', 'user', ?, ?)"
      ).bind(req.user.id, String(target.id), JSON.stringify({ transfer_id: transferId, amount: amt, from: req.user.id, to: target.id, note: safeNote })),
    ]);
  } catch (err) {
    return res.status(409).json({ error: "ธุรกรรมนี้ถูกบันทึกไปแล้ว หรือยอด XEN ไม่พอ" });
  }
  res.status(201).json({
    ok: true,
    transfer_id: transferId,
    amount: amt,
    to: target.username,
    balance: await getXenBalance(req.user.id),
  });
});

// โชว์เคสรางวัลทั้งหมด (achievement / title / badge) + ยศที่กำลังใช้
app.get("/api/rewards", requireAuth, async (req, res) => {
  const all = await env.DB.prepare(
    `SELECT rc.*, ur.unlocked_at FROM rewards_catalog rc
     LEFT JOIN user_rewards ur ON ur.reward_id = rc.id AND ur.user_id = ?
     ORDER BY rc.reward_type, rc.id`
  ).bind(req.user.id).all();
  const profile = await env.DB.prepare("SELECT active_title_id FROM profiles WHERE user_id = ?")
    .bind(req.user.id).first();
  res.json({
    active_title_id: profile ? profile.active_title_id : null,
    rewards: all.results.map((r) => ({
      id: r.id,
      code: r.code,
      reward_type: r.reward_type,
      name: r.name,
      description: r.description,
      icon_url: r.icon_url,
      exp_bonus: r.exp_bonus,
      earned_at: r.unlocked_at || null,
    })),
  });
});

// คงไว้เพื่อความเข้ากันได้ — ส่งเฉพาะรางวัลประเภท achievement
app.get("/api/achievements", requireAuth, async (req, res) => {
  const all = await env.DB.prepare(
    `SELECT rc.*, ur.unlocked_at FROM rewards_catalog rc
     LEFT JOIN user_rewards ur ON ur.reward_id = rc.id AND ur.user_id = ?
     WHERE rc.reward_type = 'achievement' ORDER BY rc.id`
  ).bind(req.user.id).all();
  res.json(all.results.map((r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    description: r.description,
    exp_bonus: r.exp_bonus,
    earned_at: r.unlocked_at || null,
  })));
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
  const u = await shapeUser(user);
  if (/เควส/.test(text)) {
    const age = u.age;
    const gen = genOf(age);
    const rows = await env.DB.prepare(
      `SELECT q.* FROM quests q WHERE q.status = 'active' AND q.id NOT IN (
        SELECT quest_id FROM quest_submissions WHERE user_id = ? AND status IN ('in_progress','submitted','approved')
      ) ORDER BY CASE WHEN q.structure = 'main' THEN 0 WHEN q.structure = 'boss' THEN 1 ELSE 2 END, q.id LIMIT 6`
    ).bind(user.id).all();
    const list = rows.results
      .filter((q) => age === null || (age >= q.min_age && age <= q.max_age))
      .slice(0, 3)
      .map((q) => `- ${q.title} (${q.exp_reward} EXP${q.structure === "main" ? " · เควสหลัก" : q.structure === "boss" ? " · Boss" : ""})`)
      .join("\n");
    return {
      agent: "quest",
      content: `${gen ? `คุณอยู่ช่วง GEN ${gen.gen}: ${gen.label} — เริ่มจากเควสหลักก่อน แล้วค่อยทำเควสรอย\n` : ""}เควสที่เหมาะกับคุณตอนนี้:\n${list || "คุณรับเควสที่เหมาะสุดไปหมดแล้ว ลองสร้างเควสของตัวเองดูสิ"}\nเปิดหน้าศูนย์เควสเพื่อรับได้เลย`,
    };
  }
  if (/เจน|พัฒนาการ|ช่วงวัย|รุ่นพัฒนา/.test(text)) {
    const gen = genOf(u.age);
    const allGens = GENS.map((g) => `GEN ${g.gen} ${g.name} (อายุ ${g.min}-${g.max >= 120 ? "ไม่จำกัด" : g.max} ปี): ${g.label}`).join("\n");
    return {
      agent: "progression",
      content: `ระบบพัฒนา 6 ชั่วอายุของ LEVEL UP:\n${allGens}\n${gen ? `ตอนนี้คุณอยู่ GEN ${gen.gen} (${gen.name}) — ระบบจะคัดเควสให้เหมาะกับช่วงวัยนี้อัตโนมัติ` : "กรอกวันเกิดในโปรไฟล์เพื่อให้ระบบแนะนำเควสตามช่วงพัฒนาของคุณ"}`,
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
  if (/xen|เงิน|กระเป๋า|รายเดือน|ครบรอบ|โอน/.test(lower) || /เหรียญ/.test(text)) {
    const month = nowMonth();
    const approved = await env.DB.prepare(
      "SELECT COUNT(*) c FROM quest_submissions WHERE user_id = ? AND status = 'approved' AND substr(decided_at, 1, 7) = ?"
    ).bind(user.id, month).first();
    return {
      agent: "economy",
      content: `ยอด XEN ของคุณ: ${u.xen} XEN\nกติกาเหล็ก: ทำเควสได้ EXP อย่างเดียว ไม่ได้ XEN จากเควสเด็ดขาด\nXEN มาจากรางวัลกิจกรรมรายเดือน (ผ่านเควส 3 อัน/เดือน = 300 XEN + โบนัสสูงสุด 200) รางวัลครบรอบ 1 ปี (1,000 XEN) และการขายของในมาร์เก็ตเพลส\nโอน XEN ให้เพื่อน (P2P) ทำได้ที่หน้ากระเป๋า XEN แต่ต้องยืนยันตัวตนทั้งสองฝ่ายก่อน\nเดือนนี้คุณผ่านไปแล้ว ${approved.c}/3 เควส`,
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
    const list = courses.results.map((c) => `- ${c.title} (${c.price} XEN)`).join("\n");
    return {
      agent: "learning",
      content: `แนะนำเนื้อหาเรียนรู้จากมาร์เก็ตเพลส:\n${list || "ยังไม่มีคอร์สตอนนี้"}\nหรือลองเควสประเภทการเรียนรู้ในศูนย์เควสก็ได้ ได้ทั้งความรู้และ EXP`,
    };
  }
  if (/ตรวจ|ยืนยัน|หลักฐาน/.test(text)) {
    return {
      agent: "verification",
      content: `กติกาการตรวจเควส:\n- เควสง่าย = ยืนยันด้วยตัวเอง (self-check) ได้เลย\n- เควสกลางและเควสยาก = ต้องส่งหลักฐาน แล้วรอผู้สร้างเควสหรือแอดมินตรวจ (manual review)\n- ผู้ทำเควสอนุมัติผลงานตัวเองไม่ได้ ต้องให้คนอื่นตรวจเสมอ\n- AI ช่วยประเมินหลักฐานเป็นคำแนะนำผู้ตรวจเท่านั้น ไม่ใช่ผู้ตัดสิน\nเคล็ดลับ: เขียนหลักฐานให้ละเอียด มีตัวเลข อย่างน้อย 80 ตัวอักษร`,
    };
  }
  if (/สวัสดี|hello|hi|ใคร|เป็นไง/.test(lower)) {
    return {
      agent: "companion",
      content: `สวัสดีจ้า ฉันคือ Nova คอมพาเนียนของคุณ ${u.display_name}\nวันนี้คุณเลเวล ${u.level} มี ${u.xen} XEN และ ${u.skill_points} แต้มสกิล\nถามฉันได้เรื่อง เควส สกิล เลเวล XEN มาร์เก็ตเพลส หรือชุมชน ตลอด 24 ชั่วโมงเลย`,
    };
  }
  return {
    agent: "companion",
    content: `ฉันคือ Nova ผู้ช่วยของนักผจญภัย\nลองถามเรื่องนี้ดูสิ:\n- "แนะนำเควสหน่อย"\n- "สกิลไหนปลดล็อกได้บ้าง"\n- "ทำยังไงให้มี XEN"\n- "อยากขายคอร์สต้องทำยังไง"\nตอนนี้คุณเลเวล ${u.level} EXP ${u.exp}/${levelNeed(u.level)} อย่าลืมรับเควสวันนี้นะ`,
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
    attempts_pending: await one("SELECT COUNT(*) c FROM quest_submissions WHERE status = 'submitted'"),
    attempts_approved: await one("SELECT COUNT(*) c FROM quest_submissions WHERE status = 'approved'"),
    products: await one("SELECT COUNT(*) c FROM products WHERE status = 'active'"),
    purchases: await one("SELECT COUNT(*) c FROM purchases"),
    posts: await one("SELECT COUNT(*) c FROM posts"),
    xen_total: await one("SELECT COALESCE(SUM(balance), 0) c FROM xen_wallets"),
    xen_ledger_entries: await one("SELECT COUNT(*) c FROM xen_ledger_entries"),
    audit_logs: await one("SELECT COUNT(*) c FROM audit_logs"),
  });
});

app.get("/api/admin/attempts", requireAuth, requireAdmin, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT s.id, s.user_id, s.quest_id, s.evidence, s.note, s.submitted_at, s.status,
       q.title quest_title, q.exp_reward, q.difficulty, q.verification,
       u.display_name, u.username
     FROM quest_submissions s
     JOIN quests q ON q.id = s.quest_id
     JOIN users u ON u.id = s.user_id
     WHERE s.status = 'submitted' ORDER BY s.id`
  ).all();
  res.json(rows.results.map((s) => ({ ...s, verification: normalizeVerifyMethod(s.verification) })));
});

app.get("/api/admin/users", requireAuth, requireAdmin, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT u.id, u.username, u.display_name, u.role, u.level, u.exp, u.created_at,
       COALESCE(w.balance, 0) xen, i.verification_status
     FROM users u
     LEFT JOIN xen_wallets w ON w.user_id = u.id
     LEFT JOIN user_identities i ON i.user_id = u.id
     ORDER BY u.id`
  ).all();
  res.json(rows.results.map((u) => ({ ...u, verified: u.verification_status === "verified" })));
});

app.post("/api/admin/users/:id/grant", requireAuth, requireAdmin, async (req, res) => {
  const target = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(req.params.id).first();
  if (!target) return res.status(404).json({ error: "ไม่พบผู้ใช้นี้" });
  const amount = parseInt((req.body || {}).amount, 10);
  if (!(amount >= 1 && amount <= 10000)) return res.status(400).json({ error: "จำนวน XEN ต้องเป็น 1-10000" });
  const reason = String((req.body || {}).reason || "-").slice(0, 100);
  const r = await postXen({
    userId: target.id,
    amount,
    source: "admin_grant",
    idempotencyKey: KEYS.adminGrant(target.id, crypto.randomUUID()),
    note: `แอดมินมอบ XEN: ${reason}`,
  });
  await auditLog(req.user.id, "xen.admin_grant", "user", target.id, { amount, reason, to: target.username });
  res.json({ ok: true, amount, balance: r.balance });
});

app.post("/api/admin/users/:id/role", requireAuth, requireAdmin, async (req, res) => {
  const role = (req.body || {}).role === "admin" ? "admin" : "user";
  const target = await env.DB.prepare("SELECT id, username FROM users WHERE id = ?").bind(req.params.id).first();
  if (!target) return res.status(404).json({ error: "ไม่พบผู้ใช้นี้" });
  await env.DB.prepare("UPDATE users SET role = ? WHERE id = ?").bind(role, req.params.id).run();
  await auditLog(req.user.id, "admin.role_changed", "user", target.id, { role, username: target.username });
  res.json({ ok: true, role });
});

app.get("/api/admin/audit-logs", requireAuth, requireAdmin, async (req, res) => {
  const limit = Math.max(1, Math.min(200, parseInt(req.query.limit, 10) || 50));
  const rows = await env.DB.prepare(
    `SELECT a.*, u.display_name actor_name, u.username actor_username
     FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
     ORDER BY a.id DESC LIMIT ?`
  ).bind(limit).all();
  res.json(rows.results.map((a) => ({
    id: a.id,
    actor_id: a.actor_id,
    actor_name: a.actor_name || (a.actor_id ? null : "ระบบ"),
    actor_username: a.actor_username || null,
    action: a.action,
    target_type: a.target_type,
    target_id: a.target_id,
    metadata: (() => { try { return JSON.parse(a.metadata_json || "{}"); } catch (e) { return {}; } })(),
    created_at: a.created_at,
  })));
});

app.get("/api/admin/products", requireAuth, requireAdmin, async (req, res) => {
  const rows = await env.DB.prepare(
    `SELECT p.*, u.display_name seller_name, (SELECT COUNT(*) FROM purchases x WHERE x.product_id = p.id) sold
    FROM products p JOIN users u ON u.id = p.seller_id ORDER BY p.id`
  ).all();
  res.json(rows.results);
});

app.post("/api/admin/products/:id/remove", requireAuth, requireAdmin, async (req, res) => {
  const product = await env.DB.prepare("SELECT id, title FROM products WHERE id = ?").bind(req.params.id).first();
  if (!product) return res.status(404).json({ error: "ไม่พบสินค้านี้" });
  await env.DB.prepare("UPDATE products SET status = 'removed' WHERE id = ?").bind(req.params.id).run();
  await auditLog(req.user.id, "admin.product_removed", "product", product.id, { title: product.title });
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
