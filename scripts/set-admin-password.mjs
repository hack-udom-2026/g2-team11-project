#!/usr/bin/env node
// สร้าง SQL สำหรับเปลี่ยนรหัสผ่าน admin โดยพิมพ์รหัสในเทอร์มินัลเอง (ไม่เก็บ/ไม่พิมพ์รหัสผ่าน)
// ใช้ hash รูปแบบ salt:hash (PBKDF2-SHA256 10,000 รอบ) ซึ่งโค้ดที่ deploy อยู่ตอนนี้ตรวจสอบได้ทันที
// โค้ดเวอร์ชันใหม่ก็รับรูปแบบนี้ได้ และจะ rehash เป็นรูปแบบใหม่ให้อัตโนมัติเมื่อล็อกอินครั้งถัดไป
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";

export const LEGACY_ITERATIONS = 10000;
export const MIN_PASSWORD_LENGTH = 8;

export function legacyPasswordHash(password, salt = randomBytes(16).toString("hex")) {
  const digest = pbkdf2Sync(String(password), salt, LEGACY_ITERATIONS, 32, "sha256").toString("hex");
  return `${salt}:${digest}`;
}

export function buildAdminPasswordSql(password, username = "admin") {
  const pw = String(password || "");
  if (pw.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`);
  }
  if (pw.length > 200) {
    throw new Error("รหัสผ่านยาวเกินไป (สูงสุด 200 ตัวอักษร)");
  }
  const hash = legacyPasswordHash(pw);
  const safeUser = String(username).replace(/'/g, "''");
  return [
    `-- เปลี่ยนรหัสผ่านบัญชี ${safeUser} (รันใน Cloudflare Dashboard → D1 → Console)`,
    `UPDATE users SET password_hash = '${hash}' WHERE username = '${safeUser}';`,
    `-- ออกจากระบบทุกเซสชันเดิมของบัญชีนี้`,
    `DELETE FROM sessions WHERE user_id = (SELECT id FROM users WHERE username = '${safeUser}');`,
  ].join("\n");
}

function readHidden(promptText) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error("ต้องรันในเทอร์มินัลที่พิมพ์รหัสแบบซ่อนได้ (TTY) เท่านั้น"));
      return;
    }
    const stdin = process.stdin;
    process.stdout.write(promptText);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";

    const cleanup = () => {
      stdin.removeListener("data", onData);
      if (typeof stdin.setRawMode === "function") stdin.setRawMode(false);
      stdin.pause();
    };
    const finish = (err) => {
      cleanup();
      process.stdout.write("\n");
      if (err) reject(err);
      else resolve(value);
    };
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\u0003") return finish(new Error("ยกเลิกแล้ว"));
        if (ch === "\r" || ch === "\n") return finish();
        if (ch === "\u007f" || ch === "\b") {
          if (value.length) {
            value = value.slice(0, -1);
            process.stdout.write("\b \b");
          }
          continue;
        }
        if (ch < " ") continue;
        value += ch;
        process.stdout.write("*");
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  console.log("ตั้งรหัสผ่านใหม่สำหรับบัญชี admin (ระบบจะไม่บันทึกหรือแสดงรหัสผ่าน)");
  console.log(`รหัสผ่านต้องมีอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`);
  const first = await readHidden("รหัสผ่านใหม่: ");
  const second = await readHidden("พิมพ์รหัสผ่านอีกครั้ง: ");
  if (first !== second) {
    throw new Error("รหัสผ่านทั้งสองครั้งไม่ตรงกัน");
  }
  const sql = buildAdminPasswordSql(first);
  console.log("\nคัดลอก SQL ด้านล่างไปวางใน Cloudflare Dashboard → Workers & Pages → D1 → Console:\n");
  console.log(sql);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("ไม่สำเร็จ: " + (err && err.message ? err.message : String(err)));
    process.exitCode = 1;
  });
}
