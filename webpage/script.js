let sessionCookie = false;
try { localStorage.removeItem("lu_token"); } catch (err) {}
let me = null;
let adminGenPreview = null;
let googleEnabled = false;

const MODE_STORAGE_KEY = "levelup_mode";
const LANG_STORAGE_KEY = "levelup_lang";
const systemLight = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : { matches: false };
let displayMode = (() => {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch (err) {}
  return systemLight.matches ? "light" : "dark";
})();
let currentLang = (() => {
  try { return localStorage.getItem(LANG_STORAGE_KEY) === "en" ? "en" : "th"; } catch (err) { return "th"; }
})();

const reducedMotionQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
function prefersReducedMotion() {
  return !!reducedMotionQuery.matches;
}

function iconSvg(name, cls) {
  const paths = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20.5 14.2A8.6 8.6 0 019.8 3.5 8.6 8.6 0 1020.5 14.2z"/>',
    home: '<path d="M4 10.5L12 4l8 6.5V20a1 1 0 01-1 1h-4.5v-6h-5v6H5a1 1 0 01-1-1z"/>',
    quest: '<path d="M6 4h12v16l-6-3-6 3z"/><path d="M9 9h6M9 12.5h4"/>',
    tree: '<path d="M12 21v-7"/><path d="M12 14l-4-3M12 14l4-3"/><path d="M12 4l3.5 4h-2l3 4h-9l3-4h-2z"/>',
    user: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.6 3.5-5.4 7-5.4s6.2 1.8 7 5.4"/>',
    community: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.4-3 2.5-4.7 5.5-4.7s5.1 1.7 5.5 4.7"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.6c2.4.2 4 1.7 4.4 4.4"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8.5 20h7M9.5 17h5"/>',
    store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.5 2.5 0 005 0 2.5 2.5 0 005 0 2.5 2.5 0 005 0"/><path d="M5 11v9h14v-9M9 20v-5h6v5"/>',
    wallet: '<path d="M4 7.5A2.5 2.5 0 016.5 5H18v3"/><rect x="4" y="8" width="16" height="12" rx="2.5"/><path d="M15 14h2"/>',
    spark: '<path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7z"/><path d="M18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.8" ry="8.5"/><path d="M3.5 12h17"/>',
    bolt: '<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>',
    bookOpen: '<path d="M12 6.5C10 4.8 7.2 4.5 4 5v13c3.2-.5 6-.2 8 1.5 2-1.7 4.8-2 8-1.5V5c-3.2-.5-6-.2-8 1.5z"/><path d="M12 6.5V19.5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    edit: '<path d="M4 20h4l10.5-10.5-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
    crown: '<path d="M4 17l-1-9 5 4 4-7 4 7 5-4-1 9z"/><path d="M4 20h16"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    chat: '<path d="M20 11.5a7.5 7.5 0 01-8 7.4 8 8 0 01-3-.5L4 20l1.4-3.7A7 7 0 014 11.5 7.5 7.5 0 0112 4a7.5 7.5 0 018 7.5z"/>',
    bookmark: '<path d="M6 4h12v17l-6-3.5L6 21z"/>',
    heart: '<path d="M12 20s-7-4.3-7-9.5A4 4 0 0112 7.5 4 4 0 0119 10.5C19 15.7 12 20 12 20z"/>',
    flame: '<path d="M12 3c1.5 4 5 5.5 5 10a5 5 0 01-10 0c0-2.3 1-4 2.5-5.5.3 1.7 1 2.7 2.5 3.5-.2-3 0-6 0-8z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12l9 5 9-5M3 16l9 5 9-5"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
  };
  return '<svg class="ui-icon' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || paths.spark) + "</svg>";
}

// ---------- ระบบสองภาษา ไทย / อังกฤษ (แปลเฉพาะ UI ไม่แตะเนื้อหาของผู้ใช้) ----------
const I18N_EN = {
  "เข้าสู่ระบบ": "Log in", "สมัครสมาชิก": "Sign up", "ออกจากระบบ": "Log out", "สมัครสมาชิกฟรี": "Sign up free",
  "เริ่มการผจญภัย": "Start your adventure", "สร้างตัวละครฟรี": "Create a free character", "สร้างตัวละคร": "Create character",
  "มีบัญชีอยู่แล้ว เข้าสู่ระบบ": "Already have an account? Log in", "ยังไม่มีบัญชี?": "New here?",
  "มีบัญชีแล้ว?": "Already have an account?", "กลับเข้าสู่การผจญภัยของคุณ": "Welcome back to your adventure",
  "เริ่มต้นการผจญภัยครั้งใหญ่ของคุณ ฟรี ไม่มีค่าใช้จ่าย": "Begin your big adventure. Free, no cost.",
  "ชื่อผู้ใช้": "Username", "รหัสผ่าน": "Password", "ชื่อผู้ใช้หรือรหัสผ่าน": "Username or password",
  "ชื่อผู้ใช้ (ภาษาอังกฤษ/ตัวเลข 3-20 ตัว)": "Username (letters/numbers, 3-20 characters)",
  "รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)": "Password (at least 8 characters)",
  "หรือ": "or", "เข้าสู่ระบบด้วย Google": "Continue with Google", "กำลังโหลด...": "Loading...",
  "หน้าหลัก": "Home", "แดชบอร์ด": "Dashboard", "เควส": "Quests", "ศูนย์เควส": "Quest Hub", "สกิล": "Skills",
  "ต้นไม้สกิล": "Skill Tree", "โปรไฟล์": "Profile", "โปรไฟล์ตัวละคร": "Character Profile", "ชุมชน": "Community",
  "ชุมชนนักผจญภัย": "Adventurer Community", "กระดานผู้นำ": "Leaderboard", "มาร์เก็ตเพลส": "Marketplace",
  "มาร์เก็ตเพลสความรู้": "Knowledge Marketplace", "กระเป๋า": "Wallet", "กระเป๋า XEN": "XEN Wallet",
  "กระเป๋า & คลังของฉัน": "Wallet & Library", "ตั้งค่า": "Settings", "ห้องแอดมิน": "Admin Room",
  "รางวัลและความสำเร็จ": "Rewards & Achievements", "ข้อความ": "Messages", "คอมพาเนียน": "Companion",
  "โหมดสว่าง": "Light mode", "โหมดมืด": "Dark mode", "สลับเป็นโหมดมืด": "Switch to dark mode", "สลับเป็นโหมดสว่าง": "Switch to light mode",
  "เปลี่ยนภาษา": "Change language", "เปิดเมนู": "Open menu", "ปิดเมนู": "Close menu",
  "กำลังทำ": "In progress", "ผ่านแล้ว": "Approved", "รอตรวจ": "Pending review", "ไม่ผ่าน": "Rejected",
  "ง่าย": "Easy", "กลาง": "Medium", "ยาก": "Hard", "ทั้งหมด": "All",
  "ประจำวัน": "Daily", "การเรียนรู้": "Learning", "ทักษะ": "Skill", "ชีวิต": "Life", "ท้าทาย": "Challenge", "ระยะยาว": "Long-term",
  "เควสหลัก": "Main quest", "เควสรอง": "Side quest", "เควสพิเศษ": "Special quest",
  "รายวัน": "Daily", "รายสัปดาห์": "Weekly", "รายเดือน": "Monthly", "ไมล์สโตน": "Milestone",
  "ยืนยันด้วยตนเอง": "Self-check", "ตรวจโดยผู้สร้างเควส/แอดมิน": "Reviewed by creator/admin",
  "รับเควสนี้": "Accept quest", "รับเควสแรกเลย!": "Accept your first quest!", "ส่งผลงาน": "Submit work",
  "ยกเลิกเควส": "Abandon quest", "สร้างเควสใหม่": "Create quest", "เควสของฉัน": "My quest", "เควสที่ฉันสร้าง": "Quests I created",
  "หลักฐานการทำเควส": "Quest evidence", "รายละเอียด": "Details", "ประเภท": "Type", "ความยาก": "Difficulty",
  "รางวัล": "Reward", "สถานะ": "Status", "สร้างโดย": "Created by", "สร้างเมื่อ": "Created at",
  "บันทึกโปรไฟล์": "Save profile", "บันทึก": "Save", "ยกเลิก": "Cancel", "คืนค่าเดิม": "Reset", "แก้ไข": "Edit", "ลบ": "Delete",
  "ส่ง": "Send", "ค้นหา": "Search", "ปิด": "Close", "ตกลง": "Confirm", "ยืนยัน": "Confirm", "ต่อไป": "Next", "ย้อนกลับ": "Back",
  "โหลดโพสต์เพิ่ม": "Load more posts", "ยังไม่มี": "None yet", "ยังไม่มีรีวิว": "No reviews yet",
  "ดูทั้งหมด": "View all", "ดูรางวัลทั้งหมด": "View all rewards", "ไปที่ฟีดชุมชน": "Go to community feed",
  "ภาพรวม": "Overview", "ผู้ใช้": "Users", "สินค้า": "Products", "รายได้": "Revenue", "ยอดขาย": "Sales",
  "ซื้อ": "Buy", "ขาย": "Sell", "ฟรี": "Free", "ราคา": "Price", "จำนวน": "Amount", "ยอดคงเหลือ": "Balance",
  "โอน": "Transfer", "รับ": "Claim", "รับรางวัล": "Claim reward", "ประวัติ": "History", "รายการ": "Transactions",
  "ยืนยันตัวตน": "Verify identity", "ยืนยันตัวตนแล้ว": "Verified", "ยังไม่ยืนยัน": "Not verified",
  "ยืนยันตัวตน (ระบบจำลอง KYC)": "Verify identity (mock KYC)", "บัญชีส่วนตัว": "Private account",
  "ความปลอดภัย": "Security", "เปลี่ยนรหัสผ่าน": "Change password", "เซสชัน": "Session",
  "ภาษาไทย": "Thai", "ภาษาอังกฤษ": "English", "ธีมสี": "Accent color", "สีเน้น": "Accent color",
  "โปรไฟล์ (สาธารณะ)": "Public profile", "ชื่อที่แสดง": "Display name", "แนะนำตัว": "Bio",
  "สิ่งที่คนอื่นเห็น": "What others see", "แก้ไขได้": "Editable", "อ่านอย่างเดียว": "Read only",
  "เห็นเฉพาะคุณ": "Only you can see this", "โพสต์": "Post", "โพสต์เลย!": "Publish post", "สร้างโพสต์": "Create post",
  "หัวข้อ": "Title", "เนื้อหา": "Content", "หมวดหมู่": "Category", "แท็ก": "Tags", "ตัวเลือกโพลล์": "Poll options",
  "เขียนคอมเมนต์...": "Write a comment...", "ตอบกลับ": "Reply", "แชร์": "Share", "เก็บ": "Save", "ติดตาม": "Follow",
  "กำลังติดตาม": "Following", "เพื่อน": "Friends", "ค้นหาเพื่อน": "Find friends", "กลุ่ม": "Groups", "โพลล์": "Poll",
  "ฟีด": "Feed", "สำหรับคุณ": "For you", "กำลังติดตาม": "Following", "ล่าสุด": "Latest", "ยอดนิยม": "Popular", "มาแรง": "Trending",
  "อันดับ": "Rank", "คะแนน": "Score", "เลเวล": "Level", "เลเวลรวม": "Overall level", "ต้นไม้สกิล": "Skill tree",
  "ความสำเร็จ": "Achievements", "เบดจ์": "Badges", "ยศ": "Title", "การเรียนรู้": "Learning",
  "ปลดล็อก": "Unlock", "ปลดล็อกแล้ว": "Unlocked", "พร้อมปลดล็อก": "Ready to unlock", "ยังไม่ปลดล็อก": "Locked",
  "ใช้ 1 แต้ม": "Use 1 point", "แต้มสกิล": "Skill points", "สกิลที่ปลดล็อก": "Unlocked skills",
  "ภาพรวมระบบ": "System overview", "รอตรวจเควส": "Quest reviews", "คิวโพสต์": "Post queue", "คิวคอมเมนต์": "Comment queue",
  "คิวสินค้า": "Product queue", "ผู้ปกครอง": "Guardian consent", "อนุมัติ": "Approve", "ปฏิเสธ": "Reject",
  "อนุมัติแล้ว": "Approved", "ปฏิเสธแล้ว": "Rejected", "ขายอยู่": "Active", "ถูกถอด": "Removed", "รออนุมัติ": "Pending approval",
  "มอบ": "Grant", "สิทธิ์": "Role", "แอดมิน": "Admin", "ผู้ใช้": "User",
  "พร้อมเริ่มการผจญภัยของคุณหรือยัง": "Ready to begin your adventure?",
  "ทุกความเติบโต อยู่ในโลกใบเดียวกัน": "All your growth, in one world",
  "ทุกวันที่ผ่านไป คือ EXP ที่คุณสะสมได้": "Every day is EXP you have earned",
  "อ่านหนังสือ 30 นาที": "Read for 30 minutes",
  "เหมาะกับทุกช่วงวัย": "For every age", "เควสออกแบบเฉพาะบุคคล": "Personalized quests", "Nova AI (เดโม) แนะนำตามกฎอัตโนมัติ": "Nova AI (Demo) suggests with automatic rules",
  "ระบบเควส": "Quest system", "ต้นไม้สกิล": "Skill tree", "Nova AI (เดโม)": "Nova AI (Demo)", "ชุมชนนักผจญภัย": "Adventurer community",
  "ระบบเด่น 6 ด้าน": "6 featured systems", "ระบบที่ใช้งานได้จริง": "Working systems", "มิติความก้าวหน้า": "Progression dimensions",
  "หมวดคำตอบของ Nova AI (เดโม)": "Nova AI (Demo) topics", "ตัวอย่าง (เดโม)": "Sample (Demo)",
  "ตัวอย่างคอร์ส (เดโม)": "Sample course (Demo)", "ไปที่มาร์เก็ตเพลส": "Go to marketplace",
  "แบบขยายสิทธิ์ (Extended)": "Extended license", "ราคาประเมินตามกฎอัตโนมัติ": "Automatic rule-based price",
  "ราคาประเมินตามกฎอัตโนมัติ (เดโม)": "Automatic rule-based price (Demo)",
  "มาร์เก็ตเพลสความรู้": "Knowledge marketplace", "ระบบความก้าวหน้า": "Progression system", "เลือกเควส": "Choose a quest",
  "ลงมือทำจริง": "Take real action", "ยืนยันผลงาน": "Verify your work", "รับ EXP และรางวัล": "Earn EXP & rewards",
  "สร้างตัวละครใหม่": "Create a new character", "เริ่มต้นใช้งาน": "Getting started", "สวัสดี": "Hello",
  "สนใจสายสกิลไหนบ้าง (เลือกได้หลายอัน)": "Which skill paths interest you? (choose multiple)",
  "วันเกิด (ใช้คัดเลือกเควสตามช่วงวัย)": "Birthdate (used to match quests to your age)",
  "เริ่มการผจญภัย": "Start adventure", "ชื่อที่แสดงในเกม": "Display name in game",
  "พร้อมแล้ว! เควสแรกรอคุณอยู่ที่แดชบอร์ด": "All set! Your first quest is waiting on the dashboard",
  "สร้างตัวละครสำเร็จ! ตั้งค่าข้อมูลนักผจญภัยกันต่อ": "Character created! Let's set up your adventurer profile",
  "ยินดีต้อนรับกลับมา": "Welcome back", "ออกจากระบบแล้ว แล้วพบกันใหม่นะ": "Logged out. See you again!",
  "กรุณาเข้าสู่ระบบก่อนเข้าใช้งาน": "Please log in to continue",
  "โหลดข้อมูล": "Loading", "กำลังบันทึก...": "Saving...", "เกิดข้อผิดพลาด ลองอีกครั้ง": "Something went wrong. Please try again.",
  "บันทึกโปรไฟล์เรียบร้อยแล้ว": "Profile saved", "อัปเดตแล้ว": "Updated", "สำเร็จ": "Done",
  "ยืนยันตัวตนสำเร็จ": "Identity verified", "เปลี่ยนรหัสผ่านสำเร็จ": "Password changed",
  "รหัสผ่านเดิม": "Current password", "รหัสผ่านใหม่": "New password", "รหัสผ่านเดิมไม่ถูกต้อง": "Current password is incorrect",
  "ข้อมูลส่วนตัว": "Personal data", "ความเป็นส่วนตัว": "Privacy", "สาธารณะ": "Public", "ส่วนตัว": "Private",
  "สมาชิกเท่านั้น": "Members only", "เพื่อนเท่านั้น": "Friends only", "ผู้ติดตามเท่านั้น": "Followers only",
  "สำรวจ": "Explore", "สร้าง": "Create", "จัดการ": "Manage", "ดู": "View", "กลับ": "Back",
  "ไปที่": "Go to", "ไปหน้า": "Go to", "เปิด": "Open", "ปิดหน้าต่าง": "Close dialog", "รายละเอียดเพิ่มเติม": "More details",
  "กติกาเศรษฐกิจ": "Economy rules", "กติกาสำคัญ": "Important rule", "ต้องยืนยันตัวตนก่อน": "Verification required",
  "ยังไม่ได้ยืนยันตัวตน": "Not verified yet", "ไปยืนยัน": "Verify now", "รางวัลกิจกรรมรายเดือน": "Monthly activity reward",
  "รางวัลครบรอบ 1 ปี": "1-year anniversary reward", "บัญชีแยกประเภท": "Ledger", "โอน XEN ให้เพื่อน": "Send XEN to a friend",
  "ชื่อผู้ใช้ผู้รับ": "Recipient username", "โน้ต": "Note", "ไม่บังคับ": "Optional", "ต้องมี": "Required",
  "ธุรกรรม": "Transactions", "คลัง": "Library", "เปิดอ่านตัวอย่าง": "Open sample", "สารบัญ": "Table of contents",
  "ตัวอย่าง": "Sample", "ผู้ขาย": "Seller", "รีวิว": "Reviews", "เขียนรีวิว": "Write a review", "ส่งรีวิว": "Submit review",
  "คะแนน": "Rating", "ดาว": "stars", "ซื้อแล้ว": "Purchased", "อยู่ในคลังแล้ว": "In your library",
  "สัญญาอนุญาต": "License", "ใช้ส่วนตัว": "Personal", "ใช้เพื่อการศึกษา": "Educational", "ใช้เชิงพาณิชย์": "Commercial",
  "ราคาประเมินตามกฎอัตโนมัติ": "Automatic rule-based price", "ประเมินราคาตามกฎอัตโนมัติ": "Estimate price by rules", "ลงขายสินค้าใหม่": "List a new product",
  "สินค้าของฉัน": "My products", "แดชบอร์ดผู้สร้าง": "Creator dashboard", "ขายความรู้ของคุณ": "Sell your knowledge",
  "บัญชีส่วนตัว & ความปลอดภัย": "Account & security", "โหมดการแสดงผล": "Display mode",
  "ธีมของโลก": "World theme", "ธีมสีหน้าเว็บ": "Accent theme", "หอเกียรติยศของฉัน": "My hall of fame",
  "กลุ่มดาวแห่งสกิล": "Skill constellation", "Nova AI (เดโม) · 9 หมวดคำตอบ": "Nova AI (Demo) · 9 topics",
  "พิมพ์ข้อความถึง Nova...": "Message Nova...", "คำถามแนะนำ": "Suggested questions", "หมายเหตุ": "Note",
  "รายงาน": "Report", "แจ้งเตือน": "Notifications", "คัดลอก": "Copy", "คัดลอกลิงก์แล้ว": "Link copied",
  "ไม่พบข้อมูล": "No data found", "ไม่พบผู้ใช้นี้": "User not found", "ไม่พบสินค้านี้": "Product not found",
  "ไม่พบโพสต์นี้": "Post not found", "ไม่มีรายการ": "No items", "ยังไม่มีข้อมูล": "No data yet",
  "ต้องเข้าสู่ระบบก่อน": "Please log in first", "ไม่มีสิทธิ์": "Not authorized", "สำหรับแอดมินเท่านั้น": "Admins only",
  "กำลังตรวจสอบสิทธิ์...": "Checking permissions...", "รอแอดมินยืนยันผู้ปกครอง": "Waiting for admin to confirm guardian consent",
  "บัญชีอายุต่ำกว่า 13 ปี": "Account under 13",
  "โพสต์ของคุณจะถูกส่งให้แอดมินตรวจก่อนเผยแพร่": "Your post will be reviewed by an admin before publishing",
};
const I18N_PATTERNS = [
  [/Amanah up/g, "Amanah up"],
];
Object.assign(I18N_EN, {
  "มาร์เก็ต": "Market", "สกิล": "Skills", "หน้าหลัก": "Home", "รออนุมัติ": "Pending approval",
  "บัญชีอายุต่ำกว่า 13 ปี": "Account under 13",
  "กำลังรอแอดมินยืนยันความยินยอมของผู้ปกครอง — ระหว่างนี้ยังทำเควสและดูเนื้อหาได้ แต่โพสต์ คอมเมนต์ ซื้อขาย และแชทจะถูกปิดไว้": "Waiting for an admin to confirm guardian consent. You can still do quests and browse, but posting, comments, trading and chat are paused.",
  "โซนเยาวชน": "Youth zone", "โพสต์และคอมเมนต์ของคุณจะถูกส่งให้แอดมินตรวจก่อนเผยแพร่": "Your posts and comments are reviewed by an admin before publishing.",
  "ผู้ปกครองยินยอมแล้ว": "Guardian consent confirmed", "แอดมินยืนยันความยินยอมของผู้ปกครองเรียบร้อย": "An admin has confirmed guardian consent.",
  "บัญชีอายุต่ำกว่า 13 ปีต้องรอแอดมินยืนยันความยินยอมจากผู้ปกครองก่อนใช้ฟีเจอร์ชุมชนและมาร์เก็ตเพลส": "Accounts under 13 need admin-confirmed guardian consent before using community and marketplace features.",
  "สินค้ารออนุมัติ": "Product pending approval", "แอดมินจะตรวจสอบก่อนเผยแพร่ในมาร์เก็ตเพลส (มองเห็นได้เฉพาะคุณ)": "An admin will review it before it appears in the marketplace (visible only to you).",
  "สินค้าไม่ผ่านการอนุมัติ": "Product not approved", "สินค้าถูกถอดออก": "Product removed", "สินค้านี้ไม่แสดงในมาร์เก็ตเพลสแล้ว": "This product is no longer shown in the marketplace.",
  "ยืนยันผู้ปกครองยินยอม": "Confirm guardian consent", "ไม่มีบัญชีที่รอการยืนยันผู้ปกครอง": "No accounts waiting for guardian consent.",
  "ไม่มีโพสต์รออนุมัติ": "No posts waiting for approval.", "ไม่มีคอมเมนต์รออนุมัติ": "No comments waiting for approval.",
  "รอตรวจโพสต์": "Posts pending", "รอตรวจคอมเมนต์": "Comments pending", "รออนุมัติสินค้า": "Products pending", "รอผู้ปกครอง": "Guardian pending",
  "คิวโพสต์": "Post queue", "คิวคอมเมนต์": "Comment queue", "คิวสินค้า": "Product queue", "ผู้ปกครอง": "Guardian",
  "รออนุมัติ": "Pending approval", "ไม่ผ่านการตรวจ": "Rejected", "รออนุมัติ": "Pending",
  "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง": "Incorrect username or password",
  "ชื่อผู้ใช้นี้ถูกใช้แล้ว": "This username is already taken",
  "ชื่อผู้ใช้หรือรหัสผ่าน": "Username or password",
  "กลับสู่คลัง": "Back to library", "กด Esc หรือปุ่มปิดเพื่อกลับสู่คลัง": "Press Esc or Close to return to your library",
  "ใช้ตัวอักษรย่อ": "Use initials", "อัปโหลดรูปภาพ": "Upload image", "เลือกอวาตาร์ preset (8 แบบ)": "Choose a preset avatar (8 styles)",
  "บันทึกการแก้ไข": "Save changes", "กำลังตรวจสอบ": "Checking", "ส่งโพสต์แล้ว": "Post submitted",
  "เครื่องมือ": "Tools", "เป้าหมาย": "Goal", "ระดับ": "Level",
  "พื้นที่ทำงาน": "Workspace", "สังคมและคลัง": "Community & vault", "เปลี่ยนชีวิตจริงให้เป็นเกม RPG": "Turn real life into an RPG",
  "รางวัล": "Rewards", "กระดานผู้นำ": "Leaderboard",
  "สถานะยืนยันตัวตน": "Verification status", "สิทธิ์ผู้ใช้": "User role", "ธีมสีหน้าเว็บ": "Website theme",
  "สำหรับคุณ (ตามสกิล)": "For you (by skill)", "คำอธิบาย (อย่างน้อย 50 ตัวอักษร — ระบบใช้คำนวณราคา)": "Description (at least 50 characters — used to calculate price)",
  "ระยะเวลา": "Duration", "โดเมนความรู้": "Knowledge domain", "ผู้ช่วย": "Companion",
  "Nova AI (เดโม) · เควส": "Nova AI (Demo) · Quests", "Nova AI (เดโม) · การเรียนรู้": "Nova AI (Demo) · Learning",
  "Nova AI (เดโม) · ตรวจสอบ": "Nova AI (Demo) · Verification", "Nova AI (เดโม) · สกิล": "Nova AI (Demo) · Skills",
  "Nova AI (เดโม) · ผู้ช่วย": "Nova AI (Demo) · Companion", "Nova AI (เดโม) · XEN": "Nova AI (Demo) · XEN",
  "Nova AI (เดโม) · มาร์เก็ต": "Nova AI (Demo) · Market", "Nova AI (เดโม) · ชุมชน": "Nova AI (Demo) · Community",
  "Nova AI (เดโม) · ความก้าวหน้า": "Nova AI (Demo) · Progression",
  "ผู้ช่วยตอบคำถามตามกฎอัตโนมัติ — ไม่ได้เรียกใช้บริการ AI ภายนอก": "Auto-rule Q&A assistant — not connected to external AI services",
  "ประเมินราคาตามกฎอัตโนมัติ": "Estimate price by automatic rules",
  "ประเมินราคาเสร็จแล้ว (กฎอัตโนมัติ)": "Price estimated (automatic rules)",
  "ลงขายสินค้าใหม่ (ประเมินราคาตามกฎอัตโนมัติ)": "List a new product (automatic price estimate)",
  "ตัวอย่างสินค้า (เดโม)": "Sample product (Demo)",
});
const I18N_KEYS = Object.keys(I18N_EN).sort((a, b) => b.length - a.length);
const THAI_RE = /[\u0E00-\u0E7F]/;
function isThaiChar(ch) {
  return !!ch && THAI_RE.test(ch);
}
function replaceThaiPhrase(text, key, value) {
  const guardStart = isThaiChar(key[0]);
  const guardEnd = isThaiChar(key[key.length - 1]);
  let from = 0;
  let out = "";
  while (from <= text.length) {
    const idx = text.indexOf(key, from);
    if (idx < 0) return out + text.slice(from);
    const before = idx > 0 ? text[idx - 1] : "";
    const after = idx + key.length < text.length ? text[idx + key.length] : "";
    const blocked = (guardStart && isThaiChar(before)) || (guardEnd && isThaiChar(after));
    if (blocked) {
      out += text.slice(from, idx + key.length);
      from = idx + key.length;
      continue;
    }
    out += text.slice(from, idx) + value;
    from = idx + key.length;
  }
  return out;
}
function translateText(input) {
  if (currentLang !== "en" || !input) return input;
  let out = String(input);
  if (!THAI_RE.test(out)) return out;
  const lead = (out.match(/^\s*/) || [""])[0];
  const trail = (out.match(/\s*$/) || [""])[0];
  const core = out.trim();
  if (Object.prototype.hasOwnProperty.call(I18N_EN, core)) return lead + I18N_EN[core] + trail;
  for (const k of I18N_KEYS) {
    if (out.includes(k)) out = replaceThaiPhrase(out, k, I18N_EN[k]);
  }
  out = out.replace(/Amanah up/g, "Amanah up");
  out = out.replace(/LV (\d+)/g, "LV $1");
  out = out.replace(/^(\d+(?:\.\d+)?) ปี$/, "$1 years");
  return out;
}
const i18nTextOrig = new WeakMap();
const i18nAttrOrig = new WeakMap();
const I18N_SKIP_SELECTOR = "[data-no-i18n],script,style,textarea,.post-body,.post-title,.comment-text,.evidence-box,.msg,.chat-box,.item-title,.market-card-title,.ach-card,.profile-preview-bio,.reader-ch-content,.skill-name,.quest-title,.q-title";
function applyI18n(root) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.closest(I18N_SKIP_SELECTOR)) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let n;
  while ((n = walker.nextNode())) {
    if (!i18nTextOrig.has(n)) i18nTextOrig.set(n, n.nodeValue);
    const orig = i18nTextOrig.get(n);
    n.nodeValue = currentLang === "en" ? translateText(orig) : orig;
  }
  const els = root.querySelectorAll ? root.querySelectorAll("[placeholder],[title],[aria-label]") : [];
  els.forEach((el) => {
    if (el.closest(I18N_SKIP_SELECTOR)) return;
    if (!i18nAttrOrig.has(el)) i18nAttrOrig.set(el, {});
    const store = i18nAttrOrig.get(el);
    for (const attr of ["placeholder", "title", "aria-label"]) {
      if (!el.hasAttribute(attr)) continue;
      if (!(attr in store)) store[attr] = el.getAttribute(attr);
      const orig = store[attr];
      const val = currentLang === "en" ? translateText(orig) : orig;
      if (val !== el.getAttribute(attr)) el.setAttribute(attr, val);
    }
  });
}
function applyI18nPage() {
  const app = document.getElementById("app");
  const landing = document.getElementById("landing");
  [".navbar", "#appSidebar", "#bottomTabs", ".footer"].forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) applyI18n(el);
  });
  if (app && !app.hidden) applyI18n(app);
  if (landing && !landing.hidden) applyI18n(landing);
}
function syncLangUI() {
  document.documentElement.lang = currentLang === "en" ? "en" : "th";
  document.querySelectorAll("#langToggle,.lang-toggle").forEach((btn) => {
    btn.textContent = currentLang === "en" ? "TH" : "EN";
    btn.setAttribute("aria-label", currentLang === "en" ? "เปลี่ยนเป็นภาษาไทย" : "Switch to English");
    btn.title = currentLang === "en" ? "ภาษาไทย" : "English";
  });
}
async function setLanguage(lang) {
  currentLang = lang === "en" ? "en" : "th";
  try { localStorage.setItem(LANG_STORAGE_KEY, currentLang); } catch (err) {}
  syncLangUI();
  await render();
  applyI18nPage();
  if (document.title) document.title = currentLang === "en" ? translateText(i18nTitleOrig) : i18nTitleOrig;
}
let i18nTitleOrig = document.title;
function setTitle(text) {
  i18nTitleOrig = text;
  document.title = currentLang === "en" ? translateText(text) : text;
}

function syncModeUI() {
  document.body.dataset.mode = displayMode;
  const isLight = displayMode === "light";
  const modeHtml = iconSvg(isLight ? "moon" : "sun") + "<span>" +
    (currentLang === "en" ? (isLight ? "Dark mode" : "Light mode") : (isLight ? "โหมดมืด" : "โหมดสว่าง")) + "</span>";
  const modeLabel = currentLang === "en"
    ? (isLight ? "Switch to dark mode" : "Switch to light mode")
    : (isLight ? "สลับเป็นโหมดมืด" : "สลับเป็นโหมดสว่าง");
  document.querySelectorAll(".mode-toggle").forEach((btn) => {
    if (btn.dataset.syncHtml !== modeHtml) {
      btn.innerHTML = modeHtml;
      btn.dataset.syncHtml = modeHtml;
    }
    btn.setAttribute("aria-label", modeLabel);
    btn.setAttribute("aria-pressed", String(isLight));
  });
}

let themeAnimTimer = null;
function flashThemeTransition() {
  if (prefersReducedMotion()) return;
  const root = document.documentElement;
  root.classList.add("theme-anim");
  clearTimeout(themeAnimTimer);
  themeAnimTimer = setTimeout(() => root.classList.remove("theme-anim"), 520);
}

function setDisplayMode(mode, persist = true) {
  const nextMode = mode === "light" ? "light" : "dark";
  const changed = nextMode !== displayMode;
  displayMode = nextMode;
  if (changed) flashThemeTransition();
  if (persist) {
    try { localStorage.setItem(MODE_STORAGE_KEY, displayMode); } catch (err) {}
  }
  syncModeUI();
}

function toggleDisplayMode() {
  setDisplayMode(displayMode === "light" ? "dark" : "light");
}

if (systemLight.addEventListener) {
  systemLight.addEventListener("change", (e) => {
    let saved = null;
    try { saved = localStorage.getItem(MODE_STORAGE_KEY); } catch (err) {}
    if (!saved) setDisplayMode(e.matches ? "light" : "dark", false);
  });
}

function hasSession() { return !!sessionCookie; }

syncModeUI();
syncLangUI();
const langToggleEarly = document.getElementById("langToggle");
if (langToggleEarly) {
  langToggleEarly.addEventListener("click", () => setLanguage(currentLang === "en" ? "th" : "en"));
}

