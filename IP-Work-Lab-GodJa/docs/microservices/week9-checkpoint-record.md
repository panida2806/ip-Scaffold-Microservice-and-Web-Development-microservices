# Week 9 checkpoint
- Branch: main
- OS / runtime version: Windows (PowerShell), Bun 1.4.2
- Working directory: IP-Work-Lab-GodJa/microservices/
- คำสั่งที่ใช้: bun services/catalog/src/index.ts, bun services/orders/src/index.ts, curl.exe -i http://localhost:3101/health, curl.exe -i http://localhost:3102/health, bun run check, git diff --check, git status --short
-  ตรวจวันที่: 29 ธันวาคม 2026


| กรณีที่ตรวจ | ผลที่คาด | ผลจริง | สถานะ |
| :--- | :--- | :--- | :--- |
| Catalog health | HTTP 200, ชื่อ Service และฐานข้อมูล | 200, service=catalog, database=services/catalog/data/catalog.sqlite, status=ok | ผ่าน |
| Order health | HTTP 200, ชื่อ Service และฐานข้อมูล | 200, service=orders, database=services/orders/data/orders.sqlite, status=ok | ผ่าน |
| migration | สร้างตารางแยกตาม Service | generate และ migrate ผ่านทั้ง catalog และ orders (มี warning postinstall ของ better-sqlite3 บน Windows) | ผ่าน |
| bun run check | lint, typecheck, test ผ่าน | lint, typecheck และ bun test (auth, catalog, health, orders) ผ่านทั้งหมด | ผ่าน |
| ขอบเขต DB / imports | ไม่เข้าถึงข้าม Service โดยตรง | แยก schema/client/config และไฟล์ SQLite ตาม Service; ยังไม่ได้รัน grep ตรวจทุกไฟล์อัตโนมัติ | ตรวจยังไม่ครบ |
| Git status / diff | เฉพาะไฟล์ใน scope; ไม่ stage SQLite | ไม่พบไฟล์ SQLite; มี warning LF/CRLF ใน diff --check; ยังไม่ได้ตรวจ diff รายบรรทัด | ตรวจยังไม่ครบ |

- ยังไม่ได้ตรวจ: การตรวจ import/grep ทุกไฟล์ใน repo แบบอัตโนมัติ และการรีวิว git diff รายบรรทัด; test ชุดเดิมไม่ได้ยิง HTTP ข้าม Service ใหม่โดยตรง
- ยังไม่ได้สร้าง endpoint สำหรับสั่งซื้อสินค้า
- ยังไม่ได้ตรวจการสื่อสารผ่าน HTTP ระหว่าง Order และ Catalog (เป็นแผนสำหรับ Week 10)

## คำตอบรายบุคคล
- ชื่อผู้เรียน: หลิว / 14
- คำถาม: health 200 พิสูจน์อะไร? 
ยืนยัน readiness เบื้องต้นของ process และ DB ของ Service นั้น ๆ เท่านั้น ไม่ได้แปลว่า data consistency, auth หรือการสื่อสารระหว่าง Catalog กับ Orders พร้อมใช้งาน
- Feedback: