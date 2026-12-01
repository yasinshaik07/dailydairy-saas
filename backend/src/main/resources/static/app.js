const API_BASE = '/api';

let token = localStorage.getItem('dd_token') || '';
let centerProfile = JSON.parse(localStorage.getItem('dd_center') || '{}');
let farmersList = [];
let todayCollections = [];
let currentBillData = null;
let currentLang = localStorage.getItem('dd_lang') || 'te';

const i18n = {
  en: { navHome: "Dashboard", navCollection: "Milk Entry", navFarmers: "Farmers", navBilling: "10-Day Bills", navAdvances: "Feed & Advances", navDispatch: "Can Dispatch", navSettings: "Milk Rates & Center", kpiMilk: "Today's Milk", kpiPayout: "Today's Payout", kpiFarmers: "Total Farmers", kpiDue: "Pending Feed/Adv" },
  te: { navHome: "Ã Â°Â¡Ã Â±ÂÃ Â°Â¯Ã Â°Â¾Ã Â°Â·Ã Â±ÂÃ¢â‚¬Å’Ã Â°Â¬Ã Â±â€¹Ã Â°Â°Ã Â±ÂÃ Â°Â¡Ã Â±Â", navCollection: "Ã Â°ÂªÃ Â°Â¾Ã Â°Â² Ã Â°Â¸Ã Â±â€¡Ã Â°â€¢Ã Â°Â°Ã Â°Â£", navFarmers: "Ã Â°Â°Ã Â±Ë†Ã Â°Â¤Ã Â±ÂÃ Â°Â²Ã Â±Â", navBilling: "10 Ã Â°Â°Ã Â±â€¹Ã Â°Å“Ã Â±ÂÃ Â°Â² Ã Â°Â¬Ã Â°Â¿Ã Â°Â²Ã Â±ÂÃ Â°Â²Ã Â±ÂÃ Â°Â²Ã Â±Â", navAdvances: "Ã Â°Â¦Ã Â°Â¾Ã Â°Â£Ã Â°Â¾ & Ã Â°â€¦Ã Â°Â¡Ã Â±ÂÃ Â°ÂµÃ Â°Â¾Ã Â°Â¨Ã Â±ÂÃ Â°Â¸Ã Â±Â", navDispatch: "Ã Â°â€¢Ã Â±ÂÃ Â°Â¯Ã Â°Â¾Ã Â°Â¨Ã Â±Â Ã Â°Â¡Ã Â°Â¿Ã Â°Â¸Ã Â±ÂÃ Â°ÂªÃ Â°Â¾Ã Â°Å¡Ã Â±Â", navSettings: "Ã Â°ÂªÃ Â°Â¾Ã Â°Â² Ã Â°Â°Ã Â±â€¡Ã Â°Å¸Ã Â±ÂÃ Â°Â²Ã Â±Â & Ã Â°Â¸Ã Â±â€ Ã Â°â€šÃ Â°Å¸Ã Â°Â°Ã Â±Â", kpiMilk: "Ã Â°Â¨Ã Â±â€¡Ã Â°Å¸Ã Â°Â¿ Ã Â°ÂªÃ Â°Â¾Ã Â°Â²Ã Â±Â", kpiPayout: "Ã Â°Â¨Ã Â±â€¡Ã Â°Å¸Ã Â°Â¿ Ã Â°Å¡Ã Â±â€ Ã Â°Â²Ã Â±ÂÃ Â°Â²Ã Â°Â¿Ã Â°â€šÃ Â°ÂªÃ Â±Â", kpiFarmers: "Ã Â°Â®Ã Â±Å Ã Â°Â¤Ã Â±ÂÃ Â°Â¤Ã Â°â€š Ã Â°Â°Ã Â±Ë†Ã Â°Â¤Ã Â±ÂÃ Â°Â²Ã Â±Â", kpiDue: "Ã Â°Â¬Ã Â°Â¾Ã Â°â€¢Ã Â±â‚¬ / Ã Â°â€¦Ã Â°Â¡Ã Â±ÂÃ Â°ÂµÃ Â°Â¾Ã Â°Â¨Ã Â±ÂÃ Â°Â¸Ã Â±Â" }
};

function switchAuthTab(tab) {
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('regForm').classList.toggle('hidden', tab !== 'register');
  document.getElementById('adminPanel').classList.toggle('hidden', tab !== 'admin');
  document.getElementById('tabLoginBtn').className = tab === 'login' ? 'active' : '';
  document.getElementById('tabRegBtn').className = tab === 'register' ? 'active' : '';
}

