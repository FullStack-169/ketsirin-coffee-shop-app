export type Coffee = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
};

// 1. เพิ่ม Type สถานะการรับเครื่องดื่ม
export type OrderStatus = 'dine-in' | 'takeaway' | 'delivery';

export type CoffeeOrder = {
  id: string;
  coffeeId: string;
  customerName: string;
  note: string;
  orderStatus: OrderStatus; // เพิ่ม field ใหม่
  createdAt: string;
  updatedAt: string;
};

export type NewCoffeeOrder = Pick<CoffeeOrder, 'coffeeId' | 'customerName' | 'note' | 'orderStatus'>;