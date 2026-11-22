import { useEffect, useState } from 'react';
import type { Coffee, CoffeeOrder, NewCoffeeOrder, OrderStatus } from './types';
import { coffees as fallbackCoffees } from './data/coffees';
import { createOrder, deleteOrder, getOrders, updateOrder } from './services/coffeeApi';
import { CoffeeOrderForm } from './components/CoffeeOrderForm';

type Status = 'idle' | 'loading' | 'success' | 'error';

// Helper สำหรับแสดง Badge ตามสถานะ
function getStatusBadge(status: OrderStatus) {
  const config: Record<OrderStatus, { label: string; bg: string; color: string }> = {
    'dine-in': { label: 'ทานที่ร้าน', bg: '#e0f2fe', color: '#0369a1' },
    'takeaway': { label: 'สั่งกลับบ้าน', bg: '#fef3c7', color: '#b45309' },
    'delivery': { label: 'จัดส่ง', bg: '#dcfce7', color: '#15803d' },
  };
  const current = config[status] ?? { label: status, bg: '#f3f4f6', color: '#374151' };
  return (
    <span
      style={{
        display: 'inline-block',
        marginLeft: '8px',
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '12px',
        fontWeight: 600,
        backgroundColor: current.bg,
        color: current.color,
      }}
    >
      {current.label}
    </span>
  );
}