async function apiFetch(path, opts = {}) {
  opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(API_BASE + path, opts);
  const data = await res.json().catch(() => ({}));
  if (res.status === 403 && data.locked) {
    document.getElementById('lockScreen').classList.remove('hidden');
    throw new Error('LOCKED');
  }
  if (!res.ok) throw new Error(data.error || 'Server Error (' + res.status + ')');
  return data;
}

async function handleRegister(e) {
  e.preventDefault();
  try {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        centerName: document.getElementById('regCenter').value,
        village: document.getElementById('regVillage').value,
        phone: document.getElementById('regPhone').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPass').value
      })
    });
    saveAuthAndBoot(res);
  } catch (err) { alert(err.message); }
}

async function handleLogin(e) {
  e.preventDefault();
  try {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPass').value
      })
    });
    saveAuthAndBoot(res);
  } catch (err) { alert(err.message); }
}

function saveAuthAndBoot(res) {
  token = res.token;
  centerProfile = res.center;
  localStorage.setItem('dd_token', token);
  localStorage.setItem('dd_center', JSON.stringify(centerProfile));
  bootApp();
}

function logout() {
  localStorage.removeItem('dd_token');
  localStorage.removeItem('dd_center');
  location.reload();
}
async function loadAdminCenters() {
  const key = document.getElementById('adminKeyInput').value;
  try {
    const list = await apiFetch('/admin/centers', { headers: { 'X-Admin-Key': key } });
    document.getElementById('adminCentersList').innerHTML = list.map(c => `
      <div style="padding:10px 0;border-bottom:1px solid #e2e8f0;display:flex;justify-content:space-between;align-items:center;">
        <div><b>${c.centerName}</b> (${c.village})<br><span style="color:#64748b;">${c.email}</span></div>
        <button onclick="toggleCenterLock(${c.id}, ${!c.locked})" style="padding:6px 10px;border-radius:8px;border:none;color:#fff;font-weight:700;cursor:pointer;background:${c.locked ? '#16a34a' : '#dc2626'};">
          ${c.locked ? 'UNLOCK' : 'LOCK'}
        </button>
      </div>`).join('');
  } catch (err) { alert(err.message); }
}

async function toggleCenterLock(id, lock) {
  const key = document.getElementById('adminKeyInput').value;
  await apiFetch('/admin/centers/' + id + '/lock', { method: 'POST', headers: { 'X-Admin-Key': key }, body: JSON.stringify({ locked: lock }) });
  loadAdminCenters();
}

function bootApp() {
  if (!token) return;
  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('appShell').classList.remove('hidden');
  updateHeaderAndRates();
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById('colDate').value = today;
  document.getElementById('dispDate').value = today;
  document.getElementById('billMonth').value = today.slice(0, 7);
  applyBillingCycle();
  applyTranslations();
  refreshAllData();
}

function updateHeaderAndRates() {
  document.getElementById('hdrCenterName').innerText = centerProfile.centerName || 'Milk Collection Center';
  document.getElementById('hdrSub').innerText = `${centerProfile.village || ''} Ã¢â‚¬Â¢ Ph: ${centerProfile.phone || ''}`;
  const mode = centerProfile.rateMode || 'DIRECT';
  const bRate = centerProfile.buffaloRate || 86;
  const cRate = centerProfile.cowRate || 42;
  const mult = centerProfile.fatMultiplier || 14.5;
  document.getElementById('activeRateBanner').innerText = mode === 'DIRECT'
    ? `Buffalo Ã¢â€šÂ¹${bRate}/L | Cow Ã¢â€šÂ¹${cRate}/L`
    : `FAT Chart Mode (1% FAT = Ã¢â€šÂ¹${mult})`;
  document.getElementById('setCenterName').value = centerProfile.centerName || '';
  document.getElementById('setVillage').value = centerProfile.village || '';
  document.getElementById('setPhone').value = centerProfile.phone || '';
  document.getElementById('setRateMode').value = mode;
  document.getElementById('setBufRate').value = bRate;
  document.getElementById('setCowRate').value = cRate;
  document.getElementById('setFatMult').value = mult;
}

function showTab(tab) {
  ['home', 'collection', 'farmers', 'billing', 'advances', 'dispatch', 'settings'].forEach(t => {
    document.getElementById('tab-' + t).classList.add('hidden');
    const nav = document.getElementById('nav-' + t);
    if (nav) nav.classList.remove('active-nav');
  });
  document.getElementById('tab-' + tab).classList.remove('hidden');
  const activeNav = document.getElementById('nav-' + tab);
  if (activeNav) activeNav.classList.add('active-nav');
}

