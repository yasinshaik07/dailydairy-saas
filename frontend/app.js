const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '' ? 'http://localhost:8080/api' : 'https://://onrender.com/api';
  ? "http://localhost:8080"
  : "https://onrender.com";

let token = localStorage.getItem("dd_token") || "";
let center = JSON.parse(localStorage.getItem("dd_center") || "null");
let farmers = [];
let todayCollections = [];
let advances = [];
let dispatches = [];
let currentBillData = null;
let lang = localStorage.getItem("dd_lang") || "te";

const I18N = {
  en: {
    navHome: "Dashboard", navCollection: "Milk Entry", navFarmers: "Farmers",
    navAdvances: "Feed / Advance", navDispatch: "Can Dispatch", navBilling: "10-Day Billing",
    navSettings: "Rates & Settings", kpiMilk: "Today's Milk (Liters)",
    kpiPayout: "Today's Payout (Ã¢â€šÂ¹)", kpiFarmers: "Total Farmers", kpiDue: "Pending Feed/Adv (Ã¢â€šÂ¹)"
  },
  te: {
    navHome: "Ã Â°Â¡Ã Â±ÂÃ Â°Â¯Ã Â°Â¾Ã Â°Â·Ã Â±ÂÃ¢â‚¬Å’Ã Â°Â¬Ã Â±â€¹Ã Â°Â°Ã Â±ÂÃ Â°Â¡Ã Â±Â", navCollection: "Ã Â°ÂªÃ Â°Â¾Ã Â°Â² Ã Â°Å½Ã Â°â€šÃ Â°Å¸Ã Â±ÂÃ Â°Â°Ã Â±â‚¬", navFarmers: "Ã Â°Â°Ã Â±Ë†Ã Â°Â¤Ã Â±ÂÃ Â°Â²Ã Â±Â",
    navAdvances: "Ã Â°Â¦Ã Â°Â¾Ã Â°Â£Ã Â°Â¾ / Ã Â°â€¦Ã Â°Â¡Ã Â±ÂÃ Â°ÂµÃ Â°Â¾Ã Â°Â¨Ã Â±ÂÃ Â°Â¸Ã Â±Â", navDispatch: "Ã Â°â€¢Ã Â±ÂÃ Â°Â¯Ã Â°Â¾Ã Â°Â¨Ã Â±Â Ã Â°Â¡Ã Â°Â¿Ã Â°Â¸Ã Â±ÂÃ Â°ÂªÃ Â°Â¾Ã Â°Å¡Ã Â±Â", navBilling: "10 Ã Â°Â°Ã Â±â€¹Ã Â°Å“Ã Â±ÂÃ Â°Â² Ã Â°Â¬Ã Â°Â¿Ã Â°Â²Ã Â±ÂÃ Â°Â²Ã Â±Â",
    navSettings: "Ã Â°Â°Ã Â±â€¡Ã Â°Å¸Ã Â±ÂÃ Â°Â²Ã Â±Â & Ã Â°Â¸Ã Â±â€ Ã Â°Å¸Ã Â±ÂÃ Â°Å¸Ã Â°Â¿Ã Â°â€šÃ Â°â€”Ã Â±ÂÃ Â°Â¸Ã Â±Â", kpiMilk: "Ã Â°Â¨Ã Â±â€¡Ã Â°Å¸Ã Â°Â¿ Ã Â°ÂªÃ Â°Â¾Ã Â°Â²Ã Â±Â (Ã Â°Â²Ã Â±â‚¬Ã Â°Å¸Ã Â°Â°Ã Â±ÂÃ Â°Â²Ã Â±Â)",
    kpiPayout: "Ã Â°Â¨Ã Â±â€¡Ã Â°Å¸Ã Â°Â¿ Ã Â°Å¡Ã Â±â€ Ã Â°Â²Ã Â±ÂÃ Â°Â²Ã Â°Â¿Ã Â°â€šÃ Â°ÂªÃ Â±Â (Ã¢â€šÂ¹)", kpiFarmers: "Ã Â°Â®Ã Â±Å Ã Â°Â¤Ã Â±ÂÃ Â°Â¤Ã Â°â€š Ã Â°Â°Ã Â±Ë†Ã Â°Â¤Ã Â±ÂÃ Â°Â²Ã Â±Â", kpiDue: "Ã Â°Â¬Ã Â°Â¾Ã Â°â€¢Ã Â±â‚¬ Ã Â°â€¦Ã Â°Â¡Ã Â±ÂÃ Â°ÂµÃ Â°Â¾Ã Â°Â¨Ã Â±ÂÃ Â°Â¸Ã Â±Â (Ã¢â€šÂ¹)"
  }
};

