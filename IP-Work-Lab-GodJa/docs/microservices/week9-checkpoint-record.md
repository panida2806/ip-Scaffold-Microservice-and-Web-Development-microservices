# Week 9 Checkpoint Record

- Date: 2026-12-29
- Branch: main
- Runtime/OS: Bun 1.4.2 / Windows (PowerShell)
- Working directory: IP-Work-Lab-GodJa/microservices

## Commands & Results
- `bun run check`: PASS (lint, typecheck, bun test)
- `curl.exe -i http://localhost:3101/health`: HTTP 200, `{"service":"catalog","status":"ok","database":"services/catalog/data/catalog.sqlite"}`
- `curl.exe -i http://localhost:3102/health`: HTTP 200, `{"service":"orders","status":"ok","database":"services/orders/data/orders.sqlite"}`
- Migration: `drizzle-kit generate` & `migrate` applied for both `catalog` and `orders`
- `git diff --check`: PASS (มีเฉพาะ warning LF/CRLF บน Windows)

## Acceptance Cases
| กรณีที่ตรวจ | ผลที่คาด | ผลจริง | สถานะ |
| ฐานข้อมูล | คนละไฟล์ (`catalog.sqlite`, `orders.sqlite`) | แยกไฟล์ตาม config ของแต่ละ Service | PASS |
| Port | Catalog 3101 และ Order 3102 | 3101 และ 3102 ตอบสนองตามที่ตั้งค่า | PASS |
| Health | แต่ละ Service ตอบ 200 | ทั้งคู่ตอบ HTTP 200 OK | PASS |
| ขอบเขต | ไม่เปิด DB หรือ import schema/client ข้าม Service | แยกไฟล์ schema/client/config ของแต่ละ Service | PASS |

## ยังไม่ได้ตรวจ / ข้อจำกัด
- การสร้างคำสั่งซื้อจริงผ่าน API และการสื่อสาร HTTP ข้าม Service (แผน Week 10)
- ยังไม่ได้ตรวจ import/grep ทุกไฟล์ใน repo แบบอัตโนมัติ (ตรวจจากโครงสร้างและไฟล์ที่สร้างใหม่)

## Notes & Feedback (รายบุคคล)
- ผู้เรียน: (กรอกชื่อ/เลขที่)
- คำตอบสั้น ๆ:
  - Snapshot: เก็บชื่อ/ราคา ณ เวลาสั่งซื้อเพื่อไม่ให้เปลี่ยนตามราคาปัจจุบันของ Catalog
  - Schema ข้าม Service: เพิ่ม coupling และเสี่ยงละเมิด data ownership
  - Health 200: บอกว่า process และ DB ของตนพร้อม แต่ยังไม่ยืนยันการสั่งซื้อหรือการเรียกข้าม Service
