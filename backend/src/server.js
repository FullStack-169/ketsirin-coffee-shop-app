import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import Drink from './models/Drink.js';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3002;
const MONGODB_URI = process.env.MONGODB_URI;

mongoose.connect(MONGODB_URI, { dbName: 'coffee_shop' })
  .then(() => console.log('Connected to MongoDB Atlas (coffee_shop)'))
  .catch((err) => console.error('MongoDB connection error:', err));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.name || 'coffee_shop'
  });
});

// ดึงรายการเครื่องดื่มทั้งหมด (รองรับค้นหา)
app.get('/api/drinks', async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const filter = q ? {
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } }
      ]
    } : {};
    const drinks = await Drink.find(filter).sort({ createdAt: -1 });
    res.json(drinks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// เพิ่มเมนูเครื่องดื่มใหม่
app.post('/api/drinks', async (req, res) => {
  try {
    const drink = await Drink.create(req.body);
    res.status(201).json(drink);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// แก้ไขเมนูเครื่องดื่ม
app.put('/api/drinks/:id', async (req, res) => {
  try {
    const updated = await Drink.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ error: 'ไม่พบเมนูเครื่องดื่ม' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ลบเมนูเครื่องดื่ม
app.delete('/api/drinks/:id', async (req, res) => {
  try {
    const deleted = await Drink.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'ไม่พบเมนูเครื่องดื่ม' });
    res.json({ message: 'ลบเมนูเรียบร้อยแล้ว' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Coffee Shop API running on http://localhost:${PORT}`);
});
