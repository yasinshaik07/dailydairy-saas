function getEffectiveRate(f, fat) {
  const baseRate = (f && f.milkType === 'COW') ? (centerProfile.cowRate || 42) : (centerProfile.buffaloRate || 86);
  const stdFat = (f && f.milkType === 'COW') ? 4.0 : 6.5;
  if (!fat || fat <= 0) return baseRate;
  return Math.round(((baseRate / stdFat) * fat) * 100) / 100;
}
function toggleMenu(open) {
  document.getElementById('menuBackdrop').classList.toggle('hidden', !open);
  document.getElementById('sideDrawer').classList.toggle('hidden', !open);
}
function openSection(sec) {
  toggleMenu(false);
  const titles = { entry: 'Milk Entry', farmers: 'Farmers', bills: 'Milk Bill Dashboard', rates: 'Today Milk Rate' };
  document.getElementById('hdrTitle').innerText = titles[sec] || 'DailyDairy';
  ['entry', 'farmers', 'bills', 'rates'].forEach(s => document.getElementById('sec-' + s).classList.add('hidden'));
  document.getElementById('sec-' + sec).classList.remove('hidden');
  if (sec === 'entry') setTimeout(() => document.getElementById('colCode').focus(), 100);
  if (sec === 'farmers') renderFarmersList();
  if (sec === 'bills') loadAllFarmersBills();
}
function renderFarmersList() {
  const tb = document.getElementById('farmersTableBody');
  if (tb) tb.innerHTML = farmersList.map(f => '<tr><td><b>' + f.farmerCode + '</b></td><td>' + f.name + '</td><td>' + f.phone + '</td><td>' + f.milkType + '</td><td>' + f.phoneType + '</td></tr>').join('');
}
const API_BASE = '/api';
let token = localStorage.getItem('dd_token') || '';
let centerProfile = JSON.parse(localStorage.getItem('dd_center') || '{}');
let farmersList = [];
let todayCollections = [];
let periodBills = [];
let confirmedBills = JSON.parse(localStorage.getItem('dd_confirmed') || '{}');

function showAuthTab(tab) {
  document.getElementById('loginForm').style.display = (tab === 'login') ? 'block' : 'none';
  document.getElementById('regForm').style.display = (tab === 'register') ? 'block' : 'none';
  document.getElementById('tabLoginBtn').className = (tab === 'login') ? 'active' : '';
  document.getElementById('tabRegBtn').className = (tab === 'register') ? 'active' : '';
}

function openFarmerModal() {
  openSection('farmers');
  setTimeout(() => document.getElementById('fCode').focus(), 100);
}

function closeFarmerModal() {
  renderFarmersList();
}

function switchMainView(view) {
  openSection(view);
  
  if (view === 'entry') setTimeout(() => document.getElementById('colCode').focus(), 100);
  if (view === 'bills') loadAllFarmersBills();
}

async function apiFetch(path, opts = {}, retries = 2) {
  opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  if (token) opts.headers['Authorization'] = 'Bearer ' + token;
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(API_BASE + path, opts);
      const data = await res.json().catch(() => ({}));
      if (res.status === 403 && (data.locked || data.error === 'ACCOUNT_LOCKED')) {
        document.getElementById('lockScreen')?.classList.remove('hidden');
        throw new Error('LOCKED');
      }
      if (!res.ok) throw new Error(data.message || data.error || 'Error (' + res.status + ')');
      return data;
    } catch (err) {
      if (err.message === 'LOCKED' || i === retries) throw err;
      await new Promise(r => setTimeout(r, 2000));
    }
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  btn.innerText = 'Registering...';
  try {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        centerName: document.getElementById('regCenter').value,
        village: document.getElementById('regVillage').value,
        centerPhone: document.getElementById('regPhone').value,
        email: document.getElementById('regEmail').value,
        password: document.getElementById('regPass').value
      })
    });
    saveAuthAndBoot(res);
  } catch (err) { alert(err.message); } finally { btn.innerText = 'Register Center Account'; }
}