const CURRENCY = "XEN";
const GEN_PREVIEW_LABELS = {
  gen_alpha: "Gen Alpha",
  gen_z: "Gen Z",
  gen_y: "Gen Y",
  gen_x: "Gen X",
  boomer: "Boomer",
};
const QUEST_TYPE_LABEL = { daily: "ประจำวัน", learning: "การเรียนรู้", skill: "ทักษะ", life: "ชีวิต", challenge: "ท้าทาย", longterm: "ระยะยาว" };
const DIFF_LABEL = { easy: "ง่าย", medium: "กลาง", hard: "ยาก" };
const VERIFY_LABEL = { self_check: "ยืนยันด้วยตนเอง", manual_review: "ตรวจโดยผู้สร้างเควส/แอดมิน", self: "ยืนยันด้วยตนเอง", evidence: "ตรวจโดยผู้สร้างเควส/แอดมิน", ai: "ตรวจโดยผู้สร้างเควส/แอดมิน" };
function verifyLabel(v) { return VERIFY_LABEL[v] || v; }
const QUEST_STRUCTURE_LABEL = { main: "เควสหลัก", side: "เควสรอง", special: "เควสพิเศษ", boss: "บอสเควส (Boss Quest)" };
const QUEST_DURATION_LABEL = { daily: "รายวัน", weekly: "รายสัปดาห์", long_term: "ระยะยาว", monthly: "รายเดือน", milestone: "ไมล์สโตน" };
const DOMAIN_LABEL = {
  life: "Life · ชีวิต",
  academic: "Academic · วิชาการ",
  professional: "Professional · อาชีพ",
  business: "Business · ธุรกิจ",
  creative: "Creative · สร้างสรรค์",
  technology: "Technology · เทคโนโลยี",
  social: "Social · สังคม",
};
const PRODUCT_TYPE_LABEL = { summary: "สรุป", material: "เอกสารเรียน", template: "เทมเพลต", guide: "ไกด์", ebook: "อีบุ๊ก", course: "คอร์ส" };
const XEN_SOURCE_LABEL = {
  admin_grant: "แอดมินมอบ XEN",
  monthly_stipend: "รางวัลกิจกรรมรายเดือน",
  anniversary_reward: "รางวัลครบรอบ 1 ปี",
  marketplace_purchase: "ซื้อสินค้าในมาร์เก็ตเพลส",
  marketplace_sale: "ขายสินค้าในมาร์เก็ตเพลส",
  p2p_transfer_in: "รับโอน XEN จากเพื่อน",
  p2p_transfer_out: "โอน XEN ให้เพื่อน",
  migration_opening: "ยอดยกมาจากระบบเดิม",
};
const REWARD_TYPE_LABEL = { achievement: "ความสำเร็จ", title: "ยศ", badge: "เบดจ์" };
const DIMENSION_INFO = {
  overall_level: { label: "เลเวลรวม (Overall Level)", icon: "bolt", desc: "EXP จากทุกกิจกรรม ใช้ไต่เลเวลหลักของโปรไฟล์" },
  skill: { label: "ต้นไม้สกิล (Skill Tree)", icon: "tree", desc: "EXP จากเควสประเภททักษะ และสกิลที่ปลดล็อก" },
  achievement: { label: "ความสำเร็จและเบดจ์ (Achievements & Badges)", icon: "trophy", desc: "EXP โบนัสจากรางวัล พร้อมคอลเลกชันเบดจ์และยศ" },
  learning: { label: "ความก้าวหน้าการเรียนรู้ (Learning Progress)", icon: "bookOpen", desc: "EXP จากเควสการเรียนรู้และการศึกษา" },
};
const LICENSE_INFO = [
  ["personal", "ใช้ส่วนตัว", 1, "ใช้กับตัวเองคนเดียว"],
  ["educational", "ใช้เพื่อการศึกษา", 1.5, "ใช้ในห้องเรียนหรือกลุ่มเรียนได้"],
  ["commercial", "ใช้เชิงพาณิชย์", 3, "นำไปใช้ทำรายได้ได้"],
  ["extended", "แบบขยายสิทธิ์ (Extended)", 5, "สิทธิ์ครบทุกด้าน รวมผลงานต่อยอด"],
];
const AVATAR_PRESETS = [
  { id: "nova", label: "Nova", from: "#a855f7", to: "#4f7cff", shape: '<path d="M32 9l6.2 13.5 14.8 1.8-10.9 10 3 14.7L32 41.6 18.9 49l3-14.7-10.9-10 14.8-1.8z"/>' },
  { id: "comet", label: "Comet", from: "#22d3ee", to: "#6366f1", shape: '<circle cx="35" cy="29" r="10"/><path d="M26 38L8 52l3-15zM29 41l-13 11 11-4z" opacity=".72"/>' },
  { id: "orbit", label: "Orbit", from: "#f472b6", to: "#8b5cf6", shape: '<circle cx="32" cy="32" r="9"/><ellipse cx="32" cy="32" rx="21" ry="7" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="3" transform="rotate(-20 32 32)"/>' },
  { id: "luna", label: "Luna", from: "#818cf8", to: "#22d3ee", shape: '<path d="M41 11a21 21 0 100 42 17 17 0 110-42z"/>' },
  { id: "pulse", label: "Pulse", from: "#fbbf24", to: "#f97316", shape: '<path d="M36 8L14 36h14l-3 20 23-30H34z"/>' },
  { id: "ember", label: "Ember", from: "#fb7185", to: "#ef4444", shape: '<path d="M32 8c4 9 13 14 13 25a13 13 0 01-26 0c0-6 3-10 6-14 1 5 3 7 5 8-1-7 0-13 2-19z"/>' },
  { id: "tide", label: "Tide", from: "#38bdf8", to: "#0ea5e9", shape: '<path d="M8 28c8-7 14-7 22 0s14 7 22 0v9c-8 7-14 7-22 0s-14-7-22 0zm0 14c8-7 14-7 22 0s14 7 22 0v6c-8 7-14 7-22 0s-14-7-22 0z"/>' },
  { id: "leaf", label: "Sprout", from: "#34d399", to: "#14b8a6", shape: '<path d="M49 10C24 11 12 24 14 42c18 2 33-10 35-32z"/><path d="M10 54c7-13 17-22 29-29" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="3" stroke-linecap="round"/>' },
];
const PROFILE_THEMES = [
  ["sapphire", "Sapphire", "น้ำเงินพรีเมียม · ค่าเริ่มต้น"],
  ["emerald", "Emerald", "เขียวมรกตสงบ"],
  ["copper", "Copper", "ทองแดงอบอุ่น"],
];
const PROFILE_VISIBILITY_LABEL = {
  public: "สาธารณะ",
  members_only: "สมาชิกเท่านั้น",
  private: "ส่วนตัว",
};
const LICENSE_CHIP_CLASS = {
  personal: "lic-personal",
  educational: "lic-educational",
  commercial: "lic-commercial",
  extended: "lic-extended",
};
function licenseName(code) {
  const info = LICENSE_INFO.find((l) => l[0] === code);
  return info ? info[1] : code;
}
function productLicenseOptions(product) {
  const raw = String((product && product.license_options) || "")
    .split(",").map((s) => s.trim()).filter(Boolean);
  const valid = raw.filter((code) => LICENSE_INFO.some((l) => l[0] === code));
  return valid.length ? valid : LICENSE_INFO.map((l) => l[0]);
}
function parseJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    return null;
  }
}
function parseTocList(product) {
  const arr = parseJsonArray(product && product.table_of_contents);
  if (arr && arr.length) {
    return arr.map((x) => (typeof x === "string" ? x : (x && (x.title || x.name)) || "")).filter(Boolean);
  }
  const fallback = String((product && product.table_of_contents) || (product && product.outline) || "").trim();
  if (!fallback) return [];
  return fallback.split(/\n+|·|;|\|/).map((s) => s.trim()).filter(Boolean);
}
function parseChaptersList(product) {
  const arr = parseJsonArray(product && product.sample_chapters);
  if (arr && arr.length) {
    return arr.map((c, i) => {
      if (typeof c === "string") return { title: "ตัวอย่างบทที่ " + (i + 1), content: c };
      const content = String((c && (c.content || c.text || c.body)) || "");
      return { title: (c && (c.title || c.name)) || ("ตัวอย่างบทที่ " + (i + 1)), content };
    }).filter((c) => c.content.trim());
  }
  const text = String((product && product.sample_chapters) || "").trim();
  if (text) return [{ title: "ตัวอย่างเนื้อหา", content: text }];
  if (product && product.description) return [{ title: "ตัวอย่างเนื้อหา", content: String(product.description) }];
  return [];
}
function paragraphsHtml(text) {
  return String(text || "").split(/\n+/).map((s) => s.trim()).filter(Boolean)
    .map((s) => "<p>" + esc(s) + "</p>").join("");
}
function productCoverIcon(type) {
  const map = { guide: "compass", course: "star", summary: "edit", template: "layers", material: "layers", ebook: "bookOpen" };
  return '<span class="cover-art cover-' + esc(type || "ebook") + '">' + iconSvg(map[type] || "bookOpen") + "</span>";
}
function openReaderModal(item) {
  const old = document.getElementById("readerOverlay");
  if (old) {
    if (typeof old._closeReader === "function") old._closeReader();
    else old.remove();
  }
  const toc = parseTocList(item);
  const chapters = parseChaptersList(item);
  const overlay = document.createElement("div");
  overlay.className = "reader-overlay";
  overlay.id = "readerOverlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "readerTitle");
  const tocHtml = toc.length
    ? toc.map((t) => "<li>" + esc(t) + "</li>").join("")
    : '<li class="muted">ไม่มีสารบัญสำหรับรายการนี้</li>';
  const chaptersHtml = chapters.length
    ? chapters.map((c, i) =>
      '<article class="reader-chapter">' +
        '<h3><span class="reader-ch-num">' + String(i + 1).padStart(2, "0") + "</span> " + esc(c.title) + "</h3>" +
        '<div class="reader-ch-content">' + paragraphsHtml(c.content) + "</div>" +
      "</article>"
    ).join("")
    : '<div class="empty">ยังไม่มีเนื้อหาตัวอย่างสำหรับรายการนี้</div>';
  overlay.innerHTML =
    '<div class="reader-modal" role="document">' +
      '<div class="reader-head">' +
        '<div class="reader-cover" aria-hidden="true">' + productCoverIcon(item.type) + "</div>" +
        '<div class="reader-head-info">' +
          '<div class="reader-badges">' +
            '<span class="badge b-ai">' + esc(PRODUCT_TYPE_LABEL[item.type] || item.type) + "</span>" +
            '<span class="badge ' + (LICENSE_CHIP_CLASS[item.license_type] || "") + '">สัญญา: ' + esc(licenseName(item.license_type)) + "</span>" +
            '<span class="badge b-easy">อยู่ในคลังแล้ว</span>' +
          "</div>" +
          '<h2 id="readerTitle" class="reader-title">' + esc(item.title) + "</h2>" +
          '<p class="small muted">โดย ' + esc(item.seller_name || "-") + " · ซื้อเมื่อ " + fmtDT(item.created_at) +
            " · " + fmtN(item.price_paid) + " " + CURRENCY + "</p>" +
          (item.description ? '<p class="reader-desc">' + esc(item.description) + "</p>" : "") +
        "</div>" +
        '<button type="button" class="reader-close" id="readerCloseX" aria-label="ปิดหน้าต่างอ่าน">×</button>' +
      "</div>" +
      '<div class="reader-body">' +
        '<aside class="reader-toc">' +
          "<h3>สารบัญ</h3>" +
          "<ol>" + tocHtml + "</ol>" +
        "</aside>" +
        '<div class="reader-chapters">' +
          '<div class="reader-sample-note">ตัวอย่างบทอ่านจากคลังของคุณ (แสดงเนื้อหาบางส่วน)</div>' +
          chaptersHtml +
        "</div>" +
      "</div>" +
      '<div class="reader-foot">' +
        '<span class="hint">กด Esc หรือปุ่มปิดเพื่อกลับสู่คลัง</span>' +
        '<button type="button" class="btn btn-ghost btn-sm" id="readerCloseBtn">ปิด</button>' +
      "</div>" +
    "</div>";
  document.body.appendChild(overlay);
  document.body.classList.add("modal-open");
  let closing = false;
  const onKey = (e) => { if (e.key === "Escape") closeModal(); };
  const closeModal = () => {
    if (closing) return;
    closing = true;
    document.body.classList.remove("modal-open");
    document.removeEventListener("keydown", onKey);
    if (prefersReducedMotion()) { overlay.remove(); return; }
    overlay.classList.add("closing");
    setTimeout(() => overlay.remove(), 190);
  };
  overlay._closeReader = closeModal;
  overlay.querySelector("#readerCloseX").addEventListener("click", closeModal);
  overlay.querySelector("#readerCloseBtn").addEventListener("click", closeModal);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });
  document.addEventListener("keydown", onKey);
}
const AGENT_LABEL = {
  quest: "Nova AI (เดโม) · เควส", learning: "Nova AI (เดโม) · การเรียนรู้", verification: "Nova AI (เดโม) · ตรวจสอบ",
  skill: "Nova AI (เดโม) · สกิล", companion: "Nova AI (เดโม) · ผู้ช่วย", economy: "Nova AI (เดโม) · XEN",
  marketplace: "Nova AI (เดโม) · มาร์เก็ต", community: "Nova AI (เดโม) · ชุมชน", progression: "Nova AI (เดโม) · ความก้าวหน้า",
};
const SKILL_CATEGORY_LABEL = { life: "ชีวิต", academic: "วิชาการ", professional: "อาชีพ", business: "ธุรกิจ", creative: "สร้างสรรค์", technology: "เทคโนโลยี", social: "สังคม" };

const CREATE_TYPES = [
  ["general", "ทั่วไป", "edit"],
  ["flex", "Flex ความสำเร็จ", "trophy"],
  ["discussion", "หัวข้อถกเถียง", "chat"],
  ["question", "คำถาม", "target"],
  ["article", "บทความ", "bookOpen"],
  ["poll", "โพลล์", "layers"],
  ["photo", "รูปภาพ", "star"],
  ["video", "วิดีโอ", "bolt"],
  ["idea", "ไอเดีย", "spark"],
  ["review", "รีวิว", "star"],
  ["challenge", "ชาเลนจ์", "flame"],
];
const POST_TYPE_LABEL = Object.fromEntries(CREATE_TYPES.map((t) => [t[0], t[1]]));
const POST_TYPE_ICON = Object.fromEntries(CREATE_TYPES.map((t) => [t[0], t[2]]));
function postTypeIcon(type, cls) {
  return iconSvg(POST_TYPE_ICON[type] || "edit", cls);
}
const CATEGORY_LABEL = {
  life: "Life · ชีวิต",
  academic: "Academic · วิชาการ",
  professional: "Professional · อาชีพ",
  business: "Business · ธุรกิจ",
  creative: "Creative · สร้างสรรค์",
  technology: "Technology · เทคโนโลยี",
  social: "Social · สังคม",
};
const GROUP_VISIBILITY_LABEL = { public: "สาธารณะ", private: "ส่วนตัว" };
const VISIBILITY_LABEL = { public: "สาธารณะ", members: "สมาชิกเท่านั้น", followers: "ผู้ติดตามเท่านั้น", friends: "เพื่อนเท่านั้น", private: "ส่วนตัว (เฉพาะฉัน)" };
const REACTIONS = [
  { k: "like", icon: "heart", l: "ถูกใจ" },
  { k: "celebrate", icon: "trophy", l: "ยินดีด้วย" },
  { k: "insight", icon: "spark", l: "ข้อคิดเยี่ยม" },
  { k: "support", icon: "shield", l: "สู้ ๆ" },
  { k: "wow", icon: "star", l: "ว้าว" },
];
const VOTE_TYPES = ["discussion", "question", "idea"];
const POST_TITLE_REQUIRED = ["discussion", "question", "article", "review"];
const TITLE_PLACEHOLDER = {
  general: "หัวข้อโพสต์ (ไม่บังคับ)",
  flex: "Flex อะไรดี เช่น ผ่านเควสยากสำเร็จ!",
  discussion: "ตั้งหัวข้อถกเถียงให้ชัดเจน",
  question: "ตั้งคำถามให้ตรงประเด็น",
  article: "ตั้งชื่อบทความให้น่าคลิก",
  poll: "คำถามที่อยากให้โหวต",
  photo: "ชื่อรูป / แคปชันสั้น (ไม่บังคับ)",
  video: "ชื่อวิดีโอ (ไม่บังคับ)",
  idea: "สรุปไอเดียใน 1 บรรทัด",
  review: "รีวิวอะไรดี",
  challenge: "ชื่อชาเลนจ์",
};
const COMMUNITY_SECTIONS = [
  ["feed", "ฟีด", "bookOpen"],
  ["discover", "Discover", "compass"],
  ["forum", "ฟอรัม & ถาม-ตอบ", "chat"],
  ["groups", "กลุ่ม", "community"],
  ["showcase", "Showcase", "trophy"],
  ["challenges", "ชาเลนจ์", "flame"],
];
const FORUM_FILTERS = [
  ["all", "ทั้งหมด"],
  ["discussion", "พูดคุยทั่วไป"],
  ["question", "คำถาม"],
];
const FEED_FILTERS = [
  ["foryou", "สำหรับคุณ (ตามสกิล)"],
  ["latest", "ล่าสุดทั้งหมด"],
];

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function fmtDT(s) {
  if (!s) return "-";
  const d = new Date(String(s).replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return s;
  const loc = currentLang === "en" ? "en-US" : "th-TH";
  return d.toLocaleDateString(loc, { day: "numeric", month: "short", year: "2-digit" }) + " " +
    d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
}

function fmtN(n) {
  return Number(n || 0).toLocaleString(currentLang === "en" ? "en-US" : "th-TH");
}

async function api(path, options = {}) {
  const opts = { method: options.method || "GET", headers: {}, credentials: "same-origin" };
  if (options.body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(options.body);
  }
  let res;
  try {
    res = await fetch("/api" + path, opts);
  } catch (err) {
    const e = new Error(currentLang === "en" ? "Network error. Please try again." : "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง");
    e.code = "NETWORK";
    throw e;
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const raw = data.error || (currentLang === "en" ? "Something went wrong. Please try again." : "เกิดข้อผิดพลาด ลองอีกครั้ง");
    const e = new Error(currentLang === "en" ? translateText(raw) : raw);
    e.code = data.code || "";
    e.status = res.status;
    throw e;
  }
  return data;
}

function toast(message, isError) {
  let zone = document.querySelector(".toast-zone");
  if (!zone) {
    zone = document.createElement("div");
    zone.className = "toast-zone";
    zone.setAttribute("role", "status");
    zone.setAttribute("aria-live", "polite");
    document.body.appendChild(zone);
  }
  const el = document.createElement("div");
  el.className = "toast" + (isError ? " toast-err" : "");
  el.innerHTML = '<span class="toast-dot" aria-hidden="true"></span><span>' + esc(currentLang === "en" ? translateText(message) : message) + '</span><i class="toast-progress" aria-hidden="true"></i>';
  zone.appendChild(el);
  setTimeout(() => { el.classList.add("toast-out"); setTimeout(() => el.remove(), 230); }, 3400);
}

function biText(th, en) {
  return currentLang === "en" ? en : th;
}

// กล่องยืนยันก่อนทำรายการสำคัญ (มอบ XEN / เปลี่ยนสิทธิ์ / ถอดสินค้า / โอน XEN)
function confirmDialog(opts = {}) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "confirm-overlay";
    overlay.innerHTML =
      '<div class="confirm-box" role="dialog" aria-modal="true" aria-labelledby="confirmTitle">' +
        '<h3 class="confirm-title" id="confirmTitle">' + esc(opts.title || "") + "</h3>" +
        '<p class="confirm-message">' + esc(opts.message || "") + "</p>" +
        '<div class="confirm-actions">' +
          '<button type="button" class="btn btn-ghost" data-confirm-cancel>' + esc(opts.cancelLabel || biText("ยกเลิก", "Cancel")) + "</button>" +
          '<button type="button" class="btn ' + (opts.danger ? "btn-danger" : "btn-primary") + '" data-confirm-ok>' + esc(opts.confirmLabel || biText("ยืนยัน", "Confirm")) + "</button>" +
        "</div>" +
      "</div>";
    let done = false;
    const onKey = (e) => { if (e.key === "Escape") close(false); };
    const close = (value) => {
      if (done) return;
      done = true;
      document.removeEventListener("keydown", onKey);
      overlay.remove();
      if (!document.getElementById("readerOverlay")) document.body.classList.remove("modal-open");
      resolve(value);
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(false); });
    overlay.querySelector("[data-confirm-cancel]").addEventListener("click", () => close(false));
    overlay.querySelector("[data-confirm-ok]").addEventListener("click", () => close(true));
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");
    const cancelBtn = overlay.querySelector("[data-confirm-cancel]");
    if (cancelBtn) cancelBtn.focus();
  });
}

// กล่องใส่เหตุผล/โน้ต (ใช้บังคับเหตุผลตอนปฏิเสธเควส/ผู้ปกครอง)
function reasonDialog(opts = {}) {
  return new Promise((resolve) => {
    const minLen = Number(opts.minLength || 3);
    const overlay = document.createElement("div");
    overlay.className = "confirm-overlay";
    overlay.innerHTML =
      '<div class="confirm-box" role="dialog" aria-modal="true" aria-labelledby="reasonTitle">' +
        '<h3 class="confirm-title" id="reasonTitle">' + esc(opts.title || biText("ระบุเหตุผล", "Enter a reason")) + "</h3>" +
        (opts.message ? '<p class="confirm-message">' + esc(opts.message) + "</p>" : "") +
        '<div class="field"><label for="reasonInput">' + esc(opts.label || biText("เหตุผล", "Reason")) + "</label>" +
        '<textarea id="reasonInput" rows="3" maxlength="500" placeholder="' + esc(opts.placeholder || "") + '"></textarea></div>' +
        '<p class="confirm-error" id="reasonError" hidden></p>' +
        '<div class="confirm-actions">' +
          '<button type="button" class="btn btn-ghost" data-reason-cancel>' + esc(opts.cancelLabel || biText("ยกเลิก", "Cancel")) + "</button>" +
          '<button type="button" class="btn ' + (opts.danger === false ? "btn-primary" : "btn-danger") + '" data-reason-ok>' + esc(opts.confirmLabel || biText("ยืนยัน", "Confirm")) + "</button>" +
        "</div>" +
      "</div>";
    let done = false;
    const input = overlay.querySelector("#reasonInput");
    const err = overlay.querySelector("#reasonError");
    const onKey = (e) => { if (e.key === "Escape") close(null); };
    const close = (value) => {
      if (done) return;
      done = true;
      document.removeEventListener("keydown", onKey);
      overlay.remove();
      if (!document.getElementById("readerOverlay")) document.body.classList.remove("modal-open");
      resolve(value);
    };
    const submit = () => {
      const value = input.value.trim();
      if (value.length < minLen) {
        err.textContent = biText(`กรุณากรอกอย่างน้อย ${minLen} ตัวอักษร`, `Please enter at least ${minLen} characters`);
        err.hidden = false;
        input.focus();
        return;
      }
      close(value);
    };
    document.addEventListener("keydown", onKey);
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(null); });
    overlay.querySelector("[data-reason-cancel]").addEventListener("click", () => close(null));
    overlay.querySelector("[data-reason-ok]").addEventListener("click", submit);
    input.addEventListener("keydown", (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") submit(); });
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");
    input.focus();
  });
}

// ย่อรูปหลักฐานในเบราว์เซอร์ให้เป็น JPEG data URL ไม่เกิน 1MB ก่อนส่งขึ้น D1
function resizeEvidenceImage(file, maxChars = 950000) {
  return new Promise((resolve, reject) => {
    if (!file || !/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      reject(new Error("รองรับเฉพาะไฟล์ PNG, JPEG หรือ WebP"));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error("ไฟล์รูปใหญ่เกินไป (สูงสุด 12MB ก่อนย่อ)"));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("อ่านไฟล์รูปไม่สำเร็จ"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("เปิดไฟล์รูปไม่สำเร็จ"));
      img.onload = () => {
        const attempt = (maxDim) => {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) { reject(new Error("เบราว์เซอร์ย่อรูปไม่สำเร็จ")); return; }
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          for (const quality of [0.82, 0.7, 0.58, 0.45, 0.32]) {
            const dataUrl = canvas.toDataURL("image/jpeg", quality);
            if (dataUrl.length <= maxChars) { resolve(dataUrl); return; }
          }
          if (maxDim <= 480) {
            reject(new Error("รูปยังใหญ่เกินไปหลังย่อ กรุณาเลือกรูปที่เล็กลง"));
            return;
          }
          attempt(Math.max(480, Math.round(maxDim * 0.78)));
        };
        attempt(1280);
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

function evidenceImgHtml(dataUrl) {
  const raw = String(dataUrl || "");
  if (!/^data:image\/(png|jpeg|webp);base64,/.test(raw)) return "";
  return '<img class="evidence-img" src="' + esc(raw) + '" alt="รูปหลักฐานที่แนบ" loading="lazy">';
}

function go(hash) {
  location.hash = hash;
}

function scrollToTopInstant() {
  const root = document.documentElement;
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, 0);
  root.style.scrollBehavior = "";
}

function scrollIntoViewIfNeeded(el, opts) {
  if (!el) return;
  el.scrollIntoView(Object.assign({ behavior: prefersReducedMotion() ? "auto" : "smooth" }, opts || {}));
}

function ensureFxLayer() {
  let layer = document.getElementById("fxLayer");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "fxLayer";
    layer.className = "fx-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);
  }
  return layer;
}

let fxOutTimer = null;
let fxClearTimer = null;
function clearFxTimers() {
  clearTimeout(fxOutTimer);
  clearTimeout(fxClearTimer);
  fxOutTimer = null;
  fxClearTimer = null;
}

function fxLevelUp(level) {
  if (prefersReducedMotion()) return;
  clearFxTimers();
  const layer = ensureFxLayer();
  layer.innerHTML = '<span class="fx-flash" aria-hidden="true"></span><div class="fx-levelup"><span class="fx-ring" aria-hidden="true"></span><span class="fx-ring fx-ring-2" aria-hidden="true"></span><div class="fx-burst">' +
    Array.from({ length: 16 }, (_, i) => '<i style="--i:' + i + '"></i>').join("") +
    '</div><span class="fx-kicker">LEVEL UP</span><strong class="fx-big">LV ' + esc(level) + '</strong><span class="fx-sub">เลเวลอัปแล้ว! ปลดล็อกเส้นทางใหม่ของคุณ</span></div>';
  fxOutTimer = setTimeout(() => {
    const card = layer.querySelector(".fx-levelup");
    if (card) card.classList.add("fx-out");
  }, 1820);
  fxClearTimer = setTimeout(() => { layer.innerHTML = ""; }, 2220);
}

function fxSkillUnlock(name) {
  if (prefersReducedMotion()) return;
  clearFxTimers();
  const layer = ensureFxLayer();
  layer.innerHTML = '<div class="fx-skill"><span class="fx-ring" aria-hidden="true"></span><span class="fx-sparks" aria-hidden="true">' +
    Array.from({ length: 10 }, (_, i) => '<i style="--i:' + i + '"></i>').join("") +
    '</span><span class="fx-orb">' + iconSvg("tree") + '</span><div><span class="fx-kicker">SKILL UNLOCKED</span><strong>' + esc(name || "สกิลใหม่") + '</strong></div></div>';
  fxOutTimer = setTimeout(() => {
    const card = layer.querySelector(".fx-skill");
    if (card) card.classList.add("fx-out");
  }, 1580);
  fxClearTimer = setTimeout(() => { layer.innerHTML = ""; }, 1900);
}


function presetAvatarHtml(preset) {
  return '<span class="av av-preset" title="' + esc(preset.label) + '">' +
    '<svg viewBox="0 0 64 64" role="img" aria-label="' + esc(preset.label) + '">' +
    '<defs><linearGradient id="av-grad-' + preset.id + '" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="' + preset.from + '"/><stop offset="1" stop-color="' + preset.to + '"/>' +
    "</linearGradient></defs>" +
    '<rect width="64" height="64" rx="32" fill="url(#av-grad-' + preset.id + ')"/>' +
    '<g fill="rgba(255,255,255,.94)">' + preset.shape + "</g>" +
    "</svg></span>";
}

function avatarHtml(name, url) {
  if (url && String(url).startsWith("preset:")) {
    const preset = AVATAR_PRESETS.find((p) => p.id === String(url).slice(7));
    if (preset) return presetAvatarHtml(preset);
  }
  if (url) return '<img class="av av-img" src="' + esc(url) + '" alt="" loading="lazy">';
  const ch = String(name || "?").trim().charAt(0).toUpperCase();
  return '<span class="av">' + esc(ch) + "</span>";
}

function compressImageDataUrl(dataUrl, maxSide = 320) {
  return new Promise((resolve) => {
    if (typeof Image === "undefined") { resolve(dataUrl); return; }
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || maxSide) * scale));
        const h = Math.max(1, Math.round((img.height || maxSide) * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) { resolve(dataUrl); return; }
        ctx.drawImage(img, 0, 0, w, h);
        let out = canvas.toDataURL("image/jpeg", 0.82);
        if (out.length > 600000) out = canvas.toDataURL("image/jpeg", 0.65);
        if (out.length > 790000) out = canvas.toDataURL("image/jpeg", 0.5);
        resolve(out);
      } catch (err) {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function maskEmail(email) {
  const raw = String(email || "").trim();
  if (!raw) return "";
  const parts = raw.split("@");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return raw.slice(0, 2) + "***";
  const name = parts[0];
  const shown = name.length <= 2 ? name.charAt(0) : name.slice(0, 2);
  return shown + "***@" + parts[1];
}

function normalizeProfileTheme(raw) {
  const t = String(raw || "").trim().toLowerCase();
  const map = { "": "sapphire", default: "sapphire", nebula: "sapphire", ocean: "sapphire", aurora: "emerald", sunset: "copper" };
  if (map[t]) return map[t];
  return ["sapphire", "emerald", "copper"].includes(t) ? t : "sapphire";
}

function verifiedChip(ok) {
  return ok
    ? '<span class="verified-chip" title="ผ่านการยืนยันตัวตนแล้ว">✓ ยืนยันตัวตนแล้ว</span>'
    : '<span class="verified-chip no" title="ยังไม่ยืนยันตัวตน">ยังไม่ยืนยันตัวตน</span>';
}

function xenHtml(amount) {
  const n = Number(amount || 0);
  return '<b class="xen-num">' + fmtN(n) + "</b> <span class=\"xen-unit\">" + CURRENCY + "</span>";
}

function isAdminUser() {
  return !!(me && me.user && me.user.role === "admin");
}

function withGenPreview(path) {
  if (!isAdminUser() || !adminGenPreview) return path;
  return path + (path.includes("?") ? "&" : "?") + "preview_gen=" + encodeURIComponent(adminGenPreview);
}

function genPreviewControlHtml() {
  if (!isAdminUser()) return "";
  const options = Object.keys(GEN_PREVIEW_LABELS).map((key) =>
    '<option value="' + key + '"' + (adminGenPreview === key ? " selected" : "") + ">" + GEN_PREVIEW_LABELS[key] + "</option>"
  ).join("");
  return '<label class="gen-preview-control"><span>Gen Preview</span>' +
    '<select id="genPreviewSelect" aria-label="Gen Preview">' + options + "</select></label>";
}

function genPreviewBannerHtml() {
  if (!isAdminUser() || !adminGenPreview) return "";
  return '<div class="gen-preview-banner"><span>Previewing: ' + esc(GEN_PREVIEW_LABELS[adminGenPreview] || adminGenPreview) + "</span>" +
    '<button type="button" class="gen-preview-reset" id="genPreviewReset">Reset</button></div>';
}

function bindGenPreviewControls(root) {
  const select = root.querySelector("#genPreviewSelect");
  if (select) {
    select.addEventListener("change", () => {
      adminGenPreview = select.value || null;
      render();
    });
  }
  const reset = root.querySelector("#genPreviewReset");
  if (reset) {
    reset.addEventListener("click", () => {
      adminGenPreview = null;
      render();
    });
  }
}

function prefMapFrom(preferences) {
  const map = {};
  (preferences || []).forEach((pref) => {
    if (pref && pref.skill_domain) {
      map[pref.skill_domain] = {
        is_active: !!pref.is_active,
        focus_weight: Number(pref.focus_weight) || 0,
      };
    }
  });
  return map;
}

function focusToggleHtml(domain, prefMap) {
  const pref = prefMap[domain] || { is_active: false };
  const on = !!pref.is_active;
  return '<button type="button" class="focus-toggle' + (on ? " on" : "") + '" data-focus-domain="' + esc(domain) +
    '" aria-pressed="' + (on ? "true" : "false") + '">Focus ' + (on ? "ON" : "OFF") + "</button>";
}

function bindFocusToggles(root, prefMap, rerender) {
  root.querySelectorAll("[data-focus-domain]").forEach((btn) => {
    btn.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const domain = btn.dataset.focusDomain;
      const current = prefMap[domain] || { is_active: false };
      try {
        await api("/skill-preferences/" + encodeURIComponent(domain), {
          method: "PUT",
          body: { is_active: !current.is_active },
        });
        toast("อัปเดต Focus " + (SKILL_CATEGORY_LABEL[domain] || domain) + " แล้ว");
        await rerender();
      } catch (err) {
        toast(err.message, true);
      }
    });
  });
}

function dimBarHtml(dim) {
  const pct = Math.min(100, Math.round((dim.exp / dim.next_level_exp) * 100));
  return '<div class="pc-exp"><div class="pc-exp-label"><span>LV ' + dim.level + " · EXP " + fmtN(dim.exp) + " / " + fmtN(dim.next_level_exp) +
    '</span><span>' + pct + '%</span></div><div class="exp-track"><div class="exp-fill" style="width:' + pct + '%"></div></div></div>';
}

function starsHtml(rating) {
  const r = Math.round(Number(rating || 0));
  let out = '<span class="stars">';
  for (let i = 0; i < 5; i++) {
    out += '<svg viewBox="0 0 24 24" style="' + (i < r ? "" : "opacity:.25;") + '"><path d="M12 2l2.9 6.3 6.9.6-5.2 4.6 1.5 6.8L12 16.9 5.9 20.3l1.5-6.8L2.2 8.9l6.9-.6z"/></svg>';
  }
  return out + "</span>";
}

function expBarHtml(exp, need) {
  const pct = Math.min(100, Math.round((exp / need) * 100));
  return '<div class="pc-exp"><div class="pc-exp-label"><span>EXP ' + fmtN(exp) + " / " + fmtN(need) +
    '</span><span>' + pct + '%</span></div><div class="exp-track"><div class="exp-fill" style="width:' + pct + '%"></div></div></div>';
}

function miniProgressHtml(label, value, pct) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  return '<div class="mini-progress">' +
    '<div class="mini-progress-head"><span>' + esc(label) + "</span><b>" + esc(value) + "</b></div>" +
    '<div class="mini-track"><div class="mini-fill" style="width:' + safePct + '%"></div></div></div>';
}

function attemptBadge(status) {
  const map = {
    approved: ["s-approved", "ผ่านแล้ว"],
    rejected: ["s-rejected", "ไม่ผ่าน"],
    submitted: ["s-submitted", "รอตรวจ"],
    in_progress: ["s-inprogress", "กำลังทำ"],
  };
  const m = map[status] || ["", status];
  return '<span class="badge ' + m[0] + '">' + m[1] + "</span>";
}

function questChips(q) {
  return '<span class="badge b-' + esc(q.difficulty) + '">' + DIFF_LABEL[q.difficulty] + "</span> " +
    '<span class="badge b-' + esc(verifyLabelKey(q.verification)) + '">' + verifyLabel(q.verification) + "</span> " +
    '<span class="exp-chip">+' + q.exp_reward + " EXP</span>" +
    (q.structure ? ' <span class="badge st-' + esc(q.structure) + '">' + (QUEST_STRUCTURE_LABEL[q.structure] || q.structure) + "</span>" : "") +
    (q.duration_type ? ' <span class="badge b-dur">' + (QUEST_DURATION_LABEL[q.duration_type] || q.duration_type) + "</span>" : "") +
    (q.dev_domain ? ' <span class="badge b-dom">' + (DOMAIN_LABEL[q.dev_domain] || q.dev_domain) + "</span>" : "");
}

function verifyLabelKey(v) {
  return v === "self_check" || v === "self" ? "self_check" : "manual_review";
}

async function refreshMe() {
  if (!hasSession()) { me = null; return; }
  me = await api("/me");
  if (me && me.user) {
    const nextTheme = normalizeProfileTheme(me.user.world_theme);
    const prevTheme = document.body.dataset.theme;
    if (prevTheme && prevTheme !== nextTheme) flashThemeTransition();
    document.body.dataset.theme = nextTheme;
  }
}

function updateNav() {
  const box = document.getElementById("navAuth");
  if (!box) return;
  if (!me) {
    const guestHtml = '<a class="btn btn-ghost btn-sm" href="#/login">เข้าสู่ระบบ</a>' +
      '<a class="btn btn-primary btn-sm" href="#/register">สมัครสมาชิก</a>';
    if (box._lastHtml === guestHtml) return;
    box._lastHtml = guestHtml;
    box.innerHTML = guestHtml;
    return;
  }
  const u = me.user;
  const adminLink = u.role === "admin" ? '<a href="#/admin">' + iconSvg("lock") + 'ห้องแอดมิน</a>' : "";
  const html =
    '<span class="xen-pill" title="ยอด XEN ในกระเป๋า (แยกจาก EXP)">◈ ' + fmtN(u.xen) + " " + CURRENCY + "</span>" +
    '<a href="#/profile" class="nav-profile-link" title="เปิดโปรไฟล์ตัวละคร" aria-label="เปิดโปรไฟล์ตัวละคร">' +
    avatarHtml(u.display_name, u.avatar_url) +
    '<span class="um-name">' + esc(u.display_name) + (u.verified ? ' <i class="v-tick" title="ยืนยันตัวตนแล้ว">✓</i>' : "") + "</span>" +
    '<span class="um-level">LV ' + u.level + "</span></a>" +
    '<details class="user-menu"><summary class="um-menu-btn" aria-label="เมนูบัญชี" title="เมนูบัญชี">⋯</summary>' +
    '<div class="um-panel">' +
    (u.active_title ? '<div class="um-title">' + iconSvg("crown") + " " + esc(u.active_title.name) + "</div>" : "") +
    '<a href="#/dashboard">' + iconSvg("home") + 'แดชบอร์ด</a>' +
    '<a href="#/quests">' + iconSvg("quest") + 'ศูนย์เควส</a>' +
    '<a href="#/skills">' + iconSvg("tree") + 'ต้นไม้สกิล</a>' +
    '<a href="#/profile">' + iconSvg("user") + 'โปรไฟล์ตัวละคร</a>' +
    '<a href="#/companion">' + iconSvg("spark") + 'Nova AI (เดโม)</a>' +
    '<a href="#/world">My World</a>' +
    '<a href="#/achievements">' + iconSvg("trophy") + 'รางวัลและความสำเร็จ</a>' +
    '<a href="#/wallet">' + iconSvg("wallet") + 'กระเป๋า XEN</a>' +
    '<a href="#/settings">ตั้งค่า</a>' + adminLink +
    '<button class="danger" id="logoutBtn">ออกจากระบบ</button>' +
    "</div></details>";
  if (box._lastHtml === html) return;
  box._lastHtml = html;
  box.innerHTML = html;
}

document.getElementById("navAuth").addEventListener("click", async (e) => {
  if (e.target.id === "logoutBtn") {
    e.preventDefault();
    try { await api("/auth/logout", { method: "POST" }); } catch (err) {}
    sessionCookie = false;
    try { localStorage.removeItem("lu_token"); } catch (err) {}
    me = null;
    adminGenPreview = null;
    document.body.dataset.theme = "sapphire";
    updateNav();
    go("#/");
    toast("ออกจากระบบแล้ว แล้วพบกันใหม่นะ");
  }
});

const ROUTES = {};
const PUBLIC_ROUTES = ["", "login", "register", "terms", "privacy", "contact"];

function parseHash() {
  const h = location.hash.replace(/^#\/?/, "").split("?")[0];
  const parts = h.split("/").filter(Boolean);
  return { name: parts[0] || "", arg: parts[1] || null };
}

// เซสชันอยู่ใน HttpOnly cookie เท่านั้น — ไม่เก็บโทเคนใน localStorage
function setSession() {
  sessionCookie = true;
  try { localStorage.removeItem("lu_token"); } catch (err) {}
}

function clearSession() {
  sessionCookie = false;
  me = null;
  adminGenPreview = null;
  try { localStorage.removeItem("lu_token"); } catch (err) {}
  document.body.dataset.theme = "sapphire";
}


function routeGroup(name) {
  if (["dashboard", "quests", "quest", "quest-create"].includes(name)) return "home";
  if (["skills", "profile", "world", "achievements", "settings"].includes(name)) return "skills";
  if (["community", "leaderboard"].includes(name)) return "community";
  if (["market", "product", "creator", "wallet"].includes(name)) return "market";
  if (["companion"].includes(name)) return "home";
  return "";
}

let currentRouteName = "";

function updateBottomTabs(name, instant = false) {
  const group = routeGroup(name);
  const nav = document.getElementById("bottomTabs");
  if (!nav) return;
  let active = null;
  nav.querySelectorAll("a").forEach((a) => {
    const on = a.dataset.tabGroup === group;
    a.classList.toggle("active", on);
    if (on) { a.setAttribute("aria-current", "page"); active = a; } else a.removeAttribute("aria-current");
  });
  const pill = nav.querySelector(".tab-pill");
  if (!pill) return;
  const place = () => {
    if (!active) { pill.style.opacity = "0"; return; }
    const nr = nav.getBoundingClientRect();
    const ar = active.getBoundingClientRect();
    if (!ar.width || !nr.width) { pill.style.opacity = "0"; return; }
    if (instant) nav.classList.add("pill-instant");
    const offset = ar.left - nr.left - nav.clientLeft;
    pill.style.width = ar.width + "px";
    pill.style.transform = "translateX(" + offset + "px)";
    pill.style.opacity = "1";
    if (instant) requestAnimationFrame(() => nav.classList.remove("pill-instant"));
  };
  place();
}

function updateSectionTabs(instant = false) {
  const nav = document.querySelector("#app .section-tabs");
  if (!nav) return;
  const pill = nav.querySelector(".sub-pill");
  const active = nav.querySelector("a.active");
  if (!pill) return;
  if (!active) { pill.style.opacity = "0"; return; }
  const nr = nav.getBoundingClientRect();
  const ar = active.getBoundingClientRect();
  if (!ar.width || !nr.width) { pill.style.opacity = "0"; return; }
  if (instant) nav.classList.add("pill-instant");
  pill.style.width = ar.width + "px";
  pill.style.transform = "translateX(" + (ar.left - nr.left + nav.scrollLeft - nav.clientLeft) + "px)";
  nav.classList.add("has-pill");
  pill.style.opacity = "1";
  if (instant) requestAnimationFrame(() => nav.classList.remove("pill-instant"));
}

let pageRevealObserver = null;

const MOTION_SELECTOR_BASE = [
  ".status-banner", ".dash-hero", ".dash-grid-4 > *", ".dash-bottom > *",
  ".grid-2 > *", ".grid-3 > *", ".grid-4 > *", ".profile-layout > *",
  ".community-layout > .c-nav", ".community-layout > .c-side > *", ".skill-cols > *",
  ".ach-grid > *", ".dim-grid > *", ".panel", ".post-card", ".item-row", ".market-card",
  ".library-card", ".wallet-hero", ".table-wrap", ".stat-mini", ".quick-grid > *"
].join(",");
const MOTION_SELECTOR_FULL = MOTION_SELECTOR_BASE + ",.page-head,.section-tabs,.auth-box";
const MOTION_SELECTOR_VT = MOTION_SELECTOR_BASE + ",.auth-box > *";

function collectMotionItems(root, selector) {
  if (!root) return [];
  const candidates = [...root.querySelectorAll(selector)].filter((el) => {
    if (el.closest("[hidden]") || el.closest(".reader-overlay") || el.closest("[data-vt-morph]")) return false;
    if (el.getClientRects().length === 0) return false;
    return true;
  });
  return candidates.filter((el) => !candidates.some((other) => other !== el && other.contains(el)));
}

function observeScrollReveal(el) {
  if (!pageRevealObserver) {
    pageRevealObserver = new IntersectionObserver((entries) => {
      const hits = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      hits.forEach((entry, idx) => {
        const target = entry.target;
        pageRevealObserver.unobserve(target);
        target.classList.remove("vt-pending");
        target.style.setProperty("--motion-delay", Math.min(idx * 32, 160) + "ms");
        target.classList.add("in-view");
        const done = () => {
          target.classList.remove("scroll-reveal", "in-view");
          target.style.removeProperty("--motion-delay");
        };
        target.addEventListener("animationend", done, { once: true });
        target.addEventListener("animationcancel", done, { once: true });
        setTimeout(done, 780);
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -4% 0px" });
  }
  pageRevealObserver.observe(el);
}

function prepareContent(root) {
  if (!root) return;
  const items = collectMotionItems(root, MOTION_SELECTOR_VT);
  const vh = window.innerHeight || 800;
  items.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 0.94 && rect.bottom > -40) el.classList.add("vt-pending");
  });
}

function animatePageContent(root, options = {}) {
  if (!root) return;
  if (pageRevealObserver) { pageRevealObserver.disconnect(); pageRevealObserver = null; }
  root.querySelectorAll(".vt-pending").forEach((el) => el.classList.remove("vt-pending"));
  if (prefersReducedMotion()) return;
  const selector = options.includeShared === false ? MOTION_SELECTOR_VT : MOTION_SELECTOR_FULL;
  const items = collectMotionItems(root, selector);
  if (!items.length) return;
  const vh = window.innerHeight || 800;
  const immediate = [];
  const deferred = [];
  items.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 0.94 && rect.bottom > -40) immediate.push(el);
    else if (rect.top >= vh * 0.94) deferred.push(el);
  });
  immediate.slice(0, 16).forEach((el, i) => {
    el.classList.remove("motion-item", "scroll-reveal", "in-view");
    el.style.setProperty("--motion-delay", Math.min(i * 26, 190) + "ms");
    el.classList.add("motion-item");
    const done = () => {
      el.classList.remove("motion-item");
      el.style.removeProperty("--motion-delay");
    };
    el.addEventListener("animationend", done, { once: true });
    el.addEventListener("animationcancel", done, { once: true });
    setTimeout(done, 800);
  });
  if (!deferred.length) return;
  if ("IntersectionObserver" in window) {
    deferred.slice(0, 60).forEach((el) => {
      el.classList.add("scroll-reveal");
      observeScrollReveal(el);
    });
  } else {
    deferred.slice(0, 60).forEach((el, i) => {
      el.style.setProperty("--motion-delay", Math.min(i * 30, 180) + "ms");
      el.classList.add("motion-item");
    });
  }
}

