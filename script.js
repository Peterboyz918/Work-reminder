/* ========================================================= */
/* GLOBAL DATA STORAGE                                       */
/* ========================================================= */

let customers  = JSON.parse(localStorage.getItem("customers"))  || [];
let services   = JSON.parse(localStorage.getItem("services"))   || [];
let completed  = JSON.parse(localStorage.getItem("completed"))  || [];
let settings   = JSON.parse(localStorage.getItem("settings"))   || {
  sound: true,
  notify: true
};

/* ========================================================= */
/* UTILITY FUNCTIONS                                         */
/* ========================================================= */

function saveData() {
  localStorage.setItem("customers", JSON.stringify(customers));
  localStorage.setItem("services", JSON.stringify(services));
  localStorage.setItem("completed", JSON.stringify(completed));
  localStorage.setItem("settings", JSON.stringify(settings));
}

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function daysBetween(date1, date2) {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24));
}

/* ========================================================= */
/* CUSTOMER MANAGEMENT                                       */
/* ========================================================= */

function addCustomer() {
  const name  = cName.value.trim();
  const id    = cId.value.trim();
  const phone = cPhone.value.trim();
  const desc  = cDesc.value.trim();

  if (!name) {
    alert("Customer name is required");
    return;
  }

  customers.push({
    id: Date.now(),
    name,
    idNo: id,
    phone,
    desc
  });

  saveData();
  cName.value = cId.value = cPhone.value = cDesc.value = "";

  renderCustomers();
  renderServiceCustomerOptions();
  updateDashboard();
}

function renderCustomers() {
  customerTable.innerHTML = "";

  customers.forEach((c, index) => {
    customerTable.innerHTML += `
      <tr>
        <td>${c.name}</td>
        <td>${c.idNo || "-"}</td>
        <td>${c.phone || "-"}</td>
        <td>${c.desc || "-"}</td>
        <td>
          <button onclick="deleteCustomer(${index})">Delete</button>
        </td>
      </tr>
    `;
  });
}

function deleteCustomer(index) {
  if (!confirm("Delete this customer and all related services?")) return;

  const removed = customers.splice(index, 1)[0];

  services = services.filter(s => s.customer !== removed.name);

  saveData();
  renderCustomers();
  renderServices();
  renderServiceCustomerOptions();
  updateDashboard();
  renderCalendar();
}

/* ========================================================= */
/* SERVICE MANAGEMENT                                        */
/* ========================================================= */

function addService() {
  const customer = serviceCustomer.value;
  const type     = serviceType.value.trim();
  const renewed  = renewedDate.value;
  const expiry   = expiryDate.value;

  if (!customer || !type || !expiry) {
    alert("Customer, Service Type and Expiry Date are required");
    return;
  }

  services.push({
    id: Date.now(),
    customer,
    type,
    renewed,
    expiry,
    status: "active"
  });

  saveData();
  serviceType.value = renewedDate.value = expiryDate.value = "";

  renderServices();
  updateDashboard();
  renderCalendar();
}

function renderServiceCustomerOptions() {
  serviceCustomer.innerHTML = "";
  customers.forEach(c => {
    serviceCustomer.innerHTML += `<option value="${c.name}">${c.name}</option>`;
  });
}

function renderServices() {
  serviceTable.innerHTML = "";
  const today = todayISO();

  services.forEach((s, index) => {
    if (s.expiry < today) s.status = "expired";

    serviceTable.innerHTML += `
      <tr>
        <td>${s.customer}</td>
        <td>${s.type}</td>
        <td>${s.renewed || "-"}</td>
        <td>${s.expiry}</td>
        <td>
          <span class="status-badge status-${s.status}">
            ${s.status.toUpperCase()}
          </span>
        </td>
        <td>
          <button onclick="markCompleted(${index})">Complete</button>
          <button onclick="editService(${index})">Edit</button>
          <button onclick="deleteService(${index})">Delete</button>
        </td>
      </tr>
    `;
  });

  saveData();
}

function deleteService(index) {
  if (!confirm("Delete this service?")) return;

  services.splice(index, 1);
  saveData();
  renderServices();
  updateDashboard();
  renderCalendar();
}

