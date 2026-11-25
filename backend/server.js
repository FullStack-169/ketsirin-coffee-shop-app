import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const ALLOWED_ORIGIN = process.env.FRONTEND_URL || 'http://localhost:5173';
const STAFF_USER = process.env.DEMO_STAFF_USER || 'barista';
const STAFF_PASS = process.env.DEMO_STAFF_PASS || 'coffee1234';
const VALID_TOKEN = process.env.DEMO_TOKEN || 'dti201-coffee-staff-token';

// 1. CORS จำกัดตาม environment
app.use(cors({
  origin: ALLOWED_ORIGIN,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// Seed data สมมติ (ไม่มีข้อมูลจริงของผู้ใช้)
let coffees = [
  { id: 'c1', name: 'Americano (อเมริกาโน่)', price: 65, category: 'Espresso' },
  { id: 'c2', name: 'Caffe Latte (คาเฟ่ลาเต้)', price: 75, category: 'Milk Coffee' },
  { id: 'c3', name: 'Cappuccino (คาปูชิโน่)', price: 75, category: 'Milk Coffee' },
  { id: 'c4', name: 'Matcha Green Tea (มัทฉะลาเต้)', price: 85, category: 'Non-Coffee' }
];

let orders = [
  {
    id: 'ORD-1001',
    coffeeId: 'c1',
    coffeeName: 'Americano (อเมริกาโน่)',
    customerName: 'ลูกค้าทดสอบ A',
    note: 'หวานน้อย',
    orderStatus: 'กำลังเตรียม',
    price: 65
  }
];

// Middleware ตรวจสอบสิทธิ์ (Authorization)
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

  if (!token || token !== VALID_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized: กรุณาเข้าสู่ระบบสำหรับพนักงานก่อนทำรายการ' });
  }
  next();
}


// Health Check Endpoint สำหรับ Smoke Test และ CI
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'coffee-shop-api', timestamp: new Date().toISOString() });
});

// Public Route: ดูเมนูเครื่องดื่ม
app.get('/api/menu', (req, res) => {
  res.json(coffees);
});

// Public Route: ดูรายการสั่งซื้อ
app.get('/api/orders', (req, res) => {
  res.json(orders);
});

// Public Route: สั่งเครื่องดื่ม (พร้อม Input Validation)
app.post('/api/orders', (req, res) => {
  const { coffeeId, customerName, note } = req.body;

  if (!coffeeId || typeof coffeeId !== 'string') {
    return res.status(400).json({ error: 'กรุณาเลือกเมนูเครื่องดื่มให้ถูกต้อง' });
  }
  if (!customerName || typeof customerName !== 'string' || customerName.trim().length < 2) {
    return res.status(400).json({ error: 'กรุณาระบุชื่อผู้สั่งอย่างน้อย 2 ตัวอักษร' });
  }

  const selectedCoffee = coffees.find((c) => c.id === coffeeId);
  if (!selectedCoffee) {
    return res.status(404).json({ error: 'ไม่พบเมนูเครื่องดื่มที่เลือก' });
  }

  const newOrder = {
    id: `ORD-${Date.now().toString().slice(-4)}`,
    coffeeId: selectedCoffee.id,
    coffeeName: selectedCoffee.name,
    customerName: customerName.trim(),
    note: typeof note === 'string' && note.trim() ? note.trim() : '-',
    orderStatus: 'รอดำเนินการ',
    price: selectedCoffee.price
  };

  orders = [newOrder, ...orders];
  res.status(201).json(newOrder);
});

// Auth Route: Demo Login (ไม่ log password หรือ token เด็ดขาด)
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' });
  }

  if (username === STAFF_USER && password === STAFF_PASS) {
    console.log(`[AUTH] Staff user "${username}" logged in successfully.`);
    return res.json({
      message: 'เข้าสู่ระบบสำเร็จ',
      token: VALID_TOKEN,
      user: { username, role: 'staff' }
    });
  }

  console.warn(`[AUTH] Failed login attempt for user "${username}".`);
  return res.status(401).json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
});

// Protected Route: เพิ่มเมนูใหม่ (เฉพาะ Staff ที่ Login แล้ว)
app.post('/api/menu', requireAuth, (req, res) => {
  const { name, price, category } = req.body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'กรุณาระบุชื่อเมนูเครื่องดื่ม' });
  }
  if (typeof price !== 'number' || price <= 0) {
    return res.status(400).json({ error: 'ราคาสินค้าต้องเป็นตัวเลขที่มากกว่า 0' });
  }

  const newMenu = {
    id: `c${Date.now()}`,
    name: name.trim(),
    price,
    category: typeof category === 'string' && category.trim() ? category.trim() : 'General'
  };

  coffees.push(newMenu);
  res.status(201).json(newMenu);
});

// Protected Route: ลบคำสั่งซื้อ (เฉพาะ Staff ที่ Login แล้ว)
app.delete('/api/orders/:id', requireAuth, (req, res) => {
  const { id } = req.params;
  const exists = orders.some((o) => o.id === id);

  if (!exists) {
    return res.status(404).json({ error: 'ไม่พบรายการคำสั่งซื้อที่ต้องการลบ' });
  }

  orders = orders.filter((o) => o.id !== id);
  res.json({ message: 'ลบรายการคำสั่งซื้อสำเร็จ' });
});

// Global Error Handler: ไม่ส่ง stack trace ให้ผู้ใช้
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err.message);
  res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่อีกครั้ง' });
});

app.listen(PORT, () => {
  console.log(`Coffee Shop API running securely on http://localhost:${PORT}`);
});