const HERO_ANIM_SELECTORS = [".hero-badge", ".hero-title", ".hero-sub", ".hero-actions", ".hero-points", ".hero-art", ".player-card", ".float-toast"];

function prepareHero() {
  const hero = document.querySelector("#landing .hero");
  if (!hero) return;
  HERO_ANIM_SELECTORS.forEach((sel) => {
    const el = hero.querySelector(sel);
    if (el) el.classList.add("vt-pending");
  });
}

function animateHero() {
  const hero = document.querySelector("#landing .hero");
  if (!hero) return;
  HERO_ANIM_SELECTORS.forEach((sel) => {
    const el = hero.querySelector(sel);
    if (!el) return;
    el.classList.remove("vt-pending", "motion-item");
    el.style.removeProperty("--motion-delay");
  });
  hero.classList.remove("hero-replay");
  applyHeroScroll();
  if (prefersReducedMotion()) return;
  void hero.offsetWidth;
  hero.classList.add("hero-replay");
  [".hero-badge", ".hero-title", ".hero-sub", ".hero-actions", ".hero-points"].forEach((sel, i) => {
    const el = hero.querySelector(sel);
    if (!el) return;
    el.classList.add("motion-item");
    el.style.setProperty("--motion-delay", (70 + i * 48) + "ms");
    const done = () => {
      el.classList.remove("motion-item");
      el.style.removeProperty("--motion-delay");
    };
    el.addEventListener("animationend", done, { once: true });
    el.addEventListener("animationcancel", done, { once: true });
    setTimeout(done, 900);
  });
}

function updateSidebar(name, instant = false) {
  const alias = { quest: "quests", "quest-create": "quests", product: "market", creator: "market" }[name] || name;
  const sidebar = document.getElementById("appSidebar");
  document.querySelectorAll("#appSidebar [data-side]").forEach((a) => {
    const on = a.dataset.side === alias;
    a.classList.toggle("active", on);
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  document.querySelectorAll("#appSidebar [data-admin-only]").forEach((a) => {
    a.hidden = !isAdminUser();
  });
  currentRouteName = name;
  if (sidebar) {
    const active = sidebar.querySelector("a[data-side].active");
    const pill = sidebar.querySelector(".side-pill");
    if (pill) {
      if (!active || !sidebar.getClientRects().length) {
        pill.style.opacity = "0";
      } else {
        if (instant) sidebar.classList.add("pill-instant");
        const sr = sidebar.getBoundingClientRect();
        const ar = active.getBoundingClientRect();
        const left = ar.left - sr.left - sidebar.clientLeft;
        const top = ar.top - sr.top - sidebar.clientTop + sidebar.scrollTop;
        pill.style.width = ar.width + "px";
        pill.style.height = ar.height + "px";
        pill.style.transform = "translate(" + left + "px, " + top + "px)";
        pill.style.opacity = "1";
        if (instant) requestAnimationFrame(() => sidebar.classList.remove("pill-instant"));
      }
    }
  }
}

function sectionTabsHtml(name) {
  const map = {
    home: [["#/dashboard", "แดชบอร์ด"], ["#/quests", "เควส"], ["#/quest-create", "สร้างเควส"]],
    skills: [["#/skills", "ต้นไม้สกิล"], ["#/profile", "โปรไฟล์"]],
    community: [["#/community", "ฟีดชุมชน"], ["#/leaderboard", "กระดานผู้นำ"]],
    market: [["#/market", "มาร์เก็ตเพลส"], ["#/wallet", "กระเป๋า XEN"]],
  };
  const authPages = ["", "login", "register", "onboarding"];
  const group = routeGroup(name);
  if (!group || authPages.includes(name)) return "";
  const links = map[group];
  if (!links) return "";
  const activeHash = {
    dashboard: "#/dashboard", quests: "#/quests", quest: "#/quests", "quest-create": "#/quest-create",
    skills: "#/skills", profile: "#/profile", community: "#/community", leaderboard: "#/leaderboard",
    market: "#/market", product: "#/market", creator: "#/market", wallet: "#/wallet",
  }[name];
  return '<nav class="section-tabs" aria-label="เมนูย่อย"><span class="sub-pill" aria-hidden="true"></span>' +
    links.filter((l, i, arr) => arr.findIndex((x) => x[0] === l[0]) === i).map((l) =>
      '<a href="' + l[0] + '" class="' + (activeHash === l[0] ? "active" : "") + '">' + l[1] + "</a>"
    ).join("") + "</nav>";
}

let hasRenderedOnce = false;
let renderSeq = 0;
let lastRouteName = "";
let inRenderView = false;
let routeDepth = 0;
let pendingMorph = null;

const ROUTE_META = {
  "": { tab: -1, depth: 0 }, login: { tab: -1, depth: 1 }, register: { tab: -1, depth: 1 }, onboarding: { tab: -1, depth: 2 },
  terms: { tab: -1, depth: 1 }, privacy: { tab: -1, depth: 1 }, contact: { tab: -1, depth: 1 },
  dashboard: { tab: 0, depth: 1 }, quests: { tab: 0, depth: 2 }, quest: { tab: 0, depth: 3 }, "quest-create": { tab: 0, depth: 3 },
  companion: { tab: 0, depth: 2 },
  skills: { tab: 1, depth: 1 }, profile: { tab: 1, depth: 2 }, world: { tab: 1, depth: 2 }, achievements: { tab: 1, depth: 2 },
  settings: { tab: 1, depth: 2 }, admin: { tab: 1, depth: 2 },
  community: { tab: 2, depth: 1 }, leaderboard: { tab: 2, depth: 2 }, messages: { tab: 2, depth: 2 },
  market: { tab: 3, depth: 1 }, product: { tab: 3, depth: 2 }, creator: { tab: 3, depth: 2 }, wallet: { tab: 3, depth: 2 },
};

function navMotionKind(prev, next) {
  if (prev === next) return "switch";
  const a = ROUTE_META[prev] || { tab: 0, depth: 1 };
  const b = ROUTE_META[next] || { tab: 0, depth: 1 };
  if (a.tab === -1 || b.tab === -1) return b.depth >= a.depth ? "forward" : "back";
  if (a.tab !== b.tab) return b.tab > a.tab ? "forward" : "back";
  if (a.depth !== b.depth) return b.depth > a.depth ? "forward" : "back";
  return "switch";
}

async function runMotionTransition({ kind, update, prepare, animate, root, allowVT = true, guard }) {
  const isCurrent = () => (typeof guard === "function" ? guard() : true);
  const canVT = allowVT && typeof document.startViewTransition === "function" && !prefersReducedMotion();
  if (!canVT) {
    const result = await update();
    if (result === false) return { applied: false, usedVT: false, result };
    if (animate) animate();
    return { applied: true, usedVT: false, result };
  }
  document.documentElement.dataset.navMotion = kind;
  let updated = false;
  let result;
  let updateError = null;
  let transition = null;
  try {
    transition = document.startViewTransition(async () => {
      try {
        result = await update();
        if (result === false) return;
        updated = true;
        if (prepare) prepare();
      } catch (err) {
        updateError = err;
        throw err;
      }
    });
  } catch (err) {
    const fallbackResult = await update();
    if (fallbackResult === false) return { applied: false, usedVT: false, result: fallbackResult };
    if (animate) animate();
    return { applied: true, usedVT: false, result: fallbackResult };
  }
  try {
    await transition.updateCallbackDone;
  } catch (err) {
    if (updateError) {
      try { transition.skipTransition(); } catch (e) {}
      throw updateError;
    }
    if (updated) {
      try { await transition.ready; } catch (e) {}
      if (isCurrent() && animate) animate();
    }
    return { applied: updated, usedVT: true, result };
  }
  if (!updated) {
    try { transition.skipTransition(); } catch (err) {}
    return { applied: false, usedVT: true, result };
  }
  try { await transition.ready; } catch (err) {}
  if (isCurrent() && animate) animate();
  try { await transition.finished; } catch (err) {}
  if (root && isCurrent()) root.querySelectorAll(".vt-pending").forEach((el) => el.classList.remove("vt-pending"));
  return { applied: true, usedVT: true, result };
}

async function render() {
  const seq = ++renderSeq;
  const { name, arg } = parseHash();
  const landing = document.getElementById("landing");
  const app = document.getElementById("app");
  const isAuthRoute = ["login", "register", "onboarding", "terms", "privacy", "contact"].includes(name);
  if (name && !PUBLIC_ROUTES.includes(name) && !hasSession()) {
    toast("กรุณาเข้าสู่ระบบก่อนเข้าใช้งาน", true);
    go("#/login");
    return;
  }
  if (hasSession() && !me && !["login", "register"].includes(name)) {
    try { await refreshMe(); } catch (err) {
      sessionCookie = false;
      me = null;
      try { localStorage.removeItem("lu_token"); } catch (e) {}
    }
  }
  if (seq !== renderSeq) return;
  if (name && !PUBLIC_ROUTES.includes(name) && !hasSession()) {
    toast("กรุณาเข้าสู่ระบบก่อนเข้าใช้งาน", true);
    go("#/login");
    return;
  }
  if (me && !me.user.onboarded && !["onboarding", "settings", "login", "register"].includes(name)) {
    go("#/onboarding");
    return;
  }
  if (!name) {
    i18nTitleOrig = "Amanah up — เปลี่ยนชีวิตจริงให้เป็นเกม RPG";
    document.title = currentLang === "en" ? translateText(i18nTitleOrig) : i18nTitleOrig;
  }
  const view = name ? ROUTES[name] : null;
  if (name && !view) { go("#/"); return; }

  const allowVT = hasRenderedOnce && typeof document.startViewTransition === "function" && !prefersReducedMotion();
  let morph = pendingMorph;
  pendingMorph = null;
  if (morph && (name !== "quest" && name !== "product")) morph = null;
  if (morph && !String(location.hash).startsWith(morph.href)) morph = null;
  let morphFrom = null;
  let morphTarget = null;
  if (morph && allowVT && morph.el && morph.el.isConnected) {
    morphFrom = morph.el;
    morphFrom.style.viewTransitionName = "morph-card";
  }

  const applyView = async () => {
    if (seq !== renderSeq) return false;
    document.body.classList.toggle("app-active", !!name && !isAuthRoute);
    updateNav();
    updateSidebar(name, allowVT);
    updateBottomTabs(name, allowVT);
    if (!name) {
      landing.hidden = false;
      app.hidden = true;
      setTitle("Amanah up — เปลี่ยนชีวิตจริงให้เป็นเกม RPG");
      applyI18nPage();
      return true;
    }
    landing.hidden = true;
    app.hidden = false;
    app.className = "app-wrap container";
    try {
      app.innerHTML = '<div class="route-skeleton" aria-hidden="true"><div class="skel-row" style="width:30%"></div><div class="skel-row" style="width:82%"></div><div class="skel-row" style="width:58%"></div></div>';
      inRenderView = true;
      try { await view(app, arg); } finally { inRenderView = false; }
      if (seq !== renderSeq) return false;
      const tabs = sectionTabsHtml(name);
      if (tabs) app.insertAdjacentHTML("afterbegin", tabs);
      updateBottomTabs(name, allowVT);
      if (morph) {
        const dest = name === "quest" || name === "product" ? app.querySelector(".grid-2 > .panel") : null;
        if (dest) {
          dest.style.viewTransitionName = "morph-card";
          dest.setAttribute("data-vt-morph", "");
          morphTarget = dest;
        }
      }
      const rawTitle = document.title;
      i18nTitleOrig = rawTitle;
      document.title = currentLang === "en" ? translateText(rawTitle) : rawTitle;
      applyI18nPage();
      updateSectionTabs(allowVT);
      scrollToTopInstant();
      return true;
    } catch (err) {
      app.innerHTML = '<div class="panel" style="margin-top:20px"><div class="empty">' + esc(currentLang === "en" ? translateText(err.message) : err.message) + "</div></div>";
      return true;
    }
  };

  const kind = navMotionKind(lastRouteName, name);
  const guard = () => seq === renderSeq;
  const prepare = () => {
    if (!guard()) return;
    if (name) prepareContent(app);
    else prepareHero();
  };
  const animate = () => {
    if (!guard()) return;
    if (name) animatePageContent(app, { includeShared: !allowVT });
    else animateHero();
  };

  let outcome;
  try {
    outcome = await runMotionTransition({ kind, update: applyView, prepare, animate, root: app, allowVT, guard });
  } finally {
    if (morphFrom) morphFrom.style.removeProperty("view-transition-name");
    if (morphTarget) {
      morphTarget.style.removeProperty("view-transition-name");
      morphTarget.removeAttribute("data-vt-morph");
    }
  }
  if (seq !== renderSeq) return;
  if (!outcome || !outcome.applied) return;
  lastRouteName = name;
  hasRenderedOnce = true;
  updateBottomTabs(name, outcome.usedVT);
  updateSidebar(name, outcome.usedVT);
  updateSectionTabs(outcome.usedVT);
}

window.addEventListener("hashchange", () => {
  if (location.hash && !location.hash.startsWith("#/")) return;
  render();
});

function authShell(inner, title, sub) {
  return '<div class="auth-shell">' +
    '<aside class="auth-visual" aria-hidden="true">' +
      '<div class="auth-visual-art">' +
        '<svg viewBox="0 0 420 420" fill="none">' +
          '<circle cx="210" cy="210" r="170" stroke="currentColor" stroke-opacity=".14"/>' +
          '<circle cx="210" cy="210" r="112" stroke="currentColor" stroke-opacity=".2" stroke-dasharray="3 10"/>' +
          '<path d="M90 310C138 250 178 286 208 218S270 128 332 102" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>' +
          '<circle cx="90" cy="310" r="6" fill="currentColor"/><circle cx="208" cy="218" r="5" fill="currentColor" fill-opacity=".8"/>' +
          '<circle cx="332" cy="102" r="6" fill="currentColor"/>' +
          '<path d="M292 214l3 8.5 8.5 3-8.5 3-3 8.5-3-8.5-8.5-3 8.5-3z" fill="currentColor" fill-opacity=".55"/>' +
        "</svg>" +
      "</div>" +
      '<div class="auth-visual-copy"><span class="auth-kicker">Amanah up</span><strong>Real-Life RPG</strong><span>เปลี่ยนชีวิตจริงให้เป็นเกม RPG</span></div>' +
    "</aside>" +
    '<div class="auth-box panel"><h1 class="page-title" style="margin-bottom:6px">' + title + "</h1>" +
    (sub ? '<p class="page-sub" style="margin-bottom:18px">' + sub + "</p>" : "") + inner + "</div>" +
  "</div>";
}

function legalPageHtml(title, enTitle, updated, sections) {
  return '<div class="page-head"><div><h1 class="page-title">' + esc(title) + "</h1>" +
    '<p class="page-sub">' + esc(enTitle) + " · อัปเดต " + esc(updated) + "</p></div></div>" +
    '<div class="panel legal-panel">' +
    sections.map((s) =>
      '<section class="legal-section"><h2>' + esc(s.th) + ' <span class="muted small">' + esc(s.en) + "</span></h2>" +
      (s.body || []).map((line) => "<p>" + esc(line) + "</p>").join("") +
      (s.enBody ? '<p class="muted small" lang="en">' + esc(s.enBody) + "</p>" : "") + "</section>"
    ).join("") +
    '<div class="inline-actions" style="margin-top:18px">' +
    '<a class="btn btn-ghost btn-sm" href="#/terms">ข้อตกลงการใช้งาน</a>' +
    '<a class="btn btn-ghost btn-sm" href="#/privacy">ความเป็นส่วนตัว</a>' +
    '<a class="btn btn-ghost btn-sm" href="#/contact">ติดต่อทีมงาน</a>' +
    "</div></div>";
}

ROUTES.terms = async (el) => {
  document.title = "ข้อตกลงการใช้งาน — Amanah up";
  el.innerHTML = legalPageHtml("ข้อตกลงการใช้งาน", "Terms of Use", "28 ธ.ค. 2026", [
    {
      th: "1. การยอมรับข้อตกลง", en: "Acceptance",
      body: [
        "การสมัครหรือใช้งาน Amanah up ถือว่าคุณยอมรับข้อตกลงนี้และนโยบายความเป็นส่วนตัว หากไม่ยอมรับ กรุณาหยุดใช้งาน",
        "ผู้ใช้อายุต่ำกว่า 13 ปีต้องให้ผู้ปกครองยืนยันก่อนใช้ฟีเจอร์ชุมชนและมาร์เก็ตเพลส โดยระบบเก็บเฉพาะชื่อและอีเมลผู้ปกครองเพื่อการยืนยัน",
      ],
      enBody: "By creating an account or using Amanah up you accept these terms and the privacy policy. Accounts under 13 need guardian confirmation before community and marketplace features.",
    },
    {
      th: "2. บัญชีและความปลอดภัย", en: "Accounts & security",
      body: [
        "คุณต้องให้ข้อมูลที่ถูกต้อง รักษารหัสผ่านเป็นความลับ และไม่ใช้บัญชีของผู้อื่น",
        "ห้ามใช้รหัสผ่านเดียวกับบริการอื่น และควรออกจากระบบเมื่อใช้เครื่องสาธารณะ",
      ],
      enBody: "Keep your password private and provide accurate information. Do not use another person's account.",
    },
    {
      th: "3. เควส หลักฐาน และการตรวจสอบ", en: "Quests, evidence & review",
      body: [
        "เควสง่ายยืนยันด้วยตนเองได้ เควสกลางและยากต้องส่งหลักฐานและรอผู้สร้างเควสหรือแอดมินตรวจสอบ ผู้ทำเควสอนุมัติผลงานตัวเองไม่ได้",
        "รูปหลักฐานจะถูกย่อในเบราว์เซอร์ก่อนส่ง เก็บในฐานข้อมูลไม่เกิน 1MB ต่อรายการ และถูกลบออกหลังผู้ตรวจตัดสิน",
        "ห้ามส่งหลักฐานเท็จ ปลอมแปลง หรือคัดลอกผลงานผู้อื่น",
      ],
      enBody: "Medium/hard quests require evidence reviewed by the quest creator or an admin; no self-approval. Evidence images are resized in the browser, stored up to 1MB, and deleted after review.",
    },
    {
      th: "4. EXP, XEN และสิทธิ์การใช้งาน", en: "EXP, XEN & licenses",
      body: [
        "EXP ได้จากการทำเควสและเป็นตัววัดความก้าวหน้าเท่านั้น เควสไม่มีรางวัล XEN ต่อเควส",
        "XEN เป็นสกุลเงินภายในระบบ ไม่มีมูลค่าเป็นเงินจริง แลกเป็นเงินสดไม่ได้ และระบบอาจปรับกติกาเพื่อป้องกันการฉ้อโกง",
        "รางวัลรายเดือนนับเฉพาะเควสกลางหรือยากที่แอดมินอนุมัติแล้วอย่างน้อย 3 อันในเดือนนั้น",
        "สินค้าในมาร์เก็ตเพลสเป็นความรู้ดิจิทัล ผู้ซื้อต้องปฏิบัติตามสัญญาอนุญาตที่เลือก และห้ามอัปโหลดเนื้อหาผิดกฎหมายหรือละเมิดลิขสิทธิ์",
      ],
      enBody: "EXP measures progress only. XEN is an internal currency with no cash value. Monthly rewards count only admin-approved manual-review quests. Marketplace products must follow their license.",
    },
    {
      th: "5. การยืนยันตัวตน (เดโม)", en: "Identity verification (demo)",
      body: [
        "ระบบยืนยันตัวตนเป็นระบบจำลองสำหรับเดโม ใช้รหัสอ้างอิงสมมติเท่านั้น ห้ามกรอกเลขบัตรประชาชนหรือข้อมูลส่วนตัวจริง",
      ],
      enBody: "Identity verification is a demo simulation. Use only a fake reference code and never enter a real national ID number.",
    },
    {
      th: "6. เนื้อหาที่ห้ามและบทลงโทษ", en: "Prohibited content & enforcement",
      body: [
        "ห้ามคุกคาม ข่มขู่ สแปม หลอกลวง หรือโพสต์เนื้อหาที่ผิดกฎหมาย แอดมินอาจลบเนื้อหา ระงับบัญชี หรือถอดสินค้าได้",
        "ระบบอาจเปลี่ยนข้อตกลงนี้และจะแจ้งวันที่อัปเดตบนหน้านี้",
      ],
      enBody: "Harassment, spam, fraud, and illegal content are prohibited. Admins may remove content, suspend accounts, or take down products.",
    },
  ]);
};

ROUTES.privacy = async (el) => {
  document.title = "นโยบายความเป็นส่วนตัว — Amanah up";
  el.innerHTML = legalPageHtml("นโยบายความเป็นส่วนตัว", "Privacy Policy", "28 ธ.ค. 2026", [
    {
      th: "1. ข้อมูลที่เราเก็บ", en: "Data we collect",
      body: [
        "ข้อมูลบัญชี: ชื่อผู้ใช้ รหัสผ่าน (เก็บเป็น hash) ชื่อที่แสดง คำแนะนำตัว รูปโปรไฟล์ และอีเมล (ถ้ามี)",
        "วันเกิดถูกเก็บเป็นข้อมูลส่วนตัว ใช้คำนวณช่วงวัยและคัดเลือกเควสเท่านั้น ไม่แสดงต่อสาธารณะ",
        "ข้อมูลการใช้งาน: ความก้าวหน้า เควส หลักฐาน เนื้อหาชุมชน ธุรกรรม XEN และบันทึกการตรวจสอบของผู้ดูแลระบบ",
      ],
      enBody: "We store account details, a hashed password, profile info, private birthdate (age-zone matching only), progress, quests, community content, XEN transactions, and admin audit logs.",
    },
    {
      th: "2. ข้อมูลผู้ปกครอง (อายุต่ำกว่า 13 ปี)", en: "Guardian data (under 13)",
      body: [
        "เก็บเฉพาะชื่อและอีเมลผู้ปกครองเพื่อให้แอดมินยืนยันความยินยอม เห็นได้เฉพาะแอดมินและเจ้าของบัญชี ไม่เปิดเผยต่อสาธารณะ",
      ],
      enBody: "For accounts under 13 we store only the guardian's name and email for admin confirmation; they are not public.",
    },
    {
      th: "3. รูปหลักฐาน", en: "Evidence images",
      body: [
        "รูปหลักฐานถูกย่อในเบราว์เซอร์ ขนาดไม่เกิน 1MB เก็บใน Cloudflare D1 เพื่อให้ผู้ตรวจดู และถูกลบออกจากฐานข้อมูลทันทีหลังตัดสินผล",
      ],
      enBody: "Evidence images are resized in the browser to at most 1MB, stored in Cloudflare D1 for review, and deleted after the decision.",
    },
    {
      th: "4. คุกกี้และหน่วยความจำเบราว์เซอร์", en: "Cookies & browser storage",
      body: [
        "เซสชันเข้าสู่ระบบใช้คุกกี้ HttpOnly แบบเดียวกัน ไม่เก็บโทเคนใน localStorage",
        "เบราว์เซอร์เก็บเฉพาะภาษาและโหมดสีใน localStorage ไม่มีการติดตามโฆษณาหรือขายข้อมูลให้บุคคลที่สาม",
        "Nova AI (เดโม) ทำงานด้วยกฎอัตโนมัติภายในระบบ ไม่ส่งข้อความไปยังบริการ AI ภายนอก",
      ],
      enBody: "Login uses an HttpOnly session cookie. localStorage stores only language and color mode. No ads or data selling. Nova AI (Demo) uses internal rules and sends nothing to external AI services.",
    },
    {
      th: "5. สิทธิ์ของคุณ", en: "Your rights",
      body: [
        "คุณสามารถแก้ไขข้อมูลโปรไฟล์และรหัสผ่านได้ในหน้าตั้งค่า หากต้องการลบบัญชีหรือสอบถามข้อมูลส่วนตัว ติดต่อทีมงานผ่านหน้าติดต่อ",
      ],
      enBody: "You can edit your profile and password in Settings. Contact the team for account deletion or privacy requests.",
    },
  ]);
};

ROUTES.contact = async (el) => {
  document.title = "ติดต่อทีมงาน — Amanah up";
  el.innerHTML = legalPageHtml("ติดต่อทีมงาน", "Contact the team", "28 ธ.ค. 2026", [
    {
      th: "ช่องทางติดต่อ", en: "Contact channel",
      body: [
        "อีเมลทีม: [อีเมลทีม] — ใช้สำหรับแจ้งปัญหาแอดมิน บัญชีผู้ปกครอง เนื้อหา หรือคำขอเกี่ยวกับข้อมูลส่วนตัว",
        "กรุณาอย่าส่งรหัสผ่านหรือข้อมูลสำคัญในอีเมล ทีมงานจะไม่ขอรหัสผ่านจากคุณ",
      ],
      enBody: "Team email: [team email]. Use it for admin, guardian, content, or privacy requests. Never send your password.",
    },
    {
      th: "ข้อมูลที่ควรแนบ", en: "What to include",
      body: [
        "ชื่อผู้ใช้ รายละเอียดปัญหา และลิงก์หรือภาพหน้าจอที่เกี่ยวข้อง (ไม่รวมรหัสผ่าน)",
      ],
      enBody: "Include your username, a description of the issue, and relevant links or screenshots (never your password).",
    },
  ]);
};

ROUTES.login = async (el) => {
  document.title = "เข้าสู่ระบบ — Amanah up";
  el.innerHTML = authShell(
    '<a class="btn btn-google btn-lg" id="googleLogin" href="/api/auth/google/start">' +
    '<span class="google-g" aria-hidden="true">G</span>เข้าสู่ระบบด้วย Google</a>' +
    '<div class="auth-divider"><span>หรือ</span></div>' +
    '<form id="loginForm">' +
    '<div class="field"><label for="username">ชื่อผู้ใช้</label><input type="text" id="username" autocomplete="username" required></div>' +
    '<div class="field"><label for="password">รหัสผ่าน</label><input type="password" id="password" autocomplete="current-password" required></div>' +
    '<button class="btn btn-primary btn-lg" style="width:100%">เข้าสู่ระบบ</button></form>' +
    '<div class="auth-alt">ยังไม่มีบัญชี? <a href="#/register">สมัครสมาชิกฟรี</a></div>' +
    '<p class="form-note">บัญชีอายุต่ำกว่า 13 ปีต้องรอแอดมินยืนยันความยินยอมจากผู้ปกครองก่อนใช้ฟีเจอร์ชุมชนและมาร์เก็ตเพลส · <a href="#/terms">ข้อตกลง</a> · <a href="#/privacy">ความเป็นส่วนตัว</a></p>',
    "เข้าสู่ระบบ",
    "กลับเข้าสู่การผจญภัยของคุณ"
  );
  const gbtn = el.querySelector("#googleLogin");
  gbtn.addEventListener("click", (e) => {
    if (!googleEnabled) {
      e.preventDefault();
      toast(currentLang === "en"
        ? "Google OAuth is not configured yet. Use username/password, or add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Cloudflare."
        : "ยังไม่ได้ตั้งค่า Google OAuth ในระบบ กรุณาใช้ชื่อผู้ใช้และรหัสผ่าน หรือตั้งค่า GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET ใน Cloudflare", true);
    }
  });
  const qs = new URLSearchParams((location.hash.split("?")[1] || ""));
  if (qs.get("google_error")) {
    setTimeout(() => toast("Google login ไม่สำเร็จ (" + qs.get("google_error") + ") ลองใหม่อีกครั้ง", true), 120);
    history.replaceState(null, "", "#/login");
  }
  el.querySelector("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = el.querySelector("#loginForm button");
    btn.disabled = true;
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: { username: el.querySelector("#username").value.trim(), password: el.querySelector("#password").value },
      });
      setSession();
      await refreshMe();
      updateNav();
      toast("ยินดีต้อนรับกลับมา " + data.user.display_name);
      go(me.user.onboarded ? "#/dashboard" : "#/onboarding");
    } catch (err) {
      toast(err.message, true);
      btn.disabled = false;
    }
  });
};

ROUTES.register = async (el) => {
  document.title = "สมัครสมาชิก — Amanah up";
  el.innerHTML = authShell(
    '<form id="regForm">' +
    '<div class="field"><label>ชื่อผู้ใช้ (ภาษาอังกฤษ/ตัวเลข 3-20 ตัว)</label><input type="text" id="username" autocomplete="username" required></div>' +
    '<div class="field"><label>รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)</label><input type="password" id="password" autocomplete="new-password" minlength="8" required></div>' +
    '<button class="btn btn-primary btn-lg" style="width:100%">สร้างตัวละคร</button></form>' +
    '<div class="auth-alt">มีบัญชีแล้ว? <a href="#/login">เข้าสู่ระบบ</a></div>' +
    '<p class="form-note">การสมัครถือว่ายอมรับ <a href="#/terms">ข้อตกลงการใช้งาน</a> และ <a href="#/privacy">นโยบายความเป็นส่วนตัว</a></p>',
    "สร้างตัวละครใหม่",
    "เริ่มต้นการผจญภัยครั้งใหญ่ของคุณ ฟรี ไม่มีค่าใช้จ่าย"
  );
  el.querySelector("#regForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = el.querySelector("#regForm button");
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      const data = await api("/auth/register", {
        method: "POST",
        body: { username: el.querySelector("#username").value.trim(), password: el.querySelector("#password").value },
      });
      setSession();
      await refreshMe();
      updateNav();
      toast("สร้างตัวละครสำเร็จ! ตั้งค่าข้อมูลนักผจญภัยกันต่อ");
      go("#/onboarding");
    } catch (err) {
      toast(err.message, true);
      btn.disabled = false;
    }
  });
};

ROUTES.onboarding = async (el) => {
  document.title = "เริ่มต้นใช้งาน — Amanah up";
  const u = me.user;
  const cats = Object.keys(SKILL_CATEGORY_LABEL);
  el.innerHTML =
    '<div class="auth-box panel" style="max-width:560px">' +
    '<h1 class="page-title" style="margin-bottom:6px">สวัสดี ' + esc(u.display_name) + "!</h1>" +
    '<p class="page-sub" style="margin-bottom:18px">ตอนนี้คุณคือนักผจญภัยเลเวล 1 — ตั้งค่า 3 อย่างนี้แล้วออกเดินทางได้เลย อายุจะใช้เลือกเควสที่เหมาะกับช่วงวัยของคุณเท่านั้น</p>' +
    '<form id="obForm">' +
    '<div class="field"><label>ชื่อที่แสดงในเกม</label><input type="text" id="display_name" value="' + esc(u.display_name) + '" required></div>' +
    '<div class="field"><label>วันเกิด (ใช้คัดเลือกเควสตามช่วงวัย)</label><input type="date" id="birthdate" required></div>' +
    '<div id="guardianFields" hidden>' +
      '<p class="hint" style="margin-bottom:10px">บัญชีอายุต่ำกว่า 13 ปีต้องให้ผู้ปกครองยืนยันผ่านแอดมิน — ระบบเก็บเฉพาะชื่อและอีเมลผู้ปกครอง (ไม่แสดงต่อสาธารณะ)</p>' +
      '<div class="field"><label>ชื่อผู้ปกครอง</label><input type="text" id="guardian_name" maxlength="80" placeholder="ชื่อผู้ปกครอง"></div>' +
      '<div class="field"><label>อีเมลผู้ปกครอง</label><input type="email" id="guardian_email" maxlength="120" placeholder="parent@example.com"></div>' +
    "</div>" +
    '<div class="field"><label>สนใจสายสกิลไหนบ้าง (เลือกได้หลายอัน)</label><div class="chip-row" id="interestRow" style="margin-bottom:0">' +
    cats.map((c) => '<button type="button" class="chip" data-cat="' + c + '">' + SKILL_CATEGORY_LABEL[c] + "</button>").join("") +
    "</div></div>" +
    '<button class="btn btn-primary btn-lg" style="width:100%">เริ่มการผจญภัย</button></form></div>';
  el.querySelectorAll("#interestRow .chip").forEach((chip) => {
    chip.addEventListener("click", () => chip.classList.toggle("active"));
  });
  const birthInput = el.querySelector("#birthdate");
  const guardianFields = el.querySelector("#guardianFields");
  const guardianNameInput = el.querySelector("#guardian_name");
  const guardianEmailInput = el.querySelector("#guardian_email");
  const syncGuardianFields = () => {
    const raw = birthInput.value;
    let under13 = false;
    if (raw) {
      const b = new Date(raw + "T00:00:00Z");
      if (!Number.isNaN(b.getTime())) {
        const age = Math.floor((Date.now() - b.getTime()) / (365.25 * 86400000));
        under13 = age < 13;
      }
    }
    guardianFields.hidden = !under13;
    guardianNameInput.required = under13;
    guardianEmailInput.required = under13;
  };
  birthInput.addEventListener("change", syncGuardianFields);
  birthInput.addEventListener("input", syncGuardianFields);
  syncGuardianFields();
  el.querySelector("#obForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = el.querySelector("#obForm button");
    if (btn.disabled) return;
    btn.disabled = true;
    const interests = [...el.querySelectorAll("#interestRow .chip.active")].map((c) => c.dataset.cat);
    try {
      await api("/me/onboarding", {
        method: "POST",
        body: {
          display_name: el.querySelector("#display_name").value.trim(),
          birthdate: el.querySelector("#birthdate").value,
          interests,
          guardian_name: guardianNameInput.value.trim(),
          guardian_email: guardianEmailInput.value.trim(),
        },
      });
      await refreshMe();
      updateNav();
      if (me && me.guardian_consent_required) {
        toast("บันทึกแล้ว — บัญชีอายุต่ำกว่า 13 ปีจะใช้ฟีเจอร์ชุมชน/มาร์เก็ตได้หลังแอดมินยืนยันผู้ปกครอง");
      } else {
        toast("พร้อมแล้ว! เควสแรกรอคุณอยู่ที่แดชบอร์ด");
      }
      go("#/dashboard");
    } catch (err) {
      toast(err.message, true);
      btn.disabled = false;
    }
  });
};

const DIMENSION_ORDER = ["overall_level", "skill", "achievement", "learning"];

function dimensionCardHtml(key, dim, extra, user) {
  const info = DIMENSION_INFO[key];
  let body = "";
  if (key === "overall_level") {
    body = '<div class="dim-stats"><span>อันดับทั่วโลก <b>#' + (extra.global_rank || "-") + '</b></span><span>EXP ถัดไป <b>' + fmtN(dim.next_level_exp - dim.exp) + " EXP</b></span></div>";
  } else if (key === "skill") {
    body = '<div class="dim-stats"><span>สกิลที่ปลดล็อก <b>' + extra.unlocked_skills + '</b>/21</span><span>แต้มสกิล <b>' + extra.skill_points + "</b></span></div>" +
      '<a class="btn btn-ghost btn-sm" href="#/skills">ไปต้นไม้สกิล →</a>';
  } else if (key === "achievement") {
    body = '<div class="dim-stats"><span>ความสำเร็จ <b>' + extra.achievement.earned.achievement + "/" + extra.achievement.total.achievement +
      '</b></span><span>เบดจ์ <b>' + extra.achievement.earned.badge + "/" + extra.achievement.total.badge +
      '</b></span><span>ยศ <b>' + extra.achievement.earned.title + "/" + extra.achievement.total.title + "</b></span></div>" +
      '<a class="btn btn-ghost btn-sm" href="#/achievements">ดูรางวัลทั้งหมด →</a>';
  } else if (key === "learning") {
    body = '<div class="dim-stats"><span>เควสการเรียนรู้ที่ผ่าน <b>' + extra.approved_learning_quests + "</b></span></div>" +
      '<a class="btn btn-ghost btn-sm" href="#/quests">หาเควสเรียนรู้ใหม่ →</a>';
  }
  return '<div class="dim-card">' +
    '<div class="dim-head"><span class="dim-icon">' + iconSvg(info.icon) + "</span><b>" + info.label + "</b></div>" +
    '<p class="dim-desc">' + info.desc + "</p>" +
    dimBarHtml(dim) + body + "</div>";
}