function toggleLang() {
  currentLang = currentLang === 'en' ? 'te' : 'en';
  localStorage.setItem('dd_lang', currentLang);
  applyTranslations();
}

function applyTranslations() {
  const dict = i18n[currentLang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (dict[k]) el.innerText = dict[k];
  });
}

async function refreshAllData() {
  try {
    const [farmers, advs, disps] = await Promise.all([apiFetch('/farmers'), apiFetch('/advances'), apiFetch('/dispatch')]);
    farmersList = farmers;
    renderFarmers();
    renderAdvances(advs);
    renderDispatches(disps);
    await loadCollections();
    const totalDue = farmersList.reduce((s, f) => s + (f.advanceDue || 0), 0);
    document.getElementById('kpiFarmers').innerText = farmersList.length;
    document.getElementById('kpiDue').innerText = 'Ã¢â€šÂ¹ ' + totalDue.toFixed(0);
  } catch (e) { console.error(e); }
}

async function saveFarmer(e) {
  e.preventDefault();
  try {
    await apiFetch('/farmers', {
      method: 'POST',
      body: JSON.stringify({
        code: parseInt(document.getElementById('fCode').value),
        name: document.getElementById('fName').value,
        phone: document.getElementById('fPhone').value,
        phoneType: document.getElementById('fPhoneType').value,
        milkType: document.getElementById('fMilkType').value
      })
    });
    e.target.reset();
    refreshAllData();
  } catch (err) { alert(err.message); }
}

function renderFarmers() {
  document.getElementById('farmersTableBody').innerHTML = farmersList.map(f => `
    <tr>
      <td><b>${f.code}</b></td><td>${f.name}</td><td>${f.phone}</td>
      <td>${f.phoneType}</td><td>${f.milkType}</td>
      <td style="color:#dc2626;font-weight:700;">Ã¢â€šÂ¹${(f.advanceDue || 0).toFixed(0)}</td>
      <td><button onclick="deleteFarmer(${f.id})" class="btn-red">Delete</button></td>
    </tr>`).join('');
}

async function deleteFarmer(id) {
  if (!confirm('Delete this farmer?')) return;
  await apiFetch('/farmers/' + id, { method: 'DELETE' });
  refreshAllData();
}

function onFarmerCodeInput() {
  const code = parseInt(document.getElementById('colCode').value);
  const f = farmersList.find(x => x.code === code);
  const prev = document.getElementById('colFarmerPreview');
  if (!f) { prev.classList.add('hidden'); return; }
  prev.classList.remove('hidden');
  prev.innerText = `Ã¢Å“â€¦ Farmer: ${f.name} (${f.milkType}) Ã¢â‚¬Â¢ Msg: ${f.phoneType} Ã¢â‚¬Â¢ Pending Due: Ã¢â€šÂ¹${f.advanceDue || 0}`;
  if ((centerProfile.rateMode || 'DIRECT') === 'DIRECT') {
    document.getElementById('colRate').value = f.milkType === 'COW' ? (centerProfile.cowRate || 42) : (centerProfile.buffaloRate || 86);
    calcColAmount();
  }
}

function onFatChange() {
  if ((centerProfile.rateMode || 'DIRECT') === 'FAT') {
    const fat = parseFloat(document.getElementById('colFat').value) || 0;
    document.getElementById('colRate').value = (fat * (centerProfile.fatMultiplier || 14.5)).toFixed(2);
  }
  calcColAmount();
}

function calcColAmount() {
  const l = parseFloat(document.getElementById('colLiters').value) || 0;
  const r = parseFloat(document.getElementById('colRate').value) || 0;
  document.getElementById('colTotalDisplay').innerText = 'Ã¢â€šÂ¹ ' + (l * r).toFixed(2);
}

async function saveCollection(e) {
  e.preventDefault();
  try {
    const saved = await apiFetch('/collections', {
      method: 'POST',
      body: JSON.stringify({
        date: document.getElementById('colDate').value,
        shift: document.getElementById('colShift').value,
        farmerCode: parseInt(document.getElementById('colCode').value),
        liters: parseFloat(document.getElementById('colLiters').value),
        fat: parseFloat(document.getElementById('colFat').value),
        snf: parseFloat(document.getElementById('colSnf').value) || 8.5,
        rate: parseFloat(document.getElementById('colRate').value)
      })
    });
    document.getElementById('colCode').value = '';
    document.getElementById('colLiters').value = '';
    document.getElementById('colFat').value = '';
    document.getElementById('colFarmerPreview').classList.add('hidden');
    await loadCollections();
    sendInstantReceipt(saved);
  } catch (err) { alert(err.message); }
}