window.addEventListener("DOMContentLoaded", () => {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  updateOnlineStatus();
  window.addEventListener("online", updateOnlineStatus);
  window.addEventListener("offline", updateOnlineStatus);

  const today = new Date().toISOString().split("T")[0];
  document.getElementById("colDate").value = today;
  document.getElementById("dispDate").value = today;
  document.getElementById("billMonth").value = today.slice(0, 7);
  applyBillingCycle();
  applyLanguage();
  if (token && center) enterApp();
});

function updateOnlineStatus() {
  const badge = document.getElementById("netBadge");
  if (!badge) return;
  badge.textContent = navigator.onLine ? "Ã¢â€”Â Online" : "Ã¢â€”Â Offline Mode";
  badge.className = navigator.onLine
    ? "text-xs bg-emerald-600 px-2.5 py-1 rounded-full font-semibold"
    : "text-xs bg-amber-600 px-2.5 py-1 rounded-full font-semibold";
}

function toggleLang() {
  lang = lang === "te" ? "en" : "te";
  localStorage.setItem("dd_lang", lang);
  applyLanguage();
}

function applyLanguage() {
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (I18N[lang][key]) el.textContent = I18N[lang][key];
  });
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(API_BASE + path, { ...options, headers });
  if (res.status === 403) {
    const err = await res.json().catch(() => ({}));
    if (err.error === "ACCOUNT_LOCKED") {
      document.getElementById("lockScreen").classList.remove("hidden");
      throw new Error("ACCOUNT_LOCKED");
    }
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: "Request failed" }));
    throw new Error(err.message || "Error");
  }
  return res.json();
}

function switchAuthTab(tab) {
  ["loginForm", "regForm", "adminPanel"].forEach(id => document.getElementById(id).classList.add("hidden"));
  ["tabLoginBtn", "tabRegBtn", "tabAdminBtn"].forEach(id => {
    const b = document.getElementById(id);
    b.classList.remove("border-b-2", "border-[#0f4c81]", "text-[#0f4c81]");
    b.classList.add("text-slate-400");
  });
  const map = { login: ["loginForm", "tabLoginBtn"], register: ["regForm", "tabRegBtn"], admin: ["adminPanel", "tabAdminBtn"] };
  document.getElementById(map[tab][0]).classList.remove("hidden");
  document.getElementById(map[tab][1]).classList.add("border-b-2", "border-[#0f4c81]", "text-[#0f4c81]");
}

async function handleLogin(e) {
  e.preventDefault();
  try {
    const data = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: document.getElementById("loginEmail").value, password: document.getElementById("loginPass").value })
    });
    token = data.token; center = data.center;
    localStorage.setItem("dd_token", token); localStorage.setItem("dd_center", JSON.stringify(center));
    enterApp();
  } catch (err) { if (err.message !== "ACCOUNT_LOCKED") alert(err.message); }
}

async function handleRegister(e) {
  e.preventDefault();
  try {
    const data = await api("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        centerName: document.getElementById("regCenter").value,
        village: document.getElementById("regVillage").value,
        centerPhone: document.getElementById("regPhone").value,
        email: document.getElementById("regEmail").value,
        password: document.getElementById("regPass").value
      })
    });
    token = data.token; center = data.center;
    localStorage.setItem("dd_token", token); localStorage.setItem("dd_center", JSON.stringify(center));
    enterApp();
  } catch (err) { alert(err.message); }
}

