# Week 8 Order Rules

## Goal
ระบุพฤติกรรมการสร้างคำสั่งซื้อ การเก็บราคา ณ เวลาสั่ง การตรวจความเป็นเจ้าของ และการเปลี่ยนสถานะคำสั่งซื้อในระดับ service/data layer (ยังไม่รวม payment, stock reservation และ public API) โดยให้ 1 คำสั่งซื้อมีสินค้าได้ 1 ชนิด เพื่อให้กฎข้อมูลและขอบเขต transaction ชัดเจน

## Trusted inputs
- `productId` และ `quantity` มาจากคำขอ (request)
- ชื่อสินค้าและราคาต่อหน่วยต้องอ่านจากฐานข้อมูลเท่านั้น (ห้ามเชื่อค่าที่ส่งมาจาก client/browser)
- ผู้เป็นเจ้าของคำสั่งซื้อ (`actorUserId` / owner) มาจากข้อมูลยืนยันตัวตนที่เชื่อถือได้ (auth context)

## Rules
- `quantity` ต้องเป็นจำนวนเต็มตั้งแต่ 1 ถึง 5
- สินค้า (`productId`) ต้องมีอยู่ในฐานข้อมูล
- คำสั่งซื้อ (`orders`) และรายการสินค้า (`order_items`) ต้องบันทึกสำเร็จหรือย้อนกลับ (rollback) พร้อมกัน
- สถานะเริ่มต้นของคำสั่งซื้อที่สร้างใหม่คือ `pending`
- ห้ามนำค่า `price`, `productName`, `totalAmount`, `status` หรือ `userId` จากฝั่ง client มาใช้บันทึก

## Transaction boundary
- ขั้นตอนภายใน 1 transaction:
  1. สร้างแถวในตาราง `orders` ด้วยสถานะ `pending` และเจ้าของจาก auth context
  2. อ่านข้อมูลสินค้า (`productId`) จากฐานข้อมูลเพื่อนำชื่อและราคาต่อหน่วยมาใช้
  3. บันทึกแถวในตาราง `order_items` พร้อมข้อมูล price snapshot และจำนวนที่สั่ง
- กรณีที่ต้องย้อนกลับ (rollback):
  - ไม่พบ `productId` ในฐานข้อมูล
  - เกิดข้อผิดพลาดระหว่างบันทึก `order_items`
  - ข้อผิดพลาดใด ๆ ภายใน transaction ต้องทำให้ข้อมูลใน `orders` และ `order_items` ถูกย้อนกลับทั้งหมด ไม่เหลือคำสั่งซื้อค้าง (orphan order)

## Price snapshot
- เมื่อสร้างคำสั่งซื้อสำเร็จ ต้องคัดลอก **ชื่อสินค้า** และ **ราคาต่อหน่วย** (หน่วยเป็นสตางค์) ณ เวลาที่สั่งซื้อเก็บไว้ใน `order_items`
- หากชื่อหรือราคาสินค้าใน catalog เปลี่ยนแปลงภายหลัง (เช่น จาก 12,900 เป็น 14,900 สตางค์) คำสั่งซื้อเดิมและยอดรวมที่บันทึกไว้แล้วต้องไม่เปลี่ยนแปลง

## Ownership and allowed state transitions
- **สิทธิ์การอ่าน/ยกเลิก (Ownership):** เฉพาะเจ้าของคำสั่งซื้อที่ยืนยันตัวตนแล้ว (`actorUserId` ตรงกับเจ้าของคำสั่งซื้อ) เท่านั้นที่สามารถอ่านรายละเอียดหรือยกเลิกคำสั่งซื้อของตนได้
- **การเปลี่ยนสถานะที่อนุญาต (State transitions):**
  - สร้างใหม่ → `pending`
  - `pending` → `cancelled` (ทำได้โดยเจ้าของเท่านั้น)
  - สถานะอื่น เช่น `confirmed` → `cancelled` **ไม่อนุญาต** ให้ยกเลิก

## Acceptance cases
| Case | Input | Expected result | Must not happen |
|---|---|---|---|
| สร้างคำสั่งซื้อสำเร็จ (Happy path) | `actor=user-a`, `productId=pen-01` (ราคา 12,900), `quantity=2` | สร้างคำสั่งซื้อสถานะ `pending`, บันทึก snapshot ราคา `12,900` และยอดรวม `25,800` | ราคาจาก browser/client ถูกนำมาใช้ หรือสร้างไม่ครบทั้ง `orders` และ `order_items` |
| Price snapshot หลัง catalog เปลี่ยน | มีคำสั่งซื้อเดิมราคา `12,900` จากนั้นแก้ราคา `pen-01` เป็น `14,900` แล้วอ่านคำสั่งซื้อเดิม | แสดงชื่อสินค้า ราคาต่อหน่วย `12,900` และยอดรวม `25,800` ตามเวลาสั่งซื้อ | ราคาหรือยอดรวมของคำสั่งซื้อเดิมเปลี่ยนเป็น `14,900` / `29,800` |
| `quantity` ต่ำกว่าขอบเขต | `actor=user-a`, `productId=pen-01`, `quantity=0` | ปฏิเสธคำขอด้วยข้อผิดพลาดด้าน validation | มีแถวใหม่ถูกเพิ่มใน `orders` หรือ `order_items` |
| `quantity` เกินขอบเขต | `actor=user-a`, `productId=pen-01`, `quantity=6` | ปฏิเสธคำขอด้วยข้อผิดพลาดด้าน validation | มีแถวใหม่ถูกเพิ่มใน `orders` หรือ `order_items` |
| `quantity` ไม่ใช่จำนวนเต็ม | `actor=user-a`, `productId=pen-01`, `quantity=1.5` | ปฏิเสธคำขอด้วยข้อผิดพลาดด้าน validation | ปัดเศษอัตโนมัติหรือบันทึกคำสั่งซื้อลงฐานข้อมูล |
| ไม่พบสินค้า (Rollback) | `actor=user-a`, `productId=missing-01`, `quantity=1` | ปฏิเสธคำขอและ rollback transaction ทั้งหมด | เหลือแถว `orders` สถานะ `pending` ค้างอยู่โดยไม่มี `order_items` |
| บันทึก `order_items` ล้มเหลว (Rollback) | `actor=user-a`, `productId=pen-01`, `quantity=1` (จำลอง insert `order_items` พลาด) | ปฏิเสธคำขอและ rollback transaction ทั้งหมด | เหลือแถว `orders` ค้างอยู่ในฐานข้อมูล |
| ผู้ใช้อื่นพยายามอ่านคำสั่งซื้อ | `actor=user-b` อ่านคำสั่งซื้อของ `user-a` | ปฏิเสธคำขอ (forbidden หรือไม่พบข้อมูลสำหรับผู้ใช้นี้) | เปิดเผยรายละเอียดคำสั่งซื้อหรือรายการสินค้าของ `user-a` |
| เจ้าของยกเลิกคำสั่งซื้อสถานะ `pending` | `actor=user-a` ยกเลิกคำสั่งซื้อสถานะ `pending` ของตนเอง | เปลี่ยนสถานะจาก `pending` เป็น `cancelled` สำเร็จ | ลบแถวคำสั่งซื้อออกจากฐานข้อมูล หรือแก้ข้อมูล price snapshot |
| เจ้าของยกเลิกคำสั่งซื้อสถานะ `confirmed` | `actor=user-a` ยกเลิกคำสั่งซื้อสถานะ `confirmed` ของตนเอง | ปฏิเสธคำขอ (invalid state transition) | เปลี่ยนสถานะคำสั่งซื้อจาก `confirmed` เป็น `cancelled` |