function accountBannerHtml() {
  if (!me) return "";
  let out = "";
  if (me.guardian_consent_required) {
    const rejected = me.guardian_status === "rejected";
    out += '<section class="status-banner warn"><strong>' + (rejected ? "ผู้ปกครองยังไม่ผ่านการยืนยัน" : "บัญชีอายุต่ำกว่า 13 ปี") + "</strong><span>" +
      (rejected
        ? "แอดมินปฏิเสธคำขอยืนยันผู้ปกครอง — กรุณาตรวจสอบ/แก้ไขชื่อและอีเมลผู้ปกครองที่หน้าตั้งค่าแล้วส่งใหม่ ระหว่างนี้ยังทำเควสและดูเนื้อหาได้ แต่โพสต์ คอมเมนต์ ซื้อขาย และแชทจะถูกปิดไว้"
        : "กำลังรอแอดมินยืนยันความยินยอมของผู้ปกครอง — ระหว่างนี้ยังทำเควสและดูเนื้อหาได้ แต่โพสต์ คอมเมนต์ ซื้อขาย และแชทจะถูกปิดไว้") +
      "</span></section>";
  } else if (me.age_zone === "under13" || me.age_zone === "13_17") {
    out += '<section class="status-banner info"><strong>โซนเยาวชน</strong><span>โพสต์และคอมเมนต์ของคุณจะถูกส่งให้แอดมินตรวจก่อนเผยแพร่</span></section>';
  }
  if (me.guardian_consent_at) {
    out += '<section class="status-banner ok"><strong>ผู้ปกครองยินยอมแล้ว</strong><span>แอดมินยืนยันความยินยอมของผู้ปกครองเรียบร้อย</span></section>';
  }
  return out;
}

function activityIcon(e) {
  if (e.kind === "reward") {
    if (e.reward_type === "badge") return '<span class="act-ico">' + iconSvg("shield") + "</span>";
    if (e.reward_type === "title") return '<span class="act-ico">' + iconSvg("crown") + "</span>";
    return '<span class="act-ico">' + iconSvg("trophy") + "</span>";
  }
  const map = { skill: "tree", learning: "bookOpen", achievement: "trophy", overall_level: "bolt" };
  return '<span class="act-ico">' + iconSvg(map[e.dimension_type] || "spark") + "</span>";
}

ROUTES.dashboard = async (el) => {
  document.title = "แดชบอร์ด — Amanah up";
  await refreshMe();
  const [progress, activity, quests, skillData, rewardsData] = await Promise.all([
    api("/me/progress"),
    api("/me/activity"),
    api(withGenPreview("/quests")),
    api("/skills"),
    api("/rewards"),
  ]);
  const u = me.user;
  const overall = progress.dimensions.overall_level;
  const skillDim = progress.dimensions.skill;
  const learning = progress.dimensions.learning;
  const overallPct = Math.min(100, Math.round((overall.exp / overall.next_level_exp) * 100));
  const overallRemain = Math.max(0, overall.next_level_exp - overall.exp);
  const learningPct = Math.min(100, Math.round((learning.exp / learning.next_level_exp) * 100));
  const active = quests.filter((q) => q.my_submission && ["in_progress", "submitted"].includes(q.my_submission.status));
  const recommended = quests.filter((q) => !q.my_submission).slice(0, 3);
  const timeline = activity.slice(0, 8);

  const ringSvg = (pct) => {
    const safe = Math.max(0, Math.min(100, Number(pct) || 0));
    const r = 26;
    const c = 2 * Math.PI * r;
    const dash = (safe / 100) * c;
    return '<svg class="progress-ring-svg" viewBox="0 0 64 64" role="img" aria-label="' + safe + '%">' +
      '<circle class="ring-bg" cx="32" cy="32" r="' + r + '"></circle>' +
      '<circle class="ring-fg" cx="32" cy="32" r="' + r + '" stroke-dasharray="' + dash.toFixed(2) + " " + c.toFixed(2) + '" transform="rotate(-90 32 32)"></circle>' +
      '<text x="32" y="37" text-anchor="middle" class="ring-text">' + safe + "%</text></svg>";
  };

  const avatarInner = avatarHtml(u.display_name, u.avatar_url);

  // ---------- 1. Top Profile Hero Bar ----------
  const verifiedTick = u.verified
    ? '<i class="v-tick" title="ผ่านการยืนยันตัวตนแล้ว">✓</i>'
    : '<span class="verified-chip no sm" title="ยังไม่ยืนยันตัวตน">ยังไม่ยืนยัน</span>';
  const titleBadge = u.active_title
    ? '<span class="title-chip">' + iconSvg("crown") + " " + esc(u.active_title.name) + "</span>"
    : '<span class="title-chip title-empty">ยังไม่มียศ</span>';
  const heroHtml =
    '<section class="dash-hero">' +
      '<a class="dash-hero-left dash-profile-link" href="#/profile" title="เปิดโปรไฟล์ตัวละคร" aria-label="เปิดโปรไฟล์ตัวละคร">' +
        '<div class="dash-avatar">' + avatarInner + "</div>" +
        '<div class="dash-identity">' +
          '<div class="dash-name-row">' +
            '<span class="dash-name">' + esc(u.display_name) + "</span>" +
            verifiedTick + titleBadge +
            '<span class="dash-lv-pill">LV ' + overall.level + "</span>" +
          "</div>" +
          '<div class="dash-exp-bar">' +
            '<div class="dash-exp-meta"><span>EXP</span><span>' + fmtN(overall.exp) + " / " + fmtN(overall.next_level_exp) + " · " + overallPct + '%</span></div>' +
            '<div class="exp-track"><div class="exp-fill" style="width:' + overallPct + '%"></div></div>' +
          "</div>" +
        "</div>" +
      "</a>" +
      '<div class="dash-hero-right">' +
        '<div class="xen-pill">◈ ' + xenHtml(u.xen) + "</div>" +
        '<span class="xen-note">สกุลเงินภายใน — แยกกระเป๋าต่างหาก</span>' +
        genPreviewControlHtml() +
      "</div>" +
    "</section>";

  // ---------- 2. Middle Row: Unified 4-Card Grid ----------
  const overallCard =
    '<div class="dash-card">' +
      '<div class="dash-card-label">Overall Level</div>' +
      '<div class="dash-card-value">LV ' + overall.level + "</div>" +
      '<div class="dash-skill-row">' +
        '<div class="dash-skill-row-top"><span>Mastery</span><span>' + overallPct + "%</span></div>" +
        '<div class="dash-bar"><i style="width:' + overallPct + '%"></i></div>' +
      "</div>" +
      '<div class="dash-card-foot">เหลืออีก ' + fmtN(overallRemain) + " EXP ไปเลเวล " + (overall.level + 1) + "</div>" +
    "</div>";

  const allSkills = skillData.skills || [];
  const prefMap = prefMapFrom(skillData.preferences);
  const activeFocusCount = Object.keys(prefMap).filter((d) => prefMap[d].is_active).length;
  const unlockedSkills = allSkills.filter((s) => s.unlocked);
  const focusSkills = unlockedSkills.concat(allSkills.filter((s) => !s.unlocked))
    .sort((a, b) => {
      const pa = prefMap[a.category] && prefMap[a.category].is_active ? 1 : 0;
      const pb = prefMap[b.category] && prefMap[b.category].is_active ? 1 : 0;
      return (pb - pa) || (Number(b.unlocked) - Number(a.unlocked));
    })
    .slice(0, 4);
  const maxTierByCat = {};
  for (const s of allSkills) {
    maxTierByCat[s.category] = Math.max(maxTierByCat[s.category] || 3, s.tier);
  }
  const skillRows = focusSkills.length
    ? focusSkills.map((s) => {
      const maxTier = maxTierByCat[s.category] || 3;
      const pct = s.unlocked ? Math.round((s.tier / maxTier) * 100) : 0;
      const value = s.unlocked ? "Tier " + s.tier + "/" + maxTier : "ต้อง LV " + s.req_level;
      return '<div class="dash-skill-row">' +
        '<div class="dash-skill-row-top"><span>' + esc(s.name) + "</span><span>" + esc(value) + "</span></div>" +
        '<div class="skill-row-focus">' + focusToggleHtml(s.category, prefMap) + "</div>" +
        '<div class="dash-bar"><i style="width:' + pct + '%"></i></div></div>';
    }).join("")
    : '<div class="empty">ยังไม่มีสกิล</div>';
  const skillCard =
    '<div class="dash-card">' +
      '<div class="dash-card-label">Skill Tree</div>' +
      '<div class="dash-card-value">' + unlockedSkills.length + "/" + allSkills.length + "</div>" +
      skillRows +
      '<div class="dash-card-foot">Focus ' + activeFocusCount + "/7 · แต้มสกิล " + u.skill_points + "</div>" +
      '<a class="dash-card-link" href="#/skills">ไปต้นไม้สกิล →</a>' +
    "</div>";

  const rewardList = rewardsData.rewards || [];
  const achBadgeList = rewardList.filter((r) => r.reward_type === "achievement" || r.reward_type === "badge");
  const earnedAchBadge = achBadgeList.filter((r) => r.earned_at);
  const badgeList = rewardList.filter((r) => r.reward_type === "badge").slice(0, 6);
  const badgeRow = badgeList.map((r) =>
    '<span class="dash-badge-dot' + (r.earned_at ? " earned" : "") + '" title="' + esc(r.name) + (r.earned_at ? " · ปลดล็อกแล้ว" : " · ยังไม่ปลดล็อก") + '">' +
    iconSvg("shield") + "</span>"
  ).join("");
  const nextReward = rewardList.find((r) => !r.earned_at && (r.reward_type === "achievement" || r.reward_type === "badge")) ||
    rewardList.find((r) => !r.earned_at);
  const nextMilestone = nextReward
    ? "<b>" + esc(nextReward.name) + "</b> — " + esc(nextReward.description || "")
    : "ปลดล็อกรางวัลครบทุกชิ้นแล้ว!";
  const achievementCard =
    '<div class="dash-card">' +
      '<div class="dash-card-label">Achievements &amp; Badges</div>' +
      '<div class="dash-card-value">' + earnedAchBadge.length + "/" + achBadgeList.length + "</div>" +
      '<div class="dash-badge-row">' + (badgeRow || '<span class="muted small">ยังไม่มีเบดจ์</span>') + "</div>" +
      '<div class="dash-next"><b>เป้าหมายถัดไป:</b> ' + nextMilestone + "</div>" +
      '<a class="dash-card-link" href="#/achievements">ดูรางวัลทั้งหมด →</a>' +
    "</div>";

  const trackProgress = (type) => {
    const set = quests.filter((q) => q.type === type);
    const done = set.filter((q) => q.my_submission && q.my_submission.status === "approved").length;
    return { done, total: set.length, pct: set.length ? Math.round((done / set.length) * 100) : 0 };
  };
  const tracks = [
    ["เส้นทางการเรียนรู้", trackProgress("learning")],
    ["นิสัยรายวัน", trackProgress("daily")],
    ["เป้าหมายระยะยาว", trackProgress("longterm")],
  ];
  const trackRows = tracks.map(([label, p]) =>
    '<div class="dash-skill-row">' +
      '<div class="dash-skill-row-top"><span>' + esc(label) + "</span><span>" + p.done + "/" + p.total + "</span></div>" +
      '<div class="dash-bar"><i style="width:' + p.pct + '%"></i></div></div>'
  ).join("");
  const learningCard =
    '<div class="dash-card">' +
      '<div class="dash-card-label">Learning Progress</div>' +
      '<div class="dash-ring-wrap">' +
        ringSvg(learningPct) +
        '<div><div class="dash-card-value">' + learningPct + "%</div>" +
        '<div class="dash-card-foot">LV ' + learning.level + " · EXP " + fmtN(learning.exp) + " / " + fmtN(learning.next_level_exp) + "</div></div>" +
      "</div>" +
      trackRows +
      '<div class="dash-card-foot">เควสการเรียนรู้ที่ผ่าน ' + progress.extra.learning.approved_learning_quests + " · สกิล LV " + skillDim.level + "</div>" +
    "</div>";

  const middleHtml =
    '<section class="dash-grid-4">' +
      overallCard + skillCard + achievementCard + learningCard +
    "</section>";

  // ---------- 3. Bottom Row: Active Quests (2fr) + Activity Timeline (1fr) ----------
  const activeRows = active.map((q) =>
    "<tr>" +
      "<td><b>" + esc(q.title) + '</b><div class="muted small">' + (QUEST_TYPE_LABEL[q.type] || q.type) + "</div></td>" +
      '<td><div class="quest-tags">' +
        '<span class="badge b-dur">' + (QUEST_DURATION_LABEL[q.duration_type] || q.duration_type || "-") + "</span>" +
        '<span class="badge b-dom">' + (DOMAIN_LABEL[q.dev_domain] || q.dev_domain || "-") + "</span>" +
        '<span class="badge b-' + esc(q.difficulty) + '">' + (DIFF_LABEL[q.difficulty] || q.difficulty) + "</span>" +
      "</div></td>" +
      '<td><span class="exp-chip">+' + q.exp_reward + " EXP</span></td>" +
      '<td><div class="quest-action-cell">' + attemptBadge(q.my_submission.status) +
        '<a class="btn btn-ghost btn-sm" href="#/quest/' + q.id + '">ไปที่เควส</a></div></td>' +
    "</tr>"
  ).join("");
  const questsHtml =
    '<div class="dash-panel dash-quests-panel">' +
      '<div class="dash-panel-head"><div class="dash-card-label">Active Quests</div>' +
        '<a class="dash-card-link" href="#/quests">ดูเควสทั้งหมด →</a></div>' +
      '<div class="table-wrap"><table class="table quest-table dash-quest-table">' +
        "<thead><tr><th>เควส</th><th>ระยะเวลา / โดเมน / ความยาก</th><th>รางวัล (EXP / Badge)</th><th>สถานะ / การจัดการ</th></tr></thead>" +
        "<tbody>" +
          (activeRows ||
            '<tr><td colspan="4"><div class="empty">ยังไม่มีเควสที่กำลังทำ — <a href="#/quests" style="color:var(--accent)">รับเควสแรกเลย!</a></div></td></tr>') +
        "</tbody>" +
      "</table></div>" +
      (recommended.length
        ? '<div class="dash-reco"><b class="small">แนะนำสำหรับคุณ:</b> ' +
          recommended.map((q) => '<a class="chip" href="#/quest/' + q.id + '">' + esc(q.title) + " · +" + q.exp_reward + " EXP</a>").join(" ") +
          "</div>"
        : "") +
    "</div>";

  const timelineHtml =
    '<div class="dash-panel dash-timeline-panel">' +
      '<div class="dash-panel-head"><div class="dash-card-label">Activity Timeline</div></div>' +
      (timeline.length
        ? '<div class="dash-timeline">' + timeline.map((e) =>
          '<div class="dash-tl-item"><div>' + activityIcon(e) + " " +
          (e.kind === "quest"
            ? "ผ่านเควส <b>" + esc(e.quest_title || "-") + "</b>"
            : "ปลดล็อกรางวัล <b>" + esc(e.reward_name || "-") + "</b> (" + (REWARD_TYPE_LABEL[e.reward_type] || e.reward_type) + ")") +
          (e.dimension_type !== "overall_level" ? ' · มิติ' + ({ skill: "สกิล", learning: "การเรียนรู้", achievement: "ความสำเร็จ" }[e.dimension_type] || e.dimension_type) : "") +
          '</div><div class="dash-tl-time">+' + fmtN(e.delta_exp) + " EXP · " + fmtDT(e.created_at) + "</div></div>"
        ).join("") + "</div>"
        : '<div class="empty">ยังไม่มีกิจกรรม — ทำเควสแรกให้ผ่านสิ!</div>') +
    "</div>";

  el.innerHTML =
    '<div class="dash-shell">' +
      accountBannerHtml() +
      heroHtml +
      genPreviewBannerHtml() +
      middleHtml +
      '<section class="dash-bottom">' + questsHtml + timelineHtml + "</section>" +
    "</div>";
  bindFocusToggles(el, prefMap, () => ROUTES.dashboard(el));
  bindGenPreviewControls(el);
};

const questFilter = { type: null, mine: false, domain: null };

ROUTES.quests = async (el) => {
  document.title = "ศูนย์เควส — Amanah up";
  const params = new URLSearchParams();
  if (questFilter.type) params.set("type", questFilter.type);
  if (questFilter.mine) params.set("filter", "created");
  if (questFilter.domain) params.set("domain", questFilter.domain);
  const quests = await api(withGenPreview("/quests" + (params.toString() ? "?" + params.toString() : "")));
  const chips = ['<button class="chip' + (!questFilter.type && !questFilter.mine ? " active" : "") + '" data-t="">ทั้งหมด</button>']
    .concat(Object.keys(QUEST_TYPE_LABEL).map((t) =>
      '<button class="chip' + (questFilter.type === t ? " active" : "") + '" data-t="' + t + '">' + QUEST_TYPE_LABEL[t] + "</button>"))
    .concat(['<button class="chip' + (questFilter.mine ? " active" : "") + '" data-mine="1">เควสที่ฉันสร้าง</button>']);
  const gen = me && me.generation;
  const genBadge = gen ? '<span class="badge b-dom" style="font-size:.82rem;padding:9px 16px">GEN ' + gen.gen + " · " + esc(gen.label) + "</span>" : "";
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ศูนย์เควส</h1>' +
    '<p class="page-sub">จำแนก 3 มิติ: ระยะเวลา × โดเมนความรู้ × ความยาก — รางวัลคือ EXP เท่านั้น (ไม่มี XEN)</p></div>' +
    '<div class="page-actions">' + genBadge + '<a class="btn btn-primary" href="#/quest-create">+ สร้างเควสใหม่</a></div></div>' +
    genPreviewBannerHtml() +
    '<div class="chip-row" id="questChips">' + chips.join("") + "</div>" +
    '<div class="feed-bar" style="margin-top:12px"><small class="muted" style="flex:none">โดเมนความรู้</small>' +
    '<select id="domainSel" class="feed-type-sel"><option value="">ทั้งหมด</option>' +
    Object.keys(DOMAIN_LABEL).map((d) =>
      '<option value="' + d + '"' + (questFilter.domain === d ? " selected" : "") + ">" + DOMAIN_LABEL[d] + "</option>").join("") +
    "</select></div>" +
    '<div class="item-rows">' +
    (quests.length
      ? quests.map((q) =>
        '<a class="item-row" href="#/quest/' + q.id + '" style="text-decoration:none;color:inherit">' +
        '<div class="item-main"><div class="item-title">' + esc(q.title) + "</div>" +
        '<div class="item-sub">' + QUEST_TYPE_LABEL[q.type] + " · " + DIFF_LABEL[q.difficulty] + " · " + verifyLabel(q.verification) +
        " · โดย " + esc(q.creator_name) + "</div>" +
        '<div style="margin-top:8px">' + questChips(q) + "</div></div>" +
        '<div class="item-side">' + (q.my_submission ? attemptBadge(q.my_submission.status) + "<br>" : "") +
        '<span class="badge b-' + esc(q.difficulty) + '">' + DIFF_LABEL[q.difficulty] + "</span></div></a>"
      ).join("")
      : '<div class="empty">ไม่พบเควสในหมวดนี้</div>') +
    "</div>";
  el.querySelectorAll("#questChips .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      if (chip.dataset.mine) {
        questFilter.mine = !questFilter.mine;
        if (questFilter.mine) questFilter.type = null;
      } else {
        questFilter.type = chip.dataset.t || null;
        if (questFilter.type) questFilter.mine = false;
      }
      ROUTES.quests(el);
    });
  });
  const domainSel = el.querySelector("#domainSel");
  if (domainSel) {
    domainSel.addEventListener("change", () => {
      questFilter.domain = domainSel.value || null;
      ROUTES.quests(el);
    });
  }
  bindGenPreviewControls(el);
};

ROUTES.quest = async (el, id) => {
  const data = await api("/quests/" + id);
  const q = data.quest;
  document.title = q.title + " — Amanah up";
  const a = data.my_submission;
  const verifyHint = {
    self_check: "เควสง่าย — กดยืนยันด้วยตัวเอง (self-check) ได้เลย ไม่ต้องรอใครตรวจ",
    manual_review: "เควสกลาง/ยาก — ส่งหลักฐานแล้วรอผู้สร้างเควสหรือแอดมินตรวจ (ผู้ทำเควสอนุมัติตัวเองไม่ได้) ระบบช่วยประเมินหลักฐานเป็นคำแนะนำผู้ตรวจเท่านั้น",
  }[verifyLabelKey(q.verification)];
  let mySection = "";
  let evidenceImageData = "";
  const canAttachEvidence = verifyLabelKey(q.verification) === "manual_review";
  if (!a || a.status === "rejected") {
    mySection =
      (a && a.status === "rejected"
        ? '<div class="ai-note warn" style="margin-bottom:14px"><b>ครั้งก่อนไม่ผ่าน:</b> ' + esc(a.note) + "</div>"
        : "") +
      '<button class="btn btn-primary" id="joinBtn">รับเควสนี้</button>';
  } else if (a.status === "in_progress") {
    mySection =
      '<div class="field"><label>หลักฐานการทำเควส</label><textarea id="evidence" placeholder="เล่าว่าคุณทำอะไร ใช้เวลาเท่าไหร่ ได้อะไรกลับมา (เควสยืนยันตัวเองใส่คร่าว ๆ ก็ได้)"></textarea></div>' +
      (canAttachEvidence
        ? '<div class="field"><label>แนบรูปหลักฐาน (ไม่บังคับ · PNG/JPEG/WebP)</label>' +
          '<input type="file" id="evidenceFile" accept="image/png,image/jpeg,image/webp">' +
          '<div id="evidencePreview" class="evidence-preview" hidden></div>' +
          '<p class="hint">รูปจะถูกย่อในเบราว์เซอร์ก่อนส่ง ไม่เกิน 1MB และลบออกจากฐานข้อมูลหลังผู้ตรวจตัดสิน</p></div>'
        : "") +
      '<div class="inline-actions"><button class="btn btn-primary" id="submitBtn">ส่งผลงาน</button>' +
      '<button class="btn btn-ghost" id="abandonBtn">ยกเลิกเควส</button></div>';
  } else if (a.status === "submitted") {
    mySection = '<div class="ai-note"><b>สถานะ: รอตรวจ</b><br>' + esc(a.note) + "<br>ส่งแล้วเมื่อ " + fmtDT(a.submitted_at) +
      (a.evidence_image ? '<div style="margin-top:10px">' + evidenceImgHtml(a.evidence_image) + "</div>" : "") + "</div>";
  } else {
    mySection = '<div class="ai-note ok" ><b>ผ่านแล้ว! +' + q.exp_reward + " EXP</b><br>" + esc(a.note) + "<br>ตัดสินเมื่อ " + fmtDT(a.decided_at) + "</div>";
  }
  const pendingSection = data.is_owner && data.pending.length
    ? '<div class="panel"><div class="panel-title">รอตรวจ ' + data.pending.length + " รายการ</div><div class='item-rows'>" +
      data.pending.map((p) =>
        '<div class="item-row" style="align-items:flex-start"><div class="item-main">' +
        '<div class="item-title">' + esc(p.display_name) + "</div>" +
        '<div class="evidence-box" style="margin-top:8px">' + esc(p.evidence || "-") + "</div>" +
        (p.evidence_image ? '<div style="margin-top:8px">' + evidenceImgHtml(p.evidence_image) + "</div>" : "") +
        '<div class="ai-note" style="margin-top:8px">' + esc(p.ai_advice || "") + "</div>" +
        '<div class="field" style="margin:10px 0 0"><input type="text" placeholder="โน้ตการตรวจ/เหตุผลที่ปฏิเสธ (บังคับเมื่อปฏิเสธ)" data-note="' + p.id + '"></div>' +
        '<div class="inline-actions" style="margin-top:10px">' +
        '<button class="btn btn-primary btn-sm" data-approve="' + p.id + '">อนุมัติ (+' + q.exp_reward + " EXP)</button>" +
        '<button class="btn btn-ghost btn-sm" data-reject="' + p.id + '">ปฏิเสธ</button></div>' +
        "</div></div>"
      ).join("") + "</div></div>"
    : "";
  el.innerHTML =
    '<div class="page-head"><div><a class="small backlink" href="#/quests">← กลับศูนย์เควส</a>' +
    '<h1 class="page-title" style="margin-top:6px">' + esc(q.title) + "</h1></div></div>" +
    '<div class="grid-2"><div class="panel">' +
    '<div style="margin-bottom:14px">' + questChips(q) + "</div>" +
    '<p style="line-height:1.8">' + esc(q.description || "ไม่มีรายละเอียดเพิ่มเติม") + "</p>" +
    '<hr class="divider"><div class="kv"><span>ประเภท</span><b>' + QUEST_TYPE_LABEL[q.type] + "</b></div>" +
    '<div class="kv"><span>โครงสร้าง</span><b>' + (QUEST_STRUCTURE_LABEL[q.structure] || "เควสรอง") + "</b></div>" +
    '<div class="kv"><span>ระยะเวลา</span><b>' + (QUEST_DURATION_LABEL[q.duration_type] || q.duration_type) + "</b></div>" +
    '<div class="kv"><span>โดเมนความรู้</span><b>' + (DOMAIN_LABEL[q.dev_domain] || q.dev_domain) + "</b></div>" +
    '<div class="kv"><span>การยืนยัน</span><b>' + verifyLabel(q.verification) + "</b></div>" +
    '<div class="kv"><span>ช่วงอายุ</span><b>' + (q.min_age || q.max_age < 120 ? q.min_age + " - " + (q.max_age >= 120 ? "ไม่จำกัด" : q.max_age) + " ปี" : "ทุกช่วงวัย") + "</b></div>" +
    '<div class="kv"><span>สร้างโดย</span><b>' + esc(data.creator_name) + "</b></div>" +
    '<div class="kv"><span>สร้างเมื่อ</span><b>' + fmtDT(q.created_at) + "</b></div>" +
    '<div class="ai-note" style="margin-top:16px">' + verifyHint + "</div>" +
    '<div class="ai-note" style="margin-top:10px"><b>กติกาเศรษฐกิจ:</b> เควสให้ EXP เท่านั้น — ไม่มีรางวัล XEN ต่อเควส (รางวัลรายเดือนนับเฉพาะเควสกลาง/ยากที่แอดมินอนุมัติ)</div></div>' +
    '<div class="panel"><div class="panel-title">เควสของฉัน</div>' +
    (a ? '<div style="margin-bottom:14px">' + attemptBadge(a.status) + "</div>" : '<p class="hint" style="margin-bottom:14px">ยังไม่ได้รับเควสนี้</p>') +
    mySection + "</div></div>" + pendingSection;
  const joinBtn = el.querySelector("#joinBtn");
  if (joinBtn) {
    joinBtn.addEventListener("click", async () => {
      try {
        await api("/quests/" + id + "/join", { method: "POST" });
        toast("รับเควสแล้ว ลงมือทำได้เลย!");
        ROUTES.quest(el, id);
      } catch (err) { toast(err.message, true); }
    });
  }
  const evidenceFileInput = el.querySelector("#evidenceFile");
  const evidencePreview = el.querySelector("#evidencePreview");
  if (evidenceFileInput) {
    evidenceFileInput.addEventListener("change", async () => {
      const file = evidenceFileInput.files && evidenceFileInput.files[0];
      if (!evidencePreview) return;
      if (!file) {
        evidenceImageData = "";
        evidencePreview.hidden = true;
        evidencePreview.innerHTML = "";
        return;
      }
      evidencePreview.hidden = false;
      evidencePreview.innerHTML = '<span class="hint">กำลังย่อรูป...</span>';
      try {
        const dataUrl = await resizeEvidenceImage(file);
        evidenceImageData = dataUrl;
        const kb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
        evidencePreview.innerHTML = evidenceImgHtml(dataUrl) +
          '<div><small class="muted">รูปย่อแล้วประมาณ ' + kb + ' KB (ไม่เกิน 1MB)</small><br>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="removeEvidenceBtn">ลบรูป</button></div>';
        const removeBtn = evidencePreview.querySelector("#removeEvidenceBtn");
        if (removeBtn) removeBtn.addEventListener("click", () => {
          evidenceImageData = "";
          evidenceFileInput.value = "";
          evidencePreview.hidden = true;
          evidencePreview.innerHTML = "";
        });
      } catch (err) {
        evidenceImageData = "";
        evidenceFileInput.value = "";
        evidencePreview.hidden = true;
        evidencePreview.innerHTML = "";
        toast(err.message, true);
      }
    });
  }
  const submitBtn = el.querySelector("#submitBtn");
  if (submitBtn) {
    submitBtn.addEventListener("click", async () => {
      try {
        const r = await api("/quests/" + id + "/submit", {
          method: "POST",
          body: { evidence: el.querySelector("#evidence").value, evidence_image: evidenceImageData },
        });
        if (r.submission.status === "approved") {
          let msg = "ผ่านแล้ว! +" + r.exp_gained + " EXP";
          if (r.exp_result && r.exp_result.gained_levels > 0) {
            msg += " · เลเวลอัปเป็น " + r.exp_result.level + "!";
            fxLevelUp(r.exp_result.level);
          }
          toast(msg);
        } else {
          toast("ส่งหลักฐานแล้ว รอผู้สร้างเควสหรือแอดมินตรวจ" + (r.ai_advice ? " · " + r.ai_advice : ""));
        }
        await refreshMe();
        updateNav();
        ROUTES.quest(el, id);
      } catch (err) { toast(err.message, true); }
    });
  }
  const abandonBtn = el.querySelector("#abandonBtn");
  if (abandonBtn) {
    abandonBtn.addEventListener("click", async () => {
      try {
        await api("/quests/" + id + "/abandon", { method: "POST" });
        toast("ยกเลิกเควสแล้ว");
        ROUTES.quest(el, id);
      } catch (err) { toast(err.message, true); }
    });
  }
  el.querySelectorAll("[data-approve],[data-reject]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const approve = !!btn.dataset.approve;
      const submissionId = btn.dataset.approve || btn.dataset.reject;
      const noteInput = el.querySelector('[data-note="' + submissionId + '"]');
      let note = noteInput ? noteInput.value.trim() : "";
      if (!approve && note.length < 3) {
        const reason = await reasonDialog({
          title: biText("เหตุผลที่ปฏิเสธเควส", "Reason for rejecting the quest"),
          message: biText("ผู้ทำเควสจะเห็นเหตุผลนี้", "The adventurer will see this reason."),
          label: biText("เหตุผล (บังคับ)", "Reason (required)"),
        });
        if (!reason) return;
        note = reason;
      }
      try {
        await api("/quest-submissions/" + submissionId + "/decision", {
          method: "POST",
          body: { approve, note },
        });
        toast(approve ? "อนุมัติแล้ว ผู้ทำเควสได้ EXP" : "ปฏิเสธแล้ว");
        ROUTES.quest(el, id);
      } catch (err) { toast(err.message, true); }
    });
  });
};

ROUTES["quest-create"] = async (el) => {
  document.title = "สร้างเควส — Amanah up";
  const diffInfo = {
    easy: "ง่าย · ได้ 50 EXP · ผู้ทำยืนยันด้วยตนเอง (self-check)",
    medium: "กลาง · ได้ 100 EXP · ส่งหลักฐานรอผู้สร้างเควส/แอดมินตรวจ (manual review)",
    hard: "ยาก · ได้ 200 EXP · ตรวจโดยผู้สร้างเควส/แอดมินเท่านั้น ผู้ทำเควสอนุมัติตัวเองไม่ได้",
  };
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">สร้างเควสใหม่</h1>' +
    '<p class="page-sub">เควสของชุมชน ทุกคนในวัยที่กำหนดจะมองเห็นและรับทำได้</p></div></div>' +
    '<div class="panel" style="max-width:640px">' +
    '<form id="qcForm">' +
    '<div class="field"><label>ชื่อเควส</label><input type="text" id="title" maxlength="120" placeholder="เช่น อ่านหนังสือ 30 นาที" required></div>' +
    '<div class="field"><label>รายละเอียด (บอกว่าต้องทำอะไร อย่างไร)</label><textarea id="description" placeholder="อธิบายขั้นตอนและเกณฑ์ผ่านให้ผู้ทำเข้าใจ"></textarea></div>' +
    '<div class="grid-2"><div class="field"><label>ประเภทเควส</label><select id="type">' +
    Object.keys(QUEST_TYPE_LABEL).map((t) => '<option value="' + t + '">' + QUEST_TYPE_LABEL[t] + "</option>").join("") +
    "</select></div>" +
    '<div class="field"><label>ระดับความยาก (กำหนด EXP และวิธียืนยันอัตโนมัติ)</label><select id="difficulty">' +
    Object.keys(DIFF_LABEL).map((d) => '<option value="' + d + '">' + DIFF_LABEL[d] + "</option>").join("") +
    '</select><p class="hint" id="diffHint" style="margin-top:6px">' + diffInfo.easy + "</p></div></div>" +
    '<div class="grid-2"><div class="field"><label>อายุขั้นต่ำ (ไม่กรอก = 0)</label><input type="number" id="min_age" min="0" max="100" placeholder="0"></div>' +
    '<div class="field"><label>อายุสูงสุด (ไม่กรอก = ไม่จำกัด)</label><input type="number" id="max_age" min="0" max="120" placeholder="120"></div></div>' +
    '<div class="grid-3">' +
    '<div class="field"><label>โครงสร้างเควส</label><select id="structure">' +
    Object.keys(QUEST_STRUCTURE_LABEL).map((s) => '<option value="' + s + '">' + QUEST_STRUCTURE_LABEL[s] + "</option>").join("") +
    "</select></div>" +
    '<div class="field"><label>ระยะเวลา</label><select id="duration">' +
    Object.keys(QUEST_DURATION_LABEL).map((d) => '<option value="' + d + '">' + QUEST_DURATION_LABEL[d] + "</option>").join("") +
    "</select></div>" +
    '<div class="field"><label>โดเมนความรู้</label><select id="domain">' +
    Object.keys(DOMAIN_LABEL).map((d) => '<option value="' + d + '"' + (d === "life" ? " selected" : "") + ">" + DOMAIN_LABEL[d] + "</option>").join("") +
    "</select></div></div>" +
    '<button class="btn btn-primary btn-lg">เผยแพร่เควส</button></form></div>';
  el.querySelector("#difficulty").addEventListener("change", (e) => {
    el.querySelector("#diffHint").textContent = diffInfo[e.target.value];
  });
  el.querySelector("#qcForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = el.querySelector("#qcForm button");
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      const quest = await api("/quests", {
        method: "POST",
        body: {
          title: el.querySelector("#title").value.trim(),
          description: el.querySelector("#description").value.trim(),
          type: el.querySelector("#type").value,
          difficulty: el.querySelector("#difficulty").value,
          structure: el.querySelector("#structure").value,
          duration: el.querySelector("#duration").value,
          domain: el.querySelector("#domain").value,
          min_age: el.querySelector("#min_age").value || 0,
          max_age: el.querySelector("#max_age").value || 120,
        },
      });
      toast("เผยแพร่เควสแล้ว!");
      go("#/quest/" + quest.id);
    } catch (err) { toast(err.message, true); btn.disabled = false; }
  });
};

ROUTES.skills = async (el) => {
  document.title = "ต้นไม้สกิล — Amanah up";
  await refreshMe();
  const data = await api("/skills");
  const u = me.user;
  const prefMap = prefMapFrom(data.preferences);
  const unlockedSet = new Set(data.skills.filter((s) => s.unlocked).map((s) => s.id));
  const byCat = {};
  for (const s of data.skills) {
    if (!byCat[s.category]) byCat[s.category] = [];
    byCat[s.category].push(s);
  }
  const cols = Object.keys(byCat).map((cat) => {
    const nodes = byCat[cat].sort((x, y) => x.tier - y.tier).map((s) => {
      let cls = "node-locked";
      let action = "";
      let note = "";
      if (s.unlocked) {
        cls = "node-unlocked";
        note = '<small class="ok-note">✓ ปลดล็อกแล้ว</small>';
      } else {
        let can = true;
        if (u.level < s.req_level) { can = false; note = "ต้องเลเวล " + s.req_level; }
        else if (s.parent_id && !unlockedSet.has(s.parent_id)) { can = false; note = "ต้องปลดล็อกสกิลด้านบนก่อน"; }
        else if (u.skill_points < 1) { can = false; note = "แต้มสกิลไม่พอ (อัปเลเวลเพื่อรับเพิ่ม)"; }
        if (can) {
          cls = "node-available";
          action = '<button class="btn btn-primary btn-sm node-btn" data-unlock="' + s.id + '">ปลดล็อก (ใช้ 1 แต้ม)</button>';
          note = "พร้อมปลดล็อก";
        }
      }
      return '<div class="node ' + cls + '"><b>' + esc(s.name) + "</b><small>" + esc(s.description) + "</small>" +
        '<small class="muted">' + (note || "Tier " + s.tier) + "</small>" +
        '<div class="node-focus-row">' + focusToggleHtml(s.category, prefMap) + "</div>" + action + "</div>";
    }).join("");
    return '<div class="skill-col"><h4>' + SKILL_CATEGORY_LABEL[cat] + "</h4>" + nodes + "</div>";
  }).join("");
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ต้นไม้สกิล</h1>' +
    '<p class="page-sub">7 สายสกิล 21 สกิล ปลดล็อกทีละขั้นด้วยแต้มสกิลที่ได้จากการอัปเลเวล — กด Focus ON/OFF เพื่อจัดลำดับเควสที่แนะนำ</p></div>' +
    '<div class="page-actions"><span class="badge b-evidence" style="font-size:.9rem;padding:8px 18px">แต้มสกิล: ' + u.skill_points + " · เลเวล " + u.level + "</span></div></div>" +
    '<div class="panel dim-panel"><div class="dim-head"><span class="dim-icon">' + iconSvg("tree") + '</span><b>' + DIMENSION_INFO.skill.label + "</b></div>" +
    dimBarHtml(data.dimension) +
    '<p class="hint" style="margin-top:10px">EXP ของมิติสกิลมาจากเควสประเภท ทักษะ ที่ผ่านการตรวจ — แยกจาก XEN สมบูรณ์ (ปลดล็อกสกิลใช้แต้มสกิลจากการอัปเลเวล ไม่ใช้ XEN)</p></div>' +
    '<div class="skill-cols">' + cols + "</div>";
  el.querySelectorAll("[data-unlock]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/skills/" + btn.dataset.unlock + "/unlock", { method: "POST" });
        const nodeName = (btn.closest(".node") && btn.closest(".node").querySelector("b")) ? btn.closest(".node").querySelector("b").textContent : "";
        toast("ปลดล็อกสกิลสำเร็จ!");
        fxSkillUnlock(nodeName);
        await refreshMe();
        updateNav();
        ROUTES.skills(el);
      } catch (err) { toast(err.message, true); }
    });
  });
  bindFocusToggles(el, prefMap, () => ROUTES.skills(el));
};