function logout() {
  localStorage.removeItem("dd_token"); localStorage.removeItem("dd_center");
  token = ""; center = null;
  document.getElementById("lockScreen").classList.add("hidden");
  document.getElementById("appShell").classList.add("hidden");
  document.getElementById("authScreen").classList.remove("hidden");
}

async function loadAdminCenters() {
  const key = document.getElementById("adminKeyInput").value;
  try {
    const list = await api("/api/admin/centers", { headers: { "X-Admin-Key": key } });
    document.getElementById("adminCentersList").innerHTML = list.map(c => `
      <div class="py-2.5 flex items-center justify-between">
        <div><div class="font-bold text-slate-800">${c.centerName} (${c.village})</div><div class="text-xs text-slate-500">${c.email} Ã¢â‚¬Â¢ Ph: ${c.centerPhone}</div></div>
        <button onclick="toggleCenterAccess(${c.id})" class="px-3 py-1 rounded-full text-xs font-bold ${c.active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}">
          ${c.active ? 'ACTIVE (Click to Block)' : 'BLOCKED (Click to Open)'}
        </button>
      </div>
    `).join("");
  } catch (err) { alert("Invalid Admin Key"); }
}

async function toggleCenterAccess(id) {
  const key = document.getElementById("adminKeyInput").value;
  await api(`/api/admin/centers/${id}/toggle`, { method: "POST", headers: { "X-Admin-Key": key } });
  loadAdminCenters();
}

async function enterApp() {
  document.getElementById("authScreen").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  updateBrandingUI();
  await refreshAllData();
}

function updateBrandingUI() {
  if (!center) return;
  document.getElementById("hdrCenterName").textContent = center.centerName;
  document.getElementById("hdrSub").textContent = `${center.village} Ã¢â‚¬Â¢ Ph: ${center.centerPhone}`;
  document.getElementById("activeRateBanner").textContent = center.rateMode === "FAT"
    ? `Mode: FAT Ãƒâ€” Ã¢â€šÂ¹${center.fatMultiplier}/%`
    : `Rates: Buffalo Ã¢â€šÂ¹${center.buffaloRate}/L | Cow Ã¢â€šÂ¹${center.cowRate}/L`;
  document.getElementById("setCenterName").value = center.centerName;
  document.getElementById("setVillage").value = center.village;
  document.getElementById("setPhone").value = center.centerPhone;
  document.getElementById("setRateMode").value = center.rateMode || "DIRECT";
  document.getElementById("setBufRate").value = center.buffaloRate;
  document.getElementById("setCowRate").value = center.cowRate;
  document.getElementById("setFatMult").value = center.fatMultiplier;
}

async function refreshAllData() {
  try {
    center = await api("/api/dairy/profile");
    localStorage.setItem("dd_center", JSON.stringify(center));
    updateBrandingUI();
    farmers = await api("/api/dairy/farmers"); renderFarmers();
    await loadCollections();
    advances = await api("/api/dairy/advances"); renderAdvances();
    dispatches = await api("/api/dairy/dispatches"); renderDispatches();
    updateDashboardKPIs();
  } catch (e) { console.error(e); }
}

function showTab(name) {
  ["home", "collection", "farmers", "advances", "dispatch", "billing", "settings"].forEach(t => {
    document.getElementById(`tab-${t}`).classList.add("hidden");
    const nav = document.getElementById(`nav-${t}`);
    nav.classList.remove("border-b-2", "border-emerald-400", "text-white");
    nav.classList.add("text-blue-200");
  });
  document.getElementById(`tab-${name}`).classList.remove("hidden");
  const activeNav = document.getElementById(`nav-${name}`);
  activeNav.classList.add("border-b-2", "border-emerald-400", "text-white");
  activeNav.classList.remove("text-blue-200");
}

function updateDashboardKPIs() {
  const totalLiters = todayCollections.reduce((s, c) => s + c.liters, 0);
  const totalAmount = todayCollections.reduce((s, c) => s + c.amount, 0);
  const totalDue = farmers.reduce((s, f) => s + (f.advanceDue || 0), 0);
  document.getElementById("kpiLiters").textContent = `${totalLiters.toFixed(1)} L`;
  document.getElementById("kpiAmount").textContent = `Ã¢â€šÂ¹ ${totalAmount.toFixed(0)}`;
  document.getElementById("kpiFarmers").textContent = farmers.length;
  document.getElementById("kpiDue").textContent = `Ã¢â€šÂ¹ ${totalDue.toFixed(0)}`;
}

