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

// ข้อมูลสำรองกรณีเปิดหน้าเว็บโดยยังไม่ได้เปิด Backend (ป้องกันหน้าเว็บว่างเปล่า)
const DEFAULT_MENU: CoffeeMenu[] = [
  { id: 'c1', name: 'Americano (อเมริกาโน่)', price: 65, category: 'Espresso' },
  { id: 'c2', name: 'Caffe Latte (คาเฟ่ลาเต้)', price: 75, category: 'Milk Coffee' },
  { id: 'c3', name: 'Cappuccino (คาปูชิโน่)', price: 75, category: 'Milk Coffee' },
  { id: 'c4', name: 'Matcha Green Tea (มัทฉะลาเต้)', price: 85, category: 'Non-Coffee' }
];

export default function App() {
  const [menu, setMenu] = useState<CoffeeMenu[]>(DEFAULT_MENU);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selectedCoffeeId, setSelectedCoffeeId] = useState<string>('c1');
  const [customerName, setCustomerName] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [apiConnected, setApiConnected] = useState<boolean>(false);

  // Staff Authentication State
  const [token, setToken] = useState<string>(() => sessionStorage.getItem('staff_token') || '');
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showLoginModal, setShowLoginModal] = useState<boolean>(false);

  // Menu Management State
  const [newMenuName, setNewMenuName] = useState<string>('');
  const [newMenuPrice, setNewMenuPrice] = useState<string>('');
  const [newMenuCategory, setNewMenuCategory] = useState<string>('Signature');
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const notify = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4500);
  };

  const fetchData = async () => {
    try {
      const [menuRes, ordersRes] = await Promise.all([
        fetch(`${API_BASE}/menu`),
        fetch(`${API_BASE}/orders`)
      ]);
      if (menuRes.ok) {
        const menuData: CoffeeMenu[] = await menuRes.json();
        if (menuData.length > 0) {
          setMenu(menuData);
          setSelectedCoffeeId((prev) => prev || menuData[0].id);
        }
        setApiConnected(true);
      }
      if (ordersRes.ok) {
        setOrders(await ordersRes.json());
        setApiConnected(true);
      }
    } catch {
      setApiConnected(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const selectedCoffee = menu.find((m) => m.id === selectedCoffeeId) || menu[0];
  const totalRevenue = orders.reduce((sum, item) => sum + (Number(item.price) || 0), 0);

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
      setApiConnected(true);
      notify('success', `บันทึกคำสั่งซื้อรหัส ${data.id} (${data.coffeeName}) เรียบร้อยแล้ว`);
    } catch {
      notify('error', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ API ได้ กรุณาตรวจสอบว่ารัน Backend พอร์ต 3000 แล้ว');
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
        notify('error', data.error || 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง');
        return;
      }
      sessionStorage.setItem('staff_token', data.token);
      setToken(data.token);
      setUsername('');
      setPassword('');
      setShowLoginModal(false);
      notify('success', 'ยืนยันตัวตนสำเร็จ เข้าสู่โหมดเจ้าหน้าที่ผู้ดูแลระบบแล้ว');
    } catch {
      notify('error', 'ไม่สามารถเชื่อมต่อระบบยืนยันตัวตนได้ กรุณารัน Backend พอร์ต 3000');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('staff_token');
    setToken('');
    notify('success', 'ออกจากระบบเจ้าหน้าที่เรียบร้อยแล้ว');
  };

  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(newMenuPrice);
    if (!newMenuName.trim() || isNaN(priceNum) || priceNum <= 0) {
      notify('error', 'กรุณาระบุชื่อรายการเครื่องดื่มและราคาที่มากกว่า 0 บาท');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/menu`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newMenuName.trim(),
          price: priceNum,
          category: newMenuCategory
        })
      });
      const data = await res.json();
      if (!res.ok) {
        notify('error', data.error || 'ไม่มีสิทธิ์ดำเนินการเพิ่มรายการเครื่องดื่ม');
        return;
      }
      setMenu([...menu, data]);
      setSelectedCoffeeId(data.id);
      setNewMenuName('');
      setNewMenuPrice('');
      notify('success', `เพิ่มรายการ "${data.name}" เข้าสู่ระบบเรียบร้อยแล้ว`);
    } catch {
      notify('error', 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบหลังบ้าน');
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
    <div style={{ minHeight: '100vh', backgroundColor: '#F6F5F2', fontFamily: '"Sarabun", "Inter", system-ui, sans-serif', color: '#1F1A17' }}>
      {/* Top Corporate Navigation Bar */}
      <header style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid #E5E0D8', position: 'sticky', top: 0, zIndex: 20 }}>
        <div style={{ maxWidth: '1160px', margin: '0 auto', padding: '14px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* Brand Emblem */}
            <div style={{ width: '40px', height: '40px', borderRadius: '8px', backgroundColor: '#2B1D14', color: '#F5EFE6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '16px', letterSpacing: '0.05em' }}>
              KR
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h1 style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#2B1D14', letterSpacing: '-0.01em' }}>
                  KETSIRIN ROASTERY
                </h1>
                <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 8px', borderRadius: '4px', backgroundColor: apiConnected ? '#EDF7ED' : '#FEF3C7', color: apiConnected ? '#1E4620' : '#92400E', border: `1px solid ${apiConnected ? '#C6E2C6' : '#FDE68A'}` }}>
                  {apiConnected ? 'API เชื่อมต่อปกติ' : 'โหมดออฟไลน์ (กรุณารัน Backend)'}
                </span>
              </div>
              <p style={{ margin: '1px 0 0', fontSize: '12.5px', color: '#6E6259' }}>
                ระบบบริหารจัดการหน้าร้าน รายการเครื่องดื่ม และคำสั่งซื้อ
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {token ? (
              <>
                <div style={{ textAlign: 'right', marginRight: '4px' }}>
                  <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#2B1D14' }}>เจ้าหน้าที่ผู้ดูแลระบบ</div>
                  <div style={{ fontSize: '11px', color: '#1E4620', fontWeight: 600 }}>สิทธิ์การจัดการเต็มรูปแบบ</div>
                </div>
                <button
                  onClick={handleLogout}
                  style={{ padding: '8px 14px', backgroundColor: '#FFFFFF', color: '#991B1B', border: '1px solid #E5C5C5', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}
                >
                  ออกจากระบบ
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowLoginModal(!showLoginModal)}
                style={{ padding: '9px 18px', backgroundColor: '#2B1D14', color: '#FFFFFF', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}
              >
                {showLoginModal ? 'ปิดหน้าต่างเข้าสู่ระบบ' : 'เข้าสู่ระบบสำหรับเจ้าหน้าที่'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '1160px', margin: '28px auto', padding: '0 24px 48px' }}>
        {/* Alert Notification Banner */}
        {statusMessage && (
          <div
            style={{
              padding: '12px 16px',
              marginBottom: '20px',
              borderRadius: '8px',
              fontSize: '13.5px',
              backgroundColor: statusMessage.type === 'success' ? '#EDF7ED' : '#FEF2F2',
              color: statusMessage.type === 'success' ? '#1E4620' : '#991B1B',
              border: `1px solid ${statusMessage.type === 'success' ? '#C6E2C6' : '#FECACA'}`,
              fontWeight: 600
            }}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Staff Login Drawer */}
        {showLoginModal && !token && (
          <section style={{ backgroundColor: '#FFFFFF', border: '1px solid #DCD5CA', borderLeft: '4px solid #5C3D28', padding: '22px 24px', borderRadius: '8px', marginBottom: '24px', boxShadow: '0 2px 8px rgba(43, 29, 20, 0.05)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#2B1D14' }}>
                  ยืนยันตัวตนเจ้าหน้าที่ (Staff Authentication)
                </h2>
                <p style={{ margin: '3px 0 0', fontSize: '13px', color: '#6E6259' }}>
                  เข้าสู่ระบบเพื่อปลดล็อกสิทธิ์การเพิ่มรายการเครื่องดื่มและจัดการคำสั่งซื้อ
                </p>
              </div>
              <span style={{ fontSize: '12px', color: '#5C3D28', backgroundColor: '#F5EFE6', padding: '4px 10px', borderRadius: '4px', border: '1px solid #E5DDD0' }}>
                บัญชีทดสอบ: <strong>barista</strong> / รหัสผ่าน: <strong>coffee1234</strong>
              </span>
            </div>
            <form onSubmit={handleLogin} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="ชื่อผู้ใช้งาน (Username)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{ flex: 1, minWidth: '200px', padding: '9px 12px', borderRadius: '6px', border: '1px solid #CFC6B8', fontSize: '14px', backgroundColor: '#FAFAF8' }}
              />
              <input
                type="password"
                placeholder="รหัสผ่าน (Password)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ flex: 1, minWidth: '200px', padding: '9px 12px', borderRadius: '6px', border: '1px solid #CFC6B8', fontSize: '14px', backgroundColor: '#FAFAF8' }}
              />
              <button
                type="submit"
                style={{ padding: '9px 22px', backgroundColor: '#4A3222', color: '#FFFFFF', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
              >
                ยืนยันเข้าสู่ระบบ
              </button>
            </form>
          </section>
        )}

        {/* Executive KPI Summary Strip */}
        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div style={{ backgroundColor: '#FFFFFF', padding: '18px 20px', borderRadius: '8px', border: '1px solid #E5E0D8' }}>
            <div style={{ fontSize: '12.5px', color: '#6E6259', fontWeight: 600 }}>รายการเครื่องดื่มที่ให้บริการ</div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#2B1D14', marginTop: '4px' }}>{menu.length} รายการ</div>
          </div>
          <div style={{ backgroundColor: '#FFFFFF', padding: '18px 20px', borderRadius: '8px', border: '1px solid #E5E0D8' }}>
            <div style={{ fontSize: '12.5px', color: '#6E6259', fontWeight: 600 }}>คำสั่งซื้อทั้งหมดในระบบ</div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#2B1D14', marginTop: '4px' }}>{orders.length} ออเดอร์</div>
          </div>
          <div style={{ backgroundColor: '#FFFFFF', padding: '18px 20px', borderRadius: '8px', border: '1px solid #E5E0D8' }}>
            <div style={{ fontSize: '12.5px', color: '#6E6259', fontWeight: 600 }}>ยอดรวมคำสั่งซื้อสุทธิ</div>
            <div style={{ fontSize: '24px', fontWeight: 700, color: '#5C3D28', marginTop: '4px' }}>{totalRevenue.toLocaleString()} บาท</div>
          </div>
        </section>

        {/* Staff Menu Management Panel (Protected) */}
        {token && (
          <section style={{ backgroundColor: '#FFFFFF', border: '1px solid #DCD5CA', borderTop: '3px solid #5C3D28', padding: '22px 24px', borderRadius: '8px', marginBottom: '24px' }}>
            <div style={{ marginBottom: '14px' }}>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#2B1D14' }}>
                จัดการรายการเมนูเครื่องดื่ม (สำหรับเจ้าหน้าที่)
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#6E6259' }}>
                เพิ่มรายการเครื่องดื่มใหม่เข้าสู่ระบบจำหน่ายหน้าร้าน
              </p>
            </div>
            <form onSubmit={handleAddMenu} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="ชื่อรายการเครื่องดื่ม (เช่น Caramel Macchiato)"
                value={newMenuName}
                onChange={(e) => setNewMenuName(e.target.value)}
                required
                style={{ flex: 2, minWidth: '220px', padding: '9px 12px', borderRadius: '6px', border: '1px solid #CFC6B8', fontSize: '14px', backgroundColor: '#FAFAF8' }}
              />
              <select
                value={newMenuCategory}
                onChange={(e) => setNewMenuCategory(e.target.value)}
                style={{ flex: 1, minWidth: '140px', padding: '9px 12px', borderRadius: '6px', border: '1px solid #CFC6B8', fontSize: '14px', backgroundColor: '#FAFAF8' }}
              >
                <option value="Espresso">Espresso</option>
                <option value="Milk Coffee">Milk Coffee</option>
                <option value="Non-Coffee">Non-Coffee</option>
                <option value="Signature">Signature</option>
              </select>
              <input
                type="number"
                placeholder="ราคา (บาท)"
                min={1}
                value={newMenuPrice}
                onChange={(e) => setNewMenuPrice(e.target.value)}
                required
                style={{ width: '130px', padding: '9px 12px', borderRadius: '6px', border: '1px solid #CFC6B8', fontSize: '14px', backgroundColor: '#FAFAF8' }}
              />
              <button
                type="submit"
                style={{ padding: '9px 20px', backgroundColor: '#5C3D28', color: '#FFFFFF', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: 600 }}
              >
                เพิ่มรายการ
              </button>
            </form>
          </section>
        )}

        {/* Main 2-Column Workspace (Left: Menu & Order / Right: Order Queue Table) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px', alignItems: 'start' }}>
          {/* Left Column: Menu Selection & Order Form */}
          <section style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '8px', border: '1px solid #E5E0D8' }}>
            <div style={{ borderBottom: '1px solid #EFECE6', paddingBottom: '12px', marginBottom: '18px' }}>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#2B1D14' }}>
                เลือกเมนูและบันทึกคำสั่งซื้อ
              </h2>
            </div>

            {/* Visual Menu Selector Grid */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '8px', fontSize: '13.5px', color: '#4A3222' }}>
                รายการเครื่องดื่ม <span style={{ color: '#991B1B' }}>*</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                {menu.map((item) => {
                  const isSelected = item.id === selectedCoffeeId;
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setSelectedCoffeeId(item.id)}
                      style={{
                        textAlign: 'left',
                        padding: '12px',
                        borderRadius: '6px',
                        border: isSelected ? '2px solid #4A3222' : '1px solid #E5E0D8',
                        backgroundColor: isSelected ? '#F7F3EE' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ fontSize: '11px', fontWeight: 600, color: '#8C6239', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                        {item.category}
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#2B1D14', marginTop: '3px', lineHeight: 1.3 }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#5C3D28', marginTop: '6px' }}>
                        {item.price} บาท
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleCreateOrder}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '13.5px', color: '#4A3222' }}>
                  ชื่อผู้สั่งซื้อ <span style={{ color: '#991B1B' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="ระบุชื่อผู้รับเครื่องดื่ม"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #CFC6B8', fontSize: '14px', backgroundColor: '#FAFAF8', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px', fontSize: '13.5px', color: '#4A3222' }}>
                  รายละเอียดเพิ่มเติม
                </label>
                <input
                  type="text"
                  placeholder="เช่น หวานน้อย, แยกน้ำแข็ง"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #CFC6B8', fontSize: '14px', backgroundColor: '#FAFAF8', boxSizing: 'border-box' }}
                />
              </div>

              {/* Order Summary Box */}
              {selectedCoffee && (
                <div style={{ backgroundColor: '#F7F3EE', border: '1px solid #E5DDD0', borderRadius: '6px', padding: '12px 14px', marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: '#6E6259' }}>รายการที่เลือก</div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: '#2B1D14' }}>{selectedCoffee.name}</div>
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#4A3222' }}>
                    {selectedCoffee.price} บาท
                  </div>
                </div>
              )}

              <button
                type="submit"
                style={{ width: '100%', padding: '11px', backgroundColor: '#2B1D14', color: '#FFFFFF', border: 'none', borderRadius: '6px', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
              >
                ยืนยันบันทึกคำสั่งซื้อ
              </button>
            </form>
          </section>

          {/* Right Column: Orders Table */}
          <section style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '8px', border: '1px solid #E5E0D8' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #EFECE6', paddingBottom: '12px', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#2B1D14' }}>
                รายการคำสั่งซื้อล่าสุด
              </h2>
              <span style={{ fontSize: '12.5px', color: '#5C3D28', fontWeight: 600, backgroundColor: '#F5EFE6', padding: '4px 10px', borderRadius: '4px', border: '1px solid #E5DDD0' }}>
                ทั้งหมด {orders.length} รายการ
              </span>
            </div>

            {orders.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 16px', color: '#6E6259', fontSize: '14px', backgroundColor: '#FAFAF8', borderRadius: '6px', border: '1px dashed #DCD5CA' }}>
                ยังไม่มีรายการคำสั่งซื้อในระบบ
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #E5DDD0', color: '#4A3222', backgroundColor: '#F7F3EE' }}>
                      <th style={{ padding: '10px 12px', fontWeight: 700 }}>รหัส</th>
                      <th style={{ padding: '10px 12px', fontWeight: 700 }}>เครื่องดื่ม</th>
                      <th style={{ padding: '10px 12px', fontWeight: 700 }}>ผู้สั่งซื้อ</th>
                      <th style={{ padding: '10px 12px', fontWeight: 700 }}>ราคา</th>
                      <th style={{ padding: '10px 12px', fontWeight: 700, textAlign: 'right' }}>จัดการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id} style={{ borderBottom: '1px solid #EFECE6' }}>
                        <td style={{ padding: '12px', fontWeight: 700, color: '#4A3222', whiteSpace: 'nowrap' }}>{order.id}</td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ fontWeight: 600, color: '#2B1D14' }}>{order.coffeeName}</div>
                          <div style={{ fontSize: '12px', color: '#6E6259' }}>หมายเหตุ: {order.note}</div>
                        </td>
                        <td style={{ padding: '12px', color: '#2B1D14', fontWeight: 500 }}>{order.customerName}</td>
                        <td style={{ padding: '12px', fontWeight: 700, color: '#2B1D14', whiteSpace: 'nowrap' }}>{order.price} ฿</td>
                        <td style={{ padding: '12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {token ? (
                            <button
                              onClick={() => handleDeleteOrder(order.id)}
                              style={{ padding: '5px 10px', backgroundColor: '#FFFFFF', color: '#991B1B', border: '1px solid #E5C5C5', borderRadius: '4px', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}
                            >
                              ลบรายการ
                            </button>
                          ) : (
                            <span style={{ fontSize: '12px', color: '#8C7E72' }}>เฉพาะเจ้าหน้าที่</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