async function handleLogin(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button');
  btn.innerText = 'Signing In...';
  try {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPass').value
      })
    });
    saveAuthAndBoot(res);
  } catch (err) { alert(err.message); } finally { btn.innerText = 'Sign In'; }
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

function completeShiftAndExit() {
  const totL = todayCollections.reduce((s, c) => s + c.liters, 0);
  const totA = todayCollections.reduce((s, c) => s + c.amount, 0);
  const shift = document.getElementById('colShift').value;
  if (confirm('Shift Complete (' + shift + ')\nTotal Milk: ' + totL.toFixed(1) + ' L\nTotal Money: Rs.' + totA.toFixed(2) + '\n\nExit now?')) {
    logout();
  }
}

function bootApp() {
  if (!token) return;
  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('appShell').classList.remove('hidden');
  if(document.getElementById('menuCenterName')) document.getElementById('menuCenterName').innerText = centerProfile.centerName || 'DailyDairy';
  if(document.getElementById('hdrVillage')) document.getElementById('hdrVillage').innerText = centerProfile.village || '';
  document.getElementById('quickBufRate').value = centerProfile.buffaloRate || 86;
  document.getElementById('quickCowRate').value = centerProfile.cowRate || 42;
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById('colDate').value = today;
  document.getElementById('billStart').value = today.slice(0, 8) + '01';
  document.getElementById('billEnd').value = today;
  refreshAllData();
}

async function quickUpdateRates() {
  try {
    centerProfile = await apiFetch('/dairy/settings', {
      method: 'PUT',
      body: JSON.stringify({
        centerName: centerProfile.centerName,
        village: centerProfile.village,
        centerPhone: centerProfile.centerPhone,
        rateMode: 'DIRECT',
        buffaloRate: parseFloat(document.getElementById('quickBufRate').value),
        cowRate: parseFloat(document.getElementById('quickCowRate').value),
        fatMultiplier: 14.5
      })
    });
    localStorage.setItem('dd_center', JSON.stringify(centerProfile));
    calcLiveMoney();
    alert('Today Milk Rate Updated!');
  } catch (err) { alert(err.message); }
}

async function refreshAllData() {
  try {
    farmersList = await apiFetch('/dairy/farmers');
    await loadCollections();
  } catch (e) { console.error(e); }
}

async function saveFarmer(e) {
  e.preventDefault();
  try {
    await apiFetch('/dairy/farmers', {
      method: 'POST',
      body: JSON.stringify({
        farmerCode: parseInt(document.getElementById('fCode').value),
        name: document.getElementById('fName').value,
        phone: document.getElementById('fPhone').value,
        phoneType: document.getElementById('fPhoneType').value,
        milkType: document.getElementById('fMilkType').value
      })
    });
    e.target.reset();
    closeFarmerModal();
    farmersList = await apiFetch('/dairy/farmers'); renderFarmersList(); await loadCollections();
    alert('New Farmer Saved!');
  } catch (err) { alert(err.message); }
}

function onFarmerCodeInput() {
  const code = parseInt(document.getElementById('colCode').value);
  const f = farmersList.find(x => Number(x.farmerCode) === Number(code));
  const prev = document.getElementById('colFarmerPreview');
  if (!f) { prev.classList.add('hidden'); calcLiveMoney(); return; }
  prev.classList.remove('hidden');
  prev.innerText = 'Route ' + f.farmerCode + ': ' + f.name + ' (' + f.milkType + ') | ' + f.phone + ' (' + f.phoneType + ')';
  calcLiveMoney();
}

function calcLiveMoney() {
  const code = parseInt(document.getElementById('colCode').value);
  const liters = parseFloat(document.getElementById('colLiters').value) || 0;
  const f = farmersList.find(x => Number(x.farmerCode) === Number(code));
  const fat = parseFloat(document.getElementById('colFat').value) || 0; const rate = getEffectiveRate(f, fat);
  document.getElementById('liveEntryMoney').innerText = 'Rs. ' + (liters * rate).toFixed(2) + (fat > 0 ? ' (Rate: Rs.' + rate.toFixed(2) + '/L)' : '');
}

