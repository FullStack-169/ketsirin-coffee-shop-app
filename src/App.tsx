import { useEffect, useState } from 'react';

interface CoffeeMenu {
  id: string;
  name: string;
  price: number;
  category: string;
}

interface OrderRecord {
  id: string;
  coffeeId: string;
  coffeeName: string;
  customerName: string;
  note: string;
  orderStatus: string;
  price: number;
}

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export default function App() {
  const [menu, setMenu] = useState<CoffeeMenu[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selectedCoffeeId, setSelectedCoffeeId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [note, setNote] = useState<string>('');

  // Staff Authentication State
  const [token, setToken] = useState<string>(() => sessionStorage.getItem('staff_token') || '');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showLoginPanel, setShowLoginPanel] = useState<boolean>(false);

  // Menu Management State
  const [newMenuName, setNewMenuName] = useState<string>('');
  const [newMenuPrice, setNewMenuPrice] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const notify = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4000);
  };

  const fetchData = async () => {
    try {
      const [menuRes, ordersRes] = await Promise.all([
        fetch(`${API_BASE}/menu`),
        fetch(`${API_BASE}/orders`)
      ]);
      if (menuRes.ok) {
        const menuData: CoffeeMenu[] = await menuRes.json();
        setMenu(menuData);
        if (menuData.length > 0 && !selectedCoffeeId) {
          setSelectedCoffeeId(menuData[0].id);
        }
      }
      if (ordersRes.ok) {
        setOrders(await ordersRes.json());
      }
    } catch {
      notify('error', 'ไม่สามารถเชื่อมต่อกับระบบเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการทำงานของระบบหลังบ้าน');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 2) {
      notify('error', 'กรุณาระบุชื่อผู้สั่งซื้ออย่างน้อย 2 ตัวอักษร');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coffeeId: selectedCoffeeId,
          customerName: customerName.trim(),
          note: note.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'เกิดข้อผิดพลาดในการบันทึกคำสั่งซื้อ');
        return;
      }
      setOrders([data, ...orders]);
      setCustomerName('');
      setNote('');
      notify('success', `บันทึกคำสั่งซื้อรหัส ${data.id} เรียบร้อยแล้ว`);
    } catch {
      notify('error', 'ไม่สามารถส่งข้อมูลคำสั่งซื้อได้');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
        return;
      }
      sessionStorage.setItem('staff_token', data.token);
      setToken(data.token);
      setUsername('');
      setPassword('');
      setShowLoginPanel(false);
      notify('success', 'เข้าสู่ระบบเจ้าหน้าที่เรียบร้อยแล้ว');
    } catch {
      notify('error', 'ไม่สามารถเชื่อมต่อระบบยืนยันตัวตนได้');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('staff_token');
    setToken('');
    notify('success', 'ออกจากระบบเรียบร้อยแล้ว');
  };

  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(newMenuPrice);
    if (!newMenuName.trim() || isNaN(priceNum) || priceNum <= 0) {
      notify('error', 'กรุณาระบุชื่อรายการเครื่องดื่มและราคาให้ถูกต้อง');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/menu`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newMenuName.trim(), price: priceNum, category: 'Standard' })
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'ไม่มีสิทธิ์ดำเนินการเพิ่มรายการเครื่องดื่ม');
        return;
      }
      setMenu([...menu, data]);
      setNewMenuName('');
      setNewMenuPrice('');
      notify('success', `เพิ่มรายการ "${data.name}" เข้าสู่ระบบเรียบร้อยแล้ว`);
    } catch {
      notify('error', 'เกิดข้อผิดพลาดในการเพิ่มรายการเครื่องดื่ม');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    try {
      const res = await fetch(`${API_BASE}/orders/${orderId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'ไม่มีสิทธิ์ลบรายการคำสั่งซื้อ');
        return;
      }
      setOrders(orders.filter((o) => o.id !== orderId));
      notify('success', `ลบรายการคำสั่งซื้อรหัส ${orderId} เรียบร้อยแล้ว`);
    } catch {
      notify('error', 'ไม่สามารถลบรายการคำสั่งซื้อได้');
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#FBF9F6', fontFamily: '"Sarabun", "Inter", system-ui, sans-serif', color: '#2C1E16' }}>
      {/* Executive Espresso Navigation Bar */}
      <header style={{ backgroundColor: '#2C1E16', borderBottom: '3px solid #A47E53', padding: '18px 32px', boxShadow: '0 2px 6px rgba(44, 30, 22, 0.12)' }}>
        <div style={{ maxWidth: '940px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '21px', fontWeight: 700, color: '#FAF6F0', letterSpacing: '0.01em' }}>
              ระบบจัดการร้านกาแฟและคำสั่งซื้อ
            </h1>
            <p style={{ margin: '3px 0 0', fontSize: '13px', color: '#D6C7B2' }}>
              Coffee Shop Order &amp; Menu Management System
            </p>
          </div>
          <div>
            {token ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#FAF6F0', backgroundColor: '#4A3222', border: '1px solid #A47E53', padding: '6px 14px', borderRadius: '6px' }}>
                  สถานะ: เจ้าหน้าที่ผู้ดูแลระบบ
                </span>
                <button
                  onClick={handleLogout}
                  style={{ padding: '7px 15px', backgroundColor: '#7F1D1D', color: '#FEF2F2', border: '1px solid #991B1B', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}
                >
                  ออกจากระบบ
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowLoginPanel(!showLoginPanel)}
                style={{ padding: '8px 18px', backgroundColor: '#8C6239', color: '#FFFFFF', border: '1px solid #A47E53', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}
              >
                {showLoginPanel ? 'ปิดหน้าต่างเข้าสู่ระบบ' : 'เข้าสู่ระบบสำหรับเจ้าหน้าที่'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '940px', margin: '32px auto', padding: '0 20px' }}>
        {/* Status Notification */}
        {statusMessage && (
          <div
            style={{
              padding: '13px 18px',
              marginBottom: '22px',
              borderRadius: '8px',
              fontSize: '14px',
              backgroundColor: statusMessage.type === 'success' ? '#F2F7F2' : '#FDF2F2',
              color: statusMessage.type === 'success' ? '#1E4620' : '#8A1C1C',
              border: `1px solid ${statusMessage.type === 'success' ? '#B7D4B8' : '#EAB8B8'}`,
              fontWeight: 600
            }}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Staff Authentication Panel */}
        {showLoginPanel && !token && (
          <section style={{ backgroundColor: '#FFFFFF', border: '1px solid #DCD2C4', borderTop: '4px solid #6F4E37', padding: '24px', borderRadius: '8px', marginBottom: '24px', boxShadow: '0 2px 6px rgba(44, 30, 22, 0.05)' }}>
            <h2 style={{ margin: '0 0 6px', fontSize: '17px', fontWeight: 700, color: '#2C1E16' }}>
              ยืนยันตัวตนสำหรับเจ้าหน้าที่
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#6E5A4B' }}>
              กรุณากรอกบัญชีผู้ใช้งานเพื่อเข้าถึงสิทธิ์การจัดการรายการเครื่องดื่มและคำสั่งซื้อ (บัญชีสำหรับทดสอบ: barista / coffee1234)
            </p>
            <form onSubmit={handleLogin} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="ชื่อผู้ใช้งาน (Username)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{ flex: 1, minWidth: '180px', padding: '10px 12px', borderRadius: '6px', border: '1px solid #CFC3B3', fontSize: '14px', backgroundColor: '#FCFBF9', color: '#2C1E16' }}
              />
              <input
                type="password"
                placeholder="รหัสผ่าน (Password)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ flex: 1, minWidth: '180px', padding: '10px 12px', borderRadius: '6px', border: '1px solid #CFC3B3', fontSize: '14px', backgroundColor: '#FCFBF9', color: '#2C1E16' }}
              />
              <button
                type="submit"
                style={{ padding: '10px 22px', backgroundColor: '#4A3222', color: '#FFFFFF', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
              >
                เข้าสู่ระบบ
              </button>
            </form>
          </section>
        )}

        {/* Staff Menu Management Panel */}
        {token && (
          <section style={{ backgroundColor: '#FFFFFF', border: '1px solid #DCD2C4', borderTop: '4px solid #8C6239', padding: '24px', borderRadius: '8px', marginBottom: '24px', boxShadow: '0 2px 6px rgba(44, 30, 22, 0.05)' }}>
            <div style={{ borderBottom: '1px solid #EFECE6', paddingBottom: '12px', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#2C1E16' }}>
                จัดการรายการเมนูเครื่องดื่ม
              </h2>
              <p style={{ margin: '3px 0 0', fontSize: '13px', color: '#6E5A4B' }}>
                ส่วนงานเฉพาะเจ้าหน้าที่ที่ผ่านการยืนยันตัวตนแล้ว
              </p>
            </div>
            <form onSubmit={handleAddMenu} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="ระบุชื่อเมนูเครื่องดื่มใหม่"
                value={newMenuName}
                onChange={(e) => setNewMenuName(e.target.value)}
                required
                style={{ flex: 2, minWidth: '220px', padding: '10px 12px', borderRadius: '6px', border: '1px solid #CFC3B3', fontSize: '14px', backgroundColor: '#FCFBF9', color: '#2C1E16' }}
              />
              <input
                type="number"
                placeholder="ราคา (บาท)"
                min={1}
                value={newMenuPrice}
                onChange={(e) => setNewMenuPrice(e.target.value)}
                required
                style={{ flex: 1, minWidth: '130px', padding: '10px 12px', borderRadius: '6px', border: '1px solid #CFC3B3', fontSize: '14px', backgroundColor: '#FCFBF9', color: '#2C1E16' }}
              />
              <button
                type="submit"
                style={{ padding: '10px 22px', backgroundColor: '#6F4E37', color: '#FFFFFF', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
              >
                เพิ่มรายการเมนู
              </button>
            </form>
          </section>
        )}

        {/* Order Form Section */}
        <section style={{ backgroundColor: '#FFFFFF', padding: '26px', borderRadius: '8px', border: '1px solid #E5DDD3', marginBottom: '24px', boxShadow: '0 2px 6px rgba(44, 30, 22, 0.04)' }}>
          <div style={{ borderBottom: '1px solid #EFECE6', paddingBottom: '12px', marginBottom: '20px' }}>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#2C1E16' }}>
              บันทึกคำสั่งซื้อเครื่องดื่ม
            </h2>
          </div>

          <form onSubmit={handleCreateOrder}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '7px', fontSize: '14px', color: '#4A3222' }}>
                รายการเครื่องดื่ม <span style={{ color: '#991B1B' }}>*</span>
              </label>
              <select
                value={selectedCoffeeId}
                onChange={(e) => setSelectedCoffeeId(e.target.value)}
                style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #CFC3B3', fontSize: '14px', backgroundColor: '#FCFBF9', color: '#2C1E16' }}
              >
                {menu.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {item.price} บาท
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '16px', marginBottom: '22px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '220px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '7px', fontSize: '14px', color: '#4A3222' }}>
                  ชื่อผู้สั่งซื้อ <span style={{ color: '#991B1B' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="ระบุชื่อ-นามสกุล หรือชื่อผู้รับ"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #CFC3B3', fontSize: '14px', backgroundColor: '#FCFBF9', color: '#2C1E16', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ flex: 1, minWidth: '220px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '7px', fontSize: '14px', color: '#4A3222' }}>
                  รายละเอียดเพิ่มเติม
                </label>
                <input
                  type="text"
                  placeholder="เช่น ระดับความหวาน หรือแยกน้ำแข็ง"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #CFC3B3', fontSize: '14px', backgroundColor: '#FCFBF9', color: '#2C1E16', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="submit"
                style={{ padding: '11px 28px', backgroundColor: '#4A3222', color: '#FFFFFF', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', letterSpacing: '0.01em' }}
              >
                ยืนยันคำสั่งซื้อ
              </button>
            </div>
          </form>
        </section>

        {/* Orders Table Section */}
        <section style={{ backgroundColor: '#FFFFFF', padding: '26px', borderRadius: '8px', border: '1px solid #E5DDD3', boxShadow: '0 2px 6px rgba(44, 30, 22, 0.04)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #EFECE6', paddingBottom: '12px', marginBottom: '18px' }}>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#2C1E16' }}>
              รายการคำสั่งซื้อทั้งหมด
            </h2>
            <span style={{ fontSize: '13px', color: '#6E5A4B', fontWeight: 600, backgroundColor: '#F4EFEA', padding: '4px 12px', borderRadius: '12px', border: '1px solid #E5DDD3' }}>
              จำนวน {orders.length} รายการ
            </span>
          </div>

          {orders.length === 0 ? (
            <p style={{ color: '#6E5A4B', textAlign: 'center', padding: '28px 0', fontSize: '14px' }}>
              ยังไม่มีรายการคำสั่งซื้อในระบบ
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #DCD2C4', color: '#4A3222', backgroundColor: '#F4EFEA' }}>
                    <th style={{ padding: '11px 14px', fontWeight: 700 }}>รหัสรายการ</th>
                    <th style={{ padding: '11px 14px', fontWeight: 700 }}>รายการเครื่องดื่ม</th>
                    <th style={{ padding: '11px 14px', fontWeight: 700 }}>ผู้สั่งซื้อ</th>
                    <th style={{ padding: '11px 14px', fontWeight: 700 }}>รายละเอียด</th>
                    <th style={{ padding: '11px 14px', fontWeight: 700 }}>ราคา</th>
                    <th style={{ padding: '11px 14px', fontWeight: 700, textAlign: 'right' }}>การจัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} style={{ borderBottom: '1px solid #EFECE6' }}>
                      <td style={{ padding: '13px 14px', fontWeight: 700, color: '#4A3222' }}>{order.id}</td>
                      <td style={{ padding: '13px 14px', color: '#2C1E16', fontWeight: 500 }}>{order.coffeeName}</td>
                      <td style={{ padding: '13px 14px', color: '#4A3222' }}>{order.customerName}</td>
                      <td style={{ padding: '13px 14px', color: '#6E5A4B' }}>{order.note}</td>
                      <td style={{ padding: '13px 14px', fontWeight: 700, color: '#2C1E16' }}>{order.price} บาท</td>
                      <td style={{ padding: '13px 14px', textAlign: 'right' }}>
                        {token ? (
                          <button
                            onClick={() => handleDeleteOrder(order.id)}
                            style={{ padding: '5px 12px', backgroundColor: '#FFFFFF', color: '#991B1B', border: '1px solid #FCA5A5', borderRadius: '5px', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}
                          >
                            ลบรายการ
                          </button>
                        ) : (
                          <span style={{ fontSize: '12px', color: '#9C8A78' }}>สำหรับเจ้าหน้าที่</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