function editService(index) {
  const s = services[index];

  serviceCustomer.value = s.customer;
  serviceType.value = s.type;
  renewedDate.value = s.renewed;
  expiryDate.value = s.expiry;

  services.splice(index, 1);
  saveData();
  renderServices();
}

function markCompleted(index) {
  const s = services.splice(index, 1)[0];
  s.status = "completed";
  completed.push(s);

  saveData();
  renderServices();
  renderCompleted();
  updateDashboard();
  renderCalendar();
}

/* ========================================================= */
/* COMPLETED SERVICES                                        */
/* ========================================================= */

function renderCompleted() {
  completedList.innerHTML = "";
  completed.forEach(c => {
    completedList.innerHTML += `
      <li>${c.customer} – ${c.type} (Completed)</li>
    `;
  });
}

/* ========================================================= */
/* DASHBOARD + ALERT SYSTEM                                  */
/* ========================================================= */

let soundTimer = null;

function updateDashboard() {
  totalCustomers.textContent = customers.length;
  completedCount.textContent = completed.length;

  const today = todayISO();
  const expired = [];
  const dueSoon = [];

  services.forEach(s => {
    const daysLeft = daysBetween(today, s.expiry);

    if (s.expiry < today) expired.push(s);
    else if (daysLeft <= 7) dueSoon.push(s);
  });

  expiredCount = expired.length;

  expired.textContent = expired.length;
  dueSoon.textContent = dueSoon.length;

  alertBox.innerHTML = "";

  if (expired.length > 0) {
    expired.forEach(s => {
      alertBox.innerHTML += `
        <div class="dashboard-alert">
          🔴 ${s.customer} – ${s.type} has expired
        </div>
      `;
    });

    if (settings.sound) startNotificationSound();
  } else {
    stopNotificationSound();
  }
}

/* ========================================================= */
/* NOTIFICATION SOUND                                        */
/* ========================================================= */

function startNotificationSound() {
  if (soundTimer) return;

  soundTimer = setInterval(() => {
    const audio = new Audio("notification.mp3");
    audio.play();
  }, 3000);
}

function stopNotificationSound() {
  if (soundTimer) {
    clearInterval(soundTimer);
    soundTimer = null;
  }
}

/* ========================================================= */
/* CALCULATOR                                                */
/* ========================================================= */

let calcValue = "";

function calcPress(v) {
  calcValue += v;
  calcDisplay.value = calcValue;
}

function calculate() {
  try {
    calcValue = eval(calcValue).toString();
    calcDisplay.value = calcValue;
  } catch {
    alert("Invalid expression");
  }
}

function clearCalc() {
  calcValue = "";
  calcDisplay.value = "";
}

//* ========================================================= */
/* SETTINGS – ADVANCED SMART FEATURES                        */
/* ========================================================= */

// Default extended settings
const defaultSettings = {
  sound: true,                // Notification sound
  notify: true,               // Show dashboard alerts
  autoSave: true,             // Auto-save changes automatically
  reminderDays: 7,            // Days before expiry to alert
  theme: "light",             // Theme: light / dark / custom
  customColor: "#3498db",    // Custom theme color
  calendarHolidays: true,     // Show holidays in calendar
  autoRefreshInterval: 60,    // Dashboard auto-refresh interval in seconds
  backupReminder: true,       // Remind to backup data
  highlightExpiring: true     // Highlight services that are about to expire
};

// Load settings and merge with defaults
function loadSettings() {
  settings = { ...defaultSettings, ...JSON.parse(localStorage.getItem("settings") || "{}") };

  // Update UI controls if you have input elements
  if (typeof soundToggle !== "undefined") soundToggle.checked = settings.sound;
  if (typeof notifyToggle !== "undefined") notifyToggle.checked = settings.notify;
  if (typeof autoSaveToggle !== "undefined") autoSaveToggle.checked = settings.autoSave;
  if (typeof reminderDaysInput !== "undefined") reminderDaysInput.value = settings.reminderDays;
  if (typeof themeSelect !== "undefined") themeSelect.value = settings.theme;
  if (typeof customColorInput !== "undefined") customColorInput.value = settings.customColor;
  if (typeof holidaysToggle !== "undefined") holidaysToggle.checked = settings.calendarHolidays;
  if (typeof refreshIntervalInput !== "undefined") refreshIntervalInput.value = settings.autoRefreshInterval;
  if (typeof backupReminderToggle !== "undefined") backupReminderToggle.checked = settings.backupReminder;
  if (typeof highlightExpiringToggle !== "undefined") highlightExpiringToggle.checked = settings.highlightExpiring;

  // Apply theme immediately
  applyTheme(settings.theme, settings.customColor);

  // Start auto-refresh if enabled
  startDashboardAutoRefresh();
}