async function instantSaveAndSend() {
  const code = parseInt(document.getElementById('colCode').value);
  const liters = parseFloat(document.getElementById('colLiters').value);
  const fat = parseFloat(document.getElementById('colFat').value);
  if (!code || !liters || !fat) return alert('Enter Route No, Milk Liters, and FAT');
  const f = farmersList.find(x => Number(x.farmerCode) === Number(code));
  if (!f) return alert('Route No ' + code + ' not found! Click "+ New Farmer" at top right.');
  const rate = getEffectiveRate(f, fat);
  try {
    const saved = await apiFetch('/dairy/collections', {
      method: 'POST',
      body: JSON.stringify({
        date: document.getElementById('colDate').value,
        shift: document.getElementById('colShift').value,
        farmerCode: code,
        farmerName: f.name,
        farmerPhone: f.phone,
        phoneType: f.phoneType,
        liters: liters,
        fat: fat,
        snf: 8.5,
        rate: rate
      })
    });
    document.getElementById('colCode').value = '';
    document.getElementById('colLiters').value = '';
    document.getElementById('colFat').value = '';
    document.getElementById('liveEntryMoney').innerText = 'Rs. 0.00';
    document.getElementById('colFarmerPreview')?.classList.add('hidden');
    await loadCollections();
    sendInstantReceipt(saved);
    document.getElementById('colCode').focus();
  } catch (err) { alert(err.message); }
}

async function loadCollections() {
  const date = document.getElementById('colDate').value;
  todayCollections = await apiFetch('/dairy/collections?date=' + date);
  const totL = todayCollections.reduce((s, c) => s + c.liters, 0);
  const totA = todayCollections.reduce((s, c) => s + c.amount, 0);
  const avgFat = todayCollections.length ? (todayCollections.reduce((s, c) => s + c.fat, 0) / todayCollections.length) : 0;

  document.getElementById('liveTotMilk').innerText = totL.toFixed(1) + ' L';
  document.getElementById('liveAvgFat').innerText = avgFat.toFixed(1) + ' %';
  document.getElementById('liveTotMoney').innerText = 'Rs. ' + totA.toFixed(0);

  if(document.getElementById('colTableBody')) document.getElementById('colTableBody').innerHTML = todayCollections.map((c, idx) =>
    '<tr><td><b>' + c.farmerCode + '</b></td><td>' + c.farmerName + '</td><td>' + c.liters + 'L</td><td>' + c.fat +
    '%</td><td><b>Rs.' + c.amount.toFixed(0) + '</b></td><td><button onclick="resendIdx(' + idx + ')" style="background:#16a34a;color:#fff;border:none;padding:4px 8px;border-radius:6px;font-size:11px;cursor:pointer;">Send</button></td></tr>'
  ).join('');
}

function resendIdx(idx) {
  if (todayCollections[idx]) sendInstantReceipt(todayCollections[idx]);
}

function sendInstantReceipt(c) {
  const f = farmersList.find(x => x.farmerCode === c.farmerCode) || {};
  const phone = (c.farmerPhone || f.phone || '').replace(/\D/g, '');
  const pType = c.phoneType || f.phoneType || 'WHATSAPP';
  const msg = centerProfile.centerName + ' (' + (centerProfile.village || '') + ')\nDate: ' + c.date + ' (' + c.shift +
    ')\nRoute No: ' + c.farmerCode + ' - ' + c.farmerName + '\nMilk: ' + c.liters + ' L | FAT: ' + c.fat +
    '%\nRate: Rs.' + c.rate + '/L\nMoney: Rs.' + c.amount.toFixed(2);
  if (pType === 'SMS') {
    window.location.href = 'sms:+91' + phone + '?body=' + encodeURIComponent(msg);
  } else {
    window.open('https://wa.me/91' + phone + '?text=' + encodeURIComponent(msg), '_blank');
  }
}

