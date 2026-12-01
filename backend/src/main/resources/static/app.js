const API_BASE = '/api';
let token = localStorage.getItem('dd_token') || '';
let centerProfile = JSON.parse(localStorage.getItem('dd_center') || '{}');
let farmersList = [];
let todayCollections = [];
let currentBillData = null;
let pendingEntryPayload = null;

function switchAuthTab(tab) {
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('regForm').classList.toggle('hidden', tab !== 'register');
  document.getElementById('tabLoginBtn').className = tab === 'login' ? 'active' : '';
  document.getElementById('tabRegBtn').className = tab === 'register' ? 'active' : '';
}

async function apiFetch(path, opts = {}, retries = 2) {
  opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(API_BASE + path, opts);
      const data = await res.json().catch(() => ({}));
      if (res.status === 403 && data.locked) { document.getElementById('lockScreen').classList.remove('hidden'); throw new Error('LOCKED'); }
      if (!res.ok) throw new Error(data.error || 'Error (' + res.status + ')');
      return data;
    } catch (err) {
      if (err.message === 'LOCKED' || i === retries) throw err;
      await new Promise(r => setTimeout(r, 2500));
    }
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button'); btn.innerText = 'Creating Account...';
  try {
    const res = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ centerName: document.getElementById('regCenter').value, village: document.getElementById('regVillage').value, phone: document.getElementById('regPhone').value, email: document.getElementById('regEmail').value, password: document.getElementById('regPass').value }) });
    saveAuthAndBoot(res);
  } catch (err) { alert(err.message); } finally { btn.innerText = 'Create Center Account'; }
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button'); btn.innerText = 'Signing In...';
  try {
    const res = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email: document.getElementById('loginEmail').value, password: document.getElementById('loginPass').value }) });
    saveAuthAndBoot(res);
  } catch (err) { alert(err.message); } finally { btn.innerText = 'Sign In'; }
}

function saveAuthAndBoot(res) {
  token = res.token; centerProfile = res.center;
  localStorage.setItem('dd_token', token); localStorage.setItem('dd_center', JSON.stringify(centerProfile));
  bootApp();
}

function logout() { localStorage.removeItem('dd_token'); localStorage.removeItem('dd_center'); location.reload(); }

function bootApp() {
  if (!token) return;
  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('appShell').classList.remove('hidden');
  updateHeaderAndRates();
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById('colDate').value = today;
  document.getElementById('dispDate').value = today;
  document.getElementById('billMonth').value = today.slice(0, 7);
  applyBillingCycle(); refreshAllData();
}

function updateHeaderAndRates() {
  document.getElementById('hdrCenterName').innerText = centerProfile.centerName || 'Milk Center';
  document.getElementById('hdrSub').innerText = `${centerProfile.village || ''} | Ph: ${centerProfile.phone || ''}`;
  const bRate = centerProfile.buffaloRate || 86, cRate = centerProfile.cowRate || 42;
  document.getElementById('quickBufRate').value = bRate; document.getElementById('quickCowRate').value = cRate;
  document.getElementById('setCenterName').value = centerProfile.centerName || '';
  document.getElementById('setVillage').value = centerProfile.village || '';
  document.getElementById('setPhone').value = centerProfile.phone || '';
  document.getElementById('setRateMode').value = centerProfile.rateMode || 'DIRECT';
  document.getElementById('setBufRate').value = bRate; document.getElementById('setCowRate').value = cRate;
  document.getElementById('setFatMult').value = centerProfile.fatMultiplier || 14.5;
}

async function quickUpdateRates() {
  centerProfile = await apiFetch('/settings', { method: 'POST', body: JSON.stringify({ centerName: centerProfile.centerName, village: centerProfile.village, phone: centerProfile.phone, rateMode: centerProfile.rateMode || 'DIRECT', buffaloRate: parseFloat(document.getElementById('quickBufRate').value), cowRate: parseFloat(document.getElementById('quickCowRate').value), fatMultiplier: centerProfile.fatMultiplier || 14.5 }) });
  localStorage.setItem('dd_center', JSON.stringify(centerProfile)); updateHeaderAndRates(); alert('Today Milk Rate Updated!');
}

function showTab(tab) {
  const titles = { home: 'Home', collection: 'Daily Milk Collection', billing: 'Milk Bills', farmers: 'Farmers & Passbook', advances: 'Cattle Feed', dispatch: 'Shift Summary', settings: 'Center Details' };
  document.getElementById('pageTitle').innerText = titles[tab] || 'Home';
  Object.keys(titles).forEach(t => document.getElementById('tab-' + t).classList.add('hidden'));
  document.getElementById('tab-' + tab).classList.remove('hidden');
  if (tab === 'collection') setTimeout(() => document.getElementById('colCode').focus(), 100);
}

