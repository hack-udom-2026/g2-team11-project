# QA Report — UI Playwright บน wrangler dev (local)

วันที่: 28 ธ.ค. 2026
Branch: `fix-redesign` (ไม่ได้แก้โค้ด / ไม่ได้ commit / ไม่ได้ push / ไม่ได้ deploy)

## สภาพแวดล้อมที่ทดสอบ
- `wrangler dev` local แยก persistence directory ชั่วคราว (`/tmp/opencode/qa-state`) + seed demo ใหม่ จึงไม่แตะ local D1 เดิมใน `.wrangler/` และไม่เปลี่ยนรหัส/ข้อมูลบัญชีทดสอบเดิม
- บัญชี: ผู้เล่น `nat`, แอดมิน `admin`, และบัญชี QA ชั่วคราวในฐานข้อมูลแยกสำหรับทดสอบการสร้างเนื้อหา/โควตาปฏิสัมพันธ์
- Viewport: `1366x768`, `768x1024`, `390x844`
- หน้า: public (landing, login, register, terms, privacy, contact), ผู้เล่นทุกหน้า (dashboard, quests, quest detail, quest create, skills, profile, companion, world, community, messages, leaderboard, market, product, creator, wallet, achievements, settings, onboarding) และแอดมินครบ 7 แท็บ (attempts, posts, comments, products, guardian, users, audit)
- ภาพหน้าจอ: 232 ไฟล์ใน `qa-screenshots/<viewport>/` (รวมภาพ interaction ใน `interactions/`)

## สรุปผลรวม
- Page load ปกติทุกหน้า: **ไม่พบ CSP violation, ไม่พบ console error, ไม่พบ HTTP error**
- การกระทำที่ทดสอบผ่าน: ปุ่มธีม light/dark, ปุ่มภาษา TH/EN (ค่า language คงอยู่หลัง reload), section tabs, bottom tabs, admin tabs, ค้นหา/กรอง, quick cards, market filter/search, wallet tabs, product license select, creator price evaluate, ปุ่มยกเลิกเควส/สร้างโพสต์ ฯลฯ
- Dialog ยืนยันที่ผ่าน: โอน XEN, มอบ XEN, เปลี่ยนสิทธิ์, ถอดสินค้า, ปฏิเสธเควส (ต้องใส่เหตุผล) — กดยกเลิกแล้วไม่ส่ง request
- Player เข้า `#/admin` ถูกปฏิเสธ (API `/api/admin/stats` 403 และ UI แสดง “สำหรับแอดมินเท่านั้น”) — ถูกต้องตามสิทธิ์

## บั๊กที่พบ (เรียงตามความรุนแรง)

### 1) [สูง] อนุมัติเควสไม่มีขั้นยืนยัน (ทั้งแอดมินและเจ้าของเควส)
- แอดมิน: แท็บ “รอตรวจเควส” กดปุ่ม **อนุมัติ** แล้วส่ง `POST /api/quest-submissions/:id/decision` ทันที ไม่มี dialog ถามยืนยัน (ทดสอบครบ 3 viewport)
- เจ้าของเควส: หน้า quest detail ส่วน “รอตรวจ” กด **อนุมัติ (+EXP)** แล้วส่ง request ทันทีเช่นกัน
- ฝั่ง **ปฏิเสธ** ทำงานถูกต้อง: เปิด dialog บังคับเหตุผล, เหตุผลว่างถูกบล็อก, กดยกเลิกไม่ส่ง request
- หลักฐาน: `qa-screenshots/1366x768/interactions/admin-quest-approve-after-click.png`, `admin-quest-reject-reason-dialog.png`, `qa-owner-quest-approve-after-click.png`, `qa-owner-quest-reject-reason-dialog.png`
- จุดโค้ด: `webpage/script.js` ปุ่ม `data-a` (ราวบรรทัด 4826) และ `data-approve` (ราวบรรทัด 2496–2512) ไม่มี `confirmDialog` ก่อนเรียก decision

### 2) [สูง] โหมด EN แปลข้อความที่ผู้ใช้/ข้อมูลสร้าง (ผิดเงื่อนไข)
- สร้างเควสด้วยผู้ใช้ชื่อ “ยืนยันตัวตน” แล้วสลับ EN: หัวข้อหน้า quest detail กลายเป็น **“Verify identity”**
  - หลักฐาน: `qa-screenshots/1366x768/interactions/qa-user-quest-detail-user-content-en.png` (เทียบ `...-th.png`)
- Dashboard activity timeline แปลชื่อเควส “อ่านหนังสือ 30 นาที” เป็น **“Read for 30 minutes”** ในโหมด EN
  - หลักฐาน: `qa-screenshots/1366x768/interactions/player-dashboard-en.png`