ROUTES.profile = async (el) => {
  document.title = "โปรไฟล์ตัวละคร — Amanah up";
  await refreshMe();
  const u = me.user;
  const [profileData, publicData, progress] = await Promise.all([
    api("/profile"),
    api("/profiles/" + encodeURIComponent(u.username)),
    api("/me/progress"),
  ]);
  const p = profileData.profile || {};
  const account = profileData.account || {};
  const titles = profileData.titles || [];
  const draft = {
    display_name: p.display_name || u.display_name || "",
    username: p.username || u.username || "",
    bio: p.bio || "",
    avatar_url: p.avatar_url || "",
    visibility: ["public", "members_only", "private"].includes(p.visibility) ? p.visibility : "public",
    active_title_id: p.active_title_id ? String(p.active_title_id) : "",
    world_theme: normalizeProfileTheme(p.world_theme || u.world_theme),
  };

  const verifiedLabel = { verified: "ยืนยันแล้ว", pending: "รอตรวจสอบ", unverified: "ยังไม่ยืนยัน" };
  const verificationStatus = account.verification_status || (u.verified ? "verified" : "unverified");
  const gen = account.generation;
  const genText = gen
    ? "Gen " + gen.gen + " · " + gen.label + " (" + gen.min + "-" + gen.max + " ปี)"
    : "ยังไม่ระบุวันเกิด / ช่วงวัย";
  const emailText = account.email ? maskEmail(account.email) : "ยังไม่ได้ระบุอีเมล";
  const presetButtonsHtml = AVATAR_PRESETS.map((preset) =>
    '<button type="button" class="avatar-preset-btn' + (draft.avatar_url === "preset:" + preset.id ? " active" : "") +
    '" data-avatar-preset="' + preset.id + '" title="' + esc(preset.label) + '" aria-label="อวาตาร์ ' + esc(preset.label) + '">' +
    presetAvatarHtml(preset) + "<span>" + esc(preset.label) + "</span></button>"
  ).join("");
  const titleOptionsHtml = '<option value="">ไม่แสดงยศ</option>' + titles.map((t) =>
    '<option value="' + t.id + '"' + (String(draft.active_title_id) === String(t.id) ? " selected" : "") + ">" + esc(t.name) + "</option>"
  ).join("");
  const visibilityOptions = ["public", "members_only", "private"].map((v) =>
    '<option value="' + v + '"' + (draft.visibility === v ? " selected" : "") + ">" +
    esc(PROFILE_VISIBILITY_LABEL[v] || v) + " (" + v + ")</option>"
  ).join("");
  const themeButtonsHtml = PROFILE_THEMES.map(([code, label, desc]) =>
    '<button type="button" class="profile-theme-btn' + (draft.world_theme === code ? " active" : "") +
    '" data-profile-theme="' + code + '">' +
    '<span class="theme-swatch sw-' + code + '"></span>' +
    "<b>" + esc(label) + "</b><small>" + esc(desc) + "</small></button>"
  ).join("");

  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">โปรไฟล์ตัวละคร</h1>' +
    '<p class="page-sub">ปรับแต่งตัวตนสาธารณะของคุณ แยกข้อมูลส่วนตัวและความปลอดภัยอย่างชัดเจน</p></div>' +
    '<div class="page-actions">' + genPreviewControlHtml() +
    '<button type="button" class="btn btn-primary" id="profileTopSaveBtn">บันทึกโปรไฟล์</button>' +
    '<a class="btn btn-ghost" href="#/world">My World</a></div></div>' +
    genPreviewBannerHtml() +
    '<div class="profile-layout">' +
      '<section class="panel profile-editor">' +
        '<div class="panel-title">แก้ไขโปรไฟล์ตัวละคร <span class="badge b-ai">แก้ไขได้</span></div>' +
        '<div class="profile-avatar-editor">' +
          '<div class="profile-avatar-preview" id="profileAvatarPreview"></div>' +
          '<div class="profile-avatar-controls">' +
            '<b class="small">เลือกอวาตาร์ preset (8 แบบ)</b>' +
            '<div class="avatar-preset-grid" id="avatarPresetGrid">' + presetButtonsHtml + "</div>" +
            '<div class="avatar-upload-row">' +
              '<button type="button" class="btn btn-ghost btn-sm" id="avatarClearBtn">ใช้ตัวอักษรย่อ</button>' +
              '<label class="btn btn-ghost btn-sm avatar-upload-btn">อัปโหลดรูปภาพ<input type="file" id="avatarFileInput" accept="image/png,image/jpeg,image/webp" hidden></label>' +
            "</div>" +
            '<p class="hint">PNG / JPEG / WebP สูงสุด 2MB · แสดงตัวอย่างทันที (บีบอัดอัตโนมัติก่อนบันทึก)</p>' +
            '<div id="avatarUploadStatus" class="hint"></div>' +
          "</div>" +
        "</div>" +
        '<div class="profile-form-grid">' +
          '<div class="field"><label for="pfDisplayName">ชื่อที่แสดง (ไม่เกิน 32 ตัวอักษร)</label>' +
            '<input type="text" id="pfDisplayName" maxlength="32" value="' + esc(draft.display_name) + '" placeholder="ชื่อที่อยากให้คนอื่นเห็น"></div>' +
          '<div class="field"><label for="pfUsername">ชื่อผู้ใช้ (@handle)</label>' +
            '<div class="input-prefix-wrap"><span>@</span><input type="text" id="pfUsername" maxlength="20" value="' + esc(draft.username) +
            '" autocapitalize="none" spellcheck="false" placeholder="a-z 0-9 _"></div>' +
            '<div class="hint" id="usernameHint">a-z, 0-9 หรือ _ ยาว 3-20 ตัว</div></div>' +
          '<div class="field profile-field-wide"><label for="pfBio">แนะนำตัว (Bio) <span class="hint bio-counter" id="bioCounter">0/160</span></label>' +
            '<textarea id="pfBio" maxlength="160" rows="3" placeholder="เล่าสั้น ๆ ว่าคุณเป็นนักผจญภัยแบบไหน">' + esc(draft.bio) + "</textarea></div>" +
          '<div class="field"><label for="pfTitle">ยศที่แสดง (เฉพาะยศที่ปลดล็อก)</label>' +
            '<select id="pfTitle">' + titleOptionsHtml + "</select>" +
            (titles.length ? '<div class="hint">พบยศที่ปลดล็อกแล้ว ' + titles.length + " รายการ</div>" : '<div class="hint">ยังไม่มียศที่ปลดล็อก</div>') + "</div>" +
          '<div class="field"><label for="pfVisibility">การมองเห็นโปรไฟล์</label>' +
            '<select id="pfVisibility">' + visibilityOptions + "</select></div>" +
          '<div class="field profile-field-wide"><label>ธีมสีหน้าเว็บ</label>' +
            '<div class="profile-theme-grid" id="profileThemeGrid">' + themeButtonsHtml + "</div></div>" +
          '<div class="field profile-field-wide"><label>โหมดการแสดงผล (Light / Dark)</label>' +
            '<div class="profile-mode-row"><span class="hint">สลับโหมดสว่าง/มืด แยกจากธีมสี accent โดยสิ้นเชิง</span>' +
            '<button type="button" class="mode-toggle" id="profileModeToggle" aria-label="สลับโหมดสี"></button></div></div>' +
        "</div>" +
        '<div class="profile-form-actions">' +
          '<button type="button" class="btn btn-primary btn-lg" id="profileSaveBtn">บันทึกโปรไฟล์</button>' +
          '<button type="button" class="btn btn-ghost" id="profileResetBtn">คืนค่าเดิม</button>' +
          '<span class="hint">EXP เลเวล XEN สถานะยืนยันตัวตน และสิทธิ์ผู้ใช้ เป็นข้อมูลอ่านอย่างเดียว แก้จากหน้านี้ไม่ได้</span>' +
        "</div>" +
        '<div id="profileFormMsg" class="purchase-msg"></div>' +
      "</section>" +
      '<section class="panel profile-preview-panel">' +
        '<div class="panel-title">Public Profile Preview <span class="badge b-ai">สิ่งที่คนอื่นเห็น</span></div>' +
        '<div id="profilePreview"></div>' +
      "</section>" +
    "</div>" +
    '<section class="panel profile-private-card">' +
      '<div class="panel-title">บัญชีส่วนตัว &amp; ความปลอดภัย <span class="badge s-approved">เห็นเฉพาะคุณ</span></div>' +
      '<div class="profile-private-grid">' +
        '<div class="profile-private-item"><span>อีเมล (แสดงแบบปิดบางส่วน)</span><b>' + esc(emailText) + "</b></div>" +
        '<div class="profile-private-item"><span>สถานะยืนยันตัวตน</span><b>' + esc(verifiedLabel[verificationStatus] || verificationStatus) + "</b></div>" +
        '<div class="profile-private-item"><span>ช่วงวัย / Gen <em class="readonly-tag">อ่านอย่างเดียว</em></span><b>' + esc(genText) + "</b></div>" +
        '<div class="profile-private-item"><span>สิทธิ์ผู้ใช้ <em class="readonly-tag">อ่านอย่างเดียว</em></span><b>' + ((account.role || u.role) === "admin" ? "แอดมิน" : "ผู้ใช้") + "</b></div>" +
        '<div class="profile-private-item"><span>Level / EXP <em class="readonly-tag">อ่านอย่างเดียว</em></span><b>LV ' + esc(account.level ?? u.level) + " · " + fmtN(account.exp ?? u.exp) + " EXP</b></div>" +
        '<div class="profile-private-item"><span>สถานะความปลอดภัยบัญชี</span><b>' +
          (account.security && account.security.password_configured ? "ตั้งรหัสผ่านแล้ว" : "ยังไม่มีรหัสผ่าน") +
          " · บัญชี " + esc((account.security && account.security.account_status) || "active") +
          (u.verified ? " · ยืนยันตัวตนแล้ว ✓" : " · ยังไม่ยืนยันตัวตน") + "</b></div>" +
      "</div>" +
      '<a class="profile-wallet-shortcut" href="#/wallet">' +
        '<span class="profile-wallet-label">กระเป๋า XEN (แยกจาก EXP)</span>' +
        '<b>◈ ' + fmtN(account.xen ?? u.xen) + " " + CURRENCY + "</b>" +
        '<span class="profile-wallet-go">ไปที่กระเป๋า XEN →</span></a>' +
      '<p class="hint" style="margin-top:10px">ข้อมูลช่วงวัย/Gen และอีเมลไม่ถูกส่งออกในโปรไฟล์สาธารณะ — แสดงเฉพาะคุณเท่านั้น</p>' +
    "</section>" +
    '<h2 class="dash-sec">ความก้าวหน้าของคุณ</h2>' +
    '<div class="dim-grid">' +
    (() => {
      const cardExtra = {
        global_rank: me.global_rank,
        unlocked_skills: progress.extra.skill.unlocked_skills,
        skill_points: progress.extra.skill.skill_points,
        achievement: progress.extra.achievement,
        approved_learning_quests: progress.extra.learning.approved_learning_quests,
      };
      return DIMENSION_ORDER.map((k) => dimensionCardHtml(k, progress.dimensions[k], cardExtra, u)).join("");
    })() +
    "</div>";
  bindGenPreviewControls(el);
  syncModeUI();

  const qs = (sel) => el.querySelector(sel);
  const avatarPreview = qs("#profileAvatarPreview");
  const previewBox = qs("#profilePreview");
  const displayInput = qs("#pfDisplayName");
  const usernameInput = qs("#pfUsername");
  const usernameHint = qs("#usernameHint");
  const bioInput = qs("#pfBio");
  const bioCounter = qs("#bioCounter");
  const titleSelect = qs("#pfTitle");
  const visibilitySelect = qs("#pfVisibility");
  const saveBtn = qs("#profileSaveBtn");
  const formMsg = qs("#profileFormMsg");
  const uploadStatus = qs("#avatarUploadStatus");

  const renderAvatarPreview = () => {
    if (avatarPreview) avatarPreview.innerHTML = avatarHtml(draft.display_name, draft.avatar_url);
  };

  const renderPublicPreview = () => {
    if (!previewBox) return;
    const previewName = draft.display_name.trim() || "ยังไม่มีชื่อที่แสดง";
    const verified = !!(publicData.verified || u.verified);
    previewBox.innerHTML =
      '<div class="profile-preview-hero">' +
        '<div class="profile-preview-avatar">' + avatarHtml(previewName, draft.avatar_url) + "</div>" +
        '<div class="profile-preview-id">' +
          '<div class="profile-preview-name">' + esc(previewName) +
            (verified ? ' <span class="badge b-easy" title="ผ่านการยืนยันตัวตนแล้ว">✓ ยืนยันแล้ว</span>' : "") + "</div>" +
          '<div class="profile-preview-handle">' + esc(PROFILE_VISIBILITY_LABEL[draft.visibility] || draft.visibility) + "</div>" +
        "</div>" +
      "</div>" +
      '<div class="privacy-note">หน้าสาธารณะแสดงเฉพาะชื่อเล่นและสถานะยืนยันตัวตนเท่านั้น — ซ่อนชื่อผู้ใช้ ประวัติ และข้อมูลส่วนตัวอื่น ๆ</div>';
  };

  const updateBioCounter = () => {
    if (bioCounter) bioCounter.textContent = Array.from(bioInput.value || "").length + "/160";
  };
  const validateUsername = (value) => /^[a-z0-9_]{3,20}$/.test(value);
  const updateUsernameHint = () => {
    const ok = validateUsername(usernameInput.value.trim());
    if (usernameHint) {
      usernameHint.textContent = ok ? "✓ รูปแบบชื่อผู้ใช้ถูกต้อง" : "a-z, 0-9 หรือ _ ยาว 3-20 ตัว";
      usernameHint.className = "hint" + (ok ? " ok-text" : "");
    }
  };

  renderAvatarPreview();
  renderPublicPreview();
  updateBioCounter();
  updateUsernameHint();
  document.body.dataset.theme = draft.world_theme;
  const profileModeToggle = qs("#profileModeToggle");
  if (profileModeToggle) profileModeToggle.addEventListener("click", toggleDisplayMode);

  displayInput.addEventListener("input", () => {
    draft.display_name = displayInput.value;
    renderAvatarPreview();
    renderPublicPreview();
  });
  usernameInput.addEventListener("input", () => {
    draft.username = usernameInput.value;
    updateUsernameHint();
    renderPublicPreview();
  });
  bioInput.addEventListener("input", () => {
    draft.bio = bioInput.value;
    updateBioCounter();
    renderPublicPreview();
  });
  titleSelect.addEventListener("change", () => {
    draft.active_title_id = titleSelect.value;
    renderPublicPreview();
  });
  visibilitySelect.addEventListener("change", () => {
    draft.visibility = visibilitySelect.value;
    renderPublicPreview();
  });

  el.querySelectorAll("[data-avatar-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      draft.avatar_url = "preset:" + btn.dataset.avatarPreset;
      el.querySelectorAll("[data-avatar-preset]").forEach((b) => b.classList.toggle("active", b === btn));
      if (uploadStatus) uploadStatus.textContent = "";
      renderAvatarPreview();
      renderPublicPreview();
    });
  });
  qs("#avatarClearBtn").addEventListener("click", () => {
    draft.avatar_url = "";
    el.querySelectorAll("[data-avatar-preset]").forEach((b) => b.classList.remove("active"));
    if (uploadStatus) uploadStatus.textContent = "ใช้ตัวอักษรย่อของชื่อเป็นอวาตาร์";
    renderAvatarPreview();
    renderPublicPreview();
  });

  const fileInput = qs("#avatarFileInput");
  fileInput.addEventListener("change", () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(file.type)) {
      toast("รองรับเฉพาะไฟล์ PNG, JPEG หรือ WebP เท่านั้น", true);
      fileInput.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast("รูปภาพต้องมีขนาดไม่เกิน 2MB", true);
      fileInput.value = "";
      return;
    }
    if (typeof FileReader === "undefined") {
      toast("เบราว์เซอร์นี้ไม่รองรับการอัปโหลดรูปภาพ", true);
      return;
    }
    if (uploadStatus) uploadStatus.textContent = "กำลังอ่านไฟล์ " + file.name + "...";
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || "");
      draft.avatar_url = rawUrl;
      el.querySelectorAll("[data-avatar-preset]").forEach((b) => b.classList.remove("active"));
      renderAvatarPreview();
      renderPublicPreview();
      if (uploadStatus) uploadStatus.textContent = "ตัวอย่างรูป: " + file.name + " (บันทึกเพื่อใช้งานจริง)";
      compressImageDataUrl(rawUrl).then((compressed) => {
        if (draft.avatar_url === rawUrl) {
          draft.avatar_url = compressed;
          renderAvatarPreview();
          renderPublicPreview();
        }
      });
    };
    reader.onerror = () => {
      toast("อ่านไฟล์รูปภาพไม่สำเร็จ", true);
      if (uploadStatus) uploadStatus.textContent = "";
    };
    reader.readAsDataURL(file);
  });

  el.querySelectorAll("[data-profile-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      draft.world_theme = btn.dataset.profileTheme;
      el.querySelectorAll("[data-profile-theme]").forEach((b) => b.classList.toggle("active", b === btn));
      flashThemeTransition();
      document.body.dataset.theme = draft.world_theme;
      renderPublicPreview();
    });
  });

  qs("#profileResetBtn").addEventListener("click", () => {
    ROUTES.profile(el);
  });

  const saveProfile = async () => {
    const displayName = displayInput.value.trim();
    const username = usernameInput.value.trim();
    const bio = bioInput.value.trim();
    const fail = (message) => {
      formMsg.innerHTML = '<div class="ai-note warn">' + esc(message) + "</div>";
      toast(message, true);
    };
    if (!displayName) return fail("กรุณาใส่ชื่อที่แสดงก่อนบันทึก");
    if (Array.from(displayName).length > 32) return fail("ชื่อที่แสดงต้องไม่เกิน 32 ตัวอักษร");
    if (!validateUsername(username)) return fail("ชื่อผู้ใช้ต้องเป็น a-z, 0-9 หรือ _ ความยาว 3-20 ตัว");
    if (Array.from(bio).length > 160) return fail("แนะนำตัวต้องไม่เกิน 160 ตัวอักษร");
    if (draft.avatar_url && draft.avatar_url.length > 790000) return fail("รูปอวาตาร์ใหญ่เกินไป กรุณาเลือกรูปที่เล็กลง");
    saveBtn.disabled = true;
    const topSaveBtn = qs("#profileTopSaveBtn");
    if (topSaveBtn) topSaveBtn.disabled = true;
    formMsg.innerHTML = "";
    try {
      await api("/profile", {
        method: "PUT",
        body: {
          display_name: displayName,
          username,
          bio,
          avatar_url: draft.avatar_url,
          visibility: draft.visibility,
          world_theme: draft.world_theme,
          active_title_id: draft.active_title_id ? Number(draft.active_title_id) : null,
        },
      });
      await refreshMe();
      updateNav();
      toast("บันทึกโปรไฟล์เรียบร้อยแล้ว");
      ROUTES.profile(el);
    } catch (err) {
      saveBtn.disabled = false;
      if (topSaveBtn) topSaveBtn.disabled = false;
      formMsg.innerHTML = '<div class="ai-note warn">' + esc(err.message) + "</div>";
      toast(err.message, true);
    }
  };
  saveBtn.addEventListener("click", saveProfile);
  const topSave = qs("#profileTopSaveBtn");
  if (topSave) topSave.addEventListener("click", saveProfile);
};

ROUTES.companion = async (el) => {
  document.title = "Nova AI (เดโม) — Amanah up";
  const history = await api("/companion");
  const quickQs = ["แนะนำเควสหน่อย", "สกิลไหนปลดล็อกได้บ้าง", "ทำยังไงให้มี XEN", "อยากขายคอร์สต้องทำยังไง", "กติกาการยืนยันเควส"];
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">Nova AI (เดโม)</h1>' +
    '<p class="page-sub">ผู้ช่วยตอบคำถามตามกฎอัตโนมัติ — ไม่ได้เรียกใช้บริการ AI ภายนอก</p></div></div>' +
    '<div class="grid-2"><div class="panel">' +
    '<div class="chat-box" id="chatBox">' +
    (history.length
      ? history.map((m) =>
        '<div class="msg ' + (m.sender === "user" ? "msg-user" : "msg-nova") + '">' +
        (m.sender === "nova" ? '<span class="agent-tag">' + (AGENT_LABEL[m.agent] || "Nova AI (เดโม)") + "</span>" : "") +
        esc(m.content) + "</div>"
      ).join("")
      : '<div class="msg msg-nova"><span class="agent-tag">Nova AI (เดโม)</span>สวัสดี ฉันคือ Nova AI (เดโม) พิมพ์ถามอะไรก็ได้ หรือกดคำถามด้านล่างเลย</div>') +
    "</div>" +
    '<div class="chip-row">' + quickQs.map((q) => '<button class="chip" data-q="' + esc(q) + '">' + esc(q) + "</button>").join("") + "</div>" +
    '<div class="chat-input-row"><input type="text" id="chatInput" placeholder="พิมพ์ข้อความถึง Nova AI (เดโม)..." maxlength="500">' +
    '<button class="btn btn-primary" id="chatSend">ส่ง</button></div></div>' +
    '<div class="panel"><div class="panel-title">Nova AI (เดโม) · 9 หมวดคำตอบ</div>' +
    '<p class="small muted" style="margin-bottom:12px">ข้อความของคุณจะถูกจับคู่กับกฎอัตโนมัติใน 9 หมวดคำตอบ โดยใช้ข้อมูลบัญชีของคุณเท่าที่ระบบแสดงผลอยู่แล้ว</p>' +
    '<div class="chip-row">' + Object.values(AGENT_LABEL).map((a) => '<span class="chip" style="cursor:default">' + a + "</span>").join("") + "</div>" +
    '<hr class="divider"><div class="ai-note"><b>หมายเหตุ:</b> Nova AI เป็นระบบจำลอง (เดโม) ที่ทำงานด้วยกฎอัตโนมัติภายในแพลตฟอร์ม ไม่ได้เรียกใช้บริการ AI ภายนอก</div></div></div>';
  const box = el.querySelector("#chatBox");
  box.scrollTop = box.scrollHeight;
  async function send(text) {
    if (!text.trim()) return;
    box.insertAdjacentHTML("beforeend", '<div class="msg msg-user">' + esc(text) + "</div>");
    box.scrollTop = box.scrollHeight;
    el.querySelector("#chatInput").value = "";
    try {
      const r = await api("/companion", { method: "POST", body: { message: text } });
      box.insertAdjacentHTML(
        "beforeend",
        '<div class="msg msg-nova"><span class="agent-tag">' + (AGENT_LABEL[r.agent] || "Nova") + "</span>" + esc(r.content) + "</div>"
      );
      box.scrollTop = box.scrollHeight;
    } catch (err) {
      toast(err.message, true);
    }
  }
  el.querySelector("#chatSend").addEventListener("click", () => send(el.querySelector("#chatInput").value));
  el.querySelector("#chatInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") send(el.querySelector("#chatInput").value);
  });
  el.querySelectorAll("[data-q]").forEach((chip) => {
    chip.addEventListener("click", () => send(chip.dataset.q));
  });
};

ROUTES.world = async (el) => {
  document.title = "My World — Amanah up";
  await refreshMe();
  const u = me.user;
  const [skills, achievements] = await Promise.all([api("/skills"), api("/achievements")]);
  const mySkills = skills.skills.filter((s) => s.unlocked);
  const earned = achievements.filter((a) => a.earned_at);
  const days = Math.max(0, Math.floor((Date.now() - new Date(u.created_at.replace(" ", "T") + "Z").getTime()) / 86400000));
  const themes = [
    ["sapphire", "Sapphire", "น้ำเงินพรีเมียม · ค่าเริ่มต้น"],
    ["emerald", "Emerald", "เขียวสงบ มีเสน่ห์"],
    ["copper", "Copper", "ทองแดงอบอุ่น หรูหรา"],
  ];
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">My World</h1>' +
    '<p class="page-sub">โลกดิจิทัลส่วนตัวที่สะท้อนการเติบโตของคุณ</p></div></div>' +
    '<div class="grid-2"><div class="panel" style="text-align:center">' +
    '<div style="font-size:3.4rem;font-weight:800;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;line-height:1.2">LV ' + u.level + "</div>" +
    expBarHtml(u.exp, me.next_level_exp) +
    '<p class="muted small" style="margin-top:12px">นักผจญภัยด่านที่ ' + days + " · สกิล " + mySkills.length + "/21 · ความสำเร็จ " + earned.length + "/" + achievements.length + "</p>" +
    '<hr class="divider"><div class="quick-grid">' +
    '<div class="stat-mini"><span>' + CURRENCY + '</span><b>◈ ' + fmtN(u.xen) + "</b></div>" +
    '<div class="stat-mini"><span>อันดับ</span><b>#' + me.global_rank + "</b></div>" +
    '<div class="stat-mini"><span>เพื่อน</span><b>' + me.friends + "</b></div></div></div>" +
    '<div class="panel"><div class="panel-title">ธีมของโลก (เปลี่ยนสีทั้งเว็บได้)</div>' +
    '<div class="theme-cards">' +
    themes.map((t) =>
      '<button class="theme-card' + (u.world_theme === t[0] ? " active" : "") + '" data-theme="' + t[0] + '">' +
      '<span class="theme-swatch sw-' + t[0] + '"></span><b>' + t[1] + "</b><br><small class='muted'>" + t[2] + "</small></button>"
    ).join("") + "</div></div></div>" +
    '<div class="panel" style="margin-top:18px"><div class="panel-title">หอเกียรติยศของฉัน</div>' +
    (earned.length
      ? '<div class="ach-grid">' + earned.map((a) =>
        '<div class="ach-card earned"><b>' + iconSvg("trophy") + " " + esc(a.name) + "</b><small>" + esc(a.description) + "</small>" +
        '<div class="ach-when">ได้รับเมื่อ ' + fmtDT(a.earned_at) + "</div></div>"
      ).join("") + "</div>"
      : '<div class="empty">ยังไม่มีความสำเร็จ หอเกียรติยศกำลังรอผลงานชิ้นแรกของคุณ</div>') + "</div>" +
    (mySkills.length
      ? '<div class="panel"><div class="panel-title">กลุ่มดาวแห่งสกิล</div><div class="chip-row">' +
        mySkills.map((s) => '<span class="chip active" style="cursor:default">' + esc(s.name) + "</span>").join("") + "</div></div>"
      : "");
  el.querySelectorAll(".theme-card").forEach((card) => {
    card.addEventListener("click", async () => {
      try {
        await api("/me", { method: "PUT", body: { world_theme: card.dataset.theme } });
        await refreshMe();
        toast("เปลี่ยนสีเน้นแล้ว");
        ROUTES.world(el);
      } catch (err) { toast(err.message, true); }
    });
  });
};

const cs = { section: "feed", feed: "foryou", type: "", forum: "all", page: 1, posts: [], more: false, editing: null, openComments: null, draft: null, groupDomain: null, openGroup: null, createOpen: false };

function freshDraft() {
  return { type: "general", title: "", content: "", category: "life", tags: "", media_url: "", poll_options: "", visibility: "public" };
}

function collectDraft() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl || !mainEl.querySelector("#cpTitle")) return;
  const d = cs.draft || freshDraft();
  d.title = mainEl.querySelector("#cpTitle").value;
  d.content = mainEl.querySelector("#cpContent").value;
  d.category = mainEl.querySelector("#cpCategory").value;
  d.tags = mainEl.querySelector("#cpTags").value;
  d.media_url = mainEl.querySelector("#cpMedia").value;
  d.visibility = mainEl.querySelector("#cpVisibility").value;
  const pollEl = mainEl.querySelector("#cpPoll");
  if (pollEl) d.poll_options = pollEl.value;
  cs.draft = d;
}

function communityNavHtml() {
  return COMMUNITY_SECTIONS.map((s) =>
    '<button class="c-nav-btn' + (cs.section === s[0] ? " active" : "") + '" data-cact="section" data-section="' + s[0] + '">' +
    '<span class="cn-emoji">' + iconSvg(s[2]) + '</span><span>' + s[1] + "</span></button>"
  ).join("");
}

function updateCommunityNav() {
  const navEl = document.getElementById("cNav");
  if (navEl) navEl.innerHTML = communityNavHtml();
}

function createPanelHtml(d) {
  const titleReq = POST_TITLE_REQUIRED.includes(d.type);
  return '<div class="panel create-post" id="createPanel">' +
    '<div class="panel-title">' + (cs.editing ? "แก้ไขโพสต์ #" + cs.editing : "สร้างโพสต์") + "</div>" +
    '<div class="type-chips">' + CREATE_TYPES.map((t) =>
      '<button type="button" class="type-chip' + (d.type === t[0] ? " active" : "") + '" data-cact="typeselect" data-type="' + t[0] + '">' + iconSvg(t[2]) + " " + t[1] + "</button>").join("") + "</div>" +
    '<div class="field"><label>หัวข้อ' + (titleReq ? " (จำเป็น)" : " (ไม่บังคับ)") + '</label><input type="text" id="cpTitle" maxlength="160" value="' + esc(d.title) + '" placeholder="' + (TITLE_PLACEHOLDER[d.type] || "ตั้งหัวข้อให้โดดใจ") + '"></div>' +
    '<div class="field"><label>เนื้อหา</label><textarea id="cpContent" rows="4" maxlength="2000" placeholder="เล่าเรื่องราว ความคิดเห็น หรือประสบการณ์ของคุณ...">' + esc(d.content) + "</textarea></div>" +
    '<div class="field"><label>หมวดหมู่</label><select id="cpCategory">' + Object.keys(CATEGORY_LABEL).map((c) =>
      '<option value="' + c + '"' + (d.category === c ? " selected" : "") + ">" + CATEGORY_LABEL[c] + "</option>").join("") + "</select></div>" +
    '<div class="field"><label>แท็ก (ไม่บังคับ)</label><input type="text" id="cpTags" maxlength="150" value="' + esc(d.tags) + '" placeholder="คั่นด้วยลูกน้ำ เช่น reading,code"></div>' +
    '<div class="field"><label>ลิงก์รูปหรือวิดีโอ (ไม่บังคับ)</label><input type="text" id="cpMedia" maxlength="500" value="' + esc(d.media_url) + '" placeholder="https://..."></div>' +
    '<div class="field"><label>ใครเห็นโพสต์นี้ได้บ้าง</label><select id="cpVisibility">' + Object.keys(VISIBILITY_LABEL).map((v) =>
      '<option value="' + v + '"' + (d.visibility === v ? " selected" : "") + ">" + VISIBILITY_LABEL[v] + "</option>").join("") + "</select></div>" +
    (d.type === "poll" ? '<div class="field"><label>ตัวเลือกโพลล์ (1 บรรทัด = 1 ตัวเลือก)</label><textarea id="cpPoll" rows="4" maxlength="500" placeholder="เช้าตรู่&#10;ช่วงพักกลางวัน&#10;ก่อนนอน">' + esc(d.poll_options) + "</textarea></div>" : "") +
    '<div class="inline-actions" style="margin-top:16px">' +
    '<button class="btn btn-primary" data-cact="create">' + (cs.editing ? "บันทึกการแก้ไข" : "โพสต์เลย!") + "</button>" +
    (cs.editing ? '<button class="btn btn-ghost" data-cact="canceledit">ยกเลิก</button>' : "") +
    "</div></div>";
}

function feedBarHtml() {
  return '<div class="feed-bar"><div class="feed-tabs">' +
    FEED_FILTERS.map((f) =>
      '<button class="feed-tab' + (cs.feed === f[0] ? " active" : "") + '" data-cact="feed" data-feed="' + f[0] + '">' + f[1] + "</button>").join("") +
    '</div><select id="feedType" class="feed-type-sel">' +
    '<option value="">ทุกประเภท</option>' +
    CREATE_TYPES.map((t) => '<option value="' + t[0] + '"' + (cs.type === t[0] ? " selected" : "") + ">" + t[1] + "</option>").join("") +
    "</select></div>";
}

function skeletonHtml(n) {
  let out = "";
  for (let i = 0; i < n; i++) {
    out += '<div class="post-card"><div class="skel-row" style="width:38%"></div><div class="skel-row" style="width:92%"></div><div class="skel-row" style="width:70%;margin-bottom:0"></div></div>';
  }
  return out;
}

function pollHtml(p) {
  if (p.type !== "poll" || !p.poll_options.length) return "";
  const counts = p.poll_counts || {};
  const total = Object.keys(counts).reduce((a, k) => a + Number(counts[k]), 0);
  const rows = p.poll_options.map((opt, i) => {
    const c = Number(counts[String(i)] || 0);
    const pct = total ? Math.round((c / total) * 100) : 0;
    const inner = '<span class="fill" style="width:' + pct + '%"></span><span class="txt"><span>' + esc(opt) + '</span><span class="muted">' + pct + "%</span></span>";
    return p.my_poll_vote === null
      ? '<button class="poll-opt" data-cact="pollopt" data-post="' + p.id + '" data-option="' + i + '">' + inner + "</button>"
      : '<div class="poll-opt' + (p.my_poll_vote === i ? " mine" : "") + '">' + inner + "</div>";
  }).join("");
  return '<div class="poll-box"><small class="muted">' +
    (p.my_poll_vote === null ? "เลือกโหวตได้ 1 ตัวเลือก" : "คุณโหวตแล้ว · ทั้งหมด " + total + " โหวต") +
    "</small>" + rows + "</div>";
}

function commentInputHtml(pid) {
  return '<div class="chat-input-row" style="margin-top:10px"><input type="text" id="ci-' + pid + '" placeholder="เขียนคอมเมนต์..." maxlength="300">' +
    '<button class="btn btn-primary btn-sm" data-cact="send" data-post="' + pid + '">ส่ง</button></div>';
}

function commentTreeHtml(comments, parentId, depth) {
  return comments
    .filter((c) => (c.parent_id || 0) === (parentId || 0))
    .map((c) =>
      '<div class="comment' + (depth > 0 ? " nested" : "") + '" data-comment="' + c.id + '">' +
      '<div class="comment-head"><b>' + esc(c.display_name) + '</b><small class="muted">LV ' + c.level + " · " + fmtDT(c.created_at) + "</small>" +
      (c.status === "pending" ? ' <span class="badge s-submitted">รอตรวจ</span>' : c.status === "rejected" ? ' <span class="badge s-rejected">ไม่ผ่าน</span>' : "") + "</div>" +
      '<div class="comment-text">' + esc(c.content) + "</div>" +
      '<button class="ca-link" data-cact="reply" data-comment="' + c.id + '" data-post="' + c.post_id + '">ตอบกลับ</button>' +
      '<div class="reply-box" id="rb-' + c.id + '" hidden><div class="chat-input-row" style="margin-top:8px"><input type="text" id="ri-' + c.id + '" maxlength="300" placeholder="ตอบกลับ ' + esc(c.display_name) + '..."><button class="btn btn-primary btn-sm" data-cact="sendreply" data-comment="' + c.id + '" data-post="' + c.post_id + '">ส่ง</button></div></div>' +
      commentTreeHtml(comments, c.id, depth + 1) +
      "</div>"
    ).join("");
}

function postCardHtml(p, comments) {
  const mine = me && p.user_id === me.user.id;
  const zoneOpen = comments != null;
  const chips =
    '<div class="post-chips">' +
    '<span class="ptype-chip">' + postTypeIcon(p.type) + " " + (POST_TYPE_LABEL[p.type] || p.type) + "</span>" +
    '<span class="cat-chip">' + (CATEGORY_LABEL[p.category] || p.category) + "</span>" +
    (p.status === "pending" ? '<span class="pin-chip mod-pending">รออนุมัติ</span>' : p.status === "rejected" ? '<span class="pin-chip mod-rejected">ไม่ผ่านการตรวจ</span>' : "") +
    (p.pinned ? '<span class="pin-chip">ปักหมุด</span>' : "") +
    (p.visibility !== "public" ? '<span class="vis-chip">' + iconSvg("lock") + " " + (VISIBILITY_LABEL[p.visibility] || p.visibility) + "</span>" : "") +
    "</div>";
  const head =
    '<div class="post-head">' + avatarHtml(p.display_name) +
    "<div><b>" + esc(p.display_name) + '</b><br><small>LV ' + p.level + " · " + fmtDT(p.created_at) + (p.edited_at ? " · แก้ไขแล้ว" : "") + "</small></div>" +
    '<div class="post-head-side">' +
    (mine
      ? '<button class="ca-link" data-cact="edit" data-post="' + p.id + '">แก้ไข</button>' +
        '<button class="ca-link danger" data-cact="del" data-post="' + p.id + '">ลบ</button>'
      : p.following_author
        ? ""
        : '<button class="btn btn-ghost btn-sm" data-cact="follow" data-user="' + p.user_id + '" data-post="' + p.id + '">+ ติดตาม</button>') +
    "</div></div>";
  const mediaHtml = p.media_url
    ? (p.type === "video" || /\.(mp4|webm|ogv|mov)(\?|#|$)/i.test(p.media_url)
      ? '<div class="post-media"><video src="' + esc(p.media_url) + '" controls playsinline preload="metadata"></video></div>'
      : '<div class="post-media"><img src="' + esc(p.media_url) + '" alt="สื่อประกอบโพสต์" loading="lazy"></div>')
    : "";
  const tagHtml = p.tags && p.tags.length
    ? '<div class="post-tags">' + p.tags.map((t) => '<span class="tag-chip">#' + esc(t) + "</span>").join("") + "</div>"
    : "";
  const reactBar =
    '<div class="react-bar">' + REACTIONS.map((r) =>
      '<button class="react-btn' + (p.my_reaction === r.k ? " mine" : "") + '" data-cact="react" data-post="' + p.id + '" data-rtype="' + r.k + '" title="' + r.l + '">' +
      iconSvg(r.icon) + '<span>' + (p.reaction_counts[r.k] || 0) + "</span></button>").join("") + "</div>";
  const voteHtml = VOTE_TYPES.includes(p.type)
    ? '<div class="vote-box">' +
      '<button class="vote-btn up' + (p.my_vote === 1 ? " mine" : "") + '" data-cact="vote" data-post="' + p.id + '" data-value="1" title="เห็นด้วย">▲</button>' +
      "<b>" + (p.upvotes - p.downvotes) + "</b>" +
      '<button class="vote-btn down' + (p.my_vote === -1 ? " mine" : "") + '" data-cact="vote" data-post="' + p.id + '" data-value="-1" title="ไม่เห็นด้วย">▼</button></div>'
    : "";
  const actions =
    '<div class="post-actions">' + reactBar +
    '<button class="pa-btn" data-cact="comment" data-post="' + p.id + '">' + iconSvg("chat") + " " + p.comment_count + "</button>" +
    voteHtml +
    '<button class="pa-btn' + (p.my_bookmark ? " saved" : "") + '" data-cact="bookmark" data-post="' + p.id + '" title="เก็บโพสต์">' + iconSvg("bookmark") + " เก็บ</button>" +
    '<button class="pa-btn" data-cact="share" data-post="' + p.id + '" title="แชร์">' + iconSvg("send") + " แชร์</button></div>";
  const zone =
    '<div class="comments-zone" data-postzone="' + p.id + '"' + (zoneOpen ? "" : " hidden") + ">" +
    (zoneOpen ? commentTreeHtml(comments, null, 0) + commentInputHtml(p.id) : "") + "</div>";
  return '<div class="post-card" data-post="' + p.id + '">' + chips + head +
    (p.title ? '<h4 class="post-title">' + esc(p.title) + "</h4>" : "") +
    '<div class="post-body">' + esc(p.content) + "</div>" +
    mediaHtml + pollHtml(p) + tagHtml + actions + zone + "</div>";
}

function placeholderHtml(key) {
  const map = {
    showcase: { icon: "trophy", title: "Showcase ผลงาน", desc: "พื้นที่จัดแสดงความสำเร็จส่วนตัว — ดึงเควสที่ผ่าน สกิลที่ปลดล็อก ความสำเร็จ และผลงานจากบัญชีจริงของคุณมาจัดแสดง โดยคุณเลือกเองว่าจะแชร์อะไร", hint: "ยังไม่เปิดใช้งานในเวอร์ชันนี้", cta: "" },
    challenges: { icon: "flame", title: "ชาเลนจ์ชุมชน", desc: "กิจกรรมแข่งขันรายสัปดาห์ รายเดือน และเป้าหมายกลุ่ม — ผูกกับระบบเควสเดิมของ Amanah up พร้อมการอนุมัติแบบเดียวกัน", hint: "ยังไม่เปิดใช้งานในเวอร์ชันนี้", cta: "" },
  };
  const m = map[key] || { icon: "clock", title: "เร็ว ๆ นี้", desc: "", hint: "", cta: "" };
  return '<div class="panel"><div class="ph-box">' +
    '<div class="ph-icon">' + iconSvg(m.icon) + "</div>" +
    '<h3 class="ph-title">' + m.title + "</h3>" +
    '<p class="ph-desc">' + m.desc + "</p>" +
    '<div class="ai-note">' + m.hint + "</div>" +
    (m.cta ? '<button class="btn btn-primary" data-cact="section" data-section="feed" style="margin-top:14px">' + m.cta + "</button>" : "") +
    "</div></div>";
}

function renderFeedRows() {
  const rowsEl = document.getElementById("feedRows");
  if (!rowsEl) return;
  rowsEl.innerHTML = cs.posts.length
    ? cs.posts.map((p) => postCardHtml(p)).join("") +
      (cs.more ? '<button class="btn btn-ghost load-more" data-cact="more">โหลดโพสต์เพิ่ม</button>' : "")
    : '<div class="empty">ยังไม่มีโพสต์ในฟีดนี้ เป็นคนแรกที่แชร์เรื่องราวสิ</div>';
}

async function fetchFeed(append) {
  const rowsEl = document.getElementById("feedRows");
  if (!rowsEl) return;
  if (!append) {
    cs.page = 1;
    cs.posts = [];
    rowsEl.innerHTML = skeletonHtml(3);
  }
  const params = new URLSearchParams({ feed: cs.feed, page: String(cs.page), limit: "10" });
  if (cs.type) params.set("type", cs.type);
  const rows = await api("/posts?" + params.toString());
  cs.posts = append ? cs.posts.concat(rows) : rows;
  cs.more = rows.length >= 10;
  renderFeedRows();
  if (cs.openComments && cs.posts.some((p) => p.id === cs.openComments)) {
    await hydrateComments(cs.openComments);
  }
}

async function renderFeedMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  const d = cs.draft || (cs.draft = freshDraft());
  const createHtml = cs.createOpen || cs.editing
    ? createPanelHtml(d)
    : '<div class="panel create-toggle"><div><b>แชร์เรื่องราวกับชุมชน</b><div class="hint">เขียนโพสต์ ถามคำถาม หรือแชร์ผลงานของคุณ</div></div>' +
      '<button class="btn btn-primary" type="button" data-cact="opencreate">+ สร้างโพสต์</button></div>';
  mainEl.innerHTML = createHtml + feedBarHtml() + '<div class="item-rows" id="feedRows">' + skeletonHtml(3) + "</div>";
  const typeSel = mainEl.querySelector("#feedType");
  if (typeSel) typeSel.addEventListener("change", () => { cs.type = typeSel.value; fetchFeed(false); });
  await fetchFeed(false);
}

