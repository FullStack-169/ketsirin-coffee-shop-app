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

  // Auth State (Demo Login)
  const [token, setToken] = useState<string>(() => sessionStorage.getItem('staff_token') || '');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);

  // Protected Add Menu State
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
      notify('error', 'ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ Backend ได้ (กรุณารัน backend ก่อน)');
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Public Action: สั่งเครื่องดื่ม
  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 2) {
      notify('error', 'กรุณาระบุชื่อผู้สั่งอย่างน้อย 2 ตัวอักษร');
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
        notify('error', data.error || 'เกิดข้อผิดพลาดในการสั่งซื้อ');
        return;
      }
      setOrders([data, ...orders]);
      setCustomerName('');
      setNote('');
      notify('success', `บันทึกคำสั่งซื้อ ${data.id} เรียบร้อยแล้ว`);
    } catch {
      notify('error', 'ไม่สามารถส่งคำสั่งซื้อได้');
    }
  };

  // Auth Action: Login Demo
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
        notify('error', data.error || 'เข้าสู่ระบบไม่สำเร็จ');
        return;
      }
      sessionStorage.setItem('staff_token', data.token);
      setToken(data.token);
      setUsername('');
      setPassword('');
      setShowLoginModal(false);
      notify('success', 'เข้าสู่ระบบพนักงานสำเร็จ (ปลดล็อกสิทธิ์จัดการร้านแล้ว)');
    } catch {
      notify('error', 'ไม่สามารถเชื่อมต่อระบบยืนยันตัวตนได้');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('staff_token');
    setToken('');
    notify('success', 'ออกจากระบบเรียบร้อยแล้ว');
  };

  // Protected Action: เพิ่มเมนูใหม่ (ต้องมี Token)
  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(newMenuPrice);
    if (!newMenuName.trim() || isNaN(priceNum) || priceNum <= 0) {
      notify('error', 'กรุณาระบุชื่อเมนูและราคาที่ถูกต้อง');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/menu`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: newMenuName.trim(), price: priceNum, category: 'Special' })
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'ไม่มีสิทธิ์เพิ่มเมนู');
        return;
      }
      setMenu([...menu, data]);
      setNewMenuName('');
      setNewMenuPrice('');
      notify('success', `เพิ่มเมนู "${data.name}" สำเร็จ`);
    } catch {
      notify('error', 'เกิดข้อผิดพลาดในการเพิ่มเมนู');
    }
  };

  // Protected Action: ลบออเดอร์ (ต้องมี Token)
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
      notify('success', `ลบรายการ ${orderId} เรียบร้อยแล้ว`);
    } catch {
      notify('error', 'ไม่สามารถลบรายการได้');
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', fontFamily: 'sans-serif', color: '#1e293b' }}>
      {/* Header Bar */}
      <header style={{ backgroundColor: '#3b2f2f', color: '#fff', padding: '16px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '20px' }}>☕ Coffee Shop Explorer (Lab 11 Security)</h1>
          <div style={{ fontSize: '12px', color: '#d6ccc2' }}>ระบบสั่งเครื่องดื่มและการจัดการสิทธิ์พนักงาน (Authentication & Authorization)</div>
        </div>
        <div>
          {token ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '13px', backgroundColor: '#15803d', padding: '4px 10px', borderRadius: '6px' }}>
                โหมดพนักงาน (Authorized)
              </span>
              <button
                onClick={handleLogout}
                style={{ padding: '7px 14px', backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                ออกจากระบบ
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowLoginModal(!showLoginModal)}
              style={{ padding: '8px 16px', backgroundColor: '#d97706', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              เข้าสู่ระบบพนักงาน (Staff Login)
            </button>
          )}
        </div>
      </header>

      <main style={{ maxWidth: '880px', margin: '28px auto', padding: '0 20px' }}>
        {/* Notification Banner */}
        {statusMessage && (
          <div
            style={{
              padding: '12px 16px',
              marginBottom: '20px',
              borderRadius: '8px',
              backgroundColor: statusMessage.type === 'success' ? '#dcfce7' : '#fee2e2',
              color: statusMessage.type === 'success' ? '#166534' : '#991b1b',
              border: `1px solid ${statusMessage.type === 'success' ? '#86efac' : '#fca5a5'}`,
              fontWeight: 600
            }}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Demo Login Box */}
        {showLoginModal && !token && (
          <section style={{ backgroundColor: '#fffbeb', border: '1px solid #fde68a', padding: '20px', borderRadius: '12px', marginBottom: '24px' }}>
            <h2 style={{ marginTop: 0, fontSize: '16px', color: '#92400e' }}>เข้าสู่ระบบสำหรับพนักงาน (Demo Auth)</h2>
            <p style={{ fontSize: '13px', color: '#78350f', marginBottom: '12px' }}>
              บัญชีทดสอบ: Username = <code>barista</code> | Password = <code>coffee1234</code>
            </p>
            <form onSubmit={handleLogin} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{ padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
              <button
                type="submit"
                style={{ padding: '9px 18px', backgroundColor: '#92400e', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                ยืนยันเข้าสู่ระบบ
              </button>
            </form>
          </section>
        )}

        {/* Protected Section: เฉพาะพนักงานที่ Login แล้ว */}
        {token && (
          <section style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', padding: '20px', borderRadius: '12px', marginBottom: '24px' }}>
            <h2 style={{ marginTop: 0, fontSize: '16px', color: '#166534' }}>🔒 จัดการเมนูเครื่องดื่ม (Protected Route - เฉพาะพนักงาน)</h2>
            <form onSubmit={handleAddMenu} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="ชื่อเมนูใหม่ (เช่น Caramel Macchiato)"
                value={newMenuName}
                onChange={(e) => setNewMenuName(e.target.value)}
                required
                style={{ flex: 2, minWidth: '200px', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
              <input
                type="number"
                placeholder="ราคา (บาท)"
                min={1}
                value={newMenuPrice}
                onChange={(e) => setNewMenuPrice(e.target.value)}
                required
                style={{ flex: 1, minWidth: '120px', padding: '9px 12px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
              />
              <button
                type="submit"
                style={{ padding: '9px 18px', backgroundColor: '#15803d', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                + เพิ่มเมนู
              </button>
            </form>
          </section>
        )}

        {/* Public Section: ฟอร์มสั่งเครื่องดื่ม */}
        <section style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '24px' }}>
          <h2 style={{ marginTop: 0, fontSize: '18px', color: '#3b2f2f' }}>สั่งเครื่องดื่ม (Public Access)</h2>
          <form onSubmit={handleCreateOrder}>
            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px', fontSize: '14px' }}>เลือกเมนูเครื่องดื่ม</label>
              <select
                value={selectedCoffeeId}
                onChange={(e) => setSelectedCoffeeId(e.target.value)}
                style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
              >
                {menu.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {item.price} บาท
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px', fontSize: '14px' }}>ชื่อผู้สั่ง</label>
                <input
                  type="text"
                  placeholder="ระบุชื่อของคุณ..."
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <label style={{ display: 'block', fontWeight: 'bold', marginBottom: '6px', fontSize: '14px' }}>หมายเหตุ (เช่น หวานน้อย)</label>
                <input
                  type="text"
                  placeholder="เพิ่มเติม (ถ้ามี)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <button
              type="submit"
              style={{ width: '100%', padding: '12px', backgroundColor: '#5c4033', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' }}
            >
              ส่งคำสั่งซื้อเครื่องดื่ม
            </button>
          </form>
        </section>

        {/* Orders List Section */}
        <section style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
          <h2 style={{ marginTop: 0, fontSize: '18px', color: '#3b2f2f' }}>รายการคำสั่งซื้อ ({orders.length})</h2>
          {orders.length === 0 ? (
            <p style={{ color: '#94a3b8', textAlign: 'center', padding: '20px' }}>ยังไม่มีรายการคำสั่งซื้อ</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {orders.map((order) => (
                <div
                  key={order.id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', border: '1px solid #e2e8f0', borderRadius: '8px' }}
                >
                  <div>
                    <div style={{ fontWeight: 'bold', color: '#1e293b' }}>
                      [{order.id}] {order.coffeeName} — {order.price} บาท
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                      ผู้สั่ง: <strong>{order.customerName}</strong> | หมายเหตุ: {order.note}
                    </div>
                  </div>
                  <div>
                    {token ? (
                      <button
                        onClick={() => handleDeleteOrder(order.id)}
                        style={{ padding: '6px 12px', backgroundColor: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px' }}
                      >
                        ลบออเดอร์ (Staff)
                      </button>
                    ) : (
                      <span style={{ fontSize: '12px', color: '#94a3b8' }}>🔒 ต้อง Login เพื่อลบ</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