export default function App() {
  const [query, setQuery] = useState('');
  const [orders, setOrders] = useState<CoffeeOrder[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadOrders() {
      setStatus('loading');
      setErrorMessage('');
      try {
        const data = await getOrders(controller.signal);
        setOrders(data);
        setStatus('success');
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setErrorMessage(err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
        setStatus('error');
      }
    }

    loadOrders();
    return () => controller.abort();
  }, []);

  async function handleCreateOrder(input: NewCoffeeOrder) {
    const created = await createOrder(input);
    setOrders(prev => [created, ...prev]);
    setStatus('success');
  }

  async function handleUpdateOrder(id: string, currentNote: string) {
    const newNote = window.prompt('แก้ไขรายละเอียดเพิ่มเติม:', currentNote);
    if (!newNote || newNote.trim() === currentNote) return;

    try {
      const updated = await updateOrder(id, newNote.trim());
      setOrders(prev => prev.map(item => (item.id === id ? updated : item)));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'แก้ไขรายการไม่สำเร็จ');
    }
  }

  async function handleDeleteOrder(id: string) {
    try {
      await deleteOrder(id);
      setOrders(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'ลบรายการไม่สำเร็จ');
    }
  }

  const cleanQuery = query.toLowerCase().trim();
  const visibleCoffees: Coffee[] = fallbackCoffees.filter(
    item =>
      item.name.toLowerCase().includes(cleanQuery) ||
      item.category.toLowerCase().includes(cleanQuery)
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#faf7f2', paddingBottom: '48px' }}>
      <header
        style={{
          backgroundColor: '#3e2723',
          color: '#faf7f2',
          padding: '28px 20px',
          textAlign: 'center',
          marginBottom: '32px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        }}
      >
        <h1 style={{ margin: 0, fontSize: '28px', letterSpacing: '0.5px' }}>
          Coffee Shop Explorer
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#d7ccc8' }}>
          คัดสรรเมล็ดกาแฟคุณภาพ พร้อมบริการสั่งเครื่องดื่มล่วงหน้า
        </p>
      </header>

      <main style={{ maxWidth: '720px', margin: '0 auto', padding: '0 20px' }}>
        <CoffeeOrderForm coffees={fallbackCoffees} onSubmitOrder={handleCreateOrder} />

        {/* รายการคำสั่งซื้อ */}
        <section style={{ marginBottom: '36px' }}>
          <h2 style={{ fontSize: '18px', color: '#3e2723', marginBottom: '12px' }}>
            รายการคำสั่งซื้อล่าสุด
          </h2>

          {status === 'loading' && (
            <p style={{ color: '#6d4c41', fontSize: '14px' }}>กำลังโหลดรายการคำสั่งซื้อ...</p>
          )}

          {status === 'error' && (
            <div
              style={{
                padding: '12px 16px',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                color: '#991b1b',
                backgroundColor: '#fef2f2',
                fontSize: '14px',
              }}
            >
              <strong>ไม่สามารถโหลดรายการคำสั่งซื้อได้:</strong> {errorMessage}
              <div style={{ fontSize: '12px', marginTop: '4px', color: '#b91c1c' }}>
                กรุณาตรวจสอบการเชื่อมต่อเซิร์ฟเวอร์ (Port 3001)
              </div>
            </div>
          )}

          {status === 'success' && orders.length === 0 && (
            <p style={{ color: '#8d6e63', fontSize: '14px' }}>ยังไม่มีรายการคำสั่งซื้อในขณะนี้</p>
          )}

          {status === 'success' && orders.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {orders.map(order => (
                <div
                  key={order.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e6dfd5',
                    padding: '14px 16px',
                    borderRadius: '10px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <strong style={{ color: '#3e2723' }}>รหัสเมนู {order.coffeeId}</strong>
                    <span style={{ color: '#6d4c41', fontSize: '14px' }}> — คุณ {order.customerName}</span>
                    {getStatusBadge(order.orderStatus)}
                    <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#5d4037' }}>
                      รายละเอียด: {order.note}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      onClick={() => handleUpdateOrder(order.id, order.note)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid #d6ccc2',
                        backgroundColor: '#faf7f2',
                        color: '#4e342e',
                        cursor: 'pointer',
                        fontSize: '13px',
                      }}
                    >
                      แก้ไข
                    </button>
                    <button
                      onClick={() => handleDeleteOrder(order.id)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '6px',
                        border: '1px solid #fecaca',
                        backgroundColor: '#fef2f2',
                        color: '#b91c1c',
                        cursor: 'pointer',
                        fontSize: '13px',
                      }}
                    >
                      ลบ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* เมนูเครื่องดื่มทั้งหมด */}
        <section>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <h2 style={{ margin: 0, fontSize: '18px', color: '#3e2723' }}>เมนูเครื่องดื่มทั้งหมด</h2>
            <input
              type="text"
              placeholder="ค้นหาชื่อเมนู หรือประเภท..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              style={{
                padding: '8px 14px',
                width: '240px',
                borderRadius: '8px',
                border: '1px solid #d6ccc2',
                backgroundColor: '#ffffff',
                color: '#2c1e16',
                fontSize: '14px',
              }}
            />
          </div>

          {/* 4. Empty state เมื่อ filter แล้วไม่เจอเมนู */}
          {visibleCoffees.length === 0 ? (
            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px dashed #d6ccc2',
                borderRadius: '10px',
                padding: '24px',
                textAlign: 'center',
                color: '#8d6e63',
              }}
            >
              <p style={{ margin: 0, fontWeight: 600 }}>ไม่พบเมนูที่ค้นหา "{query}"</p>
              <p style={{ margin: '6px 0 0', fontSize: '13px' }}>
                ลองค้นหาด้วยคำอื่น เช่น Americano, Latte หรือ Cold
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              {visibleCoffees.map(coffee => (
                <article
                  key={coffee.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e6dfd5',
                    padding: '16px',
                    borderRadius: '10px',
                    boxShadow: '0 2px 6px rgba(44, 30, 22, 0.03)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <strong style={{ fontSize: '16px', color: '#3e2723' }}>{coffee.name}</strong>
                    <span style={{ fontWeight: 700, color: '#6d4c41', fontSize: '15px' }}>
                      {coffee.price} ฿
                    </span>
                  </div>
                  <span
                    style={{
                      display: 'inline-block',
                      marginTop: '4px',
                      padding: '2px 8px',
                      backgroundColor: '#efebe9',
                      color: '#5d4037',
                      borderRadius: '4px',
                      fontSize: '12px',
                    }}
                  >
                    {coffee.category}
                  </span>
                  <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#6d4c41' }}>
                    {coffee.description}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}