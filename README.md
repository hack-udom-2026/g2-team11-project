# Amanah up — Digital Ecosystem สำหรับพัฒนาตนเองแบบ RPG

เว็บแอปหนึ่งเดียว รองรับมือถือ (เริ่มที่ 360px) แท็บเล็ต และเดสก์ท็อป
รวมระบบความก้าวหน้าแบบ RPG · การเรียนรู้ · Nova AI (เดโม) · ชุมชน · มาร์เก็ตเพลสความรู้ · กระเป๋า XEN

🔗 เว็บไซต์: https://hack-g2-team11-project.hack-udom-2026.workers.dev

---

## 1. Stack

| ชั้น | เทคโนโลยี |
|---|---|
| Front-end | HTML + CSS + JS ล้วน (`webpage/index.html`, `webpage/style.css`, `webpage/script.js`) — ไม่มี framework ไม่มี build step |
| Back-end | Express 5 ใน Cloudflare Worker (`api/index.js`) + ตั้งค่ากลาง `api/config.js` |
| ฐานข้อมูล | Cloudflare D1 (SQLite) binding `DB` |
| เครื่องมือ | `wrangler` ^4 — `npm run dev`, `npm test` (Node test runner + miniflare) |

Worker รัน Express ผ่าน `httpServerHandler` จาก `cloudflare:node` ตามรูปแบบเดิม

## 2. กติกาหลักที่คงไว้

- สกุลเงินภายในชื่อเดียว **XEN** (แยกจาก EXP สมบูรณ์) — เควสให้ EXP เท่านั้น ห้ามให้ XEN
- รางวัลรายเดือน: นับเฉพาะเควสกลาง/ยาก (`manual_review`) ที่แอดมินอนุมัติ ขั้นต่ำ 3 เควส = 300 XEN + โบนัส 20×เควส (สูงสุด +200)
- รางวัลครบรอบ 1 ปี = 1,000 XEN
- โอน P2P / ซื้อขายมาร์เก็ตเพลส ต้องยืนยันตัวตนทั้งสองฝ่าย + idempotency + วงเงินต่อวัน + audit log
- เควสง่าย `self_check` · เควสกลาง/ยาก `manual_review` · ห้ามอนุมัติผลงานตัวเอง
- ความก้าวหน้า 4 ด้าน: Overall Level · Skill Tree · Achievements & Badges · Learning Progress
- ข้อมูลส่วนตัว (`birthdate`, `email`, `identity_ref`, `password_hash`) ไม่ออกใน public API

## 3. ระบบที่อัปเกรดใหม่

### ดีไซน์และประสบการณ์
- Minimal Premium, สีเน้นสีเดียว 3 ตัวเลือก: **Sapphire**, **Emerald**, **Copper**
- ฟอนต์ **Anuphan** เก็บไฟล์ไว้ในโปรเจกต์ (`webpage/fonts/*.woff2`) — Thai + Latin subset ไม่เรียก CDN ภายนอก
- โหมดมืด/สว่างตามเครื่อง + ปุ่มสลับเอง (จำค่าใน `localStorage`)
- **Liquid Glass** เฉพาะแถบเมนูบน แถบแท็บล่าง ป๊อปอัป และแจ้งเตือน (มีพื้นทึบสำรอง + `-webkit-backdrop-filter`)
- การ์ดเนื้อหาเป็นพื้นทึบ, มุมโค้ง 16–24px, ระยะห่าง 8px grid, ปุ่ม ≥ 44px
- เปลี่ยนหน้าแบบ SPA พร้อมแอนิเมชัน 150–400ms, แถบ EXP วิ่ง, เอฟเฟกต์เลเวลอัป/ปลดล็อกสกิล, รองรับ `prefers-reduced-motion`
- สลับภาษา **ไทย / อังกฤษ** (ค่าเริ่มต้นไทย) — แปล UI โดยไม่แตะเนื้อหาผู้ใช้
- เมนูหลัก 4 แท็บล่าง: หน้าหลัก (Dashboard/เควส) · สกิล (Skill Tree/โปรไฟล์) · ชุมชน (Community/Leaderboard) · มาร์เก็ต (Marketplace/Wallet)
- หน้า `#/messages` ถูกซ่อนลิงก์ออกจากเมนูจนกว่าจะพัฒนาแชทจริง

### ความปลอดภัย / โซนอายุ / การอนุมัติ (ตรวจฝั่งเซิร์ฟเวอร์)
- ล็อกอินด้วย **Google OAuth** (Authorization Code Flow, state cookie, HttpOnly session cookie) ควบคู่กับ username/password เดิม
- secrets เก็บใน Cloudflare เท่านั้น: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (ไม่บังคับ `APP_ORIGIN`)
- โซนอายุ `<13` / `13–17` / `18+` คำนวณจากวันเกิด
- อายุ `<13`: ใช้เควส/อ่านได้ แต่โพสต์ คอมเมนต์ รีแอกชัน ติดตาม กลุ่ม ซื้อขาย โอน และแชทจะถูกปิดจนกว่าแอดมินจะกดยืนยันความยินยอมผู้ปกครอง (`guardian_consent_at`)
- อายุ `<18`: โพสต์และคอมเมนต์ต้องรอแอดมินอนุมัติก่อนเผยแพร่ (แก้ไขแล้วกลับไปรอตรวจ)
- สินค้าใหม่มีสถานะ `pending` รอแอดมินอนุมัติก่อนขึ้นมาร์เก็ต; อนุมัติแล้วเห็นได้ทุกโซน
- แอดมินหลายคนผ่าน `role = 'admin'` — กันปลดสิทธิ์ตัวเองและกันไม่มีแอดมินเหลือ
- หน้าสาธารณะแสดงเฉพาะ **ชื่อเล่น** (`display_name`) และสถานะยืนยันตัวตน; โปรไฟล์ส่วนตัว/visibility ถูกบังคับจริง
- บัญชี `status` ไม่ใช่ `active` ล็อกอิน/ใช้งานไม่ได้

