# บันทึกผลการทดสอบ Act 3 (Week 7 - Auth & Authorization)

* **ผู้จัดทำ:** [หลิว - 14]
* **Branch:** `week7-microservice`

## 1. ตารางสรุปผลการทดสอบ (Test Cases)

| กรณีตรวจ | Session / Cookie | Endpoint | ผลที่คาด | ผลจริง | สถานะ |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1. ไม่มี cookie | (ไม่มี) | `GET /api/v1/week7/demo/resources` | `401 UNAUTHENTICATED` | [ใส่ผลจริง หรือ ยังไม่ได้ตรวจ] | [ผ่าน / ยังไม่ได้ตรวจ] |
| 2. session ไม่รู้จัก | `demo_session=unknown` | `GET /api/v1/week7/demo/resources` | `401 UNAUTHENTICATED` | [ใส่ผลจริง หรือ ยังไม่ได้ตรวจ] | [ผ่าน / ยังไม่ได้ตรวจ] |
| 3. buyer มี session | `demo_session=week7-test-buyer` | `GET /api/v1/week7/demo/resources` | `200` + รายการสินค้า | [ใส่ผลจริง หรือ ยังไม่ได้ตรวจ] | [ผ่าน / ยังไม่ได้ตรวจ] |
| 4. buyer ดู admin audit | `demo_session=week7-test-buyer` | `GET /api/v1/week7/demo/admin/audit` | `403 FORBIDDEN` | [ใส่ผลจริง หรือ ยังไม่ได้ตรวจ] | [ผ่าน / ยังไม่ได้ตรวจ] |
| 5. admin ดู admin audit | `demo_session=week7-test-admin` | `GET /api/v1/week7/demo/admin/audit` | `200` + `{ "allowed": true }` | [ใส่ผลจริง หรือ ยังไม่ได้ตรวจ] | [ผ่าน / ยังไม่ได้ตรวจ] |

## 2. Output จริงจากการรันคำสั่ง

### 2.1 `bun test test/auth.test.ts` และ `bun run check`
```text