// Save settings function
function saveSettings() {
  // Read values from UI controls
  if (typeof soundToggle !== "undefined") settings.sound = soundToggle.checked;
  if (typeof notifyToggle !== "undefined") settings.notify = notifyToggle.checked;
  if (typeof autoSaveToggle !== "undefined") settings.autoSave = autoSaveToggle.checked;
  if (typeof reminderDaysInput !== "undefined") settings.reminderDays = parseInt(reminderDaysInput.value) || 7;
  if (typeof themeSelect !== "undefined") settings.theme = themeSelect.value;
  if (typeof customColorInput !== "undefined") settings.customColor = customColorInput.value;
  if (typeof holidaysToggle !== "undefined") settings.calendarHolidays = holidaysToggle.checked;
  if (typeof refreshIntervalInput !== "undefined") settings.autoRefreshInterval = parseInt(refreshIntervalInput.value) || 60;
  if (typeof backupReminderToggle !== "undefined") settings.backupReminder = backupReminderToggle.checked;
  if (typeof highlightExpiringToggle !== "undefined") settings.highlightExpiring = highlightExpiringToggle.checked;

  // Apply theme
  applyTheme(settings.theme, settings.customColor);

  // Save to localStorage
  saveData();

  // Restart dashboard auto-refresh if needed
  if (dashboardRefreshTimer) clearInterval(dashboardRefreshTimer);
  startDashboardAutoRefresh();

  alert("Settings saved successfully!");
}

// Theme management
function applyTheme(theme, customColor) {
  document.body.classList.remove("light", "dark", "custom");

  if (theme === "dark") document.body.classList.add("dark");
  else if (theme === "custom") {
    document.body.classList.add("custom");
    document.documentElement.style.setProperty("--main-color", customColor);
  } else {
    document.body.classList.add("light");
    document.documentElement.style.setProperty("--main-color", "#3498db");
  }
}

/* ========================================================= */
/* DASHBOARD AUTO-REFRESH                                     */
/* ========================================================= */
let dashboardRefreshTimer = null;
function startDashboardAutoRefresh() {
  dashboardRefreshTimer = setInterval(() => {
    updateDashboard();
    renderServices();
    renderCompleted();

    // Optional: highlight expiring services
    if (settings.highlightExpiring) highlightExpiringServices();
  }, settings.autoRefreshInterval * 1000);
}

// Highlight services that are expiring soon
function highlightExpiringServices() {
  const today = todayISO();
  services.forEach((s, index) => {
    const daysLeft = daysBetween(today, s.expiry);
    const row = serviceTable.rows[index];
    if (row) {
      if (daysLeft > 0 && daysLeft <= settings.reminderDays) {
        row.style.backgroundColor = "#fff3cd"; // yellow highlight
      } else {
        row.style.backgroundColor = "";
      }
    }
  });
}

/* ========================================================= */
/* RESET & BACKUP / RESTORE                                   */
/* ========================================================= */
function resetAllData() {
  if (!confirm("Are you sure you want to reset ALL data? This cannot be undone.")) return;

  localStorage.clear();
  customers = [];
  services = [];
  completed = [];
  settings = { ...defaultSettings };

  loadSettings();
  renderCustomers();
  renderServices();
  renderCompleted();
  renderServiceCustomerOptions();
  updateDashboard();
  renderCalendar();

  alert("All data has been reset!");
}

