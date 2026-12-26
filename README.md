# Amanah up — Digital Ecosystem สำหรับพัฒนาตนเองแบบ RPG

เว็บแอปหนึ่งเดียว รองรับทุกขนาดหน้าจอ (มือถือ / แท็บเล็ต / เดสก์ท็อป) ที่รวม
ระบบความก้าวหน้าแบบ RPG · การเรียนรู้ · AI คอมพาเนียน · ชุมชน · และมาร์เก็ตเพลสความรู้ ไว้ด้วยกัน

🔗 เว็บไซต์: https://hack-g2-team11-project.hack-udom-2026.workers.dev

---

## 1. สถาปัตยกรรม (Stack)

| ชั้น | เทคโนโลยี |
|---|---|
| Front-end | HTML + CSS + JS ล้วน (`webpage/index.html`, `webpage/style.css`, `webpage/script.js`) — ไม่มี framework ไม่มี build step |
| Back-end | Express 5 ใน Cloudflare Worker (`api/index.js`) + ไฟล์ตั้งค่ากลาง `api/config.js` |
| ฐานข้อมูล | Cloudflare D1 (SQLite) — binding `DB` ใน `wrangler.jsonc` |
| เครื่องมือ | `wrangler` ^4 (devDependency เดียว) — `npm run dev` รันในเครื่องได้ทันที |
| Tests | Node.js test runner ในตัว (`node --test`) + miniflare ที่มากับ wrangler — ไม่เพิ่มแพ็กเกจใด |

ข้อควรระวัง: Worker รัน Express ผ่าน `httpServerHandler` จาก `cloudflare:node`
(ตามรูปแบบใน `api/index.js`) — ห้ามใช้ `app.listen` เพียงอย่างเดียวหรือเปลี่ยนเป็น Hono

## 2. กฎเหล็กของระบบ (Locked Decisions)

1. **สกุลเงินภายในชื่อเดียว: XEN** — ไม่มีชื่ออื่น (เดิมชื่อ "เหรียญ LU"/`coins` ย้ายเข้าระบบ XEN หมดแล้ว)
2. **EXP กับ XEN แยกกันสมบูรณ์** — EXP เก็บใน `user_progress_dimensions`/`progression_events`
   ส่วน XEN เก็บใน `xen_wallets`/`xen_ledger_entries` (คนละโดเมน คนละตาราง)
3. **เควสให้ EXP เท่านั้น — ห้ามให้ XEN จากเควสเด็ดขาด**
   ฟังก์ชัน `postXen()` ใน `api/index.js` ตรวจ `XEN_ALLOWED_SOURCES` จาก `api/config.js`
   ซึ่ง**ปฏิเสธ** `quest_completion` และ `quest_reward` เสมอ (มีเทสต์ยืนยัน)
4. **ความก้าวหน้าแบบหลายมิติ (Option A)** — 4 การ์ดใต้โปรไฟล์เดียว:
   `Overall Level` · `Skill Tree` · `Achievements & Badges` · `Learning Progress`
5. **รางวัลแบบโชว์เคส (Option A)** — มีแค่ EXP / Badge / Title / Achievement
   ไม่มีระบบรีเซ็ตแต้มสกิลหรือร้านไอเทมตกแต่ง
6. **เศรษฐกิจเปิด (Option C: Prepared/Isolated)** — โอน P2P และซื้อขายในมาร์เก็ตเพลสทำได้
   **เฉพาะ** บัญชีที่ผ่านการยืนยันตัวตน พร้อมบัญชีแยกประเภทแบบ append-only,
   idempotency key กันธุรกรรมซ้ำ, วงเงินต่อวัน (anti-fraud) และ audit log ทุกครั้ง
7. **ความเป็นส่วนตัว** — ข้อมูลยืนยันตัวตนเก็บแยกใน `user_identities` (ส่วนตัว)
   ส่วน `profiles` เก็บเฉพาะข้อมูลที่แสดงสาธารณะได้ ทุก endpoint สาธารณะไม่เคยส่ง
   `birthdate` / `email` / `identity_ref` / `password_hash` ออกไป
8. **กติกาเควส** — จำแนก 3 มิติ `duration_type` × `dev_domain` × `difficulty`
   (ในตารางใช้คอลัมน์เดิม `duration`/`domain` แล้ว map เป็นชื่อมาตรฐานตอนตอบ API)
   เควสง่าย = `self_check` · เควสกลาง/ยาก = `manual_review`
   และ**ผู้ทำเควสอนุมัติผลงานตัวเองไม่ได้** (เช็คฝั่งเซิร์ฟเวอร์)
   AI ช่วย "ประเมิน" หลักฐานเป็นคำแนะนำผู้ตรวจเท่านั้น ไม่ใช่ผู้ตัดสิน