async function loadCollections() {
  const date = document.getElementById('colDate').value;
  todayCollections = await apiFetch('/collections?date=' + date);
  const totL = todayCollections.reduce((s, c) => s + c.liters, 0);
  const totA = todayCollections.reduce((s, c) => s + c.amount, 0);
  document.getElementById('kpiLiters').innerText = totL.toFixed(1) + ' L';
  document.getElementById('kpiAmount').innerText = 'Ã¢â€šÂ¹ ' + totA.toFixed(0);
  document.getElementById('colTableBody').innerHTML = todayCollections.map(c => `
    <tr>
      <td><b>${c.farmerCode}</b></td><td>${c.farmerName}</td><td>${c.shift}</td>
      <td>${c.liters} L</td><td>${c.fat}%</td><td>Ã¢â€šÂ¹${c.rate}</td><td style="font-weight:800;color:#15803d;">Ã¢â€šÂ¹${c.amount.toFixed(2)}</td>
      <td><button onclick='sendInstantReceipt(${JSON.stringify(c)})' style="background:#2563eb;color:#fff;border:none;padding:5px 9px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;">${c.phoneType === 'SMS' ? 'Ã°Å¸â€œÂ© SMS' : 'Ã°Å¸â€™Â¬ WhatsApp'}</button></td>
    </tr>`).join('');
}

function sendInstantReceipt(c) {
  const msg = `${centerProfile.centerName}\nDate: ${c.date} (${c.shift})\nCode: ${c.farmerCode} - ${c.farmerName}\nMilk: ${c.liters} L | FAT: ${c.fat}%\nRate: Rs.${c.rate}/L\nTotal: Rs.${c.amount.toFixed(2)}`;
  const phone = (c.farmerPhone || '').replace(/\D/g, '');
  if (c.phoneType === 'SMS') {
    window.open(`sms:+91${phone}?body=${encodeURIComponent(msg)}`, '_blank');
  } else {
    window.open(`https://wa.me{phone}?text=${encodeURIComponent(msg)}`, '_blank');
  }
}