function backupData() {
  const backup = {
    customers, services, completed, settings
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `service_manager_backup_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function restoreData(file) {
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      customers = data.customers || [];
      services = data.services || [];
      completed = data.completed || [];
      settings = { ...defaultSettings, ...data.settings };

      saveData();
      loadSettings();
      renderCustomers();
      renderServices();
      renderCompleted();
      renderServiceCustomerOptions();
      updateDashboard();
      renderCalendar();

      alert("Data restored successfully!");
    } catch(err) {
      alert("Failed to restore data: Invalid file.");
    }
  };
  reader.readAsText(file);
}

/* ========================================================= */
/* EVENT LISTENERS FOR SETTINGS UI                             */
/* ========================================================= */
if (typeof soundToggle !== "undefined") soundToggle.addEventListener("change", saveSettings);
if (typeof notifyToggle !== "undefined") notifyToggle.addEventListener("change", saveSettings);
if (typeof autoSaveToggle !== "undefined") autoSaveToggle.addEventListener("change", saveSettings);
if (typeof reminderDaysInput !== "undefined") reminderDaysInput.addEventListener("change", saveSettings);
if (typeof themeSelect !== "undefined") themeSelect.addEventListener("change", saveSettings);
if (typeof customColorInput !== "undefined") customColorInput.addEventListener("change", saveSettings);
if (typeof holidaysToggle !== "undefined") holidaysToggle.addEventListener("change", saveSettings);
if (typeof refreshIntervalInput !== "undefined") refreshIntervalInput.addEventListener("change", saveSettings);
if (typeof backupBtn !== "undefined") backupBtn.addEventListener("click", backupData);
if (typeof resetBtn !== "undefined") resetBtn.addEventListener("click", resetAllData);
if (typeof restoreInput !== "undefined") restoreInput.addEventListener("change", (e) => restoreData(e.target.files[0]));

/* ========================================================= */
/* INITIALIZE SETTINGS                                        */
/* ========================================================= */
loadSettings();
applyTheme(settings.theme, settings.customColor);
startDashboardAutoRefresh();


/* ========================================================= */
/* CALENDAR                                                  */
/* ========================================================= */

const kenyaHolidays = {
  "01-01": "New Year",
  "05-01": "Labour Day",
  "06-01": "Madaraka Day",
  "10-20": "Mashujaa Day",
  "12-12": "Jamhuri Day",
  "12-25": "Christmas"
};

function initCalendar() {
  calendarMonth.innerHTML = "";
  calendarYear.innerHTML = "";

  const months = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December"
  ];

  months.forEach((m,i)=>calendarMonth.innerHTML+=`<option value="${i}">${m}</option>`);
  for(let y=2024;y<=2035;y++) calendarYear.innerHTML+=`<option>${y}</option>`;

  const now = new Date();
  calendarMonth.value = now.getMonth();
  calendarYear.value = now.getFullYear();

  renderCalendar();
}

function renderCalendar() {
  calendarGrid.innerHTML = "";

  const month = +calendarMonth.value;
  const year  = +calendarYear.value;

  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();

  for(let i=0;i<firstDay;i++) calendarGrid.innerHTML += "<div></div>";

  for(let d=1; d<=days; d++) {
    const dateStr = `${year}-${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    const key = `${String(month+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;

    const servicesToday = services.filter(s=>s.expiry===dateStr);

    let svcHTML = "";
    servicesToday.forEach(s=>{
      svcHTML += `<div class="calendar-service ${s.status}">
        ${s.type}
      </div>`;
    });

    calendarGrid.innerHTML += `
      <div class="calendar-day ${kenyaHolidays[key]?"holiday":""}">
        <div class="date">${d}</div>
        ${kenyaHolidays[key]?`<div class="holiday-name">${kenyaHolidays[key]}</div>`:""}
        ${svcHTML}
      </div>
    `;
  }
}

/* ========================================================= */
/* PAGE NAVIGATION                                           */
/* ========================================================= */

function showPage(id) {
  document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

/* ========================================================= */
/* INITIALIZATION                                            */
/* ========================================================= */

renderCustomers();
renderServices();
renderCompleted();
renderServiceCustomerOptions();
updateDashboard();
initCalendar();

soundToggle.checked = settings.sound;
notifyToggle.checked = settings.notify;