async function saveFarmer(e) {
  e.preventDefault();
  await api("/api/dairy/farmers", {
    method: "POST",
    body: JSON.stringify({
      farmerCode: parseInt(document.getElementById("fCode").value),
      name: document.getElementById("fName").value,
      phone: document.getElementById("fPhone").value,
      phoneType: document.getElementById("fPhoneType").value,
      milkType: document.getElementById("fMilkType").value
    })
  });
  e.target.reset();
  farmers = await api("/api/dairy/farmers"); renderFarmers(); updateDashboardKPIs();
}

function renderFarmers() {
  document.getElementById("farmersTableBody").innerHTML = farmers.map(f => `
    <tr>
      <td class="p-2 font-bold text-[#0f4c81]">${f.farmerCode}</td>
      <td class="p-2 font-semibold">${f.name}</td>
      <td class="p-2">${f.phone}</td>
      <td class="p-2"><span class="text-xs px-2 py-0.5 rounded ${f.phoneType === 'WHATSAPP' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-700'}">${f.phoneType}</span></td>
      <td class="p-2">${f.milkType === 'BUFFALO' ? 'Buffalo / Ã Â°â€”Ã Â±â€¡Ã Â°Â¦Ã Â±â€ ' : 'Cow / Ã Â°â€ Ã Â°ÂµÃ Â±Â'}</td>
      <td class="p-2 font-bold text-rose-600">Ã¢â€šÂ¹${(f.advanceDue || 0).toFixed(0)}</td>
      <td class="p-2"><button onclick="deleteFarmer(${f.id})" class="text-red-500 text-xs font-bold">Delete</button></td>
    </tr>
  `).join("");
}

async function deleteFarmer(id) {
  if (!confirm("Delete this farmer?")) return;
  await api(`/api/dairy/farmers/${id}`, { method: "DELETE" });
  farmers = await api("/api/dairy/farmers"); renderFarmers(); updateDashboardKPIs();
}
function onFarmerCodeInput() {
  const code = parseInt(document.getElementById("colCode").value);
  const f = farmers.find(x => x.farmerCode === code);
  const prev = document.getElementById("colFarmerPreview");
  if (!f) { prev.classList.add("hidden"); return; }
  prev.textContent = `Ã¢Å“â€œ ${f.name} | ${f.milkType} | ${f.phoneType} | Due: Ã¢â€šÂ¹${f.advanceDue || 0}`;
  prev.classList.remove("hidden");
  if (center.rateMode === "DIRECT") {
    document.getElementById("colRate").value = f.customRate || (f.milkType === "COW" ? center.cowRate : center.buffaloRate);
  } else { onFatChange(); }
  calcColAmount();
}

function onFatChange() {
  if (center && center.rateMode === "FAT") {
    const fat = parseFloat(document.getElementById("colFat").value) || 0;
    document.getElementById("colRate").value = (fat * center.fatMultiplier).toFixed(2);
  }
  calcColAmount();
}

function calcColAmount() {
  const liters = parseFloat(document.getElementById("colLiters").value) || 0;
  const rate = parseFloat(document.getElementById("colRate").value) || 0;
  document.getElementById("colTotalDisplay").textContent = `Ã¢â€šÂ¹ ${(liters * rate).toFixed(2)}`;
}

