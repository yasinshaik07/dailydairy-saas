const API_BASE = '/api';
let token = localStorage.getItem('dd_token') || '';
let centerProfile = JSON.parse(localStorage.getItem('dd_center') || '{}');
let farmersList = [];
let todayCollections = [];
let currentBillData = null;
let routeNo = localStorage.getItem('dd_route') || 'R-01';

function saveRouteNo() {
  routeNo = document.getElementById('routeNoInput').value;
  localStorage.setItem('dd_route', routeNo);
}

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
      await new Promise(r => setTimeout(r, 2000));
    }
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button'); btn.innerText = 'Creating...';
  try {
    const res = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify({ centerName: document.getElementById('regCenter').value, village: document.getElementById('regVillage').value, phone: document.getElementById('regPhone').value, email: document.getElementById('regEmail').value, password: document.getElementById('regPass').value }) });
    saveAuthAndBoot(res);
  } catch (err) { alert(err.message); } finally { btn.innerText = 'Create Account'; }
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
  document.getElementById('hdrCenterName').innerText = centerProfile.centerName || 'DailyDairy';
  document.getElementById('routeNoInput').value = routeNo;
  document.getElementById('quickBufRate').value = centerProfile.buffaloRate || 86;
  document.getElementById('quickCowRate').value = centerProfile.cowRate || 42;
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById('colDate').value = today;
  document.getElementById('billStart').value = today.slice(0, 8) + '01';
  document.getElementById('billEnd').value = today;
  refreshAllData();
}

async function quickUpdateRates() {
  centerProfile = await apiFetch('/settings', { method: 'POST', body: JSON.stringify({ centerName: centerProfile.centerName, village: centerProfile.village, phone: centerProfile.phone, rateMode: 'DIRECT', buffaloRate: parseFloat(document.getElementById('quickBufRate').value), cowRate: parseFloat(document.getElementById('quickCowRate').value), fatMultiplier: 14.5 }) });
  localStorage.setItem('dd_center', JSON.stringify(centerProfile));
  alert('Milk Rate Updated!');
}

function showTab(tab) {
  ['home', 'collection', 'farmers', 'billing', 'summary'].forEach(t => document.getElementById('tab-' + t).classList.add('hidden'));
  document.getElementById('tab-' + tab).classList.remove('hidden');
  if (tab === 'collection') setTimeout(() => document.getElementById('colCode').focus(), 100);
}

function jumpOnEnter(e, nextId) {
  if (e.key === 'Enter') { e.preventDefault(); document.getElementById(nextId).focus(); }
}

function submitOnFatEnter(e) {
  if (e.key === 'Enter') { e.preventDefault(); instantSaveAndSend(); }
}

async function refreshAllData() {
  try {
    farmersList = await apiFetch('/farmers');
    renderFarmers();
    await loadCollections();
  } catch (e) { console.error(e); }
}

async function saveFarmer(e) {
  e.preventDefault();
  try {
    await apiFetch('/farmers', { method: 'POST', body: JSON.stringify({ code: parseInt(document.getElementById('fCode').value), name: document.getElementById('fName').value, phone: document.getElementById('fPhone').value, phoneType: document.getElementById('fPhoneType').value, milkType: document.getElementById('fMilkType').value }) });
    e.target.reset(); refreshAllData(); alert('Farmer Added!');
  } catch (err) { alert(err.message); }
}

function renderFarmers() {
  document.getElementById('farmersTableBody').innerHTML = farmersList.map(f => '<tr><td><b>' + f.code + '</b></td><td>' + f.name + '</td><td>' + f.phone + '</td><td>' + f.phoneType + '</td><td><button onclick="deleteFarmer(' + f.id + ')" class="btn-red">X</button></td></tr>').join('');
}

async function deleteFarmer(id) { if (!confirm('Delete?')) return; await apiFetch('/farmers/' + id, { method: 'DELETE' }); refreshAllData(); }

function onFarmerCodeInput() {
  const code = parseInt(document.getElementById('colCode').value);
  const f = farmersList.find(x => x.code === code);
  const prev = document.getElementById('colFarmerPreview');
  if (!f) { prev.classList.add('hidden'); return; }
  prev.classList.remove('hidden');
  prev.innerText = f.name + ' (' + f.milkType + ') -> ' + f.phone + ' (' + f.phoneType + ')';
}

async function instantSaveAndSend() {
  const code = parseInt(document.getElementById('colCode').value);
  const liters = parseFloat(document.getElementById('colLiters').value);
  const fat = parseFloat(document.getElementById('colFat').value);
  if (!code || !liters || !fat) return alert('Enter Code, Milk, and FAT');
  const f = farmersList.find(x => x.code === code);
  if (!f) return alert('Farmer Code ' + code + ' not found! Add farmer first.');
  const rate = f.milkType === 'COW' ? (centerProfile.cowRate || 42) : (centerProfile.buffaloRate || 86);
  try {
    const saved = await apiFetch('/collections', {
      method: 'POST',
      body: JSON.stringify({ date: document.getElementById('colDate').value, shift: document.getElementById('colShift').value, farmerCode: code, liters, fat, snf: 8.5, rate })
    });
    document.getElementById('colCode').value = '';
    document.getElementById('colLiters').value = '';
    document.getElementById('colFat').value = '';
    document.getElementById('colFarmerPreview').classList.add('hidden');
    await loadCollections();
    sendInstantReceipt(saved);
    document.getElementById('colCode').focus();
  } catch (err) { alert(err.message); }
}

