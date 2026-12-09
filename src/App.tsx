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
  const [showLoginPanel, setShowLoginPanel] = useState<boolean>(false);

  // Menu Management State
  const [newMenuName, setNewMenuName] = useState<string>('');
  const [newMenuPrice, setNewMenuPrice] = useState<string>('');
  const [newMenuCategory, setNewMenuCategory] = useState<string>('Signature');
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
      notify('success', `บันทึกคำสั่งซื้อรหัส ${data.id} เรียบร้อยแล้ว`);
    } catch {
      notify('error', 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบระบบหลังบ้าน');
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
      notify('error', 'กรุณาระบุชื่อรายการเครื่องดื่มและราคาที่ถูกต้อง');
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
    <div>
      {/* Top Corporate Header */}
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand-group">
            <div className="brand-mark" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
                <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
                <line x1="6" y1="2" x2="6" y2="4" />
                <line x1="10" y1="2" x2="10" y2="4" />
                <line x1="14" y1="2" x2="14" y2="4" />
              </svg>
            </div>
            <div>
              <h1 className="brand-title">ระบบจัดการร้านกาแฟและคำสั่งซื้อ</h1>
              <p className="brand-subtitle">Coffee Shop Order & Menu Management System</p>
            </div>
          </div>

          <div className="header-actions">
            <span className={`status-pill ${apiConnected ? 'online' : 'offline'}`}>
              <span className="status-dot" />
              {apiConnected ? 'ระบบเชื่อมต่อปกติ' : 'รอการเชื่อมต่อ API'}
            </span>

            {token ? (
              <>
                <span className="status-pill online">เจ้าหน้าที่ผู้ดูแลระบบ</span>
                <button type="button" onClick={handleLogout} className="btn btn-secondary">
                  ออกจากระบบ
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowLoginPanel(!showLoginPanel)}
                className="btn btn-primary"
              >
                {showLoginPanel ? 'ปิดหน้าต่างเข้าสู่ระบบ' : 'เข้าสู่ระบบเจ้าหน้าที่'}
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container">
        {/* Alert Banner */}
        {statusMessage && (
          <div className={`alert ${statusMessage.type === 'success' ? 'alert-success' : 'alert-error'}`}>
            {statusMessage.text}
          </div>
        )}

        {/* Staff Login Panel */}
        {showLoginPanel && !token && (
          <section className="card card-accent">
            <div className="card-header">
              <div>
                <h2 className="card-title">ยืนยันตัวตนสำหรับเจ้าหน้าที่</h2>
                <p className="card-subtitle">
                  กรุณาเข้าสู่ระบบเพื่อจัดการรายการเครื่องดื่มและดูแลคำสั่งซื้อ (บัญชีทดสอบ: barista / coffee1234)
                </p>
              </div>
            </div>
            <form onSubmit={handleLogin} className="form-row">
              <div style={{ flex: 1, minWidth: '200px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="ชื่อผู้ใช้งาน"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <input
                  type="password"
                  className="form-control"
                  placeholder="รหัสผ่าน"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary">
                เข้าสู่ระบบ
              </button>
            </form>
          </section>
        )}

        {/* Executive KPI Summary */}
        <section className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-label">รายการเครื่องดื่มทั้งหมด</div>
            <div className="kpi-value">{menu.length} รายการ</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">จำนวนคำสั่งซื้อในระบบ</div>
            <div className="kpi-value">{orders.length} รายการ</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">ยอดจำหน่ายรวมสุทธิ</div>
            <div className="kpi-value">{totalRevenue.toLocaleString()} บาท</div>
          </div>
        </section>

        {/* Staff Menu Management Panel */}
        {token && (
          <section className="card card-accent">
            <div className="card-header">
              <div>
                <h2 className="card-title">เพิ่มรายการเครื่องดื่มใหม่</h2>
                <p className="card-subtitle">ส่วนจัดการข้อมูลเฉพาะเจ้าหน้าที่ที่ผ่านการยืนยันตัวตน</p>
              </div>
            </div>
            <form onSubmit={handleAddMenu} className="form-row">
              <div style={{ flex: 2, minWidth: '220px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="ระบุชื่อเมนูเครื่องดื่ม"
                  value={newMenuName}
                  onChange={(e) => setNewMenuName(e.target.value)}
                  required
                />
              </div>
              <div style={{ flex: 1, minWidth: '140px' }}>
                <select
                  className="form-control"
                  value={newMenuCategory}
                  onChange={(e) => setNewMenuCategory(e.target.value)}
                >
                  <option value="Espresso">Espresso</option>
                  <option value="Milk Coffee">Milk Coffee</option>
                  <option value="Non-Coffee">Non-Coffee</option>
                  <option value="Signature">Signature</option>
                </select>
              </div>
              <div style={{ width: '140px' }}>
                <input
                  type="number"
                  className="form-control"
                  placeholder="ราคา (บาท)"
                  min={1}
                  value={newMenuPrice}
                  onChange={(e) => setNewMenuPrice(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary">
                บันทึกเมนู
              </button>
            </form>
          </section>
        )}

        {/* Main 2-Column Workspace */}
        <div className="workspace-grid">
          {/* Left: Order Creation */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">บันทึกคำสั่งซื้อ</h2>
                <p className="card-subtitle">เลือกรายการเครื่องดื่มและระบุข้อมูลผู้รับ</p>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                เลือกรายการเครื่องดื่ม <span className="required">*</span>
              </label>
              <div className="menu-grid">
                {menu.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setSelectedCoffeeId(item.id)}
                    className={`menu-item-btn ${item.id === selectedCoffeeId ? 'selected' : ''}`}
                  >
                    <div>
                      <div className="menu-category">{item.category}</div>
                      <div className="menu-name">{item.name}</div>
                    </div>
                    <div className="menu-price">{item.price} บาท</div>
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateOrder}>
              <div className="form-group">
                <label className="form-label">
                  ชื่อผู้สั่งซื้อ <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="ระบุชื่อ-นามสกุล หรือชื่อผู้รับ"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">รายละเอียดเพิ่มเติม</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="เช่น หวานน้อย, แยกน้ำแข็ง"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>

              {selectedCoffee && (
                <div className="order-summary-box">
                  <div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>รายการที่เลือก</div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--brand-dark)' }}>
                      {selectedCoffee.name}
                    </div>
                  </div>
                  <div style={{ fontSize: '17px', fontWeight: 700, color: 'var(--brand-primary)' }}>
                    {selectedCoffee.price} บาท
                  </div>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-block">
                ยืนยันคำสั่งซื้อ
              </button>
            </form>
          </section>

          {/* Right: Orders Table */}
          <section className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">รายการคำสั่งซื้อทั้งหมด</h2>
                <p className="card-subtitle">ติดตามสถานะและรายละเอียดคำสั่งซื้อในระบบ</p>
              </div>
              <span className="badge-count">{orders.length} รายการ</span>
            </div>

            {orders.length === 0 ? (
              <div className="empty-state">ยังไม่มีรายการคำสั่งซื้อในระบบ</div>
            ) : (
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>รหัสรายการ</th>
                      <th>รายการเครื่องดื่ม</th>
                      <th>ผู้สั่งซื้อ</th>
                      <th>ราคา</th>
                      <th style={{ textAlign: 'right' }}>การจัดการ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td style={{ fontWeight: 700, color: 'var(--brand-primary)', whiteSpace: 'nowrap' }}>
                          {order.id}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{order.coffeeName}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            หมายเหตุ: {order.note}
                          </div>
                        </td>
                        <td style={{ fontWeight: 500 }}>{order.customerName}</td>
                        <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{order.price} บาท</td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {token ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteOrder(order.id)}
                              className="btn btn-danger-outline"
                            >
                              ลบรายการ
                            </button>
                          ) : (
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                              สำหรับเจ้าหน้าที่
                            </span>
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