async function renderDiscoverMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  const [overview, follows, friends] = await Promise.all([
    api("/community/overview"),
    api("/follows"),
    api("/friends"),
  ]);
  const trendCard = (t) => {
    const text = String(t.title || t.content || "").slice(0, 80);
    return '<button class="trend-card" data-cact="jumpto" data-post="' + t.id + '">' +
      '<span class="tc-chip">' + postTypeIcon(t.type) + " " + (POST_TYPE_LABEL[t.type] || t.type) + "</span>" +
      "<b>" + esc(text) + "</b>" +
      '<small class="muted">โดย ' + esc(t.display_name) + " · ถูกใจ " + t.reactions_total + " · คอมเมนต์ " + t.comments_total + "</small>" +
      "</button>";
  };
  const memberRow = (u) =>
    '<div class="side-item">' + avatarHtml(u.display_name) +
    '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">LV ' + u.level + "</small></div>" +
    (u.following_by_me
      ? '<span class="badge s-approved">กำลังติดตาม</span>'
      : '<button class="btn btn-primary btn-sm" data-cact="follow" data-user="' + u.id + '">+ ติดตาม</button>') +
    "</div>";
  const followRow = (u) =>
    '<div class="side-item">' + avatarHtml(u.display_name) +
    '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">LV ' + u.level + "</small></div>" +
    '<button class="btn btn-ghost btn-sm" data-cact="unfollow" data-user="' + u.id + '">เลิกติดตาม</button>' +
    "</div>";
  const topRow = (u, i) =>
    '<div class="side-item"><span class="medal medal-' + (i + 1) + '">' + (i + 1) + "</span>" +
    '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">LV ' + u.level + " · " + fmtN(u.exp) + " EXP</small></div>" +
    "</div>";
  const requestRow = (u, accept) =>
    '<div class="side-item">' + avatarHtml(u.display_name) +
    '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">LV ' + u.level + "</small></div>" +
    (accept
      ? '<button class="btn btn-primary btn-sm" data-cact="accept" data-user="' + u.id + '">ตอบรับ</button>'
      : '<span class="badge s-submitted">รอตอบรับ</span>') +
    "</div>";
  mainEl.innerHTML =
    '<div class="panel"><div class="panel-title">ค้นหานักผจญภัยเพื่อติดตาม</div>' +
    '<div class="chat-input-row"><input type="text" id="userSearch" placeholder="พิมพ์ชื่อผู้ใช้...">' +
    '<button class="btn btn-primary" data-cact="search">ค้นหา</button></div>' +
    '<div class="item-rows" id="searchResult" style="margin-top:14px"></div></div>' +
    '<div class="discover-grid">' +
    '<div class="d-main">' +
    '<div class="panel"><div class="panel-title">เทรนด์ตอนนี้</div><div class="side-rows">' +
    (overview.trending.length
      ? overview.trending.map(trendCard).join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีเรื่องเทรนด์ ไปโพสต์อะไรสนุก ๆ กันสิ</div>') +
    "</div></div>" +
    '<div class="panel"><div class="panel-title">นักผจญภัยใหม่</div><div class="side-rows">' +
    (overview.new_members.length
      ? overview.new_members.map(memberRow).join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีสมาชิกใหม่</div>') +
    "</div></div>" +
    (friends.incoming.length
      ? '<div class="panel"><div class="panel-title">คำเชิญเป็นเพื่อน (' + friends.incoming.length + ')</div><div class="side-rows">' +
        friends.incoming.map((u) => requestRow(u, true)).join("") + "</div></div>"
      : "") +
    (friends.outgoing.length
      ? '<div class="panel"><div class="panel-title">คำเชิญที่ส่งไปแล้ว</div><div class="side-rows">' +
        friends.outgoing.map((u) => requestRow(u, false)).join("") + "</div></div>"
      : "") +
    "</div>" +
    '<div class="d-side">' +
    '<div class="panel"><div class="panel-title">กำลังติดตาม (' + follows.length + ')</div><div class="side-rows">' +
    (follows.length
      ? follows.map(followRow).join("")
      : '<div class="empty" style="padding:18px">ยังไม่ได้ติดตามใครเลย ลองติดตามนักผจญภัยคนอื่นดูสิ</div>') +
    "</div></div>" +
    '<div class="panel"><div class="panel-title">Top นักผจญภัย</div><div class="side-rows">' +
    (overview.top_members.length
      ? overview.top_members.map(topRow).join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีอันดับ</div>') +
    "</div></div>" +
    "</div></div>";
  const input = mainEl.querySelector("#userSearch");
  if (input) input.addEventListener("keydown", (e) => { if (e.key === "Enter") doMemberSearch(); });
}

async function doMemberSearch() {
  const input = document.getElementById("userSearch");
  const box = document.getElementById("searchResult");
  if (!input || !box) return;
  const q = input.value.trim();
  if (!q) { box.innerHTML = ""; return; }
  const users = await api("/users/search?q=" + encodeURIComponent(q));
  box.innerHTML = users.length
    ? users.map((u) => {
      let action = "";
      if (u.relation === "in_pending") action = '<button class="btn btn-primary btn-sm" data-cact="accept" data-user="' + u.id + '">ตอบรับคำเชิญ</button>';
      else if (u.relation === "out_pending") action = '<span class="badge s-submitted">รอตอบรับคำเชิญ</span>';
      else if (u.following_by_me) action = '<span class="badge s-approved">กำลังติดตาม</span>';
      else action = '<button class="btn btn-primary btn-sm" data-cact="follow" data-user="' + u.id + '">+ ติดตาม</button>';
      return '<div class="item-row">' + avatarHtml(u.display_name) +
        '<div class="item-main"><div class="item-title">' + esc(u.display_name) + "</div>" +
        '<div class="item-sub">LV ' + u.level + "</div></div>" +
        '<div class="item-side">' + action + "</div></div>";
    }).join("")
    : '<div class="empty">ไม่พบผู้ใช้ชื่อนี้</div>';
}

async function renderGroupsMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  const params = new URLSearchParams();
  if (cs.groupDomain) params.set("domain", cs.groupDomain);
  const groups = await api("/groups" + (params.toString() ? "?" + params.toString() : ""));
  const domainChips = ['<button class="chip' + (!cs.groupDomain ? " active" : "") + '" data-cact="gfilter" data-domain="">ทั้งหมด</button>']
    .concat(Object.keys(DOMAIN_LABEL).map((d) =>
      '<button class="chip' + (cs.groupDomain === d ? " active" : "") + '" data-cact="gfilter" data-domain="' + d + '">' + DOMAIN_LABEL[d] + "</button>"))
    .join("");
  mainEl.innerHTML =
    '<div class="panel"><div class="panel-title">สร้างกลุ่มใหม่</div>' +
    '<div class="grid-2">' +
    '<div class="field"><label>ชื่อกลุ่ม</label><input type="text" id="groupName" maxlength="60" placeholder="เช่น กลุ่มฝึกอ่านหนังสือ"></div>' +
    '<div class="field"><label>โดเมนของกลุ่ม</label><select id="groupDomain">' +
    Object.keys(DOMAIN_LABEL).map((d) =>
      '<option value="' + d + '"' + (d === (cs.groupDomain || "life") ? " selected" : "") + ">" + DOMAIN_LABEL[d] + "</option>").join("") +
    "</select></div></div>" +
    '<div class="grid-2">' +
    '<div class="field"><label>การมองเห็น</label><select id="groupVisibility">' +
    Object.keys(GROUP_VISIBILITY_LABEL).map((v) => '<option value="' + v + '">' + GROUP_VISIBILITY_LABEL[v] + "</option>").join("") +
    "</select></div>" +
    '<div class="field"><label>คำอธิบาย</label><input type="text" id="groupDesc" maxlength="300" placeholder="กลุ่มนี้พูดคุยเรื่องอะไร"></div></div>' +
    '<button class="btn btn-primary" data-cact="creategroup">สร้างกลุ่ม</button></div>' +
    '<div class="group-filter"><div class="chip-row" id="groupDomainChips" style="margin:0">' + domainChips + "</div>" +
    '<small class="muted">กรองกลุ่มตามโดเมน</small></div>' +
    '<div class="item-rows" id="groupList">' +
    (groups.length
      ? groups.map((g) =>
        '<div class="item-row group-row" data-group-row="' + g.id + '"><div class="item-main">' +
        '<div class="item-title">' + esc(g.name) + ' <span class="badge b-dom">' + (DOMAIN_LABEL[g.domain] || g.domain) + "</span> " +
        '<span class="badge ' + (g.visibility === "private" ? "s-submitted" : "s-approved") + '">' + (GROUP_VISIBILITY_LABEL[g.visibility] || g.visibility) + "</span></div>" +
        '<div class="item-sub">' + esc(g.description || "ไม่มีคำอธิบาย") + " · สมาชิก <b>" + g.members + "</b> คน · โดย " + esc(g.creator_name || "-") + "</div></div>" +
        '<div class="item-side group-actions">' +
        '<button class="btn btn-ghost btn-sm" data-cact="gopen" data-group="' + g.id + '">เปิดกลุ่ม</button>' +
        '<button class="btn ' + (g.joined_by_me ? "btn-ghost" : "btn-primary") + ' btn-sm" data-cact="gjoin" data-group="' + g.id + '">' +
        (g.joined_by_me ? "ออกจากกลุ่ม" : "เข้าร่วม") + "</button></div></div>").join("")
      : '<div class="empty">ไม่พบกลุ่มในโดเมนนี้ — สร้างกลุ่มแรกกันเลย!</div>') +
    "</div>";
}

async function renderGroupView(mainEl, groupId) {
  let group = null;
  try {
    group = await api("/groups/" + groupId);
  } catch (err) {
    mainEl.innerHTML = '<div class="panel"><div class="empty">' + esc(err.message) + '</div>' +
      '<div class="inline-actions" style="margin-top:12px"><button class="btn btn-ghost btn-sm" data-cact="gback">← กลับกลุ่มทั้งหมด</button></div></div>';
    return;
  }
  let posts = [];
  let postsError = "";
  try {
    posts = await api("/groups/" + groupId + "/posts");
  } catch (err) {
    postsError = err.message;
  }
  cs.posts = posts;
  const canPost = !!group.joined_by_me;
  mainEl.innerHTML =
    '<div class="inline-actions" style="margin-bottom:12px"><button class="btn btn-ghost btn-sm" data-cact="gback">← กลับกลุ่มทั้งหมด</button></div>' +
    '<div class="panel group-detail-head">' +
    '<div class="post-chips"><span class="cat-chip">' + (DOMAIN_LABEL[group.domain] || group.domain) + "</span>" +
    '<span class="badge ' + (group.visibility === "private" ? "s-submitted" : "s-approved") + '">' + (GROUP_VISIBILITY_LABEL[group.visibility] || group.visibility) + "</span></div>" +
    '<h2 class="page-title" style="font-size:1.35rem">' + esc(group.name) + "</h2>" +
    '<p class="page-sub">' + esc(group.description || "กลุ่มสำหรับพูดคุยและแชร์ความรู้") + "</p>" +
    '<div class="group-meta">สมาชิก <b>' + group.members + '</b> คน · โดย ' + esc(group.creator_name || "-") + "</div>" +
    '<div class="inline-actions" style="margin-top:12px">' +
    '<button class="btn ' + (canPost ? "btn-ghost" : "btn-primary") + ' btn-sm" data-cact="gjoin" data-group="' + group.id + '">' +
    (canPost ? "ออกจากกลุ่ม" : "เข้าร่วมกลุ่ม") + "</button></div></div>" +
    (canPost
      ? '<div class="panel"><div class="panel-title">โพสต์ใหม่ในกลุ่มนี้</div>' +
        '<div class="field"><label>หัวข้อ (ไม่บังคับ)</label><input type="text" id="groupPostTitle" maxlength="160" placeholder="หัวข้อโพสต์"></div>' +
        '<div class="field"><label>เนื้อหา</label><textarea id="groupPostContent" rows="3" maxlength="2000" placeholder="แชร์คำถาม ความรู้ หรือผลงานกับสมาชิกในกลุ่ม..."></textarea></div>' +
        '<button class="btn btn-primary" data-cact="gpost" data-group="' + group.id + '">โพสต์ในกลุ่ม</button></div>'
      : '<div class="ai-note" style="margin-bottom:14px">เข้าร่วมกลุ่มก่อนเพื่อโพสต์และร่วมพูดคุย' + (group.visibility === "private" ? " (กลุ่มส่วนตัว)" : "") + "</div>") +
    '<div class="item-rows" id="groupPosts">' +
    (postsError
      ? '<div class="empty">' + esc(postsError) + "</div>"
      : posts.length
        ? posts.map((p) => postCardHtml(p)).join("")
        : '<div class="empty">ยังไม่มีโพสต์ในกลุ่มนี้ — เริ่มตั้งกระทู้แรกได้เลย!</div>') +
    "</div>";
}

function forumChipsHtml() {
  return '<div class="feed-bar"><div class="chip-row" style="margin:0">' +
    FORUM_FILTERS.map((f) =>
      '<button class="chip' + (cs.forum === f[0] ? " active" : "") + '" data-cact="forumfilter" data-filter="' + f[0] + '">' + f[1] + "</button>").join("") +
    '</div><small class="muted">กระทู้และคำถามจากทั้งชุมชน โหวต ▲▼ ช่วยคัดเรื่องที่น่าสนใจ</small></div>';
}

async function renderForumMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  mainEl.innerHTML = forumChipsHtml() + '<div class="item-rows" id="forumRows">' + skeletonHtml(2) + "</div>";
  const typeParam = cs.forum === "all" ? "discussion,question,idea" : cs.forum;
  const rows = await api("/posts?feed=latest&type=" + encodeURIComponent(typeParam) + "&limit=20");
  cs.posts = rows;
  cs.more = false;
  const rowsEl = document.getElementById("forumRows");
  rowsEl.innerHTML = rows.length
    ? rows.map((p) => postCardHtml(p)).join("")
    : '<div class="empty">ยังไม่มีกระทู้ในหมวดนี้ ลองไปสร้างโพสต์ประเภท "หัวข้อถกเถียง" หรือ "คำถาม" ที่ฟีดดูสิ</div>';
}

async function renderMain() {
  const mainEl = document.getElementById("cMain");
  if (!mainEl) return;
  if (cs.section === "feed") await renderFeedMain();
  else if (cs.section === "discover") await renderDiscoverMain();
  else if (cs.section === "forum") await renderForumMain();
  else if (cs.section === "groups") {
    if (cs.openGroup) await renderGroupView(mainEl, cs.openGroup);
    else await renderGroupsMain();
  }
  else mainEl.innerHTML = placeholderHtml(cs.section);
}

