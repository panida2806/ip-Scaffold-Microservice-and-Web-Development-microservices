# แผนหน้าเว็บ Week 7

## Route plan


| URL | File Path | Data Source | Content |
|---|---|---|---|
| `/week7` | `src/routes/week7/+page.svelte` | `resources.json` | หน้าแสดงรายการข้อมูลตัวอย่าง |
| `/week7/account` | `src/routes/week7/account/+page.svelte` | Demo Login State | หน้าบัญชีผู้ใช้และสถานะ Login |

## 2. Shared Layout

**File:** `src/routes/week7/+layout.svelte`

ภายใน Layout ประกอบด้วย
- เมนูนำทาง (Navigation)
- ลิงก์ไปหน้า `/week7`
- ลิงก์ไปหน้า `/week7/account`
- ส่วนแสดงเนื้อหาของแต่ละหน้า (`slot` หรือ `children` ตามรูปแบบ SvelteKit)

เหตุผลที่วางเมนูไว้ใน Layout เพราะต้องการให้เมนูแสดงเหมือนกันทุกหน้า และไม่ต้องเขียนเมนูซ้ำ

## 3. Page Outline

### หน้า `/week7`
- หัวข้อหน้า
- เมนูนำทาง
- รายการข้อมูลตัวอย่าง
- แสดงข้อมูล ID, Code, Name และสถานะ Active

### หน้า `/week7/account`
- หัวข้อบัญชีผู้ใช้
- เมนูนำทาง
- แสดงสถานะ Login / Logout
- ปุ่ม Login และ Logout
- ส่วนแสดงข้อมูลบัญชีตัวอย่าง

## 4. DOM Map

### หน้า `/week7`
- `main` — ส่วนเนื้อหาหลัก
- `h1` — หัวข้อหน้า
- `section` — ส่วนรายการข้อมูล
- `ul` — รายการข้อมูล
- `li` — ข้อมูลแต่ละรายการ
- `p` — แสดงรายละเอียดข้อมูล

### หน้า `/week7/account`
- `main` — ส่วนเนื้อหาหลัก
- `h1` — หัวข้อบัญชี
- `section` — ส่วนสถานะบัญชี
- `p` — แสดงสถานะ Login / Logout
- `button` — ปุ่ม Login และ Logout

### Shared Layout
- `nav` — เมนูนำทาง
- `a` — ลิงก์ไปยังแต่ละหน้า

## 5. Explanation

หน้า `/week7/account` มาจากโฟลเดอร์ `src/routes/week7/account/` และไฟล์ `+page.svelte` เนื่องจาก SvelteKit ใช้ระบบ File-based Routing โดยชื่อโฟลเดอร์จะกำหนด URL ของหน้าเว็บ

เมนูนำทางอยู่ใน `+layout.svelte` เพื่อให้ทุกหน้าภายในเส้นทาง Week 7 ใช้เมนูร่วมกัน ลดการเขียนโค้ดซ้ำ และทำให้โครงสร้างหน้าเว็บเป็นระเบียบ

ข้อมูลตัวอย่างจะเก็บไว้ในไฟล์ JSON เพื่อให้สามารถนำไปใช้ใน Action 2 สำหรับการโหลดและแสดงข้อมูลบนหน้าเว็บได้


## Action 3 — ผลการทดสอบ

- ตรวจสอบหน้า `/week7` และ `/week7/account` ผ่าน
- ตรวจสอบเมนูและการแสดงข้อมูล JSON ผ่าน
- ทดสอบ Login และ Logout ผ่าน
- ทดสอบเปิดหน้า Account โดยตรงผ่าน
- ทดสอบกรณีข้อมูลว่างและ HTTP Error ผ่าน

**สรุปผล:** การทดสอบทั้งหมดผ่าน เว็บทำงานได้ตามที่กำหนด ทั้งการเปลี่ยนหน้า การโหลดข้อมูล และการเปลี่ยนสถานะ Login/Logout

คำสั่งที่ใช้: `npx playwright test e2e/week7-routing-load.spec.ts`

วันที่ทดสอบ: 24/12/2026
ผลการทดสอบ: ผ่านทั้งหมด