async function loadCollections() {
  const date = document.getElementById('colDate').value;
  todayCollections = await apiFetch('/collections?date=' + date);
  const totL = todayCollections.reduce((s, c) => s + c.liters, 0);
  const totA = todayCollections.reduce((s, c) => s + c.amount, 0);
  const avgFat = todayCollections.length ? (todayCollections.reduce((s, c) => s + c.fat, 0) / todayCollections.length) : 0;

  document.getElementById('liveTotMilk').innerText = totL.toFixed(1) + ' L';
  document.getElementById('liveAvgFat').innerText = avgFat.toFixed(1) + ' %';
  document.getElementById('liveTotMoney').innerText = 'Rs. ' + totA.toFixed(0);
  document.getElementById('sumMilk').innerText = totL.toFixed(1) + ' L';
  document.getElementById('sumFat').innerText = avgFat.toFixed(1) + ' %';
  document.getElementById('sumMoney').innerText = 'Rs. ' + totA.toFixed(0);

  document.getElementById('colTableBody').innerHTML = todayCollections.map(c => '<tr><td><b>' + c.farmerCode + '</b></td><td>' + c.farmerName + '</td><td>' + c.liters + 'L</td><td>' + c.fat + '%</td><td><b>Rs.' + c.amount.toFixed(0) + '</b></td><td><button onclick=\'sendInstantReceipt(' + JSON.stringify(c) + ')\' style="background:#2e7d32;color:#fff;border:none;padding:4px 8px;border-radius:6px;font-size:11px;">Send</button></td></tr>').join('');
}

function sendInstantReceipt(c) {
  const msg = centerProfile.centerName + '\nVillage: ' + (centerProfile.village || '') + '\nRoute No: ' + routeNo + '\nDate: ' + c.date + ' (' + c.shift + ')\nFarmer: ' + c.farmerCode + ' - ' + c.farmerName + '\nMilk: ' + c.liters + ' L | FAT: ' + c.fat + '%\nRate: Rs.' + c.rate + '/L\nTotal: Rs.' + c.amount.toFixed(2);
  const phone = (c.farmerPhone || '').replace(/\D/g, '');
  if (c.phoneType === 'SMS') window.location.href = 'sms:+91' + phone + '?body=' + encodeURIComponent(msg);
  else window.open('https://wa.me/91' + phone + '?text=' + encodeURIComponent(msg), '_blank');
}

async function generateBillPreview() {
  const code = document.getElementById('billCode').value, start = document.getElementById('billStart').value, end = document.getElementById('billEnd').value;
  if (!code) return alert('Enter Farmer Code');
  try {
    currentBillData = await apiFetch('/billing?farmerCode=' + code + '&start=' + start + '&end=' + end);
const totL = currentBillData.collections.reduce((s, c) => s + c.liters, 0);
document.getElementById('billSummaryCard').classList.remove('hidden');
document.getElementById('billFarmerTitle').innerText = currentBillData.farmer.code + ' - ' + currentBillData.farmer.name;
document.getElementById('billRangeText').innerText = start + ' to ' + end;
document.getElementById('billVillageText').innerText = centerProfile.village || '';
document.getElementById('billRouteText').innerText = routeNo;
document.getElementById('billCount').innerText = currentBillData.collections.length;
document.getElementById('billLiters').innerText = totL.toFixed(1) + ' L';
document.getElementById('billNet').innerText = 'Rs. ' + currentBillData.netPayable.toFixed(2);
document.getElementById('billItemsBody').innerHTML = currentBillData.collections.map(c => '' + c.date + '' + c.shift + '' + c.liters + 'L' + c.fat + '%Rs.' + c.amount.toFixed(0) + '').join('');
} catch (err) { alert(err.message); }
}
function directSendBillMsg() {
if (!currentBillData) return;
const f = currentBillData.farmer;
const totL = currentBillData.collections.reduce((s, c) => s + c.liters, 0);
const msg = centerProfile.centerName + ' - MILK BILL\nVillage: ' + (centerProfile.village || '') + '\nRoute No: ' + routeNo + '\nPeriod: ' + currentBillData.start + ' to ' + currentBillData.end + '\nFarmer: ' + f.code + ' - ' + f.name + '\nTotal Milk: ' + totL.toFixed(1) + ' Liters\nTotal Bill Amount: Rs.' + currentBillData.netPayable.toFixed(2);
const phone = (f.phone || '').replace(/\D/g, '');
if (f.phoneType === 'SMS') window.location.href = 'sms:+91' + phone + '?body=' + encodeURIComponent(msg);
else window.open('https://wa.me/91' + phone + '?text=' + encodeURIComponent(msg), '_blank');
}
function shareShiftSummaryWhatsApp() {
const totL = todayCollections.reduce((s, c) => s + c.liters, 0), totA = todayCollections.reduce((s, c) => s + c.amount, 0);
const avgFat = todayCollections.length ? (todayCollections.reduce((s, c) => s + c.fat, 0) / todayCollections.length) : 0;
const msg = centerProfile.centerName + ' (' + (centerProfile.village || '') + ') - Route: ' + routeNo + '\nFINAL SUMMARY (' + document.getElementById('colDate').value + ')\nTotal Milk: ' + totL.toFixed(1) + ' L\nFinal Avg FAT: ' + avgFat.toFixed(1) + '%\nTotal Money: Rs.' + totA.toFixed(2);
window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
}
if (token) bootApp();