async function renderSide() {
  const sideEl = document.getElementById("cSide");
  if (!sideEl) return;
  const layout = document.querySelector(".community-layout");
  if (cs.section === "discover") {
    sideEl.innerHTML = "";
    if (layout) layout.classList.add("no-side");
    return;
  }
  if (layout) layout.classList.remove("no-side");
  let data = null;
  try { data = await api("/community/overview"); } catch (err) {}
  if (!data) { sideEl.innerHTML = ""; return; }
  sideEl.innerHTML =
    '<div class="panel"><div class="side-title">เทรนด์ตอนนี้</div><div class="side-rows">' +
    (data.trending.length
      ? data.trending.map((t) => {
        const ttitle = String(t.title || t.content || "").slice(0, 60);
        return '<button class="side-item" data-cact="jumpto" data-post="' + t.id + '">' +
          '<span class="si-main"><b>' + postTypeIcon(t.type) + " " + esc(ttitle) + "</b>" +
          '<small class="muted">โดย ' + esc(t.display_name) + " · ถูกใจ " + t.reactions_total + " · คอมเมนต์ " + t.comments_total + "</small></span></button>";
      }).join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีเรื่องเทรนด์</div>') +
    "</div></div>" +
    '<div class="panel"><div class="side-title">นักผจญภัยใหม่</div><div class="side-rows">' +
    (data.new_members.length
      ? data.new_members.map((u) =>
        '<div class="side-item">' + avatarHtml(u.display_name) +
        '<div class="si-main"><b>' + esc(u.display_name) + '</b><small class="muted">LV ' + u.level + "</small></div>" +
        (u.following_by_me ? '<span class="badge s-approved">ติดตามแล้ว</span>' : '<button class="btn btn-ghost btn-sm" data-cact="follow" data-user="' + u.id + '">ติดตาม</button>') +
        "</div>").join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีสมาชิกใหม่</div>') +
    "</div></div>" +
    '<div class="panel"><div class="side-title">กลุ่มยอดนิยม</div><div class="side-rows">' +
    (data.groups.length
      ? data.groups.map((g) =>
        '<button class="side-item" data-cact="gopen" data-group="' + g.id + '"><div class="si-main"><b>' + esc(g.name) +
        '</b><small class="muted">สมาชิก ' + g.members + " คน</small></div></button>").join("")
      : '<div class="empty" style="padding:18px">ยังไม่มีกลุ่ม</div>') +
    "</div></div>";
}

async function hydrateComments(pid) {
  const zone = document.querySelector('[data-postzone="' + pid + '"]');
  if (!zone) return;
  zone.hidden = false;
  zone.innerHTML = '<div class="skel-row"></div>';
  const data = await api("/posts/" + pid);
  const idx = cs.posts.findIndex((p) => p.id === pid);
  if (idx >= 0) cs.posts[idx] = data.post;
  zone.innerHTML = commentTreeHtml(data.comments, null, 0) + commentInputHtml(pid);
  zone.classList.remove("zone-open");
  void zone.offsetWidth;
  zone.classList.add("zone-open");
  const cbtn = document.querySelector('[data-cact="comment"][data-post="' + pid + '"]');
  if (cbtn) cbtn.innerHTML = iconSvg("chat") + " " + data.post.comment_count;
}

async function refreshCard(pid) {
  const data = await api("/posts/" + pid);
  const idx = cs.posts.findIndex((p) => p.id === pid);
  if (idx >= 0) cs.posts[idx] = data.post;
  const card = document.querySelector('.post-card[data-post="' + pid + '"]');
  if (!card) return;
  const open = cs.openComments === pid;
  card.outerHTML = postCardHtml(data.post, open ? data.comments : null);
  const freshCard = document.querySelector('.post-card[data-post="' + pid + '"]');
  if (freshCard && !prefersReducedMotion()) {
    freshCard.classList.add("card-refresh");
    freshCard.addEventListener("animationend", () => freshCard.classList.remove("card-refresh"), { once: true });
  }
}

async function submitCreatePost() {
  const mainEl = document.getElementById("cMain");
  const d = cs.draft || freshDraft();
  const title = mainEl.querySelector("#cpTitle").value.trim();
  const content = mainEl.querySelector("#cpContent").value.trim();
  if (POST_TITLE_REQUIRED.includes(d.type) && title.length < 3) {
    toast("โพสต์ชนิดนี้ต้องมีหัวข้ออย่างน้อย 3 ตัวอักษร", true);
    return;
  }
  const pollEl = mainEl.querySelector("#cpPoll");
  const body = {
    type: d.type,
    title,
    content,
    category: mainEl.querySelector("#cpCategory").value,
    tags: mainEl.querySelector("#cpTags").value,
    media_url: mainEl.querySelector("#cpMedia").value.trim(),
    visibility: mainEl.querySelector("#cpVisibility").value,
    poll_options: pollEl ? pollEl.value : "",
  };
  if (cs.editing) {
    const saved = await api("/posts/" + cs.editing, { method: "PUT", body });
    toast(saved && saved.status === "pending" ? "บันทึกแล้ว — โพสต์จะรอแอดมินตรวจก่อนเผยแพร่" : "บันทึกการแก้ไขแล้ว");
  } else {
    const created = await api("/posts", { method: "POST", body });
    toast(created && created.status === "pending" ? "ส่งโพสต์แล้ว — รอแอดมินตรวจก่อนเผยแพร่" : "โพสต์แล้ว!");
  }
  cs.editing = null;
  cs.draft = freshDraft();
  cs.createOpen = false;
  await renderFeedMain();
}

async function communityClickHandler(e) {
  const btn = e.target.closest("[data-cact]");
  if (!btn) return;
  const act = btn.dataset.cact;
  try {
    if (act === "section") {
      collectDraft();
      cs.section = btn.dataset.section;
      cs.openComments = null;
      if (cs.section !== "groups") cs.openGroup = null;
      updateCommunityNav();
      await renderMain();
    } else if (act === "feed") {
      collectDraft();
      cs.feed = btn.dataset.feed;
      await renderFeedMain();
    } else if (act === "opencreate") {
      cs.editing = null;
      cs.createOpen = true;
      cs.draft = freshDraft();
      await renderFeedMain();
      const contentInput = document.getElementById("cpContent");
      if (contentInput) contentInput.focus();
    } else if (act === "typeselect") {
      collectDraft();
      cs.draft.type = btn.dataset.type;
      const panel = document.getElementById("createPanel");
      if (panel) panel.outerHTML = createPanelHtml(cs.draft);
    } else if (act === "create") {
      await submitCreatePost();
    } else if (act === "canceledit") {
      cs.editing = null;
      cs.createOpen = false;
      cs.draft = freshDraft();
      await renderFeedMain();
    } else if (act === "more") {
      cs.page += 1;
      await fetchFeed(true);
    } else if (act === "react") {
      await api("/posts/" + btn.dataset.post + "/react", { method: "POST", body: { type: btn.dataset.rtype } });
      await refreshCard(Number(btn.dataset.post));
    } else if (act === "vote") {
      await api("/posts/" + btn.dataset.post + "/vote", { method: "POST", body: { value: Number(btn.dataset.value) } });
      await refreshCard(Number(btn.dataset.post));
    } else if (act === "bookmark") {
      await api("/posts/" + btn.dataset.post + "/bookmark", { method: "POST" });
      await refreshCard(Number(btn.dataset.post));
    } else if (act === "pollopt") {
      await api("/posts/" + btn.dataset.post + "/poll", { method: "POST", body: { option: Number(btn.dataset.option) } });
      await refreshCard(Number(btn.dataset.post));
    } else if (act === "comment") {
      const pid = Number(btn.dataset.post);
      const zone = document.querySelector('[data-postzone="' + pid + '"]');
      if (!zone) return;
      if (!zone.hidden) {
        zone.hidden = true;
        cs.openComments = null;
      } else {
        cs.openComments = pid;
        await hydrateComments(pid);
      }
    } else if (act === "reply") {
      const box = document.getElementById("rb-" + btn.dataset.comment);
      if (box) {
        box.hidden = !box.hidden;
        const input = document.getElementById("ri-" + btn.dataset.comment);
        if (input && !box.hidden) input.focus();
      }
    } else if (act === "send" || act === "sendreply") {
      const pid = Number(btn.dataset.post);
      const cid = act === "sendreply" ? Number(btn.dataset.comment) : null;
      const input = document.getElementById((cid ? "ri-" : "ci-") + (cid || pid));
      const text = input ? input.value.trim() : "";
      if (!text) return;
      await api("/posts/" + pid + "/comments", { method: "POST", body: { content: text, parent_id: cid } });
      cs.openComments = pid;
      await hydrateComments(pid);
      toast(cid ? "ตอบกลับแล้ว" : "คอมเมนต์แล้ว");
    } else if (act === "share") {
      const p = cs.posts.find((x) => x.id === Number(btn.dataset.post));
      if (!p) return;
      const text = (p.title ? p.title + "\n\n" : "") + p.content;
      try {
        await navigator.clipboard.writeText(text);
        toast("คัดลอกเนื้อหาโพสต์แล้ว");
      } catch (err) {
        toast("คัดลอกไม่สำเร็จ ลองคัดลอกเองนะ", true);
      }
    } else if (act === "follow") {
      const r = await api("/users/" + btn.dataset.user + "/follow", { method: "POST" });
      toast(r.following ? "ติดตามแล้ว" : "เลิกติดตามแล้ว");
      if (btn.dataset.post) await refreshCard(Number(btn.dataset.post));
      else if (btn.closest("#cSide")) await renderSide();
      else if (r.following) {
        const badge = document.createElement("span");
        badge.className = "badge s-approved";
        badge.textContent = "กำลังติดตาม";
        btn.replaceWith(badge);
      } else {
        btn.textContent = "+ ติดตาม";
      }
    } else if (act === "unfollow") {
      const r = await api("/users/" + btn.dataset.user + "/follow", { method: "POST" });
      const row = btn.closest(".side-item");
      if (row) row.remove();
      toast(r.following ? "ติดตามแล้ว" : "เลิกติดตามแล้ว");
    } else if (act === "forumfilter") {
      cs.forum = btn.dataset.filter;
      await renderMain();
    } else if (act === "jumpto") {
      const pid = Number(btn.dataset.post);
      if (cs.section !== "feed") {
        cs.section = "feed";
        updateCommunityNav();
        await renderMain();
      }
      const card = document.querySelector('.post-card[data-post="' + pid + '"]');
      if (card) scrollIntoViewIfNeeded(card, { block: "center" });
      else toast("โพสต์อยู่หน้าถัดไป ลองกดโหลดเพิ่มนะ");
    } else if (act === "edit") {
      const p = cs.posts.find((x) => x.id === Number(btn.dataset.post));
      if (!p) return;
      cs.editing = p.id;
      cs.createOpen = true;
      cs.draft = {
        type: p.type, title: p.title, content: p.content, category: p.category,
        tags: p.tags.join(", "), media_url: p.media_url,
        poll_options: p.poll_options.join("\n"), visibility: p.visibility,
      };
      await renderFeedMain();
      scrollIntoViewIfNeeded(document.getElementById("cMain"));
    } else if (act === "del") {
      if (!confirm("ลบโพสต์นี้ไหม ลบแล้วกู้คืนไม่ได้นะ")) return;
      await api("/posts/" + btn.dataset.post, { method: "DELETE" });
      cs.posts = cs.posts.filter((x) => x.id !== Number(btn.dataset.post));
      const card = document.querySelector('.post-card[data-post="' + btn.dataset.post + '"]');
      if (card) card.remove();
      toast("ลบโพสต์แล้ว");
    } else if (act === "search") {
      await doMemberSearch();
    } else if (act === "accept") {
      await api("/friends/" + btn.dataset.user + "/accept", { method: "POST" });
      toast("ตอบรับเป็นเพื่อนแล้ว!");
      await renderMain();
    } else if (act === "gfilter") {
      cs.groupDomain = btn.dataset.domain || null;
      cs.openGroup = null;
      await renderMain();
    } else if (act === "gopen") {
      cs.section = "groups";
      cs.openGroup = Number(btn.dataset.group);
      updateCommunityNav();
      await renderMain();
      await renderSide();
    } else if (act === "gback") {
      cs.openGroup = null;
      await renderMain();
    } else if (act === "creategroup") {
      const mainEl = document.getElementById("cMain");
      const name = mainEl.querySelector("#groupName").value.trim();
      const domain = mainEl.querySelector("#groupDomain").value;
      const visibility = mainEl.querySelector("#groupVisibility").value;
      const description = mainEl.querySelector("#groupDesc").value.trim();
      await api("/groups", {
        method: "POST",
        body: { name, domain, description, visibility },
      });
      toast("สร้างกลุ่มแล้ว!");
      cs.openGroup = null;
      await renderMain();
      await renderSide();
    } else if (act === "gjoin") {
      const r = await api("/groups/" + btn.dataset.group + "/join", { method: "POST" });
      toast(r.joined ? "เข้าร่วมกลุ่มแล้ว (สมาชิก " + r.members + " คน)" : "ออกจากกลุ่มแล้ว (สมาชิก " + r.members + " คน)");
      await renderMain();
      await renderSide();
    } else if (act === "gpost") {
      const mainEl = document.getElementById("cMain");
      const groupId = btn.dataset.group;
      const title = mainEl.querySelector("#groupPostTitle").value.trim();
      const content = mainEl.querySelector("#groupPostContent").value.trim();
      if (!content) {
        toast("กรุณาเขียนเนื้อหาโพสต์ก่อนนะ", true);
        return;
      }
      await api("/groups/" + groupId + "/posts", {
        method: "POST",
        body: { title, content, type: "general" },
      });
      toast("ส่งโพสต์ในกลุ่มแล้ว — หากเป็นผู้ใช้อายุต่ำกว่า 18 ปีจะรอแอดมินตรวจ");
      await renderMain();
    }
  } catch (err) {
    toast(err.message, true);
  }
}

ROUTES.community = async (el) => {
  document.title = "ชุมชน — Amanah up";
  if (!el.dataset.communityBound) {
    el.addEventListener("click", communityClickHandler);
    el.dataset.communityBound = "1";
  }
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ชุมชนนักผจญภัย</h1>' +
    '<p class="page-sub">โพสต์ ถกเถียง ถาม-ตอบ กลุ่ม และกิจกรรมร่วมกัน — โลกสังคมของนักผจญภัย</p></div></div>' +
    '<div class="community-layout">' +
    '<aside class="c-nav" id="cNav">' + communityNavHtml() + "</aside>" +
    '<section class="c-main" id="cMain"></section>' +
    '<aside class="c-side" id="cSide"></aside>' +
    "</div>";
  await Promise.all([renderMain(), renderSide()]);
};

ROUTES.messages = async (el) => {
  document.title = "ข้อความ — Amanah up";
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ข้อความ</h1>' +
    '<p class="page-sub">แชทส่วนตัวและแชทกลุ่มของนักผจญภัย</p></div></div>' +
    '<div class="panel" style="max-width:560px;margin:0 auto"><div class="ph-box">' +
    '<div class="ph-icon">' + iconSvg("chat") + '</div>' +
    '<h3 class="ph-title">ยังไม่เปิดใช้งานระบบข้อความ</h3>' +
    '<p class="ph-desc">จะมีแชทส่วนตัว แชทกลุ่ม สถานะอ่าน/ไม่อ่าน และการแจ้งเตือนข้อความใหม่แบบเรียลไทม์ ไอคอนข้อความบนแถบด้านบนจะมีจุดแจ้งเตือนเมื่อมีข้อความใหม่ถึงคุณ</p>' +
    '<div class="ai-note">ตอนนี้ชวนเพื่อน ๆ คุยกันในฟีดชุมชนก่อนได้เลย</div>' +
    '<a class="btn btn-primary" href="#/community" style="margin-top:14px">ไปที่ฟีดชุมชน</a>' +
    "</div></div>";
};

let lbTab = "global";

ROUTES.leaderboard = async (el) => {
  document.title = "กระดานผู้นำ — Amanah up";
  const data = await api("/leaderboard");
  const tabs = [
    ["global", "ยศทั่วโลก (EXP)"],
    ["skill", "ยศสกิล (สกิลที่ปลดล็อก)"],
    ["community", "ยศชุมชน (การมีส่วนร่วม)"],
  ];
  const medal = (i) => i < 3 ? '<span class="medal medal-' + (i + 1) + '">' + (i + 1) + "</span>" : "<b>" + (i + 1) + "</b>";
  const rows = (list, valLabel, valFn) =>
    '<div class="table-wrap"><table class="table"><tr><th>อันดับ</th><th>นักผจญภัย</th><th>LV</th><th>' + valLabel + "</th></tr>" +
    list.map((u, i) =>
      '<tr class="' + (me && u.id === me.user.id ? "me-row" : "") + '"><td>' + medal(i) + "</td>" +
      "<td>" + esc(u.display_name) + "</td>" +
      "<td>" + u.level + "</td><td>" + valFn(u) + "</td></tr>"
    ).join("") + "</table></div>";
  const table =
    lbTab === "global" ? rows(data.global, "EXP รวม", (u) => fmtN(u.exp))
    : lbTab === "skill" ? rows(data.skill, "สกิล", (u) => u.skills + " สกิล")
    : rows(data.community, "คะแนนชุมชน", (u) => fmtN(u.score));
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">กระดานผู้นำ</h1>' +
    '<p class="page-sub">คุณอยู่อันดับ ' + data.my_global_rank + ' ของโลก — สู้ ๆ!</p></div></div>' +
    '<div class="tab-bar">' + tabs.map((t) =>
      '<button class="tab' + (lbTab === t[0] ? " active" : "") + '" data-tab="' + t[0] + '">' + t[1] + "</button>"
    ).join("") + "</div>" +
    '<div class="panel">' + table + "</div>";
  el.querySelectorAll("[data-tab]").forEach((tab) => {
    tab.addEventListener("click", () => { lbTab = tab.dataset.tab; ROUTES.leaderboard(el); });
  });
};

const marketState = { q: "", type: null };

ROUTES.market = async (el) => {
  document.title = "มาร์เก็ตเพลสความรู้ — Amanah up";
  await refreshMe();
  const params = new URLSearchParams();
  if (marketState.q) params.set("q", marketState.q);
  if (marketState.type) params.set("type", marketState.type);
  const products = await api("/products" + (params.toString() ? "?" + params.toString() : ""));
  const chips = ['<button class="chip' + (!marketState.type ? " active" : "") + '" data-t="">ทั้งหมด</button>']
    .concat(Object.keys(PRODUCT_TYPE_LABEL).map((t) =>
      '<button class="chip' + (marketState.type === t ? " active" : "") + '" data-t="' + t + '">' + PRODUCT_TYPE_LABEL[t] + "</button>"));
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">มาร์เก็ตเพลสความรู้</h1>' +
    '<p class="page-sub">ซื้อขายความรู้ดิจิทัลด้วย XEN เท่านั้น — ราคาประเมินตามกฎอัตโนมัติ (เดโม) · ยอดของคุณ: <b class="xen-price">◈ ' + fmtN(me.user.xen) + " " + CURRENCY + "</b></p></div>" +
    '<div class="page-actions"><a class="btn btn-primary" href="#/creator">ขายความรู้ของคุณ</a>' +
    '<a class="btn btn-ghost" href="#/wallet">กระเป๋า &amp; คลังของฉัน</a></div></div>' +
    '<div class="chat-input-row" style="max-width:420px;margin-bottom:14px"><input type="text" id="marketQ" placeholder="ค้นหาสินค้า..." value="' + esc(marketState.q) + '">' +
    '<button class="btn btn-primary" id="marketSearchBtn">ค้นหา</button></div>' +
    '<div class="chip-row" id="marketChips">' + chips.join("") + "</div>" +
    '<div class="grid-3">' +
    (products.length
      ? products.map((p) => {
        const ownedList = String(p.owned_licenses || "").split(",").map((s) => s.trim()).filter(Boolean);
        const desc = String(p.description || "");
        return '<a class="panel market-card" href="#/product/' + p.id + '" style="text-decoration:none;color:inherit;display:block">' +
          '<div class="market-card-top">' +
          '<span class="badge b-ai">' + PRODUCT_TYPE_LABEL[p.type] + "</span>" +
          '<span class="market-card-icon" aria-hidden="true">' + productCoverIcon(p.type) + "</span>" +
          (p.rating ? '<span class="small">' + starsHtml(p.rating) + " " + p.rating + "</span>" : '<span class="small muted">ยังไม่มีรีวิว</span>') + "</div>" +
          '<b class="market-card-title">' + esc(p.title) + "</b>" +
          '<p class="small muted" style="margin:6px 0 4px">โดย ' + esc(p.seller_name) + " · ขายแล้ว " + p.sold + " ชิ้น</p>" +
          (desc ? '<p class="market-card-desc">' + esc(desc.slice(0, 120)) + (desc.length > 120 ? "…" : "") + "</p>" : "") +
          '<hr class="divider" style="margin:12px 0"><div class="market-card-foot">' +
          '<b class="xen-price">' + fmtN(p.price) + " " + CURRENCY + "</b>" +
          (ownedList.length
            ? '<span class="owned-btn">✓ อยู่ในคลังแล้ว</span>'
            : '<span class="hint">เริ่มต้นสัญญาใช้ส่วนตัว</span>') +
          "</div></a>";
      }).join("")
      : '<div class="empty" style="grid-column:1/-1">ไม่พบสินค้า ลองค้นหาคำอื่น หรือเป็นคนแรกที่ลงขาย!</div>') +
    "</div>";
  el.querySelector("#marketSearchBtn").addEventListener("click", () => {
    marketState.q = el.querySelector("#marketQ").value.trim();
    ROUTES.market(el);
  });
  el.querySelector("#marketQ").addEventListener("keydown", (e) => {
    if (e.key === "Enter") { marketState.q = e.target.value.trim(); ROUTES.market(el); }
  });
  el.querySelectorAll("#marketChips .chip").forEach((chip) => {
    chip.addEventListener("click", () => { marketState.type = chip.dataset.t || null; ROUTES.market(el); });
  });
};

ROUTES.product = async (el, id) => {
  const data = await api("/products/" + id);
  const p = data.product;
  document.title = p.title + " — Amanah up";
  await refreshMe();
  const isMine = p.seller_id === me.user.id;
  const licenseOptions = productLicenseOptions(p);
  const ownedSet = new Set((data.my_purchases || []).map((x) => x.license_type));
  let selected = licenseOptions[0];
  const licenseRow = (code) => {
    const info = LICENSE_INFO.find((l) => l[0] === code) || [code, code, 1, ""];
    const price = Math.round(p.price * info[2]);
    const owned = ownedSet.has(code);
    return '<button type="button" class="license-option' + (code === selected ? " selected" : "") + (owned ? " is-owned" : "") + '" data-license="' + code + '">' +
      '<span class="lo-main"><b>' + esc(info[1]) + " · " + fmtN(price) + " " + CURRENCY + '</b><small>' + esc(info[3]) + " (x" + info[2] + ")</small></span>" +
      (owned ? '<span class="owned-badge">✓ อยู่ในคลังแล้ว</span>' : "") +
      "</button>";
  };
  const toc = parseTocList(p);
  el.innerHTML =
    '<div class="page-head"><div><a class="small backlink" href="#/market">← กลับมาร์เก็ตเพลส</a>' +
    '<h1 class="page-title" style="margin-top:6px">' + esc(p.title) + "</h1></div></div>" +
    (p.status === "pending" ? '<div class="status-banner warn"><strong>สินค้ารออนุมัติ</strong><span>แอดมินจะตรวจสอบก่อนเผยแพร่ในมาร์เก็ตเพลส (มองเห็นได้เฉพาะคุณ)</span></div>' : "") +
    (p.status === "rejected" ? '<div class="status-banner warn"><strong>สินค้าไม่ผ่านการอนุมัติ</strong><span>' + esc(p.moderation_note || "กรุณาแก้ไขแล้วส่งใหม่") + "</span></div>" : "") +
    (p.status === "removed" ? '<div class="status-banner warn"><strong>สินค้าถูกถอดออก</strong><span>สินค้านี้ไม่แสดงในมาร์เก็ตเพลสแล้ว</span></div>' : "") +
    '<div class="grid-2"><div class="panel">' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
    '<span class="badge b-ai">' + PRODUCT_TYPE_LABEL[p.type] + "</span>" +
    (p.rating ? '<span class="badge b-easy">' + starsHtml(p.rating) + " " + p.rating + " (" + p.reviews + ' รีวิว)</span>' : "") +
    '<span class="badge b-evidence">ขายแล้ว ' + p.sold + " ชิ้น</span></div>" +
    '<p style="line-height:1.8">' + esc(p.description) + "</p>" +
    (p.outline ? '<hr class="divider"><b class="small">เค้าโครงเนื้อหา</b><p class="small muted" style="margin-top:6px;line-height:1.8">' + esc(p.outline) + "</p>" : "") +
    (toc.length ? '<hr class="divider"><b class="small">สารบัญ</b><ol class="product-toc">' +
      toc.map((t) => "<li>" + esc(t) + "</li>").join("") + "</ol>" : "") +
    '<hr class="divider"><div class="kv"><span>ผู้ขาย</span><b>' + esc(p.seller_name) + " (LV " + p.seller_level + ')</b></div>' +
    '<div class="kv"><span>ลงขายเมื่อ</span><b>' + fmtDT(p.created_at) + "</b></div>" +
    '<div class="kv"><span>ราคาพื้นฐาน (XEN เท่านั้น)</span><b class="xen-price">' + fmtN(p.price) + " " + CURRENCY + "</b></div></div>" +
    '<div class="panel"><div class="panel-title">เลือกสัญญาอนุญาตแล้วซื้อ</div>' +
    (isMine
      ? '<div class="ai-note">นี่คือสินค้าของคุณเอง ติดตามยอดขายได้ที่<a href="#/creator" class="backlink"> แดชบอร์ดผู้สร้าง</a></div>'
      : '<div class="license-options" id="licenseList">' +
        licenseOptions.map(licenseRow).join("") +
        '</div><div class="ai-note" style="margin-top:14px">ยอดของคุณ: <b>◈ ' + fmtN(me.user.xen) + " " + CURRENCY + "</b> · ซื้อแล้วรีวิวได้ทันที" +
        (me.user.verified ? "" : ' · <b>ต้องยืนยันตัวตนก่อนซื้อ</b> (<a href="#/settings">ไปยืนยัน →</a>)') + "</div>" +
        '<button class="btn btn-primary btn-lg" style="width:100%;margin-top:16px" id="buyBtn" type="button">ยืนยันการซื้อ</button>' +
        '<div id="purchaseMsg" class="purchase-msg"></div>') +
    (data.my_purchases.length
      ? '<hr class="divider"><b class="small">สัญญาที่คุณซื้อแล้ว:</b><div class="chip-row" style="margin-top:10px;margin-bottom:0">' +
        data.my_purchases.map((x) => '<span class="chip active" style="cursor:default">' + esc(licenseName(x.license_type)) + " · " + fmtN(x.price_paid) + " " + CURRENCY + "</span>").join("") + "</div>"
      : "") +
    "</div></div>" +
    '<div class="panel" style="margin-top:18px"><div class="panel-title">รีวิว (' + p.reviews + ")</div>" +
    '<div class="item-rows" style="margin-bottom:16px">' +
    (data.reviews.length
      ? data.reviews.map((r) =>
        '<div class="post-card"><div class="post-head">' + avatarHtml(r.display_name) +
        "<div><b>" + esc(r.display_name) + "</b><br><small>" + fmtDT(r.created_at) + "</small></div></div>" +
        starsHtml(r.rating) + '<p style="margin-top:8px">' + esc(r.comment) + "</p></div>"
      ).join("")
      : '<div class="empty">ยังไม่มีรีวิว</div>') +
    "</div>" +
    (data.my_purchases.length
      ? '<b class="small">เขียนรีวิวของคุณ</b><div class="grid-2" style="margin-top:10px;align-items:end">' +
        '<div class="field" style="margin:0"><label>คะแนน (1-5)</label><select id="reviewRating">' +
        [5, 4, 3, 2, 1].map((n) => '<option value="' + n + '">' + n + " ดาว</option>").join("") + "</select></div>" +
        '<div class="field" style="margin:0"><label>คอมเมนต์</label><input type="text" id="reviewComment" maxlength="300"></div></div>' +
        '<button class="btn btn-primary btn-sm" style="margin-top:12px" id="reviewBtn">ส่งรีวิว</button>'
      : '<div class="ai-note">ซื้อสินค้านี้ก่อนจึงจะรีวิวได้ (รีวิวจริงจากผู้ซื้อจริงเท่านั้น)</div>') +
    "</div>";
  if (!isMine) {
    const buyBtn = el.querySelector("#buyBtn");
    const msgBox = el.querySelector("#purchaseMsg");
    const updateBuyBtn = () => {
      const info = LICENSE_INFO.find((l) => l[0] === selected) || [selected, selected, 1, ""];
      const price = Math.round(p.price * info[2]);
      const owned = ownedSet.has(selected);
      buyBtn.disabled = owned;
      buyBtn.classList.toggle("is-owned", owned);
      buyBtn.textContent = owned ? "อยู่ในคลังแล้ว" : "ยืนยันการซื้อ (" + fmtN(price) + " " + CURRENCY + ")";
      if (!owned && me.user.xen < price) {
        msgBox.innerHTML = '<div class="ai-note warn">XEN ไม่พอ ต้องใช้ ' + fmtN(price) + " " + CURRENCY +
          " (มีอยู่ " + fmtN(me.user.xen) + " " + CURRENCY + ")</div>";
      } else {
        msgBox.innerHTML = "";
      }
    };
    updateBuyBtn();
    el.querySelectorAll(".license-option").forEach((opt) => {
      opt.addEventListener("click", () => {
        selected = opt.dataset.license;
        el.querySelectorAll(".license-option").forEach((o) => o.classList.toggle("selected", o === opt));
        updateBuyBtn();
      });
    });
    buyBtn.addEventListener("click", async () => {
      if (ownedSet.has(selected)) return;
      buyBtn.disabled = true;
      msgBox.innerHTML = "";
      try {
        const r = await api("/products/" + id + "/purchase", { method: "POST", body: { license: selected } });
        await refreshMe();
        updateNav();
        ownedSet.add(selected);
        toast("ซื้อสำเร็จ! เพิ่ม " + licenseName(selected) + " ลงคลังแล้ว (-" + fmtN(r.price_paid) + " " + CURRENCY + ")");
        ROUTES.product(el, id);
      } catch (err) {
        msgBox.innerHTML = '<div class="ai-note warn">' + esc(err.message) + "</div>";
        toast(err.message, true);
        buyBtn.disabled = ownedSet.has(selected);
      }
    });
  }
  const reviewBtn = el.querySelector("#reviewBtn");
  if (reviewBtn) {
    reviewBtn.addEventListener("click", async () => {
      try {
        await api("/products/" + id + "/reviews", {
          method: "POST",
          body: { rating: el.querySelector("#reviewRating").value, comment: el.querySelector("#reviewComment").value },
        });
        toast("ขอบคุณสำหรับรีวิว!");
        ROUTES.product(el, id);
      } catch (err) { toast(err.message, true); }
    });
  }
};

ROUTES.creator = async (el) => {
  document.title = "แดชบอร์ดผู้สร้าง — Amanah up";
  const data = await api("/products/mine");
  const revenue = data.products.reduce((s, p) => s + (p.revenue || 0), 0);
  const sold = data.products.reduce((s, p) => s + (p.sold || 0), 0);
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">แดชบอร์ดผู้สร้าง</h1>' +
    '<p class="page-sub">ลงขายความรู้ ติดตามยอดขาย รีวิว และรายได้</p></div></div>' +
    '<div class="grid-4" style="margin-bottom:18px">' +
    '<div class="stat-mini"><span>สินค้าทั้งหมด</span><b>' + data.products.length + "</b></div>" +
    '<div class="stat-mini"><span>ขายแล้ว</span><b>' + sold + " ชิ้น</b></div>" +
    '<div class="stat-mini"><span>รายได้รวม (XEN)</span><b>◈ ' + fmtN(revenue) + "</b></div>" +
    '<div class="stat-mini"><span>รีวิวที่ได้รับ</span><b>' + data.reviews.length + "</b></div></div>" +
    '<div class="grid-2"><div class="panel"><div class="panel-title">ลงขายสินค้าใหม่ (ประเมินราคาตามกฎอัตโนมัติ)</div>' +
    '<div class="field"><label>ชื่อสินค้า</label><input type="text" id="pTitle" maxlength="120"></div>' +
    '<div class="field"><label>ประเภท</label><select id="pType">' +
    Object.keys(PRODUCT_TYPE_LABEL).map((t) => '<option value="' + t + '">' + PRODUCT_TYPE_LABEL[t] + "</option>").join("") + "</select></div>" +
    '<div class="field"><label>คำอธิบาย (อย่างน้อย 50 ตัวอักษร — ระบบใช้คำนวณราคา)</label><textarea id="pDesc"></textarea></div>' +
    '<div class="field"><label>เค้าโครงเนื้อหา (ช่วยเพิ่มคะแนนความครบถ้วน)</label><textarea id="pOutline" style="min-height:70px"></textarea></div>' +
    '<button class="btn btn-primary" id="evalBtn">ประเมินราคาตามกฎอัตโนมัติ</button>' +
    '<div id="evalResult" style="margin-top:16px"></div></div>' +
    '<div><div class="panel"><div class="panel-title">สินค้าของฉัน</div><div class="item-rows">' +
    (data.products.length
      ? data.products.map((p) =>
        '<a class="item-row" href="#/product/' + p.id + '" style="text-decoration:none;color:inherit">' +
        '<div class="item-main"><div class="item-title">' + esc(p.title) + "</div>" +
        '<div class="item-sub">' + PRODUCT_TYPE_LABEL[p.type] + " · " + fmtN(p.price) + " " + CURRENCY + " · ขายแล้ว " + p.sold + " ชิ้น · รายได้ " + fmtN(p.revenue) + " " + CURRENCY + "</div></div>" +
        '<div class="item-side">' + (p.status === "pending" ? '<span class="badge s-submitted">รออนุมัติ</span>' : p.status === "rejected" ? '<span class="badge s-rejected">ไม่ผ่าน</span>' : p.status === "removed" ? '<span class="badge s-rejected">ถูกถอด</span>' : (p.rating ? starsHtml(p.rating) : '<span class="small muted">ยังไม่มีรีวิว</span>')) + "</div></a>"
      ).join("")
      : '<div class="empty">ยังไม่มีสินค้า เริ่มลงขายชิ้นแรกทางซ้ายได้เลย</div>') +
    "</div></div>" +
    (data.reviews.length
      ? '<div class="panel"><div class="panel-title">รีวิวล่าสุดที่ได้รับ</div><div class="item-rows">' +
        data.reviews.map((r) =>
          '<div class="post-card"><div class="post-head"><b>' + esc(r.display_name) + '</b><small>บน ' + esc(r.title) + "</small></div>" +
          starsHtml(r.rating) + '<p class="small" style="margin-top:6px">' + esc(r.comment) + "</p></div>"
        ).join("") + "</div></div>"
      : "") +
    "</div></div>";
  el.querySelector("#evalBtn").addEventListener("click", async () => {
    const box = el.querySelector("#evalResult");
    try {
      const r = await api("/products/evaluate", {
        method: "POST",
        body: {
          title: el.querySelector("#pTitle").value.trim(),
          type: el.querySelector("#pType").value,
          description: el.querySelector("#pDesc").value.trim(),
          outline: el.querySelector("#pOutline").value.trim(),
        },
      });
      box.innerHTML =
        '<div class="ai-note"><b>ประเมินราคาเสร็จแล้ว (กฎอัตโนมัติ)</b><br>' +
        r.breakdown.map((b) => "· " + esc(b)).join("<br>") +
        '<hr class="divider" style="margin:10px 0"><div class="inline-actions" style="justify-content:space-between">' +
        '<b class="xen-price">' + fmtN(r.price) + " " + CURRENCY + "</b>" +
        '<button class="btn btn-primary" id="publishBtn">ตั้งราคานี้และลงขาย</button></div></div>';
      box.querySelector("#publishBtn").addEventListener("click", async () => {
        try {
          const product = await api("/products", {
            method: "POST",
            body: {
              title: el.querySelector("#pTitle").value.trim(),
              type: el.querySelector("#pType").value,
              description: el.querySelector("#pDesc").value.trim(),
              outline: el.querySelector("#pOutline").value.trim(),
              price: r.price,
            },
          });
          toast(product.status === "pending" ? "ส่งสินค้าให้แอดมินตรวจแล้ว — จะแสดงในมาร์เก็ตหลังอนุมัติ" : "ลงขายสินค้าแล้ว!");
          go("#/product/" + product.id);
        } catch (err) { toast(err.message, true); }
      });
    } catch (err) {
      box.innerHTML = '<div class="ai-note" style="border-color:rgba(252,165,165,.45)">' + esc(err.message) + "</div>";
    }
  });
};

const walletState = { tab: "wallet" };

ROUTES.wallet = async (el) => {
  document.title = "กระเป๋า XEN และคลังความรู้ — Amanah up";
  await refreshMe();
  const [w, purchases] = await Promise.all([api("/wallet"), api("/purchases")]);
  const u = me.user;
  const library = (w.library && w.library.length ? w.library : purchases) || [];
  const activeTab = walletState.tab === "library" ? "library" : "wallet";
  const ledgerRows = (w.ledger || []).map((t) => {
    const txId = t.tx_id != null ? t.tx_id : t.id;
    const typeCode = t.allowed_source || t.type || "-";
    const amount = Number(t.amount || 0);
    const srcParts = [];
    if (t.note) srcParts.push("<div>" + esc(t.note) + "</div>");
    if (t.source_ref) srcParts.push('<small class="muted">อ้างอิง #' + esc(t.source_ref) + "</small>");
    const sourceHtml = srcParts.length ? srcParts.join("") : '<span class="muted">-</span>';
    return "<tr>" +
      '<td class="tx-id">#' + esc(txId) + "</td>" +
      '<td><b class="small">' + esc(XEN_SOURCE_LABEL[typeCode] || typeCode) + '</b><br><small class="muted tx-code">' + esc(typeCode) + "</small></td>" +
      '<td class="' + (amount >= 0 ? "tx-plus" : "tx-minus") + '">' + (amount >= 0 ? "+" : "") + fmtN(amount) + " " + CURRENCY + "</td>" +
      "<td>" + sourceHtml + "</td>" +
      '<td class="small muted tx-time">' + fmtDT(t.created_at || t.timestamp) + "</td>" +
    "</tr>";
  }).join("");

  const ledgerHtml = (w.ledger || []).length
    ? '<div class="table-wrap"><table class="table wallet-ledger-table">' +
      "<thead><tr><th>tx_id</th><th>type</th><th>amount</th><th>source</th><th>timestamp</th></tr></thead>" +
      "<tbody>" + ledgerRows + "</tbody></table></div>"
    : '<div class="empty">ยังไม่มีธุรกรรม XEN</div>';

  const monthly = w.monthly || { approved_this_month: 0, required: 3 };
  const anniv = w.anniversary || { days_since_join: 0, required_days: 365 };
  const transfer = w.transfer || { min: 1, max_per_transfer: 1000, max_out_per_day: 2000, sent_today: 0 };

  const heroHtml =
    '<section class="wallet-hero panel">' +
      '<div class="wallet-balance-box">' +
        '<span class="wallet-label">ยอด XEN คงเหลือ</span>' +
        '<div class="wallet-xen-big">◈ ' + xenHtml(w.balance) + "</div>" +
        '<p class="hint">XEN เป็นสกุลเงินภายในระบบ ใช้ซื้อสินค้าในมาร์เก็ตเพลสและโอนให้เพื่อน</p>' +
      "</div>" +
      '<div class="wallet-sep" aria-hidden="true"></div>' +
      '<div class="wallet-exp-box">' +
        '<span class="wallet-label">EXP (ความก้าวหน้า — แยกจาก XEN)</span>' +
        '<b class="wallet-exp-value">LV ' + u.level + " · " + fmtN(u.exp) + " EXP</b>" +
        '<p class="hint">EXP ได้จากการทำเควสเท่านั้น และไม่สามารถใช้ซื้อสินค้าแทน XEN ได้</p>' +
      "</div>" +
    "</section>";

  const tabsHtml =
    '<div class="tab-bar wallet-tabs" role="tablist" aria-label="กระเป๋าและคลัง">' +
      '<button type="button" class="tab' + (activeTab === "wallet" ? " active" : "") + '" data-wtab="wallet" role="tab" aria-selected="' + (activeTab === "wallet") + '">กระเป๋า XEN &amp; รายการ</button>' +
      '<button type="button" class="tab' + (activeTab === "library" ? " active" : "") + '" data-wtab="library" role="tab" aria-selected="' + (activeTab === "library") + '">คลัง e-book / เอกสารของฉัน <span class="tab-count">' + library.length + "</span></button>" +
    "</div>";

  const walletTabHtml =
    '<div class="panel wallet-ledger-panel"><div class="panel-title">บัญชีแยกประเภท XEN (Ledger) <span class="hint">บันทึกถาวรทุกธุรกรรม</span></div>' +
      ledgerHtml +
    "</div>" +
    '<div class="grid-2" style="margin-top:18px">' +
      '<div class="panel"><div class="panel-title">รางวัลและสิทธิประโยชน์ XEN</div>' +
        '<div class="grid-2">' +
          '<div><b class="small">รางวัลกิจกรรมรายเดือน</b>' +
            '<p class="hint" style="margin:6px 0">เควสกลาง/ยากที่แอดมินอนุมัติเดือนนี้ ' + (monthly.approved_this_month || 0) + "/" + (monthly.required || 3) + " อัน (เควสง่ายยืนยันเองไม่นับ)</p>" +
            (monthly.claimed ? '<span class="badge s-approved">รับเดือนนี้แล้ว</span>'
              : monthly.eligible ? '<button class="btn btn-primary btn-sm" id="claimMonthly">รับรางวัลรายเดือน</button>'
              : '<span class="badge s-inprogress">ยังไม่ผ่านเงื่อนไข</span>') + "</div>" +
          '<div><b class="small">รางวัลครบรอบ 1 ปี</b>' +
            '<p class="hint" style="margin:6px 0">เป็นสมาชิกแล้ว ' + (anniv.days_since_join || 0) + "/" + (anniv.required_days || 365) + " วัน</p>" +
            (anniv.claimed ? '<span class="badge s-approved">รับแล้ว</span>'
              : anniv.eligible ? '<button class="btn btn-primary btn-sm" id="claimAnniv">รับรางวัล 1,000 ' + CURRENCY + "</button>"
              : '<span class="badge s-inprogress">ยังไม่ครบกำหนด</span>') + "</div>" +
        "</div>" +
        '<hr class="divider">' +
        '<div class="kv"><span>ทำเควสได้อะไร</span><b>EXP เท่านั้น — ไม่มีรางวัล XEN ต่อเควส</b></div>' +
        '<div class="kv"><span>XEN มาจากไหน</span><b>รางวัลรายเดือน (เฉพาะเควสกลาง/ยากที่แอดมินอนุมัติ) · ครบรอบ 1 ปี · ขายของในมาร์เก็ตเพลส · แอดมินมอบ</b></div>' +
        '<div class="kv"><span>บัญชีแยกประเภท</span><b>append-only + idempotency key กันธุรกรรมซ้ำ</b></div>' +
      "</div>" +
      '<div class="panel"><div class="panel-title">โอน XEN ให้เพื่อน (P2P Transfer)</div>' +
        '<p class="hint" style="margin-bottom:12px">ระบบเปิด (Open Ecosystem) — โอนได้เฉพาะบัญชีที่ผ่านการยืนยันตัวตนทั้งสองฝ่าย · ต่อครั้ง ' + fmtN(transfer.min) + "-" + fmtN(transfer.max_per_transfer) + " " + CURRENCY + " · ต่อวันสูงสุด " + fmtN(transfer.max_out_per_day) + " " + CURRENCY + " (วันนี้โอนไปแล้ว " + fmtN(transfer.sent_today) + ")</p>" +
        '<form id="transferForm">' +
          '<div class="field"><label>ชื่อผู้ใช้ผู้รับ</label><input type="text" id="toUsername" placeholder="เช่น nat" required></div>' +
          '<div class="grid-2"><div class="field"><label>จำนวน (' + CURRENCY + ')</label><input type="number" id="transferAmount" min="' + transfer.min + '" max="' + transfer.max_per_transfer + '" required></div>' +
          '<div class="field"><label>โน้ต (ไม่บังคับ)</label><input type="text" id="transferNote" maxlength="200" placeholder="ทักทายเพื่อนสักหน่อย"></div></div>' +
          '<button class="btn btn-primary" type="submit">โอน ' + CURRENCY + " ทันที</button></form>" +
        '<div id="transferResult" style="margin-top:12px"></div>' +
      "</div>" +
    "</div>";

  const libraryHtml =
    '<div class="panel wallet-library-panel">' +
      '<div class="panel-title">คลัง e-book / เอกสารของฉัน <span class="badge b-ai">' + library.length + " รายการ</span></div>" +
      (library.length
        ? '<div class="library-grid">' +
          library.map((item, idx) => {
            const desc = String(item.description || "");
            const tocCount = parseTocList(item).length;
            const chapterCount = parseChaptersList(item).length;
            return '<article class="library-card">' +
              '<div class="library-cover" aria-hidden="true">' + productCoverIcon(item.type) +
                "<span>" + esc(PRODUCT_TYPE_LABEL[item.type] || item.type) + "</span></div>" +
              '<div class="library-body">' +
                '<div class="library-badges">' +
                  '<span class="badge ' + (LICENSE_CHIP_CLASS[item.license_type] || "") + '">สัญญา: ' + esc(licenseName(item.license_type)) + "</span>" +
                  '<span class="badge b-easy">อยู่ในคลังแล้ว</span>' +
                "</div>" +
                '<h3 class="library-title">' + esc(item.title) + "</h3>" +
                '<p class="small muted">โดย ' + esc(item.seller_name || "-") + " · ซื้อเมื่อ " + fmtDT(item.created_at) +
                  " · " + fmtN(item.price_paid) + " " + CURRENCY + "</p>" +
                (desc ? '<p class="library-desc">' + esc(desc.slice(0, 150)) + (desc.length > 150 ? "…" : "") + "</p>" : "") +
                '<div class="library-meta"><span>สารบัญ ' + tocCount + " หัวข้อ</span><span>ตัวอย่าง " + chapterCount + " บท</span></div>" +
                '<button type="button" class="btn btn-primary btn-sm reader-open-btn" data-lib-idx="' + idx + '">เปิดอ่านตัวอย่าง</button>' +
              "</div>" +
            "</article>";
          }).join("") +
          "</div>"
        : '<div class="empty">ยังไม่มี e-book หรือเอกสารในคลัง — <a href="#/market" style="color:var(--accent)">ไปเลือกซื้อในมาร์เก็ตเพลส →</a></div>') +
    "</div>";

  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">กระเป๋า XEN &amp; คลังความรู้</h1>' +
    '<p class="page-sub">XEN คือสกุลเงินภายใน แยกจาก EXP อย่างชัดเจน — ทุกธุรกรรมถูกบันทึกในบัญชีแยกประเภท</p></div></div>' +
    (w.verified
      ? ""
      : '<div class="ai-note warn verify-banner">' + iconSvg("lock") + ' <b>ยังไม่ได้ยืนยันตัวตน:</b> การโอน ' + CURRENCY + ' ให้เพื่อน (P2P) และการซื้อขายในมาร์เก็ตเพลส ต้องผ่านการยืนยันตัวตนก่อน <a href="#/settings">ไปยืนยันตัวตน →</a></div>') +
    heroHtml +
    tabsHtml +
    (activeTab === "library" ? libraryHtml : walletTabHtml);

  el.querySelectorAll("[data-wtab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      walletState.tab = tab.dataset.wtab;
      ROUTES.wallet(el);
    });
  });
  const cm = el.querySelector("#claimMonthly");
  if (cm) {
    cm.addEventListener("click", async () => {
      try {
        const r = await api("/wallet/claim/monthly", { method: "POST" });
        await refreshMe();
        updateNav();
        toast("ได้รับ " + fmtN(r.amount) + " " + CURRENCY + "!");
        ROUTES.wallet(el);
      } catch (err) { toast(err.message, true); }
    });
  }
  const ca = el.querySelector("#claimAnniv");
  if (ca) {
    ca.addEventListener("click", async () => {
      try {
        const r = await api("/wallet/claim/anniversary", { method: "POST" });
        await refreshMe();
        updateNav();
        toast("Happy Anniversary! ได้รับ " + fmtN(r.amount) + " " + CURRENCY);
        ROUTES.wallet(el);
      } catch (err) { toast(err.message, true); }
    });
  }
  const tf = el.querySelector("#transferForm");
  if (tf) {
    tf.addEventListener("submit", async (e) => {
      e.preventDefault();
      const box = el.querySelector("#transferResult");
      const toUsername = el.querySelector("#toUsername").value.trim();
      const amount = Number(el.querySelector("#transferAmount").value);
      const note = el.querySelector("#transferNote").value.trim();
      if (!toUsername || !Number.isFinite(amount)) return;
      const confirmed = await confirmDialog({
        title: biText("ยืนยันการโอน XEN", "Confirm XEN transfer"),
        message: biText(
          `โอน ${fmtN(amount)} ${CURRENCY} ให้ @${toUsername}${note ? " · " + note : ""} — ตรวจสอบชื่อผู้รับให้ถูกต้องก่อนยืนยัน`,
          `Send ${fmtN(amount)} ${CURRENCY} to @${toUsername}${note ? " · " + note : ""}. Check the recipient before confirming.`
        ),
        confirmLabel: biText("ยืนยันโอน", "Transfer"),
        danger: true,
      });
      if (!confirmed) return;
      try {
        const r = await api("/xen/transfer", {
          method: "POST",
          body: { to_username: toUsername, amount, note },
        });
        await refreshMe();
        updateNav();
        box.innerHTML = '<div class="ai-note ok"><b>โอนสำเร็จ:</b> ' + fmtN(r.amount) + " " + CURRENCY + " ให้ @" + esc(r.to) + " · เหลือ " + fmtN(r.balance) + " " + CURRENCY + "</div>";
        toast("โอน " + fmtN(r.amount) + " " + CURRENCY + " ให้ @" + r.to + " แล้ว");
        setTimeout(() => ROUTES.wallet(el), 900);
      } catch (err) {
        box.innerHTML = '<div class="ai-note warn">' + esc(err.message) + "</div>";
      }
    });
  }
  el.querySelectorAll(".reader-open-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = library[Number(btn.dataset.libIdx)];
      if (item) openReaderModal(item);
    });
  });
};

ROUTES.achievements = async (el) => {
  document.title = "รางวัลและความสำเร็จ — Amanah up";
  await refreshMe();
  const data = await api("/rewards");
  const groups = [
    ["achievement", iconSvg("trophy") + " ความสำเร็จ (Achievements)", "รางวัลจากการทำครบเงื่อนไข ให้ทั้ง EXP โบนัสและการันตีในโชว์เคส"],
    ["badge", iconSvg("shield") + " เบดจ์ (Badges)", "ตราสัญลักษณ์ประจำตัวสำหรับจัดแสดงในโปรไฟล์"],
    ["title", iconSvg("crown") + " ยศ (Titles)", "ยศที่สวมใส่ได้ แสดงถัดจากชื่อโปรไฟล์ — เลือกยศที่ใช้ได้จากด้านล่าง"],
  ];
  const section = (type, title, desc) => {
    const items = data.rewards.filter((r) => r.reward_type === type);
    const earnedCount = items.filter((r) => r.earned_at).length;
    return '<div class="panel"><div class="panel-title">' + title + ' <span class="muted small">(' + earnedCount + "/" + items.length + ' รายการ)</span></div>' +
      '<p class="hint" style="margin-bottom:14px">' + desc + "</p>" +
      '<div class="ach-grid">' +
      items.map((r) => {
        const icon = type === "badge" ? iconSvg("shield") + " " : type === "title" ? iconSvg("crown") + " " : iconSvg("trophy") + " ";
        const titleCtl = type === "title" && r.earned_at
          ? (data.active_title_id === r.id
            ? '<div class="ach-when active">กำลังใช้ยศนี้</div>'
            : '<button class="btn btn-ghost btn-sm" style="margin-top:8px" data-settitle="' + r.id + '">ใช้ยศนี้</button>')
          : "";
        return '<div class="ach-card ' + (r.earned_at ? "earned" : "locked") + '"><b>' + (r.earned_at ? "" : iconSvg("lock") + " ") + icon + esc(r.name) + "</b>" +
          "<small>" + esc(r.description) + "</small>" +
          (r.exp_bonus ? '<small class="muted">+' + r.exp_bonus + " EXP เมื่อปลดล็อก</small>" : "") +
          (r.earned_at ? '<div class="ach-when">ได้รับเมื่อ ' + fmtDT(r.earned_at) + "</div>" : '<div class="ach-when">ยังไม่ปลดล็อก</div>') +
          titleCtl + "</div>";
      }).join("") + "</div></div>";
  };
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">รางวัลและความสำเร็จ</h1>' +
    '<p class="page-sub">โชว์เคสรางวัล 3 ประเภท: ความสำเร็จ · เบดจ์ · ยศ — ทุกรางวัลให้ EXP โบนัสเท่านั้น ไม่มี XEN</p></div></div>' +
    '<div class="ai-note" style="margin-bottom:18px"><b>แนวทางระบบรางวัล:</b> รางวัลมีไว้จัดแสดงความสำเร็จ (EXP / Badge / Title / Achievement) — ไม่มีระบบรีเซ็ตแต้มสกิลหรือร้านไอเทมตกแต่ง</div>' +
    groups.map((g) => section(g[0], g[1], g[2])).join("");
  el.querySelectorAll("[data-settitle]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/me/title", { method: "POST", body: { reward_id: Number(btn.dataset.settitle) } });
        await refreshMe();
        updateNav();
        toast("ตั้งยศใหม่แล้ว");
        ROUTES.achievements(el);
      } catch (err) { toast(err.message, true); }
    });
  });
};

ROUTES.settings = async (el) => {
  document.title = "ตั้งค่า — Amanah up";
  await refreshMe();
  const u = me.user;
  const guardianPanel =
    me.age_zone === "under13"
      ? '<div class="panel" id="guardianPanel"><div class="panel-title">ข้อมูลผู้ปกครอง (บัญชีอายุต่ำกว่า 13 ปี)</div>' +
        '<p class="hint" style="margin-bottom:12px">เก็บเฉพาะชื่อและอีเมลผู้ปกครองเพื่อให้แอดมินยืนยันความยินยอม · สถานะ: <b>' +
        (me.guardian_status === "approved" ? "ยืนยันแล้ว" : me.guardian_status === "rejected" ? "ถูกปฏิเสธ — แก้ไขแล้วส่งใหม่ได้" : "รอแอดมินยืนยัน") + "</b></p>" +
        '<form id="guardianForm">' +
        '<div class="field"><label for="guardianName">ชื่อผู้ปกครอง</label><input type="text" id="guardianName" maxlength="80" value="' + esc(me.guardian_name || "") + '" required></div>' +
        '<div class="field"><label for="guardianEmail">อีเมลผู้ปกครอง</label><input type="email" id="guardianEmail" maxlength="120" value="' + esc(me.guardian_mail || "") + '" required></div>' +
        '<button class="btn btn-primary">บันทึกและส่งให้แอดมินตรวจ</button></form></div>'
      : "";
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ตั้งค่า</h1><p class="page-sub">ข้อมูลส่วนตัว ความปลอดภัย และการยืนยันตัวตน</p></div></div>' +
    '<div class="grid-2"><div class="panel"><div class="panel-title">โปรไฟล์ (สาธารณะ)</div>' +
    '<form id="profileForm">' +
    '<div class="field"><label>ชื่อที่แสดง</label><input type="text" id="displayName" value="' + esc(u.display_name) + '"></div>' +
    '<div class="field"><label>ลิงก์รูปโปรไฟล์ (ไม่บังคับ · https://...)</label><input type="text" id="avatarUrl" value="' + esc(u.avatar_url || "") + '" placeholder="https://example.com/avatar.png"></div>' +
    '<div class="field"><label>แนะนำตัว (Bio)</label><textarea id="bio" maxlength="300">' + esc(u.bio) + "</textarea></div>" +
    '<div class="kv"><span>ชื่อผู้ใช้</span><b>@' + esc(u.username) + "</b></div>" +
    '<div class="kv"><span>วันเกิด (ข้อมูลส่วนตัว — เก็บเพื่อคัดกรองเควสตามช่วงวัยเท่านั้น ไม่เปิดเผยสาธารณะ)</span><b>' + (u.age !== null && u.age !== undefined ? "ตั้งค่าแล้ว (อายุในเกม " + u.age + " ปี)" : "ยังไม่ได้ตั้ง (ตั้งตอนเริ่มใช้งาน)") + "</b></div>" +
    '<button class="btn btn-primary" style="margin-top:14px">บันทึกโปรไฟล์</button></form></div>' +
    '<div><div class="panel"><div class="panel-title">ยืนยันตัวตน (Identity Verification)</div>' +
    '<p class="hint" style="margin-bottom:12px">ข้อมูลการยืนยันตัวตนถูกเก็บเป็นข้อมูลส่วนตัว — ไม่เปิดเผยต่อสาธารณะ จะแสดงเพียง "ตรวจสอบแล้ว ✓" บนโปรไฟล์</p>' +
    '<div class="kv"><span>สถานะ</span>' + verifiedChip(u.verified) + "</div>" +
    (u.verified
      ? '<div class="ai-note ok">บัญชีของคุณผ่านการยืนยันตัวตนแล้ว — โอน XEN (P2P) และซื้อขายในมาร์เก็ตเพลสได้ตามปกติ</div>'
      : '<form id="verifyForm" style="margin-top:12px">' +
        '<div class="field"><label>รหัสอ้างอิงตัวตนจำลอง (เดโม) — ห้ามใช้เลขบัตรประชาชนจริง</label><input type="text" id="identityRef" maxlength="60" placeholder="DEMO-1234" required></div>' +
        '<button class="btn btn-primary">ยืนยันตัวตน (ระบบจำลอง KYC)</button></form>' +
        '<p class="hint" style="margin-top:10px">ยังไม่ยืนยันตัวตน = โอน XEN และซื้อขายในมาร์เก็ตเพลสไม่ได้</p>') +
    "</div>" + guardianPanel +
    '<div class="panel"><div class="panel-title">เปลี่ยนรหัสผ่าน</div>' +
    '<form id="pwForm">' +
    '<div class="field"><label>รหัสผ่านเดิม</label><input type="password" id="oldPw" required></div>' +
    '<div class="field"><label>รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)</label><input type="password" id="newPw" minlength="8" required></div>' +
    '<button class="btn btn-primary">เปลี่ยนรหัสผ่าน</button></form></div>' +
    '<div class="panel"><div class="panel-title">โลกของฉัน</div>' +
    '<p class="hint" style="margin-bottom:12px">เปลี่ยนธีมสีของทั้งเว็บได้ที่หน้า My World</p>' +
    '<a class="btn btn-ghost" href="#/world">ไปหน้า My World</a></div>' +
    '<div class="panel"><div class="panel-title">เซสชัน</div>' +
    '<p class="hint" style="margin-bottom:12px">ออกจากระบบในอุปกรณ์นี้ (ข้อมูลทั้งหมดยังอยู่ในบัญชี)</p>' +
    '<button class="btn btn-ghost" id="logoutBtn2">ออกจากระบบ</button></div></div></div>';
  el.querySelector("#profileForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("/me", {
        method: "PUT",
        body: {
          display_name: el.querySelector("#displayName").value.trim(),
          bio: el.querySelector("#bio").value,
          avatar_url: el.querySelector("#avatarUrl").value.trim(),
        },
      });
      await refreshMe();
      updateNav();
      toast("บันทึกโปรไฟล์แล้ว");
    } catch (err) { toast(err.message, true); }
  });
  const vf = el.querySelector("#verifyForm");
  if (vf) {
    vf.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/me/identity/verify", {
          method: "POST",
          body: { identity_ref: el.querySelector("#identityRef").value.trim() },
        });
        await refreshMe();
        updateNav();
        toast("ยืนยันตัวตนสำเร็จ! ได้ยศและเบดจ์ verified");
        ROUTES.settings(el);
      } catch (err) { toast(err.message, true); }
    });
  }
  const gf = el.querySelector("#guardianForm");
  if (gf) {
    gf.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await api("/me/guardian", {
          method: "PUT",
          body: {
            guardian_name: el.querySelector("#guardianName").value.trim(),
            guardian_email: el.querySelector("#guardianEmail").value.trim(),
          },
        });
        await refreshMe();
        updateNav();
        toast("บันทึกข้อมูลผู้ปกครองแล้ว — ส่งให้แอดมินตรวจใหม่");
        ROUTES.settings(el);
      } catch (err) { toast(err.message, true); }
    });
  }
  el.querySelector("#pwForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("/me/password", {
        method: "POST",
        body: { old_password: el.querySelector("#oldPw").value, new_password: el.querySelector("#newPw").value },
      });
      toast("เปลี่ยนรหัสผ่านสำเร็จ");
      el.querySelector("#pwForm").reset();
    } catch (err) { toast(err.message, true); }
  });
  el.querySelector("#logoutBtn2").addEventListener("click", async () => {
    try { await api("/auth/logout", { method: "POST" }); } catch (err) {}
    clearSession();
    updateNav();
    go("#/");
    toast("ออกจากระบบแล้ว");
  });
};

