# Durable Object Starter — Counter with SQLite storage

Worker + Durable Object ตัวอย่างสำหรับนับเลขและเก็บค่าถาวรใน SQLite storage ของ Durable Object

## รันในเครื่อง

```sh
npm install
npx wrangler dev
```

เปิด `http://localhost:8787/?name=default` เพื่อดูค่าปัจจุบัน

- `http://localhost:8787/increment?name=default` — เพิ่ม 1
- `http://localhost:8787/decrement?name=default` — ลด 1
- `http://localhost:8787/reset?name=default` — ตั้งกลับเป็น 0

เปลี่ยน `name` เพื่อแยกตัวนับคนละตัว (แต่ละชื่อมี Durable Object และฐานข้อมูล SQLite ของตัวเอง)

## Deploy

```sh
npx wrangler deploy
```
