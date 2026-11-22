import { useState } from 'react';
import type { Coffee, NewCoffeeOrder, OrderStatus } from '../types';

type Props = {
  coffees: Coffee[];
  onSubmitOrder: (input: NewCoffeeOrder) => Promise<void>;
};

export function CoffeeOrderForm({ coffees, onSubmitOrder }: Props) {
  const [coffeeId, setCoffeeId] = useState(coffees[0]?.id ?? 'c1');
  const [customerName, setCustomerName] = useState('');
  const [orderStatus, setOrderStatus] = useState<OrderStatus | ''>(''); // ค่าเริ่มต้นว่างไว้เพื่อบังคับเลือก
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');

    // Frontend Validation
    if (!customerName.trim()) {
      setErrorMsg('กรุณากรอกชื่อผู้สั่ง');
      return;
    }
    if (!orderStatus) {
      setErrorMsg('กรุณาเลือกรูปแบบการรับเครื่องดื่ม');
      return;
    }
    if (note.trim().length < 3) {
      setErrorMsg('กรุณาระบุรายละเอียดเพิ่มเติมอย่างน้อย 3 ตัวอักษร (เช่น หวานน้อย)');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmitOrder({
        coffeeId,
        customerName: customerName.trim(),
        orderStatus,
        note: note.trim(),
      });
      setCustomerName('');
      setOrderStatus('');
      setNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ส่งคำสั่งซื้อไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #d6ccc2',
    backgroundColor: '#ffffff',
    color: '#2c1e16',
    fontSize: '14px',
    marginTop: '6px',
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e6dfd5',
        padding: '24px',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(44, 30, 22, 0.05)',
        marginBottom: '28px',
      }}
    >
      <h2 style={{ margin: '0 0 16px', fontSize: '18px', color: '#3e2723' }}>
        สั่งเครื่องดื่มล่วงหน้า
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
        <div>
          <label htmlFor="coffeeSelect" style={{ fontSize: '14px', fontWeight: 600, color: '#5d4037' }}>
            เลือกเมนูเครื่องดื่ม
          </label>
          <select
            id="coffeeSelect"
            value={coffeeId}
            onChange={e => setCoffeeId(e.target.value)}
            disabled={isSubmitting}
            style={inputStyle}
          >
            {coffees.map(c => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.price} บาท
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="orderStatus" style={{ fontSize: '14px', fontWeight: 600, color: '#5d4037' }}>
            รูปแบบการรับเครื่องดื่ม
          </label>
          <select
            id="orderStatus"
            value={orderStatus}
            onChange={e => setOrderStatus(e.target.value as OrderStatus | '')}
            disabled={isSubmitting}
            style={inputStyle}
          >
            <option value="">-- เลือกรูปแบบ --</option>
            <option value="dine-in">ทานที่ร้าน (Dine-in)</option>
            <option value="takeaway">สั่งกลับบ้าน (Takeaway)</option>
            <option value="delivery">บริการจัดส่ง (Delivery)</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
        <div>
          <label htmlFor="customerName" style={{ fontSize: '14px', fontWeight: 600, color: '#5d4037' }}>
            ชื่อผู้สั่ง
          </label>
          <input
            id="customerName"
            type="text"
            placeholder="ระบุชื่อของคุณ"
            value={customerName}
            onChange={e => setCustomerName(e.target.value)}
            disabled={isSubmitting}
            style={inputStyle}
          />
        </div>

        <div>
          <label htmlFor="orderNote" style={{ fontSize: '14px', fontWeight: 600, color: '#5d4037' }}>
            รายละเอียดเพิ่มเติม
          </label>
          <input
            id="orderNote"
            type="text"
            placeholder="เช่น หวาน 50%, แยกน้ำแข็ง"
            value={note}
            onChange={e => setNote(e.target.value)}
            disabled={isSubmitting}
            style={inputStyle}
          />
        </div>
      </div>

      {errorMsg && (
        <p
          role="alert"
          style={{
            color: '#b91c1c',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            padding: '8px 12px',
            borderRadius: '6px',
            fontSize: '13px',
            margin: '0 0 14px',
          }}
        >
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        style={{
          width: '100%',
          padding: '11px 16px',
          backgroundColor: isSubmitting ? '#8d6e63' : '#4e342e',
          color: '#ffffff',
          border: 'none',
          borderRadius: '8px',
          fontSize: '15px',
          fontWeight: 600,
          cursor: isSubmitting ? 'not-allowed' : 'pointer',
        }}
      >
        {isSubmitting ? 'กำลังส่งคำสั่งซื้อ...' : 'ยืนยันคำสั่งซื้อ'}
      </button>
    </form>
  );
}