let adminTab = "attempts";
const adminState = { q: "", status: "", page: 1, limit: 8 };

function adminEnvelope(res) {
  if (Array.isArray(res)) return { items: res, total: res.length, page: 1, pages: 1 };
  return {
    items: Array.isArray(res && res.items) ? res.items : [],
    total: Number(res && res.total) || 0,
    page: Number(res && res.page) || 1,
    pages: Number(res && res.pages) || 1,
  };
}

function adminToolbarHtml(placeholder, selectHtml) {
  return '<form class="admin-search" id="adminFilterForm" role="search">' +
    '<input type="search" id="adminQ" placeholder="' + esc(placeholder) + '" value="' + esc(adminState.q) + '" aria-label="ค้นหา">' +
    (selectHtml || "") +
    '<button class="btn btn-primary btn-sm" type="submit">ค้นหา</button>' +
    ((adminState.q || adminState.status) ? '<button class="btn btn-ghost btn-sm" type="button" id="adminClear">ล้างตัวกรอง</button>' : "") +
    "</form>";
}

function adminSelectHtml(options, selected) {
  return '<select id="adminStatus" aria-label="ตัวกรอง">' +
    options.map((o) => '<option value="' + esc(o[0]) + '"' + (selected === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>").join("") +
    "</select>";
}

function adminPagerHtml(env) {
  return '<div class="admin-pager"><span class="hint">ทั้งหมด ' + fmtN(env.total) + " รายการ · หน้า " + env.page + "/" + env.pages + "</span>" +
    '<div class="inline-actions">' +
    '<button type="button" class="btn btn-ghost btn-sm" data-admin-page="' + (env.page - 1) + '"' + (env.page <= 1 ? " disabled" : "") + ">← ก่อนหน้า</button>" +
    '<button type="button" class="btn btn-ghost btn-sm" data-admin-page="' + (env.page + 1) + '"' + (env.page >= env.pages ? " disabled" : "") + ">ถัดไป →</button>" +
    "</div></div>";
}

function auditMetaHtml(meta) {
  if (!meta || typeof meta !== "object") return '<span class="muted">-</span>';
  const entries = Object.entries(meta);
  if (!entries.length) return '<span class="muted">-</span>';
  return '<div class="meta-list">' + entries.map(([k, v]) => {
    const val = v && typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
    return '<span class="meta-chip"><b>' + esc(k) + "</b> " + esc(val) + "</span>";
  }).join("") + "</div>";
}

ROUTES.admin = async (el) => {
  document.title = "ห้องแอดมิน — Amanah up";
  const stats = await api("/admin/stats");
  const tabs = [
    ["attempts", "รอตรวจเควส"], ["posts", "คิวโพสต์"], ["comments", "คิวคอมเมนต์"],
    ["products", "คิวสินค้า"], ["guardian", "ผู้ปกครอง"], ["users", "ผู้ใช้"], ["audit", "Audit Logs"],
  ];
  const listParams = () => {
    const params = new URLSearchParams({
      paginated: "1",
      page: String(adminState.page),
      limit: String(adminState.limit),
    });
    if (adminState.q) params.set("q", adminState.q);
    return params;
  };
  let body = "";
  if (adminTab === "attempts") {
    const statusVal = adminState.status || "pending";
    const params = listParams();
    params.set("status", statusVal);
    const env = adminEnvelope(await api("/admin/attempts?" + params.toString()));
    body = adminToolbarHtml("ค้นหาชื่อผู้ใช้/ชื่อเควส/หลักฐาน", adminSelectHtml([
      ["pending", "รอตรวจ"], ["approved", "อนุมัติแล้ว"], ["rejected", "ปฏิเสธแล้ว"], ["all", "ทั้งหมด"],
    ], statusVal)) +
      '<div class="item-rows">' +
      (env.items.length
        ? env.items.map((a) =>
          '<div class="post-card"><div class="post-head">' + avatarHtml(a.display_name) +
          "<div><b>" + esc(a.display_name) + '</b> <small class="muted">@' + esc(a.username) + "</small><br>" +
          "<small>" + esc(a.quest_title) + " (+" + a.exp_reward + " EXP · " + DIFF_LABEL[a.difficulty] + " · " + verifyLabel(a.verification) + ") · " + fmtDT(a.submitted_at) + "</small></div></div>" +
          '<div class="evidence-box">' + esc(a.evidence) + "</div>" +
          (a.evidence_image ? '<div style="margin-top:8px">' + evidenceImgHtml(a.evidence_image) + "</div>" : "") +
          '<div class="inline-actions" style="margin-top:12px">' +
          '<button class="btn btn-primary btn-sm" data-a="' + a.id + '">อนุมัติ</button>' +
          '<button class="btn btn-ghost btn-sm" data-r="' + a.id + '">ปฏิเสธ</button></div></div>'
        ).join("")
        : '<div class="empty">ไม่มีรายการในคิวนี้</div>') + "</div>" + adminPagerHtml(env);
  } else if (adminTab === "posts") {
    const statusVal = adminState.status || "pending";
    const params = listParams();
    params.set("status", statusVal);
    const env = adminEnvelope(await api("/admin/posts?" + params.toString()));
    body = adminToolbarHtml("ค้นหาหัวข้อ/เนื้อหา/ผู้ใช้", adminSelectHtml([
      ["pending", "รอตรวจ"], ["approved", "อนุมัติแล้ว"], ["rejected", "ปฏิเสธแล้ว"], ["all", "ทั้งหมด"],
    ], statusVal)) +
      '<div class="item-rows">' +
      (env.items.length ? env.items.map((p) =>
        '<div class="post-card"><div class="post-head">' + avatarHtml(p.display_name) +
        '<div><b>' + esc(p.display_name) + '</b> <small class="muted">@' + esc(p.username) + " · อายุ " + (p.age ?? "-") + " ปี · " + fmtDT(p.created_at) + "</small><br>" +
        '<small>' + (POST_TYPE_LABEL[p.type] || p.type) + " · " + (CATEGORY_LABEL[p.category] || p.category) + "</small></div></div>" +
        (p.title ? '<h4 class="post-title">' + esc(p.title) + "</h4>" : "") +
        '<div class="evidence-box">' + esc(p.content) + "</div>" +
        (p.moderation_note ? '<div class="hint" style="margin-top:6px">โน้ตผู้ตรวจ: ' + esc(p.moderation_note) + "</div>" : "") +
        '<div class="inline-actions" style="margin-top:12px">' +
        (p.status === "pending"
          ? '<button class="btn btn-primary btn-sm" data-post-ok="' + p.id + '">อนุมัติ</button><button class="btn btn-ghost btn-sm" data-post-no="' + p.id + '">ปฏิเสธ</button>'
          : '<span class="badge ' + (p.status === "approved" ? "s-approved" : "s-rejected") + '">' + (p.status === "approved" ? "อนุมัติแล้ว" : "ปฏิเสธแล้ว") + "</span>") +
        "</div></div>"
      ).join("") : '<div class="empty">ไม่มีโพสต์ในคิวนี้</div>') + "</div>" + adminPagerHtml(env);
  } else if (adminTab === "comments") {
    const statusVal = adminState.status || "pending";
    const params = listParams();
    params.set("status", statusVal);
    const env = adminEnvelope(await api("/admin/comments?" + params.toString()));
    body = adminToolbarHtml("ค้นหาคอมเมนต์/โพสต์/ผู้ใช้", adminSelectHtml([
      ["pending", "รอตรวจ"], ["approved", "อนุมัติแล้ว"], ["rejected", "ปฏิเสธแล้ว"], ["all", "ทั้งหมด"],
    ], statusVal)) +
      '<div class="item-rows">' +
      (env.items.length ? env.items.map((c) =>
        '<div class="post-card"><div class="post-head">' + avatarHtml(c.display_name) +
        '<div><b>' + esc(c.display_name) + '</b> <small class="muted">@' + esc(c.username) + " · อายุ " + (c.age ?? "-") + " ปี · " + fmtDT(c.created_at) + "</small><br>" +
        '<small>บนโพสต์: ' + esc(c.post_title || "-") + "</small></div></div>" +
        '<div class="evidence-box">' + esc(c.content) + "</div>" +
        (c.moderation_note ? '<div class="hint" style="margin-top:6px">โน้ตผู้ตรวจ: ' + esc(c.moderation_note) + "</div>" : "") +
        '<div class="inline-actions" style="margin-top:12px">' +
        (c.status === "pending"
          ? '<button class="btn btn-primary btn-sm" data-comment-ok="' + c.id + '">อนุมัติ</button><button class="btn btn-ghost btn-sm" data-comment-no="' + c.id + '">ปฏิเสธ</button>'
          : '<span class="badge ' + (c.status === "approved" ? "s-approved" : "s-rejected") + '">' + (c.status === "approved" ? "อนุมัติแล้ว" : "ปฏิเสธแล้ว") + "</span>") +
        "</div></div>"
      ).join("") : '<div class="empty">ไม่มีคอมเมนต์ในคิวนี้</div>') + "</div>" + adminPagerHtml(env);
  } else if (adminTab === "products") {
    const statusVal = adminState.status || "pending";
    const params = listParams();
    params.set("status", statusVal);
    const env = adminEnvelope(await api("/admin/products?" + params.toString()));
    body = adminToolbarHtml("ค้นหาชื่อสินค้า/ผู้ขาย", adminSelectHtml([
      ["pending", "รออนุมัติ"], ["active", "ขายอยู่"], ["rejected", "ปฏิเสธแล้ว"], ["removed", "ถูกถอด"], ["all", "ทั้งหมด"],
    ], statusVal)) +
      (env.items.length
        ? '<div class="table-wrap"><table class="table"><tr><th>สินค้า</th><th>ผู้ขาย</th><th>ราคา</th><th>สถานะ</th><th>จัดการ</th></tr>' +
          env.items.map((p) =>
            "<tr><td><b>" + esc(p.title) + "</b><br><small class='muted'>" + PRODUCT_TYPE_LABEL[p.type] + "</small></td>" +
            "<td>" + esc(p.seller_name) + "</td><td>◈ " + fmtN(p.price) + "</td>" +
            "<td>" + (p.status === "active" ? '<span class="badge s-approved">ขายอยู่</span>' :
              p.status === "pending" ? '<span class="badge s-submitted">รออนุมัติ</span>' :
              p.status === "rejected" ? '<span class="badge s-rejected">ปฏิเสธ</span>' : '<span class="badge s-rejected">ถูกถอด</span>') + "</td>" +
            '<td><div class="inline-actions">' +
            (p.status === "pending" ? '<button class="btn btn-primary btn-sm" data-prod-ok="' + p.id + '">อนุมัติ</button><button class="btn btn-ghost btn-sm" data-prod-no="' + p.id + '">ปฏิเสธ</button>' : "") +
            (p.status === "active" ? '<button class="btn btn-ghost btn-sm" data-remove="' + p.id + '">ถอดออก</button>' : "") +
            "</div></td></tr>"
          ).join("") + "</table></div>"
        : '<div class="empty">ไม่มีสินค้าในคิวนี้</div>') + adminPagerHtml(env);
  } else if (adminTab === "guardian") {
    const params = new URLSearchParams();
    if (adminState.q) params.set("q", adminState.q);
    const list = await api("/admin/guardian-pending" + (params.toString() ? "?" + params.toString() : ""));
    body = '<p class="hint" style="margin-bottom:12px">ตรวจสอบความยินยอมของผู้ปกครองสำหรับบัญชีอายุต่ำกว่า 13 ปี — ระบบเก็บเฉพาะชื่อและอีเมลผู้ปกครอง อนุมัติแล้วผู้ใช้จึงจะโพสต์ คอมเมนต์ ซื้อขาย และแชทได้</p>' +
      adminToolbarHtml("ค้นหาชื่อผู้ใช้/ผู้ปกครอง/อีเมล", "") +
      '<div class="item-rows">' +
      (list.length ? list.map((u) =>
        '<div class="item-row"><div class="item-main"><div class="item-title">' + esc(u.display_name) + ' <small class="muted">@' + esc(u.username) + "</small></div>" +
        '<div class="item-sub">อายุ ' + (u.age ?? "-") + " ปี · สมัคร " + fmtDT(u.created_at) + "</div>" +
        '<div class="item-sub">ผู้ปกครอง: <b>' + esc(u.guardian_name || "ยังไม่ระบุ") + '</b> · อีเมล: <b>' + esc(u.guardian_email || "ยังไม่ระบุ") + "</b></div></div>" +
        '<div class="item-side inline-actions"><button class="btn btn-primary btn-sm" data-guardian-ok="' + u.id + '">ยืนยันผู้ปกครองยินยอม</button>' +
        '<button class="btn btn-ghost btn-sm" data-guardian-no="' + u.id + '">ปฏิเสธ</button></div></div>'
      ).join("") : '<div class="empty">ไม่มีบัญชีที่รอการยืนยันผู้ปกครอง</div>') + "</div>";
  } else if (adminTab === "users") {
    const roleVal = adminState.status || "all";
    const params = listParams();
    if (roleVal !== "all") params.set("role", roleVal);
    const env = adminEnvelope(await api("/admin/users?" + params.toString()));
    body = adminToolbarHtml("ค้นหาชื่อผู้ใช้/ชื่อที่แสดง", adminSelectHtml([
      ["all", "ทุกสิทธิ์"], ["admin", "แอดมิน"], ["user", "ผู้ใช้"],
    ], roleVal)) +
      '<div class="table-wrap"><table class="table"><tr><th>ผู้ใช้</th><th>สถานะ</th><th>LV</th><th>EXP</th><th>' + CURRENCY + '</th><th>ยืนยันตัวตน</th><th>มอบ ' + CURRENCY + "</th><th>สิทธิ์</th></tr>" +
      env.items.map((u) =>
        "<tr><td><b>" + esc(u.display_name) + "</b> <small class='muted'>@" + esc(u.username) + "</small><br><small class='muted'>เข้าร่วม " + fmtDT(u.created_at) + "</small></td>" +
        "<td>" + (u.role === "admin" ? '<span class="badge b-ai">แอดมิน</span>' : '<span class="badge b-self">ผู้ใช้</span>') + "</td>" +
        "<td>" + u.level + "</td><td>" + fmtN(u.exp) + "</td><td>◈ " + fmtN(u.xen) + "</td>" +
        "<td>" + (u.verified ? '<span class="badge s-approved">✓ ยืนยันแล้ว</span>' : '<span class="badge s-inprogress">ยังไม่ยืนยัน</span>') + "</td>" +
        '<td><div class="inline-actions"><input type="number" placeholder="จำนวน" style="width:90px" data-gamount="' + u.id + '">' +
        '<button class="btn btn-primary btn-sm" data-grant="' + u.id + '">มอบ</button></div></td>' +
        '<td><button class="btn btn-ghost btn-sm" data-role="' + u.id + '" data-val="' + (u.role === "admin" ? "user" : "admin") + '"' + (u.id === me.user.id ? " disabled" : "") + ">" +
        (u.role === "admin" ? "ปลดสิทธิ์แอดมิน" : "ตั้งเป็นแอดมิน") + "</button></td></tr>"
      ).join("") + "</table></div>" + adminPagerHtml(env);
  } else {
    const actionVal = adminState.status || "all";
    const params = listParams();
    if (actionVal !== "all") params.set("action", actionVal);
    const env = adminEnvelope(await api("/admin/audit-logs?" + params.toString()));
    body = adminToolbarHtml("ค้นหาการกระทำ/ผู้กระทำ/รายละเอียด", adminSelectHtml([
      ["all", "ทุกการกระทำ"], ["quest.approved", "quest.approved"], ["quest.rejected", "quest.rejected"],
      ["xen.admin_grant", "xen.admin_grant"], ["xen.marketplace_purchase", "xen.marketplace_purchase"],
      ["admin.role_changed", "admin.role_changed"], ["guardian.consented", "guardian.consented"],
      ["guardian.rejected", "guardian.rejected"], ["post.approved", "post.approved"], ["post.rejected", "post.rejected"],
      ["product.approved", "product.approved"], ["product.rejected", "product.rejected"], ["identity.verified", "identity.verified"],
    ], actionVal)) +
      '<p class="hint" style="margin-bottom:12px">ทุกการอนุมัติเควส โพสต์ คอมเมนต์ สินค้า การยินยอมผู้ปกครอง การมอบ/โอน ' + CURRENCY + " การเปลี่ยนสิทธิ์ และการยืนยันตัวตน ถูกบันทึกไว้ที่นี่ (append-only)</p>" +
      '<div class="table-wrap"><table class="table"><tr><th>เวลา</th><th>ผู้กระทำ</th><th>การกระทำ</th><th>เป้าหมาย</th><th>รายละเอียด</th></tr>' +
      (env.items.length
        ? env.items.map((l) =>
          "<tr><td class='small'>" + fmtDT(l.created_at) + "</td>" +
          "<td><b>" + esc(l.actor_name || "ระบบ") + "</b>" + (l.actor_username ? " <small class='muted'>@" + esc(l.actor_username) + "</small>" : "") + "</td>" +
          "<td><span class='badge b-dom'>" + esc(l.action) + "</span></td>" +
          "<td class='small'>" + esc(l.target_type) + " #" + esc(l.target_id) + "</td>" +
          "<td class='small muted'>" + auditMetaHtml(l.metadata) + "</td></tr>"
        ).join("")
        : "<tr><td colspan='5'>ยังไม่มีบันทึก</td></tr>") +
      "</table></div>" + adminPagerHtml(env);
  }
  const quickCards = [
    ["รอตรวจเควส", stats.attempts_pending, "attempts"],
    ["รอตรวจโพสต์/คอมเมนต์", stats.posts_pending + stats.comments_pending, "posts"],
    ["รออนุมัติสินค้า", stats.products_pending, "products"],
    ["รอผู้ปกครอง", stats.guardian_pending, "guardian"],
  ];
  const otherStats = [
    ["ผู้ใช้", fmtN(stats.users)], ["เควสทั้งหมด", fmtN(stats.quests)], ["เควสผ่านแล้ว", fmtN(stats.attempts_approved)],
    ["สินค้าที่ขายอยู่", fmtN(stats.products)], ["การซื้อขาย", fmtN(stats.purchases)], ["โพสต์", fmtN(stats.posts)],
    ["XEN รวมในระบบ", "◈ " + fmtN(stats.xen_total)], ["Audit Logs", fmtN(stats.audit_logs)],
  ];
  el.innerHTML =
    '<div class="page-head"><div><h1 class="page-title">ห้องแอดมิน</h1>' +
    '<p class="page-sub">ภาพรวมระบบ การตรวจสอบเนื้อหา และการมอบ ' + CURRENCY + " (ทุกการกระทำถูกบันทึกใน audit log)</p></div></div>" +
    '<div class="grid-4 admin-quick" style="margin-bottom:18px">' +
    quickCards.map((c) => '<button type="button" class="stat-mini admin-quick-card' + (c[1] > 0 ? " has-pending" : "") + '" data-jump-tab="' + c[2] + '"><span>' + c[0] + "</span><b>" + fmtN(c[1]) + "</b></button>").join("") + "</div>" +
    '<div class="tab-bar">' + tabs.map((t) =>
      '<button class="tab' + (adminTab === t[0] ? " active" : "") + '" data-tab="' + t[0] + '">' + t[1] + "</button>"
    ).join("") + "</div>" +
    '<div class="panel">' + body + "</div>" +
    '<details class="panel admin-more-stats"><summary>สถิติรวมระบบ</summary><div class="grid-4" style="margin-top:14px">' +
    otherStats.map((s) => '<div class="stat-mini"><span>' + s[0] + "</span><b>" + s[1] + "</b></div>").join("") + "</div></details>";
  el.querySelectorAll("[data-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      adminTab = tab.dataset.tab;
      adminState.q = "";
      adminState.status = "";
      adminState.page = 1;
      ROUTES.admin(el);
    });
  });
  el.querySelectorAll("[data-jump-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      adminTab = btn.dataset.jumpTab;
      adminState.q = "";
      adminState.status = "";
      adminState.page = 1;
      ROUTES.admin(el);
    });
  });
  el.querySelectorAll("[data-admin-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = Number(btn.dataset.adminPage);
      if (!next || next < 1 || btn.disabled) return;
      adminState.page = next;
      ROUTES.admin(el);
    });
  });
  const filterForm = el.querySelector("#adminFilterForm");
  if (filterForm) {
    filterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const qInput = el.querySelector("#adminQ");
      adminState.q = qInput ? qInput.value.trim() : "";
      const sel = el.querySelector("#adminStatus");
      if (sel) adminState.status = sel.value;
      adminState.page = 1;
      ROUTES.admin(el);
    });
  }
  const statusSelect = el.querySelector("#adminStatus");
  if (statusSelect) {
    statusSelect.addEventListener("change", () => {
      adminState.status = statusSelect.value;
      adminState.page = 1;
      ROUTES.admin(el);
    });
  }
  const clearBtn = el.querySelector("#adminClear");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      adminState.q = "";
      adminState.status = "";
      adminState.page = 1;
      ROUTES.admin(el);
    });
  }
  const act = async (fn, msg) => {
    try { await fn(); toast(msg); ROUTES.admin(el); } catch (err) { toast(err.message, true); }
  };
  el.querySelectorAll("[data-a],[data-r]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const approve = !!btn.dataset.a;
      const submissionId = btn.dataset.a || btn.dataset.r;
      let note = "ตรวจสอบโดยแอดมิน";
      if (!approve) {
        const reason = await reasonDialog({
          title: biText("เหตุผลที่ปฏิเสธเควส", "Reason for rejecting the quest"),
          message: biText("ผู้ทำเควสจะเห็นเหตุผลนี้และสามารถส่งใหม่ได้", "The adventurer will see this reason and can submit again."),
          label: biText("เหตุผล (บังคับ)", "Reason (required)"),
          placeholder: biText("เช่น หลักฐานไม่ชัดเจน ไม่ตรงกับคำอธิบายเควส", "e.g. evidence is unclear or does not match the quest"),
        });
        if (!reason) return;
        note = reason;
      }
      await act(
        () => api("/quest-submissions/" + submissionId + "/decision", { method: "POST", body: { approve, note } }),
        approve ? "อนุมัติแล้ว" : "ปฏิเสธแล้ว"
      );
    });
  });
  el.querySelectorAll("[data-post-ok],[data-post-no]").forEach((btn) => {
    btn.addEventListener("click", () => act(
      () => api("/admin/posts/" + (btn.dataset.postOk || btn.dataset.postNo) + "/moderate", { method: "POST", body: { approve: !!btn.dataset.postOk } }),
      btn.dataset.postOk ? "อนุมัติโพสต์แล้ว" : "ปฏิเสธโพสต์แล้ว"
    ));
  });
  el.querySelectorAll("[data-comment-ok],[data-comment-no]").forEach((btn) => {
    btn.addEventListener("click", () => act(
      () => api("/admin/comments/" + (btn.dataset.commentOk || btn.dataset.commentNo) + "/moderate", { method: "POST", body: { approve: !!btn.dataset.commentOk } }),
      btn.dataset.commentOk ? "อนุมัติคอมเมนต์แล้ว" : "ปฏิเสธคอมเมนต์แล้ว"
    ));
  });
  el.querySelectorAll("[data-prod-ok],[data-prod-no]").forEach((btn) => {
    btn.addEventListener("click", () => act(
      () => api("/admin/products/" + (btn.dataset.prodOk || btn.dataset.prodNo) + "/moderate", { method: "POST", body: { approve: !!btn.dataset.prodOk } }),
      btn.dataset.prodOk ? "อนุมัติสินค้าแล้ว" : "ปฏิเสธสินค้าแล้ว"
    ));
  });
  el.querySelectorAll("[data-guardian-ok]").forEach((btn) => {
    btn.addEventListener("click", () => act(
      () => api("/admin/users/" + btn.dataset.guardianOk + "/guardian-consent", { method: "POST", body: { approve: true } }),
      "ยืนยันความยินยอมผู้ปกครองแล้ว"
    ));
  });
  el.querySelectorAll("[data-guardian-no]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const reason = await reasonDialog({
        title: biText("เหตุผลที่ปฏิเสธความยินยอมผู้ปกครอง", "Reason for rejecting guardian consent"),
        message: biText("ผู้ใช้จะเห็นสถานะถูกปฏิเสธและแก้ไขข้อมูลผู้ปกครองเพื่อส่งใหม่ได้", "The user will see the rejected status and can resubmit guardian details."),
        label: biText("เหตุผล (บังคับ)", "Reason (required)"),
        placeholder: biText("เช่น ติดต่อผู้ปกครองไม่ได้ ข้อมูลไม่ครบ", "e.g. guardian could not be reached"),
      });
      if (!reason) return;
      await act(
        () => api("/admin/users/" + btn.dataset.guardianNo + "/guardian-consent", { method: "POST", body: { approve: false, note: reason } }),
        "ปฏิเสธคำขอผู้ปกครองแล้ว"
      );
    });
  });
  el.querySelectorAll("[data-grant]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.grant;
      const input = el.querySelector('[data-gamount="' + id + '"]');
      const amount = parseInt(input.value, 10);
      if (!amount) { toast("กรอกจำนวน " + CURRENCY + " ก่อน", true); return; }
      const confirmed = await confirmDialog({
        title: biText("ยืนยันการมอบ XEN", "Confirm XEN grant"),
        message: biText(`มอบ ${fmtN(amount)} ${CURRENCY} ให้ผู้ใช้ #${id} (รางวัลพิเศษ)`, `Grant ${fmtN(amount)} ${CURRENCY} to user #${id} (special reward)`),
        confirmLabel: biText("ยืนยันมอบ", "Grant"),
        danger: true,
      });
      if (!confirmed) return;
      await act(() => api("/admin/users/" + id + "/grant", { method: "POST", body: { amount, reason: "รางวัลพิเศษ" } }), "มอบ " + fmtN(amount) + " " + CURRENCY + " แล้ว");
    });
  });
  el.querySelectorAll("[data-role]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const role = btn.dataset.val;
      const confirmed = await confirmDialog({
        title: biText("ยืนยันการเปลี่ยนสิทธิ์", "Confirm role change"),
        message: biText(`เปลี่ยนสิทธิ์ผู้ใช้ #${btn.dataset.role} เป็น ${role === "admin" ? "แอดมิน" : "ผู้ใช้"}`, `Change user #${btn.dataset.role} role to ${role === "admin" ? "Admin" : "User"}`),
        confirmLabel: biText("ยืนยันเปลี่ยนสิทธิ์", "Change role"),
        danger: true,
      });
      if (!confirmed) return;
      await act(
        () => api("/admin/users/" + btn.dataset.role + "/role", { method: "POST", body: { role } }),
        "เปลี่ยนสิทธิ์แล้ว (บันทึกใน audit log)"
      );
    });
  });
  el.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const confirmed = await confirmDialog({
        title: biText("ยืนยันการถอดสินค้า", "Confirm product removal"),
        message: biText(`ถอดสินค้า #${btn.dataset.remove} ออกจากมาร์เก็ตเพลส?`, `Remove product #${btn.dataset.remove} from the marketplace?`),
        confirmLabel: biText("ยืนยันถอดสินค้า", "Remove product"),
        danger: true,
      });
      if (!confirmed) return;
      await act(
        () => api("/admin/products/" + btn.dataset.remove + "/remove", { method: "POST" }),
        "ถอดสินค้าออกแล้ว"
      );
    });
  });
};

// In-page route re-renders (filters, tabs, unlock, admin action) glide with the same director
for (const routeKey of Object.keys(ROUTES)) {
  const originalRoute = ROUTES[routeKey];
  if (typeof originalRoute !== "function") continue;
  ROUTES[routeKey] = async function patchedRoute(el, ...args) {
    if (routeDepth > 0 || inRenderView || !el || el.id !== "app" || !document.body.classList.contains("app-active")) {
      return originalRoute.call(this, el, ...args);
    }
    const allowVT = typeof document.startViewTransition === "function" && !prefersReducedMotion();
    const direct = async () => {
      routeDepth += 1;
      let ok = false;
      try { await originalRoute.call(this, el, ...args); ok = true; }
      finally { routeDepth -= 1; }
      if (!ok) return false;
      const tabs = sectionTabsHtml(currentRouteName);
      if (tabs && !el.querySelector(".section-tabs")) el.insertAdjacentHTML("afterbegin", tabs);
      applyI18n(el);
      updateSectionTabs(allowVT);
      return true;
    };
    const outcome = await runMotionTransition({
      kind: "switch",
      root: el,
      allowVT,
      update: direct,
      prepare: () => prepareContent(el),
      animate: () => animatePageContent(el, { includeShared: false }),
    });
    if (outcome && outcome.usedVT) {
      updateSectionTabs(true);
      updateBottomTabs(currentRouteName, true);
    }
    return outcome ? outcome.result : undefined;
  };
}

// Shared-element morph source tracking (card → detail)
document.addEventListener("click", (event) => {
  if (event.defaultPrevented) return;
  if (event.button !== undefined && event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = event.target;
  if (!target || typeof target.closest !== "function") return;
  const link = target.closest("a[href^='#/quest/'], a[href^='#/product/']");
  if (!link) return;
  const card = link.closest(".item-row, .market-card");
  if (!card) return;
  pendingMorph = { el: card, href: link.getAttribute("href") || "" };
}, true);

const navbar = document.getElementById("navbar");
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");
const modeToggle = document.getElementById("modeToggle");
if (modeToggle) modeToggle.addEventListener("click", toggleDisplayMode);
syncModeUI();

function closeMobileNav() {
  if (!navLinks.classList.contains("open")) return;
  navLinks.classList.remove("open");
  navToggle.classList.remove("open");
  navToggle.setAttribute("aria-expanded", "false");
}

navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
});

navLinks.addEventListener("click", (e) => {
  if (e.target.closest("a")) closeMobileNav();
});

// Close open menus on outside click or Escape
document.addEventListener("click", (e) => {
  if (navLinks.classList.contains("open") && !navLinks.contains(e.target) && !navToggle.contains(e.target)) {
    closeMobileNav();
  }
  document.querySelectorAll("details.user-menu[open]").forEach((d) => {
    if (!d.contains(e.target)) d.removeAttribute("open");
  });
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (navLinks.classList.contains("open")) {
    closeMobileNav();
    navToggle.focus();
  }
  document.querySelectorAll("details.user-menu[open]").forEach((d) => d.removeAttribute("open"));
});

// Skip link must move focus, not change the hash route
const skipLink = document.querySelector(".skip-link");
if (skipLink) {
  skipLink.addEventListener("click", (e) => {
    e.preventDefault();
    const isApp = document.body.classList.contains("app-active");
    const target = isApp ? (document.getElementById("app") || document.querySelector("main")) : document.querySelector("main");
    if (!target) return;
    target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  });
}



const io = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("visible");
      io.unobserve(entry.target);
    });
  },
  { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
);

document.querySelectorAll(".reveal").forEach((elx) => {
  const delay = Number(elx.dataset.delay || 0);
  if (delay) elx.style.animationDelay = delay * 90 + "ms";
  io.observe(elx);
});

const counterIO = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const elx = entry.target;
      counterIO.unobserve(elx);
      const target = Number(elx.dataset.count);
      if (prefersReducedMotion()) { elx.textContent = target.toLocaleString(currentLang === "en" ? "en-US" : "th-TH"); return; }
      const start = performance.now();
      const loc = currentLang === "en" ? "en-US" : "th-TH";
      let lastText = "";
      const tick = (now) => {
        const progress = Math.min((now - start) / 1050, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        const text = Math.round(target * eased).toLocaleString(loc);
        if (text !== lastText) { lastText = text; elx.textContent = text; }
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  },
  { threshold: 0.6 }
);

document.querySelectorAll("[data-count]").forEach((elx) => counterIO.observe(elx));

const heroExpFill = document.querySelector(".hero .exp-fill");
if (heroExpFill) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      heroExpFill.style.width = heroExpFill.dataset.width + "%";
    });
  });
}

const heroVisual = document.getElementById("heroVisual");
if (heroVisual && window.matchMedia("(pointer: fine)").matches && !prefersReducedMotion()) {
  let targetX = 0, targetY = 0, curX = 0, curY = 0, raf = null;
  const renderTilt = () => {
    curX += (targetX - curX) * 0.1;
    curY += (targetY - curY) * 0.1;
    heroVisual.style.setProperty("--px", curX.toFixed(3));
    heroVisual.style.setProperty("--py", curY.toFixed(3));
    heroVisual.style.setProperty("--rx", (-curY * 3.5).toFixed(3));
    heroVisual.style.setProperty("--ry", (curX * 4.5).toFixed(3));
    if (Math.abs(targetX - curX) > 0.002 || Math.abs(targetY - curY) > 0.002) {
      raf = requestAnimationFrame(renderTilt);
    } else { raf = null; }
  };
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    if (document.body.classList.contains("app-active") || !heroVisual.getClientRects().length) return;
    targetX = (event.clientX / window.innerWidth - 0.5) * 2;
    targetY = (event.clientY / window.innerHeight - 0.5) * 2;
    if (!raf) raf = requestAnimationFrame(renderTilt);
  }, { passive: true });
}

// Soft accent halo that trails the pointer (precision pointers, motion-safe)
if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !prefersReducedMotion()) {
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  glow.setAttribute("aria-hidden", "true");
  document.body.appendChild(glow);
  let gx = window.innerWidth / 2, gy = window.innerHeight * 0.35, tx = gx, ty = gy, glowRaf = null;
  const renderGlow = () => {
    gx += (tx - gx) * 0.09;
    gy += (ty - gy) * 0.09;
    glow.style.transform = "translate3d(" + (gx - 190).toFixed(1) + "px," + (gy - 190).toFixed(1) + "px,0)";
    if (Math.abs(tx - gx) > 0.4 || Math.abs(ty - gy) > 0.4) glowRaf = requestAnimationFrame(renderGlow);
    else glowRaf = null;
  };
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    tx = event.clientX;
    ty = event.clientY;
    glow.classList.add("is-on");
    if (!glowRaf) glowRaf = requestAnimationFrame(renderGlow);
  }, { passive: true });
  document.addEventListener("pointerleave", () => glow.classList.remove("is-on"));
  window.addEventListener("blur", () => glow.classList.remove("is-on"));
}

// Unified scroll handler (navbar state + hero parallax), rAF-throttled
const heroLanding = document.getElementById("landing");
const heroVisualScroll = document.getElementById("heroVisual");
const heroTextScroll = heroLanding ? heroLanding.querySelector(".hero-text") : null;
let scrollTicking = false;
let navScrolled = null;
function applyHeroScroll() {
  scrollTicking = false;
  const y = window.scrollY || 0;
  const scrolled = y > 24;
  if (scrolled !== navScrolled) {
    navScrolled = scrolled;
    navbar.classList.toggle("scrolled", scrolled);
  }
  if (!heroLanding || heroLanding.hidden || prefersReducedMotion()) return;
  const clamped = Math.min(y, 900);
  if (heroVisualScroll) heroVisualScroll.style.setProperty("--scroll-par", (clamped * 0.12).toFixed(1) + "px");
  if (heroTextScroll) heroTextScroll.style.setProperty("--scroll-par", (clamped * 0.06).toFixed(1) + "px");
}
window.addEventListener("scroll", () => {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(applyHeroScroll);
}, { passive: true });
applyHeroScroll();

// Tactile ripple on main interactive controls
document.addEventListener("pointerdown", (event) => {
  if (prefersReducedMotion() || (event.button !== undefined && event.button !== 0)) return;
  const host = event.target.closest(".btn, .chip, .tab, .feed-tab, .license-option, .section-tabs a, .bottom-tabs a, .c-nav-btn, .nav-links a, .app-sidebar a[data-side], .react-btn, .pa-btn, .vote-btn, .ca-link, .side-item, .type-chip, .avatar-preset-btn, .profile-theme-btn, .theme-card, .focus-toggle");
  if (!host || host.disabled || host.getAttribute("aria-disabled") === "true") return;
  const rect = host.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height) * 1.25;
  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.style.width = ripple.style.height = size + "px";
  ripple.style.left = (event.clientX - rect.left - size / 2) + "px";
  ripple.style.top = (event.clientY - rect.top - size / 2) + "px";
  host.appendChild(ripple);
  setTimeout(() => ripple.remove(), 580);
}, { passive: true });

let resizeTicking = false;
window.addEventListener("resize", () => {
  if (resizeTicking) return;
  resizeTicking = true;
  requestAnimationFrame(() => {
    resizeTicking = false;
    if (window.innerWidth > 1023) closeMobileNav();
    if (currentRouteName) {
      updateBottomTabs(currentRouteName, true);
      updateSidebar(currentRouteName, true);
    }
    updateSectionTabs(true);
  });
}, { passive: true });

(async function boot() {
  try {
    const res = await fetch("/api/auth/session", { credentials: "same-origin" });
    if (res.ok) {
      const sess = await res.json();
      googleEnabled = !!sess.google_enabled;
      if (sess.authenticated) {
        sessionCookie = true;
        try { await refreshMe(); } catch (err) { sessionCookie = false; }
      }
    }
  } catch (err) {}
  updateNav();
  syncModeUI();
  syncLangUI();
  await render();
  applyI18nPage();
})();