9. **หน้าตา** — Clean / minimal / flat modern SaaS: พื้นขาว-เทาอ่อน เส้นขอบบางคม
   ตัวอักษรน้ำเงินเข้ม สีหลักฟ้า-เขียวหัวเป็ด (ปรับได้ 4 ธีมที่หน้า My World)

## 3. โมเดลข้อมูล (D1)

ตารางใหม่ทั้งหมดสร้างด้วย `CREATE TABLE IF NOT EXISTS` **ในตัว Worker เอง**
(`api/index.js` → `SCHEMA`) ก่อน query แรกเสมอ — deploy ไม่ต้องรัน SQL ใด ๆ เพิ่ม

| กลุ่ม | ตาราง |
|---|---|
| ผู้ใช้ | `users` (+`email`,`status`), `sessions`, `profiles` (สาธารณะ), `user_identities` (ส่วนตัว) |
| ความก้าวหน้า | `user_progress_dimensions` (4 มิติ), `progression_events` (append-only + `idempotency_key` UNIQUE) |
| รางวัล | `rewards_catalog` (badge/title/achievement), `user_rewards` |
| เควส | `quests` (+`status`,`visibility`), `quest_submissions`, `quest_verifications`, `skills`, `user_skills` |
| เศรษฐกิจ XEN | `xen_wallets` (CHECK balance ≥ 0), `xen_ledger_entries` (append-only + `idempotency_key` UNIQUE) |
| กำกับดูแล | `audit_logs` |
| ชุมชน/ตลาด | `posts`, `comments`, `reactions`, `friends`, `groups`, `user_follows`, `products`, `purchases`, `reviews` |
| เดิม (เก็บไว้อ่าน) | `attempts`, `transactions`, `achievements`, `user_achievements` — หยุดใช้ ไม่ลบข้อมูล |

### ขั้นตอน migration (อัตโนมัติ ปลอดภัยกับข้อมูลเดิม)

เมื่อ Worker ถูกเรียกครั้งแรก `ready()` จะทำตามลำดับ:

1. `SCHEMA` — สร้างตารางที่ยังไม่มี
2. `MIGRATIONS` — `ALTER TABLE` เพิ่มคอลัมน์ใหม่ (`users.email`, `users.status`, `quests.status`, `quests.visibility`) — ฐานใหม่มีอยู่แล้วจะข้าม
3. `ensureRewards()` — ประกาศรางวัลทั้ง 19 รายการ (INSERT OR IGNORE ตาม `code`)
4. `seed()` — ใส่ข้อมูลตัวอย่างเฉพาะฐาน**ใหม่** (ยังไม่มี user)
5. `backfill()` — ย้ายข้อมูลเดิมแบบ idempotent:
   `profiles`/`user_identities`/`xen_wallets` จาก `users`,
   ยอดเปิดบัญชี XEN = เหรียญเดิม (รายการ `migration_opening`),
   เปลี่ยนค่า verification เก่า (self/evidence/ai → self_check/manual_review),
   `attempts` → `quest_submissions`, `achievements`/`user_achievements` → `rewards_catalog`/`user_rewards`,
   คำนวณมิติทั้ง 4 ย้อนหลัง และสร้าง `progression_events` ประวัติย้อนหลัง (ไทม์ไลน์มีข้อมูลจริงทันที)

ทุกขั้นใช้ `INSERT OR IGNORE` / UPDATE ที่ไม่ทับของใหม่ รันซ้ำกี่รอบก็ไม่เพี้ยน

## 4. API สำคัญ

- `GET /api/me` — โปรไฟล์ + มิติ 4 ตัว + ยอด XEN + สรุปรางวัล (ไม่มีข้อมูลส่วนตัว)
- `GET /api/me/progress`, `GET /api/me/activity` — ข้อมูลการ์ด 4 ใบ และ Activity Timeline
- `GET /api/profiles/:username` — โปรไฟล์สาธารณะ (safe fields เท่านั้น)
- `POST /api/me/identity/verify` — ยืนยันตัวตน (ระบบจำลอง KYC) → ปลดล็อกยศ/เบดจ์ verified
- `POST /api/me/title` — ตั้งยศที่ใช้แสดง (ต้องเป็นยศที่ตัวเองมี)
- `GET/POST /api/quests`, `GET /api/quests/:id`, `/join`, `/submit`, `/abandon`
- `POST /api/quest-submissions/:id/decision` — ตรวจเควส manual_review (เฉพาะผู้สร้าง/แอดมิน และห้ามอนุมัติตัวเอง)
- `GET /api/wallet`, `POST /api/wallet/claim/monthly`, `/anniversary` — กระเป๋า XEN (idempotent)
- `POST /api/xen/transfer` — โอน P2P (ต้อง verified ทั้งสองฝ่าย + วงเงิน/วัน + audit)
- `GET /api/rewards`, `GET /api/achievements` — โชว์เคสรางวัล
- แอดมิน: `GET /api/admin/stats|attempts|users|audit-logs|products`,
  `POST /api/admin/users/:id/grant|role`, `POST /api/admin/products/:id/remove`