function jumpOnEnter(e, nextId) { if (e.key === 'Enter') { e.preventDefault(); document.getElementById(nextId).focus(); } }

async function refreshAllData() {
  try {
    const [farmers, advs, disps] = await Promise.all([apiFetch('/farmers'), apiFetch('/advances'), apiFetch('/dispatch')]);
    farmersList = farmers; renderFarmers(); renderAdvances(advs); renderDispatches(disps); await loadCollections();
  } catch (e) { console.error(e); }
}

async function saveFarmer(e) {
  e.preventDefault();
  try {
    await apiFetch('/farmers', { method: 'POST', body: JSON.stringify({ code: parseInt(document.getElementById('fCode').value), name: document.getElementById('fName').value, phone: document.getElementById('fPhone').value, phoneType: document.getElementById('fPhoneType').value, milkType: document.getElementById('fMilkType').value }) });
    e.target.reset(); refreshAllData(); alert('Farmer Saved!');
  } catch (err) { alert(err.message); }
}

function renderFarmers() {
  document.getElementById('farmersTableBody').innerHTML = farmersList.map(f => `<tr><td><b>${f.code}</b></td><td>${f.name}</td><td>${f.phone}</td><td style="color:#c62828;font-weight:700;">Rs.${(f.advanceDue || 0).toFixed(0)}</td><td><button onclick="openPassbook(${f.code})" style="background:#0288d1;color:#fff;border:none;padding:5px 8px;border-radius:6px;font-size:11px;">View</button></td><td><button onclick="deleteFarmer(${f.id})" class="btn-red">X</button></td></tr>`).join('');
}

function openPassbook(code) { document.getElementById('billCode').value = code; showTab('billing'); generateBillPreview(); }

async function deleteFarmer(id) { if (!confirm('Delete farmer?')) return; await apiFetch('/farmers/' + id, { method: 'DELETE' }); refreshAllData(); }

function onFarmerCodeInput() {
  const code = parseInt(document.getElementById('colCode').value);
  const f = farmersList.find(x => x.code === code);
  const prev = document.getElementById('colFarmerPreview');
  if (!f) { prev.classList.add('hidden'); return; }
  prev.classList.remove('hidden');
  prev.innerText = `Farmer: ${f.name} (${f.milkType}) | Msg: ${f.phoneType} | Due: Rs.${f.advanceDue || 0}`;
  if ((centerProfile.rateMode || 'DIRECT') === 'DIRECT') { document.getElementById('colRate').value = f.milkType === 'COW' ? (centerProfile.cowRate || 42) : (centerProfile.buffaloRate || 86); calcColAmount(); }
}

function onFatChange() {
  if ((centerProfile.rateMode || 'DIRECT') === 'FAT') { const fat = parseFloat(document.getElementById('colFat').value) || 0; document.getElementById('colRate').value = (fat * (centerProfile.fatMultiplier || 14.5)).toFixed(2); }
  calcColAmount();
}

function calcColAmount() {
  const l = parseFloat(document.getElementById('colLiters').value) || 0, r = parseFloat(document.getElementById('colRate').value) || 0;
  document.getElementById('colTotalDisplay').innerText = 'Rs. ' + (l * r).toFixed(2);
}

function openConfirmModal(e) {
  e.preventDefault();
  const code = parseInt(document.getElementById('colCode').value), shift = document.getElementById('colShift').value;
  const liters = parseFloat(document.getElementById('colLiters').value), fat = parseFloat(document.getElementById('colFat').value), rate = parseFloat(document.getElementById('colRate').value);
  const f = farmersList.find(x => x.code === code);
  if (!f) return alert('Farmer Code ' + code + ' not found! Add farmer first.');
  const dup = todayCollections.find(c => c.farmerCode === code && c.shift === shift);
  if (dup && !confirm(`Warning: ${f.name} already has an entry for ${shift} today (${dup.liters}L). Add again?`)) return;
  pendingEntryPayload = { date: document.getElementById('colDate').value, shift, farmerCode: code, liters, fat, snf: 8.5, rate };
  document.getElementById('confirmDetails').innerHTML = `<div><b>Farmer:</b> ${code} - ${f.name} (${f.phoneType})</div><div><b>Shift:</b> ${shift} | <b>Date:</b> ${pendingEntryPayload.date}</div><div><b>Milk:</b> ${liters} Liters | <b>FAT:</b> ${fat}%</div><div><b>Rate:</b> Rs.${rate}/L</div><div style="font-size:18px;color:#2e7d32;margin-top:8px;"><b>Total: Rs.${(liters * rate).toFixed(2)}</b></div>`;
  document.getElementById('confirmModal').classList.remove('hidden');
}