async function saveCollection(e) {
  e.preventDefault();
  const code = parseInt(document.getElementById("colCode").value);
  const f = farmers.find(x => x.farmerCode === code);
  if (!f) return alert("Farmer Code not found! Add farmer first.");
  const saved = await api("/api/dairy/collections", {
    method: "POST",
    body: JSON.stringify({
      farmerCode: f.farmerCode, farmerName: f.name, farmerPhone: f.phone,
      phoneType: f.phoneType, milkType: f.milkType,
      date: document.getElementById("colDate").value, shift: document.getElementById("colShift").value,
      liters: parseFloat(document.getElementById("colLiters").value),
      fat: parseFloat(document.getElementById("colFat").value),
      snf: parseFloat(document.getElementById("colSnf").value) || 0,
      rate: parseFloat(document.getElementById("colRate").value)
    })
  });
  document.getElementById("colCode").value = ""; document.getElementById("colLiters").value = "";
  document.getElementById("colFat").value = ""; document.getElementById("colSnf").value = "";
  document.getElementById("colFarmerPreview").classList.add("hidden");
  document.getElementById("colTotalDisplay").textContent = "Ã¢â€šÂ¹ 0.00";
  await loadCollections(); updateDashboardKPIs(); sendReceipt(saved);
}

async function loadCollections() {
  const date = document.getElementById("colDate").value;
  todayCollections = await api(`/api/dairy/collections?date=${date}`);
  document.getElementById("colTableBody").innerHTML = todayCollections.map(c => `
    <tr>
      <td class="p-2 font-bold">${c.farmerCode}</td><td class="p-2">${c.farmerName}</td>
      <td class="p-2">${c.shift === 'MORNING' ? 'M' : 'E'}</td><td class="p-2 font-bold">${c.liters} L</td>
      <td class="p-2">${c.fat}</td><td class="p-2">Ã¢â€šÂ¹${c.rate}</td><td class="p-2 font-bold text-emerald-700">Ã¢â€šÂ¹${c.amount}</td>
      <td class="p-2"><button onclick='sendReceipt(${JSON.stringify(c)})' class="bg-emerald-600 text-white px-2.5 py-1 rounded text-xs font-bold">${c.phoneType === 'SMS' ? 'Ã°Å¸â€œÂ© SMS' : 'Ã°Å¸â€™Â¬ WhatsApp'}</button></td>
    </tr>
  `).join("");
}

function sendReceipt(c) {
  const sh = c.shift === "MORNING" ? "M" : "E";
  const shortDate = c.date.split("-").reverse().slice(0, 2).join("-");
  if (c.phoneType === "SMS") {
    const smsText = `DailyDairy (${center.centerName}): Date ${shortDate}(${sh}), Code:${c.farmerCode}, Milk:${c.liters}L, FAT:${c.fat}, Rate:Rs.${c.rate}, Amt:Rs.${c.amount}`;
    window.open(`sms:+91${c.farmerPhone}?body=${encodeURIComponent(smsText)}`, "_blank");
  } else {
    const waText = lang === "te"
      ? `*${center.centerName} (DailyDairy)*\nÃ Â°Â¤Ã Â±â€¡Ã Â°Â¦Ã Â±â‚¬: ${c.date} (${c.shift === 'MORNING' ? 'Ã Â°â€°Ã Â°Â¦Ã Â°Â¯Ã Â°â€š' : 'Ã Â°Â¸Ã Â°Â¾Ã Â°Â¯Ã Â°â€šÃ Â°Â¤Ã Â±ÂÃ Â°Â°Ã Â°â€š'})\nÃ Â°â€¢Ã Â±â€¹Ã Â°Â¡Ã Â±Â: *${c.farmerCode}* - ${c.farmerName}\nÃ Â°ÂªÃ Â°Â¾Ã Â°Â²Ã Â±Â: *${c.liters} L* | FAT: *${c.fat}%*\nÃ Â°Â°Ã Â±â€¡Ã Â°Å¸Ã Â±Â: Ã¢â€šÂ¹${c.rate}/L\nÃ Â°Â®Ã Â±Å Ã Â°Â¤Ã Â±ÂÃ Â°Â¤Ã Â°â€š: *Ã¢â€šÂ¹${c.amount}*`
      : `*${center.centerName} (DailyDairy)*\nDate: ${c.date} (${c.shift})\nCode: *${c.farmerCode}* - ${c.farmerName}\nMilk: *${c.liters} L* | FAT: *${c.fat}%*\nRate: Ã¢â€šÂ¹${c.rate}/L\nAmount: *Ã¢â€šÂ¹${c.amount}*`;
    window.open(`https://wa.me{c.farmerPhone}?text=${encodeURIComponent(waText)}`, "_blank");
  }
}