### API สำคัญที่เพิ่ม
- `GET /api/auth/google/start`, `GET /api/auth/google/callback`, `GET /api/auth/session`
- `GET /api/admin/posts`, `POST /api/admin/posts/:id/moderate`
- `GET /api/admin/comments`, `POST /api/admin/comments/:id/moderate`
- `GET /api/admin/guardian-pending`, `POST /api/admin/users/:id/guardian-consent`
- `GET /api/admin/products`, `POST /api/admin/products/:id/moderate`
- `POST /api/admin/users/:id/role` (มี guard แอดมินคนสุดท้าย/ตัวเอง)

## 4. ตัวแปรและ Secrets (Cloudflare Dashboard)

1. เปิด Cloudflare Dashboard → Workers & Pages → เลือก Worker ของโปรเจกต์
2. ไปที่ **Settings → Variables and Secrets**
3. เพิ่ม secrets (ชนิด Secret เท่านั้น):
   - `GOOGLE_CLIENT_ID` = Client ID จาก Google Cloud Console
   - `GOOGLE_CLIENT_SECRET` = Client Secret จาก Google Cloud Console
   - (ไม่บังคับ) `APP_ORIGIN` = `https://<worker-url>` เช่น `https://hack-g2-team11-project.hack-udom-2026.workers.dev`
4. ไปที่ **Bindings → D1 Database** → เพิ่ม binding ชื่อ **DB** ชี้ไปฐานข้อมูล D1 ที่สร้างไว้ (Worker จะสร้างตารางเองเมื่อถูกเรียกครั้งแรก)
5. กด Deploy ใหม่

### Google OAuth setup
1. Google Cloud Console → APIs & Services → Credentials → Create Credentials → OAuth client ID → Web application
2. Authorized JavaScript origins:
   - `http://localhost:8787`
   - `https://<worker-url>`
3. Authorized redirect URIs:
   - `http://localhost:8787/api/auth/google/callback`
   - `https://<worker-url>/api/auth/google/callback`
4. คัดลอก Client ID / Client Secret ไปใส่ Cloudflare Secrets ตามข้อ 4 (ห้ามใส่ในโค้ดหรือ commit)
5. ทดสอบในเครื่อง: สร้าง `.dev.vars` (ถูก ignore ใน `.gitignore`) แล้วใส่ `GOOGLE_CLIENT_ID=...`, `GOOGLE_CLIENT_SECRET=...` และ `ADMIN_PASSWORD=...` (อย่างน้อย 8 ตัว ใช้ตอนสร้างฐานข้อมูลใหม่) จากนั้น `npm run dev`

## 5. รันในเครื่อง / ทดสอบ

```bash
npm install
npm run dev      # http://localhost:8787
npm test         # 77 เทสต์: API invariants + upgrade + security + seed gating + XEN backfill + static Phase 2–4 + preview/Phase 5
```

บัญชีทดสอบ (seed เฉพาะ localhost, Codespaces/Gitpod หรือเมื่อตั้ง `SEED_DEMO=true` สำหรับฐาน preview — production ไม่ถูก seed): `admin` ใช้รหัสจาก `ADMIN_PASSWORD` (ไม่มีรหัสฝังในโค้ด), `nat / 1234`, `tonkla / 1234`, `mint / 1234`

**Deploy:** อัป GitHub → Cloudflare Dashboard (Workers) — ห้ามรัน `wrangler deploy` จากเครื่องนักเรียน ครูเป็นผู้ deploy

## 6. Phase 5 — Preview / Production checklist

### Preview (ฐานข้อมูลแยกจาก production)
1. สร้าง D1 ฐานใหม่แยกสำหรับ preview แล้วผูก binding ชื่อ `DB` ให้ Worker เวอร์ชัน preview
2. ตั้งค่า preview: `SEED_DEMO=true`, `ADMIN_PASSWORD` (≥8 ตัว), `APP_ORIGIN=https://<preview-url>` และ Google secrets ถ้าจะทดสอบ Google login
3. ครู deploy Worker เวอร์ชัน preview แล้วทดสอบทุกหน้า/สิทธิ์/ภาษา/ธีม/มือถือ:
   - หน้า public: หน้าแรก, `#/terms`, `#/privacy`, `#/contact`, login/register
   - ผู้ใช้: dashboard, quests, quest detail (แนบรูปหลักฐาน), skills, community, market, product, wallet, achievements, settings, My World, Nova AI (เดโม)
   - แอดมิน: ค้นหา/กรอง/แบ่งหน้า, คิวเควส/โพสต์/คอมเมนต์/สินค้า/ผู้ปกครอง, Audit Logs
   - ภาษาไทย/อังกฤษ, โหมดสว่าง/มืด, ธีม Sapphire/Emerald/Copper, มือถือ 360px
4. `npm test` ต้องผ่าน 77 tests (รวมเทสต์ preview DB แยก + รีสตาร์ทไม่ล้างข้อมูล)

### Production (หลัง preview ผ่านและได้รับอนุมัติ)
- ต้องได้รับอนุมัติก่อน deploy production; **ห้ามตั้ง `SEED_DEMO=true` บน production**
- สำรอง D1 production ก่อน deploy และอย่า reset/เขียนทับข้อมูลเดิม
- เปลี่ยน `[อีเมลทีม]` ในหน้า `#/contact` เป็นอีเมลจริงก่อน deploy
- รหัสแอดมินเดิมเปลี่ยนได้ด้วย `node scripts/set-admin-password.mjs` แล้วรัน SQL ใน D1 Console
