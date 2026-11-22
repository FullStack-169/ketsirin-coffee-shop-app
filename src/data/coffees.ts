import type { Coffee } from '../types';

export const coffees: Coffee[] = [
  { id: 'c1', name: 'Americano', category: 'Coffee', price: 55, description: 'เอสเปรสโซเข้มข้นผสมน้ำเย็น' },
  { id: 'c2', name: 'Latte', category: 'Coffee', price: 60, description: 'เอสเปรสโซผสานนมอุ่นนุ่มนวล' },
  { id: 'c3', name: 'Matcha Latte', category: 'Non-Coffee', price: 65, description: 'ชาเขียวมัทฉะพรีเมียมจากญี่ปุ่น' },
  { id: 'c4', name: 'Cappuccino', category: 'Coffee', price: 60, description: 'เอสเปรสโซพร้อมฟองนมนุ่มฟู' },
  { id: 'c5', name: 'Cocoa', category: 'Non-Coffee', price: 55, description: 'โกโก้เข้มข้นหอมหวาน' },
];