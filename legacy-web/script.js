// ดึง Element
const coffeeListEl = document.getElementById('coffee-list');
const statusEl = document.getElementById('status-message');
const addFormEl = document.getElementById('add-coffee-form');

// READ & RENDER (Checkpoint 4)
async function loadAndRenderCoffees() {
  // Guard Clause: ถ้าหา Element ไม่เจอให้แสดงเตือนใน Console
  if (!statusEl || !coffeeListEl) {
    console.error("หา Element 'status-message' หรือ 'coffee-list' ใน index.html ไม่พบ!");
    return;
  }

  // 1. Loading state
  statusEl.textContent = 'กำลังโหลดข้อมูลเมนูกาแฟ...';
  coffeeListEl.replaceChildren();

  try {
    const coffees = await requestJson(API_BASE);

    // 2. Empty state
    if (!coffees || coffees.length === 0) {
      statusEl.textContent = 'ยังไม่มีเมนูกาแฟในระบบ';
      return;
    }

    // 3. Success state
    statusEl.textContent = '';
    coffees.forEach((coffee) => {
      const card = createCoffeeCard(coffee);
      coffeeListEl.appendChild(card);
    });
  } catch (error) {
    // 4. Error state
    statusEl.textContent = `เกิดข้อผิดพลาดในการโหลดข้อมูล: ${error.message}`;
  }
}