function exportBulkSmsExcel() {
  if (!todayCollections.length) return alert("No entries for selected date!");
  const rows = todayCollections.map(c => {
    const sh = c.shift === "MORNING" ? "M" : "E";
    const shortDate = c.date.split("-").reverse().slice(0, 2).join("-");
    return { Phone: `91${c.farmerPhone}`, FarmerCode: c.farmerCode, Name: c.farmerName, SMS_Text: `DailyDairy: Date ${shortDate}(${sh}), Code:${c.farmerCode}, Milk:${c.liters}L, FAT:${c.fat}, Amt:Rs.${c.amount}` };
  });
  const ws = XLSX.utils.json_to_sheet(rows); const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Daily_SMS");
  XLSX.writeFile(wb, `DailyDairy_SMS_${document.getElementById("colDate").value}.xlsx`);
}

async function saveAdvance(e) {
  e.preventDefault();
  try {
    await api("/api/dairy/advances", {
      method: "POST",
      body: JSON.stringify({
        farmerCode: parseInt(document.getElementById("advCode").value),
        date: new Date().toISOString().split("T"),
        type: document.getElementById("advType").value,
        amount: parseFloat(document.getElementById("advAmount").value),
        note: document.getElementById("advNote").value
      })
    });
    e.target.reset(); await refreshAllData();
  } catch (err) { alert("Farmer code not found!"); }
}

function renderAdvances() {
  document.getElementById("advTableBody").innerHTML = advances.map(a => `
    <tr><td class="p-2">${a.date}</td><td class="p-2 font-bold">${a.farmerCode}</td><td class="p-2">${a.farmerName}</td><td class="p-2">${a.type}</td><td class="p-2">${a.note || '-'}</td><td class="p-2 font-bold text-rose-600">Ã¢â€šÂ¹${a.amount}</td></tr>
  `).join("");
}

async function saveDispatch(e) {
  e.preventDefault();
  await api("/api/dairy/dispatches", {
    method: "POST",
    body: JSON.stringify({
      date: document.getElementById("dispDate").value, shift: document.getElementById("dispShift").value,
      driverName: document.getElementById("dispDriver").value,
      totalCans: parseInt(document.getElementById("dispCans").value), totalLiters: parseFloat(document.getElementById("dispLiters").value)
    })
  });
  e.target.reset(); document.getElementById("dispDate").value = new Date().toISOString().split("T");
  dispatches = await api("/api/dairy/dispatches"); renderDispatches();
}

function renderDispatches() {
  document.getElementById("dispTableBody").innerHTML = dispatches.map(d => `
    <tr><td class="p-2">${d.date}</td><td class="p-2">${d.shift}</td><td class="p-2 font-semibold">${d.driverName}</td><td class="p-2 font-bold">${d.totalCans} Cans</td><td class="p-2 font-bold text-[#0f4c81]">${d.totalLiters} L</td></tr>
  `).join("");
}

function applyBillingCycle() {
  const ym = document.getElementById("billMonth").value; const cycle = document.getElementById("billCycle").value;
  if (!ym) return;
  const [y, m] = ym.split("-"); const lastDay = new Date(parseInt(y), parseInt(m), 0).getDate();
  if (cycle === "1") { document.getElementById("billStart").value = `${ym}-01`; document.getElementById("billEnd").value = `${ym}-10`; }
  else if (cycle === "2") { document.getElementById("billStart").value = `${ym}-11`; document.getElementById("billEnd").value = `${ym}-20`; }
  else { document.getElementById("billStart").value = `${ym}-21`; document.getElementById("billEnd").value = `${ym}-${String(lastDay).padStart(2, "0")}`; }
}

