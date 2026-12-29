# Week 8 Order Rules & Acceptance Criteria

##  (Scope)
- **Order granularity:** 1 order ต่อ 1 ประเภทสินค้า
- **Client input:** รับเฉพาะ `productId` และ `quantity`
- **Auth context:** ระบุเจ้าของคำสั่งซื้อผ่าน `actorUserId` (ไม่รับจาก body ของ client)
- **Price snapshot:** ดึงราคาและชื่อสินค้าจากฐานข้อมูล ณ เวลาสร้างคำสั่งซื้อ แล้วเก็บ snapshot ลง `order_items` (รวมคำนวณ `total_cents` ในฝั่ง service)
- **Lifecycle:** สถานะเริ่มต้นเป็น `pending` และอนุญาตให้ยกเลิกได้เฉพาะจาก `pending` ไปเป็น `cancelled`

##  (Business Rules)
1. `quantity` ต้องเป็นจำนวนเต็มในช่วง `1..5` เท่านั้น
2. คำสั่งซื้อใหม่ต้องมีสถานะ `pending` เสมอ
3. การเปลี่ยนราคาใน catalog ต้องไม่กระทบ snapshot ราคาและยอดรวมของคำสั่งซื้อที่สร้างไปแล้ว
4. การสร้างคำสั่งซื้อต้องเกิดใน transaction แบบ atomic หากไม่พบสินค้าหรือเกิดข้อผิดพลาดต้อง rollback ทั้งหมด
5. การอ่านคำสั่งซื้อต้องตรวจความเป็นเจ้าของ (`user_id === actorUserId`)
6. การยกเลิกคำสั่งซื้อต้องตรวจทั้งความเป็นเจ้าของและสถานะ `pending` ก่อนเปลี่ยนเป็น `cancelled`

## Acceptance Test Cases (10 กรณี)

| # | กรณี | ข้อมูลเข้า / เงื่อนไข | ผลที่คาดหวัง | ประเภทการตรวจ |
| --- | --- | --- | --- | --- |
| 1 | `quantity` ขอบเขตล่าง | `quantity = 1` (integer) | ผ่านการตรวจสอบ | Pure check |
| 2 | `quantity` ขอบเขตบน | `quantity = 5` (integer) | ผ่านการตรวจสอบ | Pure check |
| 3 | `quantity` นอกช่วง/ไม่ใช่จำนวนเต็ม | `0`, `6`, `-1`, `1.5`, `NaN` | ปฏิเสธ (throw/reject) | Pure check |
| 4 | สถานะที่ยกเลิกได้ | `status = 'pending'` | อนุญาตให้ยกเลิก (`true`) | Pure check |
| 5 | สถานะที่ห้ามยกเลิก | `status = 'cancelled'`, `'paid'`, `'shipped'` | ปฏิเสธการยกเลิก (`false`) | Pure check |
| 6 | สร้างคำสั่งซื้อพร้อม snapshot | สินค้ามีใน DB, `quantity` 1–5, `actorUserId = A` | สร้าง `pending`, บันทึก `product_name_snapshot`, `unit_price_cents_snapshot`, `total_cents` | DB integration |
| 7 | คงราคา snapshot หลังแก้ catalog | แก้ราคาสินค้าใน catalog ภายหลัง | snapshot และ `total_cents` ของคำสั่งซื้อเดิมไม่เปลี่ยน | DB integration |
| 8 | Rollback เมื่อไม่พบสินค้า | อ้างอิง `productId` ที่ไม่มีใน DB | Transaction rollback ไม่เหลือแถวค้างใน `orders` และ `order_items` | DB integration |
| 9 | Ownership บนการอ่าน | `actorUserId = B` เรียกอ่าน order ของ `A` | ปฏิเสธการเข้าถึง / ไม่คืนข้อมูลของ `A` | DB integration |
| 10 | Ownership & state บนการยกเลิก | `actorUserId = B` พยายามยกเลิก order ของ `A` หรือยกเลิก order ที่ `cancelled` แล้ว | ปฏิเสธและสถานะเดิมไม่เปลี่ยน | DB integration |

## ข้อจำกัดของหลักฐาน (Scope Limitations)
- เอกสารและชุดทดสอบนี้ยืนยันระดับ service/data layer และ migration replay เท่านั้น
- ยังไม่ยืนยัน live HTTP API routes หรือการเข้าสู่ระบบจริง