function closeConfirmModal() { document.getElementById('confirmModal').classList.add('hidden'); pendingEntryPayload = null; }

async function confirmAndSaveCollection() {
  if (!pendingEntryPayload) return;
  try {

    const saved = await apiFetch('/collections', { method: 'POST', body: JSON.stringify(pendingEntryPayload) });
    closeConfirmModal();
    document.getElementById('colCode').value = ''; document.getElementById('colLiters').value = ''; document.getElementById('colFat').value = '';
    document.getElementById('colFarmerPreview').classList.add('hidden');
    await loadCollections(); sendInstantReceipt(saved); document.getElementById('colCode').focus();
  } catch (err) { alert(err.message); }
}

async function loadCollections() {
  const date = document.getElementById('colDate').value;
  todayCollections = await apiFetch('/collections?date=' + date);
  const totL = todayCollections.reduce((s, c) => s + c.liters, 0), totA = todayCollections.reduce((s, c) => s + c.amount, 0);
  document.getElementById('kpiLiters').innerText = totL.toFixed(1) + ' L'; document.getElementById('kpiAmount').innerText = 'Rs. ' + totA.toFixed(0);
  document.getElementById('colTableBody').innerHTML = todayCollections.map(c => `<tr><td><b>${c.farmerCode}</b></td><td>${c.farmerName}</td><td>${c.liters}L</td><td>${c.fat}%</td><td><b>Rs.${c.amount.toFixed(0)}</b></td><td><button onclick='sendInstantReceipt(${JSON.stringify(c)})' style="background:#2e7d32;color:#fff;border:none;padding:4px 8px;border-radius:6px;font-size:11px;">${c.phoneType === 'SMS' ? 'SMS' : 'WA'}</button></td></tr>`).join('');
}

function sendInstantReceipt(c) {
  const msg = `${centerProfile.centerName}\nDate: ${c.date} (${c.shift})\nCode: ${c.farmerCode} - ${c.farmerName}\nMilk: ${c.liters} L | FAT: ${c.fat}%\nRate: Rs.${c.rate}/L\nTotal: Rs.${c.amount.toFixed(2)}`;
  const phone = (c.farmerPhone || '').replace(/\D/g, '');
  if (c.phoneType === 'SMS') window.open(`sms:+91${phone}?body=${encodeURIComponent(msg)}`, '_blank');
  else window.open(`https://wa.me${phone}?text=${encodeURIComponent(msg)}`, '_blank');
}

function shareShiftSummaryWhatsApp() {
  const totL = todayCollections.reduce((s, c) => s + c.liters, 0), totA = todayCollections.reduce((s, c) => s + c.amount, 0);
  const msg = `${centerProfile.centerName} - Daily Report (${document.getElementById('colDate').value})\nTotal Farmers: ${todayCollections.length}\nTotal Milk: ${totL.toFixed(1)} Liters\nTotal Payout: Rs.${totA.toFixed(2)}`;
  window.open(`https://wa.me{encodeURIComponent(msg)}`, '_blank');
}

function exportBulkSmsExcel() {
  if (!todayCollections.length) return alert('No entries today');
  const rows = todayCollections.map(c => ({ Mobile: '91' + (c.farmerPhone || '').replace(/\D/g, ''), Name: c.farmerName, Message: `${centerProfile.centerName}: ${c.date} ${c.shift}, ${c.liters}L, FAT ${c.fat}%, Rs.${c.amount.toFixed(2)}` }));
  const ws = XLSX.utils.json_to_sheet(rows); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'BulkSMS');
  XLSX.writeFile(wb, `BulkSMS_${document.getElementById('colDate').value}.xlsx`);
}

function applyBillingCycle() {
  const ym = document.getElementById('billMonth').value, cyc = document.getElementById('billCycle').value;
  if (!ym) return;
  const [y, m] = ym.split('-').map(Number), lastDay = new Date(y, m, 0).getDate();
  if (cyc === '1') { document.getElementById('billStart').value = `${ym}-01`; document.getElementById('billEnd').value = `${ym}-10`; }
  else if (cyc === '2') { document.getElementById('billStart').value = `${ym}-11`; document.getElementById('billEnd').value = `${ym}-20`; }
  else { document.getElementById('billStart').value = `${ym}-21`; document.getElementById('billEnd').value = `${ym}-${String(lastDay).padStart(2, '0')}`; }
}