async function generateBillPreview() {
  const code = parseInt(document.getElementById("billCode").value);
  const startDate = document.getElementById("billStart").value; const endDate = document.getElementById("billEnd").value;
  if (!code) return alert("Enter Farmer Code!");
  const farmer = farmers.find(f => f.farmerCode === code);
  if (!farmer) return alert("Farmer not found!");
  const items = await api(`/api/dairy/billing?farmerCode=${code}&startDate=${startDate}&endDate=${endDate}`);
  const gross = items.reduce((s, i) => s + i.amount, 0);
  const due = farmer.advanceDue || 0; const deducted = Math.min(gross, due); const net = Math.max(0, gross - deducted);
  currentBillData = { farmer, startDate, endDate, items, gross, due, deducted, net };
  document.getElementById("billFarmerTitle").textContent = `Code #${farmer.farmerCode} - ${farmer.name}`;
  document.getElementById("billRangeText").textContent = `Period: ${startDate} to ${endDate} | Total Liters: ${items.reduce((s, i) => s + i.liters, 0).toFixed(2)} L`;
  document.getElementById("billGross").textContent = `Ã¢â€šÂ¹${gross.toFixed(2)}`;
  document.getElementById("billDue").textContent = `Ã¢â€šÂ¹${due.toFixed(2)}`;
  document.getElementById("billNet").textContent = `Ã¢â€šÂ¹${net.toFixed(2)}`;
  document.getElementById("billItemsBody").innerHTML = items.map(i => `
    <tr><td class="p-2">${i.date}</td><td class="p-2">${i.shift}</td><td class="p-2">${i.liters} L</td><td class="p-2">${i.fat}</td><td class="p-2">Ã¢â€šÂ¹${i.rate}</td><td class="p-2 font-bold">Ã¢â€šÂ¹${i.amount}</td></tr>
  `).join("");
  document.getElementById("billSummaryCard").classList.remove("hidden");
}

function downloadBillPdf() {
  if (!currentBillData) return;
  const { jsPDF } = window.jspdf; const doc = new jsPDF(); const b = currentBillData;
  doc.setFontSize(16); doc.text(center.centerName, 14, 18);
  doc.setFontSize(10); doc.text(`${center.village} | Ph: ${center.centerPhone} | Powered by DailyDairy`, 14, 24);
  doc.text(`Farmer: #${b.farmer.farmerCode} ${b.farmer.name} (${b.farmer.phone})`, 14, 32);
  doc.text(`Billing Period: ${b.startDate} to ${b.endDate}`, 14, 38);
  doc.autoTable({ startY: 44, head: [["Date", "Shift", "Liters", "FAT%", "Rate (Rs)", "Amount (Rs)"]], body: b.items.map(i => [i.date, i.shift, i.liters, i.fat, i.rate, i.amount]) });
  const finalY = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(11); doc.text(`Gross Milk Amount: Rs. ${b.gross.toFixed(2)}`, 14, finalY);
  doc.text(`Advance / Feed Deducted: Rs. ${b.deducted.toFixed(2)}`, 14, finalY + 6);
  doc.setFontSize(13); doc.text(`NET PAYABLE: Rs. ${b.net.toFixed(2)}`, 14, finalY + 14);
  doc.save(`Bill_${b.farmer.farmerCode}_${b.startDate}.pdf`);
}

async function settleFarmerDue() {
  if (!currentBillData) return;
  if (!confirm(`Deduct Ã¢â€šÂ¹${currentBillData.deducted.toFixed(2)} from advance due and mark settled?`)) return;
  await api("/api/dairy/billing/settle", { method: "POST", body: JSON.stringify({ farmerCode: currentBillData.farmer.farmerCode, deductedAmount: currentBillData.deducted }) });
  alert("Bill settled & due updated!"); await refreshAllData(); generateBillPreview();
}

async function saveSettings(e) {
  e.preventDefault();
  center = await api("/api/dairy/settings", {
    method: "PUT",
    body: JSON.stringify({
      centerName: document.getElementById("setCenterName").value, village: document.getElementById("setVillage").value,
      centerPhone: document.getElementById("setPhone").value, rateMode: document.getElementById("setRateMode").value,
      buffaloRate: parseFloat(document.getElementById("setBufRate").value), cowRate: parseFloat(document.getElementById("setCowRate").value),
      fatMultiplier: parseFloat(document.getElementById("setFatMult").value)
    })
  });
  localStorage.setItem("dd_center", JSON.stringify(center)); updateBrandingUI(); alert("Rates & Center Settings Saved!");
}
