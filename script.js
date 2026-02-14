let db = JSON.parse(localStorage.getItem('suzuki_db')) || [];

function showPage(id) {
    // إخفاء كل الصفحات
    const pages = document.querySelectorAll('.page-content');
    pages.forEach(p => p.classList.add('hidden'));
    
    // إظهار الصفحة المطلوبة
    const target = document.getElementById(id);
    if (target) {
        target.classList.remove('hidden');
        window.scrollTo(0, 0);
    }

    if (id === 'history-page') renderDays();
    if (id === 'profits-page') { populateMonths(); resetProfitsView(); }
}

function openRecord() {
    document.getElementById('edit-id').value = "";
    document.getElementById('amount').value = "";
    document.getElementById('reason').value = "";
    document.getElementById('record-title').innerText = "تسجيل جديد";
    showPage('record-page');
}

function checkType() {
    const type = document.getElementById('type').value;
    document.getElementById('expense-reason-box').classList.toggle('hidden', type !== 'expense');
}

function saveData() {
    const amountVal = document.getElementById('amount').value;
    if (!amountVal) return alert("ادخل المبلغ");
    
    const data = {
        id: document.getElementById('edit-id').value ? parseInt(document.getElementById('edit-id').value) : Date.now(),
        amount: parseFloat(amountVal),
        type: document.getElementById('type').value,
        reason: document.getElementById('type').value === 'expense' ? (document.getElementById('reason').value || 'صرف') : 'إيراد',
        date: new Date().toLocaleDateString('ar-EG'),
        rawDate: new Date().toISOString()
    };

    if (document.getElementById('edit-id').value) {
        const index = db.findIndex(i => i.id == data.id);
        if (index !== -1) db[index] = data;
    } else {
        db.unshift(data);
    }

    localStorage.setItem('suzuki_db', JSON.stringify(db));
    alert("تم الحفظ ✅");
    showPage('main-menu');
}

function renderDays() {
    const container = document.getElementById('days-container');
    container.innerHTML = db.length === 0 ? '<p style="text-align:center; padding:20px;">لا يوجد سجلات</p>' : '';
    const uniqueDates = [...new Set(db.map(item => item.date))];
    uniqueDates.forEach(date => {
        const div = document.createElement('div');
        div.className = 'day-card';
        div.innerHTML = `<span>📅 ${date}</span> <button onclick="sendWAByDate('${date}')" style="background:#25D366; color:#fff; border:none; padding:10px; border-radius:8px;">واتساب</button>`;
        div.onclick = (e) => { if (e.target.tagName !== 'BUTTON') showDayDetails(date); };
        container.appendChild(div);
    });
}

function showDayDetails(date) {
    showPage('day-details-page');
    document.getElementById('current-day-title').innerText = "يوم " + date;
    const list = document.getElementById('details-list');
    list.innerHTML = '';
    db.filter(i => i.date === date).forEach(item => {
        const div = document.createElement('div');
        div.className = 'card';
        div.style.borderRight = `8px solid ${item.type === 'income' ? '#27ae60' : '#e74c3c'}`;
        div.innerHTML = `<strong>${item.type==='income'?'وارد':'مصروف'}: ${item.amount}</strong>
            <p>${item.reason}</p>
            <button onclick="deleteItem(${item.id}, '${item.date}')" style="margin-top:10px; color:red; border:none; background:none;">حذف 🗑️</button>`;
        list.appendChild(div);
    });
}

function deleteItem(id, date) {
    if (confirm("حذف؟")) {
        db = db.filter(i => i.id !== id);
        localStorage.setItem('suzuki_db', JSON.stringify(db));
        if (db.filter(i => i.date === date).length > 0) showDayDetails(date); else showPage('history-page');
    }
}

function sendWAByDate(date) {
    const items = db.filter(i => i.date === date);
    let txt = `*تقرير SUZUKI يوم ${date}*\n`;
    items.forEach(i => txt += `- ${i.type==='income'?'وارد':'مصروف'}: ${i.amount} (${i.reason})\n`);
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`);
}

function populateMonths() {
    const filter = document.getElementById('month-filter');
    const months = [...new Set(db.map(i => i.date.split('/')[1] + '/' + i.date.split('/')[2]))];
    filter.innerHTML = '<option value="">-- اختر الشهر --</option>' + months.map(m => `<option value="${m}">${m}</option>`).join('');
}

function resetProfitsView() {
    const inc = db.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0);
    const exp = db.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0);
    document.getElementById('profit-label').innerHTML = `إجمالي الربح العام: <strong>${inc - exp}</strong>`;
    document.getElementById('profit-table-el').style.display = 'none';
}

function renderProfits() {
    const val = document.getElementById('month-filter').value;
    if (!val) { resetProfitsView(); return; }
    const body = document.getElementById('profits-body');
    body.innerHTML = ''; let mTotal = 0;
    const dates = [...new Set(db.map(i => i.date))].filter(d => d.includes(val));
    dates.forEach(date => {
        const day = db.filter(i => i.date === date);
        const profit = day.filter(i => i.type === 'income').reduce((s, i) => s + i.amount, 0) - day.filter(i => i.type === 'expense').reduce((s, i) => s + i.amount, 0);
        mTotal += profit;
        body.innerHTML += `<tr><td>${date}</td><td>${profit}</td><td><button onclick="deleteDayProfits('${date}')">❌</button></td></tr>`;
    });
    document.getElementById('profit-label').innerHTML = `أرباح شهر ${val}: <strong>${mTotal}</strong>`;
    document.getElementById('profit-table-el').style.display = 'table';
}

function deleteDayProfits(date) {
    if (confirm("حذف اليوم؟")) {
        db = db.filter(i => i.date !== date);
        localStorage.setItem('suzuki_db', JSON.stringify(db));
        renderProfits();
    }
}

function quickAdd() {
    const text = document.getElementById('external-text').value;
    let dateMatch = text.match(/\*SUZUKI Report:\s*(.*?)\*/);
    let finalDate = dateMatch ? dateMatch[1].trim() : new Date().toLocaleDateString('ar-EG');
    const lines = text.split('\n');
    let added = 0;
    lines.forEach(line => {
        let type = line.includes("مصروف") ? "expense" : (line.includes("وارد") ? "income" : "");
        if (type) {
            const amount = line.match(/\d+/);
            const reason = line.match(/\((.*?)\)/);
            if (amount) {
                db.unshift({ id: Date.now()+Math.random(), amount: parseFloat(amount[0]), type, reason: reason ? reason[1] : "واتساب", date: finalDate, rawDate: new Date().toISOString() });
                added++;
            }
        }
    });
    if (added) {
        localStorage.setItem('suzuki_db', JSON.stringify(db));
        alert("تم الإضافة ✅");
        showPage('main-menu');
    }
}

// تسجيل الـ Service Worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js');
}