async function generateBillPreview() {
  const code = document.getElementById('billCode').value, start = document.getElementById('billStart').value, end = document.getElementById('billEnd').value;
  if (!code) return alert('Enter Farmer Code');
  try {
    currentBillData = await apiFetch(`/billing?farmerCode=${code}&start=${start}&end=${end}`);
    document.getElementById('billSummaryCard').classList.remove('hidden');
    document.getElementById('billFarmerTitle').innerText = `${currentBillData.farmer.code} - ${currentBillData.farmer.name}`;
    document.getElementById('billRangeText').innerText = `Bill Cycle: ${start} to ${end}`;
    document.getElementById('billGross').innerText = 'Rs.' + currentBillData.grossAmount.toFixed(2);
    document.getElementById('billDue').innerText = 'Rs.' + currentBillData.advanceDue.toFixed(2);
    document.getElementById('billNet').innerText = 'Rs.' + currentBillData.netPayable.toFixed(2);
    document.getElementById('billItemsBody').innerHTML = currentBillData.collections.map(c => `<tr><td>${c.date}</td><td>${c.shift}</td><td>${c.liters}L</td><td>${c.fat}%</td><td>Rs.${c.rate}</td><td>Rs.${c.amount.toFixed(2)}</td></tr>`).join('');
  } catch (err) { alert(err.message); }
}

async function settleFarmerDue() {
  if (!currentBillData) return;
  await apiFetch('/billing/settle', { method: 'POST', body: JSON.stringify({ farmerId: currentBillData.farmer.id, deductedAmount: currentBillData.advanceDue }) });
  alert('Payment Settled!'); refreshAllData(); generateBillPreview();
}

function downloadBillPdf() {
  if (!currentBillData) return;
  const { jsPDF } = window.jspdf; const doc = new jsPDF();
  doc.setFontSize(16); doc.text(centerProfile.centerName || 'Milk Center', 14, 18);
  doc.setFontSize(10); doc.text(`Farmer: ${currentBillData.farmer.code} - ${currentBillData.farmer.name} | Cycle: ${currentBillData.start} to ${currentBillData.end}`, 14, 26);
  doc.autoTable({ startY: 32, head: [['Date', 'Shift', 'Liters', 'FAT', 'Rate', 'Amount']], body: currentBillData.collections.map(c => [c.date, c.shift, c.liters, c.fat, c.rate, c.amount.toFixed(2)]) });
  const y = doc.lastAutoTable.finalY + 10;
  doc.text(`Gross: Rs.${currentBillData.grossAmount.toFixed(2)} | Due: Rs.${currentBillData.advanceDue.toFixed(2)} | Net Payable: Rs.${currentBillData.netPayable.toFixed(2)}`, 14, y);
  doc.save(`Bill_${currentBillData.farmer.code}.pdf`);
}

async function saveAdvance(e) {
  e.preventDefault();
  try {
    await apiFetch('/advances', { method: 'POST', body: JSON.stringify({ farmerCode: parseInt(document.getElementById('advCode').value), type: document.getElementById('advType').value, amount: parseFloat(document.getElementById('advAmount').value), note: document.getElementById('advNote').value }) });
    e.target.reset(); refreshAllData(); alert('Saved!');
  } catch (err) { alert(err.message); }
}

function renderAdvances(list) { document.getElementById('advTableBody').innerHTML = list.map(a => `<tr><td>${a.date}</td><td>${a.farmerCode}</td><td>${a.farmerName}</td><td>${a.type}</td><td>Rs.${a.amount}</td></tr>`).join(''); }

async function saveDispatch(e) {
  e.preventDefault();
  await apiFetch('/dispatch', { method: 'POST', body: JSON.stringify({ date: document.getElementById('dispDate').value, shift: document.getElementById('dispShift').value, driverName: document.getElementById('dispDriver').value, cans: parseInt(document.getElementById('dispCans').value), liters: parseFloat(document.getElementById('dispLiters').value) }) });
  e.target.reset(); refreshAllData(); alert('Saved!');
}

function renderDispatches(list) { document.getElementById('dispTableBody').innerHTML = list.map(d => `<tr><td>${d.date}</td><td>${d.shift}</td><td>${d.driverName}</td><td>${d.cans}</td><td>${d.liters}L</td></tr>`).join(''); }

async function saveSettings(e) {
  e.preventDefault();
  centerProfile = await apiFetch('/settings', { method: 'POST', body: JSON.stringify({ centerName: document.getElementById('setCenterName').value, village: document.getElementById('setVillage').value, phone: document.getElementById('setPhone').value, rateMode: document.getElementById('setRateMode').value, buffaloRate: parseFloat(document.getElementById('setBufRate').value), cowRate: parseFloat(document.getElementById('setCowRate').value), fatMultiplier: parseFloat(document.getElementById('setFatMult').value) }) });
  localStorage.setItem('dd_center', JSON.stringify(centerProfile)); updateHeaderAndRates(); alert('Saved!');
}

if (token) bootApp();