function exportBulkSmsExcel() {
  if (!todayCollections.length) return alert('No entries for selected date');
  const rows = todayCollections.map(c => ({
    Mobile: '91' + (c.farmerPhone || '').replace(/\D/g, ''),
    FarmerName: c.farmerName,
    Message: `${centerProfile.centerName}: ${c.date} ${c.shift}, Milk ${c.liters}L, FAT ${c.fat}%, Rate Rs.${c.rate}, Amt Rs.${c.amount.toFixed(2)}`
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'BulkSMS');
  XLSX.writeFile(wb, `DailyDairy_BulkSMS_${document.getElementById('colDate').value}.xlsx`);
}

function applyBillingCycle() {
  const ym = document.getElementById('billMonth').value;
  const cyc = document.getElementById('billCycle').value;
  if (!ym) return;
  const [y, m] = ym.split('-').map(Number);
  const lastDay = new Date(y, m, 0).getDate();
if (cyc === '1') { document.getElementById('billStart').value = ${ym}-01; document.getElementById('billEnd').value = ${ym}-10; }
else if (cyc === '2') { document.getElementById('billStart').value = ${ym}-11; document.getElementById('billEnd').value = ${ym}-20; }
else { document.getElementById('billStart').value = ${ym}-21; document.getElementById('billEnd').value = ${ym}-${String(lastDay).padStart(2, '0')}; }
}
async function generateBillPreview() {
const code = document.getElementById('billCode').value;
const start = document.getElementById('billStart').value;
const end = document.getElementById('billEnd').value;
if (!code) return alert('Enter Farmer Code');
try {
currentBillData = await apiFetch(/billing?farmerCode=${code}&start=${start}&end=${end});
document.getElementById('billSummaryCard').classList.remove('hidden');
document.getElementById('billFarmerTitle').innerText = ${currentBillData.farmer.code} - ${currentBillData.farmer.name};
document.getElementById('billRangeText').innerText = Period: ${start} to ${end};
document.getElementById('billGross').innerText = 'Ã¢â€šÂ¹' + currentBillData.grossAmount.toFixed(2);
document.getElementById('billDue').innerText = 'Ã¢â€šÂ¹' + currentBillData.advanceDue.toFixed(2);
document.getElementById('billNet').innerText = 'Ã¢â€šÂ¹' + currentBillData.netPayable.toFixed(2);
document.getElementById('billItemsBody').innerHTML = currentBillData.collections.map(c => `
${c.date}${c.shift}${c.liters} L${c.fat}%Ã¢â€šÂ¹${c.rate}Ã¢â€šÂ¹${c.amount.toFixed(2)}`).join('');
} catch (err) { alert(err.message); }
}
async function settleFarmerDue() {
if (!currentBillData) return;
await apiFetch('/billing/settle', { method: 'POST', body: JSON.stringify({ farmerId: currentBillData.farmer.id, deductedAmount: currentBillData.advanceDue }) });
alert('Advance Due Cleared!');
refreshAllData();
generateBillPreview();
}
function downloadBillPdf() {
if (!currentBillData) return;
const { jsPDF } = window.jspdf;
const doc = new jsPDF();
doc.setFontSize(16);
doc.text(centerProfile.centerName || 'Milk Collection Center', 14, 18);
doc.setFontSize(10);
doc.text(${centerProfile.village || ''} | Ph: ${centerProfile.phone || ''}, 14, 24);
doc.text(Farmer: ${currentBillData.farmer.code} - ${currentBillData.farmer.name} (${currentBillData.farmer.phone}), 14, 32);
doc.text(Billing Cycle: ${currentBillData.start} to ${currentBillData.end}, 14, 38);
doc.autoTable({
startY: 44,
head: [['Date', 'Shift', 'Liters', 'FAT %', 'Rate', 'Amount (Rs)']],
body: currentBillData.collections.map(c => [c.date, c.shift, c.liters, c.fat, c.rate, c.amount.toFixed(2)])
});
const y = doc.lastAutoTable.finalY + 10;
doc.setFontSize(11);
doc.text(Gross Milk Amount: Rs. ${currentBillData.grossAmount.toFixed(2)}, 14, y);
doc.text(Advance / Feed Deduction: Rs. ${currentBillData.advanceDue.toFixed(2)}, 14, y + 6);
doc.setFontSize(13);
doc.text(NET PAYABLE: Rs. ${currentBillData.netPayable.toFixed(2)}, 14, y + 14);
doc.save(Bill_${currentBillData.farmer.code}_${currentBillData.start}.pdf);
}
async function saveAdvance(e) {
e.preventDefault();
try {
await apiFetch('/advances', {
method: 'POST',
body: JSON.stringify({
farmerCode: parseInt(document.getElementById('advCode').value),
type: document.getElementById('advType').value,
amount: parseFloat(document.getElementById('advAmount').value),
note: document.getElementById('advNote').value
})
});
e.target.reset();
refreshAllData();
} catch (err) { alert(err.message); }
}
function renderAdvances(list) {
document.getElementById('advTableBody').innerHTML = list.map(a => `
${a.date}${a.farmerCode}${a.farmerName}${a.type}${a.note || '-'}Ã¢â€šÂ¹${a.amount}`).join('');
}
async function saveDispatch(e) {
e.preventDefault();
await apiFetch('/dispatch', {
method: 'POST',
body: JSON.stringify({
date: document.getElementById('dispDate').value,
shift: document.getElementById('dispShift').value,
driverName: document.getElementById('dispDriver').value,
cans: parseInt(document.getElementById('dispCans').value),
liters: parseFloat(document.getElementById('dispLiters').value)
})
});
e.target.reset();
refreshAllData();
}
function renderDispatches(list) {
document.getElementById('dispTableBody').innerHTML = list.map(d => `
${d.date}${d.shift}${d.driverName}${d.cans} Cans${d.liters} L`).join('');
}
async function saveSettings(e) {
e.preventDefault();
centerProfile = await apiFetch('/settings', {
method: 'POST',
body: JSON.stringify({
centerName: document.getElementById('setCenterName').value,
village: document.getElementById('setVillage').value,
phone: document.getElementById('setPhone').value,
rateMode: document.getElementById('setRateMode').value,
buffaloRate: parseFloat(document.getElementById('setBufRate').value),
cowRate: parseFloat(document.getElementById('setCowRate').value),
fatMultiplier: parseFloat(document.getElementById('setFatMult').value)
})
});
localStorage.setItem('dd_center', JSON.stringify(centerProfile));
updateHeaderAndRates();
alert('Settings & Milk Rates Updated!');
}
if (token) bootApp();