บัญชีทดสอบ (seed): `admin / admin123` (แอดมิน · ยืนยันตัวตนแล้ว), `nat / 1234` (ยืนยันแล้ว),
`tonkla / 1234`, `mint / 1234` (ยังไม่ยืนยัน — ลอง flow ยืนยันตัวตน + โอน XEN ได้)

## 5. ตัวแปรสภาพแวดล้อม / Secrets

**ตอนนี้ไม่ต้องตั้งค่าอะไรเลย** — ฐานข้อมูลใช้ D1 binding `DB` (ใน `wrangler.jsonc`,
ไม่ใส่ `database_id` — `wrangler dev` สร้างฐาน local เอง และครูผูกฐานจริงตอน deploy)
ค่ากติกาทั้งหมดปรับที่ไฟล์เดียว: `api/config.js` (สูตร EXP→Level, EXP ต่อความยาก,
วงเงินโอน XEN, whitelist แหล่งที่มา, ตัวสร้าง idempotency key)

ถ้าอนาคตเสียบบริการภายนอก ให้ตั้งค่าเป็น Cloudflare Secret เท่านั้น
(`npx wrangler secret put <NAME>`) — ดูตัวอย่างชื่อใน `.env.example` และ**ห้าม**ฝังคีย์จริงในโค้ด

## 6. รันในเครื่อง / ทดสอบ / Deploy

```bash
npm install          # ติดตั้ง express + wrangler (ครั้งเดียว)
npm run dev          # รัน local ที่ http://localhost:8787
npm test             # รันเทสต์ทั้งหมด (27 ชุด) — รัน Worker จริงใน miniflare ในตัว
```

ชุดเทสต์ยืนยัน invariant สำคัญ:

- ไม่เหลือชื่อสกุลเงินเดิมจากรอบก่อนหน้าแม้แต่จุดเดียว (เหลือแต่ XEN)
- idempotency key ซ้ำไม่ทำให้ EXP/XEN เพิ่มสองเท่า
- endpoint สาธารณะไม่ส่ง `birthdate`/`email`/`identity_ref`/`password_hash`
- การทำเควส (ง่าย/กลาง/ยาก) ไม่มีทางเขียน `xen_ledger_entries` — ยอด XEN ไม่ขยับ
- เควส manual_review: ผู้ทำเควสอนุมัติตัวเองไม่ได้ (403) แม้เป็นผู้สร้างเควสหรือแอดมิน
- ทุกการอนุมัติเควส / มอบ-โอน XEN / เปลี่ยนสิทธิ์ / ยืนยันตัวตน เข้า `audit_logs`
- บัญชีแยกประเภทเป็น append-only (ไม่มี UPDATE/DELETE ในโค้ด)
- โอน P2P ต้องยืนยันตัวตนทั้งผู้ส่งและผู้รับ + เช็ควงเงินต่อวัน

**Deploy**: อัป GitHub แล้วให้ครู/เจ้าของโปรเจกต์ deploy ผ่าน Cloudflare
(Worker จะสร้างตารางและ seed เองเมื่อถูกเรียกครั้งแรก — ไม่ต้องรัน SQL บนฐานจริง)

## 7. โครงสร้างไฟล์

```
api/index.js     Worker Express ทั้งหมด (schema, seed, migration, routes)
api/config.js    ⚙️ ไฟล์ตั้งค่ากลาง (สูตร/กติกา — แก้ที่นี่ที่เดียว)
webpage/         index.html · style.css · script.js (SPA hash routing)
tests/           config.test.mjs · static-invariants.test.mjs · api.test.mjs (+ helpers/)
wrangler.jsonc   config Worker + assets + D1 binding "DB"
.env.example     ตัวอย่าง/คำอธิบายตัวแปรสภาพแวดล้อม
```