async function loadAllFarmersBills() {
  const start = document.getElementById('billStart').value;
  const end = document.getElementById('billEnd').value;
  if (!farmersList.length) farmersList = await apiFetch('/dairy/farmers');
  const allCols = await apiFetch('/dairy/billing?startDate=' + start + '&endDate=' + end);

  let grandMilk = 0;
  let grandBill = 0;
  periodBills = [];
  const rowsHtml = [];

  for (const f of farmersList) {
    const fCols = allCols.filter(c => c.farmerCode === f.farmerCode);
    const totL = fCols.reduce((s, c) => s + c.liters, 0);
    const rate = (f.milkType === 'COW') ? (parseFloat(document.getElementById('quickCowRate').value) || 42) : (parseFloat(document.getElementById('quickBufRate').value) || 86);
    const calcBill = totL * rate;
    if (totL > 0) {
      const idx = periodBills.length;
      const key = f.farmerCode + '_' + start + '_' + end;
      periodBills.push({ code: f.farmerCode, name: f.name, phone: f.phone, phoneType: f.phoneType, totL: totL, amount: calcBill, start: start, end: end, key: key });
      grandMilk += totL;
      grandBill += calcBill;
      const isConf = confirmedBills[key];
      rowsHtml.push(
        '<tr>' +
        '<td><b>' + f.farmerCode + '</b></td>' +
        '<td><b>' + f.name + '</b><br><small style="color:#64748b">' + (centerProfile.village || '') + '</small></td>' +
        '<td>' + totL.toFixed(1) + ' L</td>' +
        '<td><b>Rs.' + calcBill.toFixed(2) + '</b></td>' +
        '<td>' +
          '<button onclick="sendBillIdx(' + idx + ')" style="background:#0288d1;color:#fff;border:none;padding:5px 9px;border-radius:6px;font-size:11px;margin-right:4px;cursor:pointer;">Send</button>' +
          (isConf ? '<span class="conf-badge">CONFIRMED</span>' : '<button onclick="confirmBillIdx(' + idx + ')" style="background:#16a34a;color:#fff;border:none;padding:5px 9px;border-radius:6px;font-size:11px;cursor:pointer;">Confirm</button>') +
        '</td>' +
        '</tr>'
      );
    }
  }

  document.getElementById('ownerBillSummary').classList.remove('hidden');
  document.getElementById('allBillsTableBox').classList.remove('hidden');
  document.getElementById('ownerTotMilk').innerText = grandMilk.toFixed(1) + ' L';
  document.getElementById('ownerTotFarmers').innerText = periodBills.length;
  document.getElementById('ownerGrandBill').innerText = 'Rs. ' + grandBill.toFixed(2);
  document.getElementById('allBillsBody').innerHTML = rowsHtml.length ? rowsHtml.join('') : '<tr><td colspan="5">No milk entries in this date range.</td></tr>';
}

function sendBillIdx(idx) {
  const b = periodBills[idx];
  if (!b) return;
  const msg = centerProfile.centerName + ' - MILK BILL\nVillage: ' + (centerProfile.village || '') +
    '\nPeriod: ' + b.start + ' to ' + b.end + '\nRoute No: ' + b.code + ' - ' + b.name +
    '\nTotal Milk: ' + b.totL.toFixed(1) + ' Liters\nTotal Bill: Rs.' + b.amount.toFixed(2);
  const p = (b.phone || '').replace(/\D/g, '');
  if (b.phoneType === 'SMS') {
    window.location.href = 'sms:+91' + p + '?body=' + encodeURIComponent(msg);
  } else {
    window.open('https://wa.me/91' + p + '?text=' + encodeURIComponent(msg), '_blank');
  }
}

function confirmBillIdx(idx) {
  const b = periodBills[idx];
  if (!b) return;
  confirmedBills[b.key] = true;
  localStorage.setItem('dd_confirmed', JSON.stringify(confirmedBills));
  loadAllFarmersBills();
}

if (token) bootApp();



async function deleteFarmer(id){ if(!confirm('Delete this farmer?')) return; await apiFetch('/dairy/farmers/' + id, { method: 'DELETE' }); farmersList = await apiFetch('/dairy/farmers'); renderFarmersList(); }