- สาเหตุ: `I18N_SKIP_SELECTOR` (`webpage/script.js:256`) ไม่ครอบคลุม `.page-title` ของ quest/product detail, timeline และ trend/profile preview บางจุด ทำให้ `translateText` แปลข้อความข้อมูลจริง
- ด้านที่ผ่าน: ชื่อ/เนื้อหาโพสต์ในฟีด (รวมโพสต์ที่สร้างใหม่ “ยืนยันตัวตน” / “สวัสดี”), ข้อความแชต Nova, ค่าใน input โปรไฟล์ ไม่ถูกแปล
  - หลักฐาน: `qa-screenshots/1366x768/interactions/qa-user-community-latest-en.png`

### 3) [สูง] หน้าแรก (landing) แตกที่จอ 390x844
- `.hero-grid` ยังเป็น 2 คอลัมน์ ทำให้การ์ดตัวอย่างผู้เล่นกับ toast ยื่นเลยขอบขวา (right ≈ 429px เทียบ viewport 390px) และถูกตัดเนื้อหา
- หลักฐาน: `qa-screenshots/390x844/guest/landing.png`, `qa-screenshots/390x844/interactions/guest-landing-en.png`
- จุดโค้ด: base rule `.hero-grid` (`webpage/style.css:6317`) มาหลัง media query เดิม และ media query มือถือช่วงท้ายไม่ได้รีเซ็ต `grid-template-columns`

### 4) [สูง] หน้า community แตก/ล้นแนวนอนที่จอ 390x844 (ทั้ง player และ admin)
- `.community-layout` ยังเป็น 190px + 1fr ทำให้เนื้อหาถูกตัดขวา, scrollWidth เกิน 390px (พบ 448px/422px) และ panel สร้างโพสต์ถูกตัด
- หลักฐาน: `qa-screenshots/390x844/player/community.png`, `qa-screenshots/390x844/admin/community.png`, `qa-screenshots/390x844/interactions/player-community-create-open.png`
- จุดโค้ด: base rule `.community-layout` (`webpage/style.css:6578`) มาหลัง media query เดิม และ media query มือถือไม่ได้เปลี่ยนกลับเป็น 1 คอลัมน์

### 5) [กลาง-สูง] โหมด EN แปล UI ไม่ครบและแทนคำกลางประโยคจนข้อความปนไทย-อังกฤษ
- หลายหน้าเป็นไทยเกือบทั้งหมดแม้อยู่โหมด EN และมีการแทนคำเฉพาะจุดทำให้ประโยคผิดรูป เช่น
  - “Settings 3 อย่างนี้แล้วออกเดินทางได้เลย”
  - “Duration / โดเมน / Difficulty”
  - “System overview การตรวจสอบเนื้อหา และการมอบ XEN...”
  - “XEN Wallet & คลังความรู้”
  - “All 1 Transactions · หน้า 1/1”
  - “World theme (เปลี่ยนสีทั้งเว็บได้)”
- Hero title หน้าแรกยังเป็นไทยในโหมด EN (`เปลี่ยนชีวิตจริง...`) ขณะที่ปุ่มบางส่วนเป็นอังกฤษ
- Audit รวมพบข้อความไทยที่ยังไม่แปล/แปลปนราว 791 snippet ในหลายหน้า (guest/player/admin)
- หลักฐาน: `qa-screenshots/1366x768/interactions/guest-landing-en.png`, `player-dashboard-en.png`, `player-profile-en.png`, `player-community-en.png`

### 6) [ต่ำ] พบ pageerror ตอนสลับภาษาแล้วเปลี่ยนหน้าต่อเนื่องเร็ว
- `pageerror: Transition was skipped. New ViewTransition started` พบทั้ง 3 viewport ระหว่างทดสอบสลับภาษา/เปลี่ยนหน้าแบบต่อเนื่อง (ไม่ทำให้หน้าค้าง แต่เป็น error ใน console)
- ไม่พบ CSP error ใด ๆ

### 7) [ต่ำ] โลโก้ “Amanah up” ตัดขึ้นบรรทัดใหม่ที่จอ 390px
- คำว่า `up` ตกไปบรรทัดล่างในแถบบนมือถือ (เห็นใน `qa-screenshots/390x844/guest/landing.png` มุมซ้ายบน)

## หมายเหตุการทดสอบ
- ทดสอบ approve/reject โดย intercept request เพื่อไม่ให้ข้อมูลบัญชีทดสอบเดิมเปลี่ยน
- ไม่ได้ทดสอบ Google OAuth (ไม่มี secret ใน local), การซื้อสินค้าจริง/reader modal (บัญชี `nat` ไม่มีสินค้าในคลัง) และไม่ได้ทดสอบ pagination เกินหน้าแรก (ข้อมูล seed หน้าเดียว)
