// app.js — Frontend corrigé avec pop-up pour détails et enregistrement
const API_URL = "http://localhost:5000/api";

fetch(`${API_URL}/machines`)
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error("Erreur Fetch:", error));


let machines = [];
let selectedMachineId = null;
let userRole = null;
let currentOperatorName = ""; // nom de l'opérateur connecté

// Variables globales pour les graphiques
let typeChart, recentActivityChart, monthlyTrendChart, longestOpsChart;

// --- Références DOM ---
const dom = {
  roleSelector: document.getElementById("roleSelector"),
  machineList: document.getElementById("machineList"),
  machineSearch: document.getElementById("machineSearch"),
  machineFilter: document.getElementById("machineFilter"),
  addMachineBtn: document.getElementById("addMachineBtn"),
  machineModal: document.getElementById("machineModal"),
  machineForm: document.getElementById("machineForm"),
  cancelMachineBtn: document.getElementById("cancelMachineBtn"),
  closeMachineModalBtn: document.getElementById("closeMachineModalBtn"),
  maintenanceSection: document.getElementById("maintenanceSection"),
  machineNameDisplay: document.getElementById("machineNameDisplay"),
  machineIdDisplay: document.getElementById("machineIdDisplay"),
  lastMaintenanceDate: document.getElementById("lastMaintenanceDate"),
  // Tables
  preventiveTab: document.getElementById("preventiveTab"),
  correctiveTab: document.getElementById("correctiveTab"),
  statisticsTab: document.getElementById("statisticsTab"),
  // Opérations (modale)
  addOperationBtn: document.getElementById("addOperationBtn"),
  operationModal: document.getElementById("operationModal"),
  operationForm: document.getElementById("operationForm"),
  opTypeSelect: document.getElementById("opType"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelOpBtn: document.getElementById("cancelBtn"),
  opIntervenant: document.getElementById("opIntervenant"),
  // Alerte / historique
  alertModal: document.getElementById("alertModal"),
  alertMessage: document.getElementById("alertMessage"),
  closeAlertBtn: document.getElementById("closeAlertBtn"),
  confirmAlertBtn: document.getElementById("confirmAlertBtn"),
  // Overlay commun modales
  modalOverlay: document.getElementById("modalOverlay"),
  // Indicateur rôle
  currentRoleIndicator: document.getElementById("currentRoleIndicator"),
};

// ===================== Utils: Modales & Notifications =====================
function openModal(modal) {
  if (!modal) return;
  modal.classList.remove("hidden");
  if (dom.modalOverlay) dom.modalOverlay.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.add("hidden");
  if (dom.modalOverlay) dom.modalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
}

function closeAllModals() {
  document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden"));
  if (dom.modalOverlay) dom.modalOverlay.classList.add("hidden");
  document.body.style.overflow = "";
}

// Notifications jolies
function createNotificationContainer() {
  const c = document.createElement("div");
  c.className = "notification-container";
  document.body.appendChild(c);
  return c;
}

function showNotification(message, type = "info") {
  const container = document.querySelector(".notification-container") || createNotificationContainer();

  const n = document.createElement("div");
  n.className = `notification notification-${type}`;
  
  // Icônes selon le type de notification
  let icon = "fa-info-circle";
  if (type === "success") icon = "fa-check-circle";
  if (type === "warning") icon = "fa-exclamation-triangle";
  if (type === "danger") icon = "fa-exclamation-circle";
  
  n.innerHTML = `
    <i class="fas ${icon}"></i>
    <div class="notification-content">${message}</div>
    <button class="notification-close"><i class="fas fa-times"></i></button>
  `;
  
  n.querySelector(".notification-close").onclick = () => {
    n.classList.add("fade-out");
    setTimeout(() => n.remove(), 300);
  };
  
  container.appendChild(n);
  setTimeout(() => {
    n.classList.add("fade-out");
    setTimeout(() => n.remove(), 300);
  }, 4500);
}

// ===================== Utils: Dates & Calculs =====================
function parseDateStringToISO(str) {
  if (!str) return null;
  // Supporte "dd/mm/yyyy hh:mm" et ISO natif input[type=datetime-local]
  if (str.includes("/")) {
    const [datePart, timePart = "00:00"] = str.split(" ");
    const [d, m, y] = datePart.split("/");
    const [hh, mm] = timePart.split(":");
    const dt = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm));
    return isNaN(dt.getTime()) ? null : dt.toISOString();
  }
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

function formatDateTimeISOtoDisplay(iso) {
  if (!iso) return "N/A";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "N/A";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

function formatDateTimeISOtoInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 16); // Format YYYY-MM-DDThh:mm pour datetime-local
}

function setDefaultTime(date = new Date()) {
  date.setHours(8, 0, 0, 0);
  return date;
}

function calculateNextIntervention(lastISO, durationHours) {
  let base = lastISO ? new Date(lastISO) : new Date();
  if (isNaN(base.getTime())) base = new Date();
  const hours = Number(durationHours) || 24;
  const next = new Date(base.getTime() + hours * 3600 * 1000);
  setDefaultTime(next);
  return next.toISOString();
}

function calculateMTTR(startISO, endISO) {
  if (!startISO || !endISO) return null;
  const s = new Date(startISO), e = new Date(endISO);
  if (isNaN(s) || isNaN(e)) return null;
  return ((e - s) / (1000 * 60 * 60)).toFixed(2);
}

function calculateMTRI(stopISO, startISO) {
  if (!stopISO || !startISO) return null;
  const st = new Date(stopISO), s = new Date(startISO);
  if (isNaN(st) || isNaN(s)) return null;
  return ((s - st) / (1000 * 60 * 60)).toFixed(2);
}

// ===================== Rôles =====================
function setUserRole(role) {
  userRole = role;
  if (dom.roleSelector) dom.roleSelector.style.display = "none";

  if (userRole === "operateur") {
    currentOperatorName = prompt("Entrez votre nom d'opérateur :") || "Opérateur inconnu";
  }

  updateRoleIndicator();
  applyRolePermissions();
  fetchMachines();
}

window.setUserRole = setUserRole;

function updateRoleIndicator() {
  if (!dom.currentRoleIndicator) return;
  if (userRole === "operateur") {
    dom.currentRoleIndicator.textContent = `Connecté en tant qu'opérateur: ${currentOperatorName}`;
  } else if (userRole === "superviseur") {
    dom.currentRoleIndicator.textContent = "Connecté en tant que superviseur";
  } else {
    dom.currentRoleIndicator.textContent = "";
  }
}

function applyRolePermissions() {
  if (userRole === "operateur") {
    if (dom.addMachineBtn) dom.addMachineBtn.style.display = "none";
    if (dom.addOperationBtn) dom.addOperationBtn.style.display = "";
    let style = document.getElementById("role-style");
    if (!style) {
      style = document.createElement("style");
      style.id = "role-style";
      document.head.appendChild(style);
    }
    style.textContent = `.edit-btn, .delete-btn, .history-btn { display: none !important; }`;
  } else {
    const style = document.getElementById("role-style");
    if (style) style.remove();
    if (dom.addMachineBtn) dom.addMachineBtn.style.display = "";
    if (dom.addOperationBtn) dom.addOperationBtn.style.display = "";
  }
}

// ===================== API: Machines & Opérations =====================
async function fetchMachines() {
  try {
    const res = await fetch(`${API_URL}/machines`);
    const json = await res.json();
    machines = json?.data || [];
    renderMachineList();
  } catch (err) {
    console.error("Erreur fetch machines:", err);
    showNotification("Erreur: impossible de charger les machines", "danger");
  }
}

function renderMachineList() {
  if (!dom.machineList) return;
  const search = (dom.machineSearch?.value || "").toLowerCase();

  dom.machineList.innerHTML = "";
  machines
    .filter(
      (m) =>
        m.name?.toLowerCase().includes(search) ||
        m.id?.toLowerCase().includes(search)
    )
    .forEach((machine) => {
      const li = document.createElement("li");
      li.className = "machine-list-item" + (machine.id === selectedMachineId ? " active" : "");

      li.innerHTML = `
        <div class="machine-icon"><i class="fas fa-server"></i></div>
        <div class="machine-info">
          <div class="machine-name" data-machine-id="${machine.id}">${machine.name}</div>
          <div class="machine-id">ID: ${machine.id}</div>
        </div>
        <div class="machine-ops-count" data-mid="${machine.id}">—</div>
        ${
          userRole === "superviseur"
            ? `<div class="machine-actions">
                 <button class="btn btn-primary btn-sm" title="Exporter PDF" onclick="event.stopPropagation(); exportMachinePDF('${machine.id}')">
                   <i class="fas fa-file-pdf"></i>
                 </button>
                 <button class="btn btn-danger btn-sm" title="Supprimer" onclick="event.stopPropagation(); deleteMachine('${machine.id}')">
                   <i class="fas fa-trash"></i>
                 </button>
               </div>`
            : ""
        }
      `;

      li.onclick = () => selectMachine(machine.id);
      dom.machineList.appendChild(li);
    });
}

window.exportMachinePDF = function (machineId) {
  window.open(`${API_URL}/machines/${machineId}/export/pdf`, "_blank");
};

window.deleteMachine = async function (machineId) {
  if (userRole !== "superviseur") return showNotification("Accès refusé", "warning");
  if (!confirm("Supprimer cette machine ?")) return;
  try {
    const res = await fetch(`${API_URL}/machines/${machineId}`, { method: "DELETE" });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(`Erreur HTTP ${res.status}: ${JSON.stringify(errorData)}`);
    }
    showNotification("Machine supprimée", "info");
    if (selectedMachineId === machineId) {
      selectedMachineId = null;
      if (dom.maintenanceSection) dom.maintenanceSection.classList.add("hidden");
    }
    fetchMachines();
  } catch (err) {
    console.error("Erreur suppression machine:", err);
    showNotification(`Erreur: ${err.message}`, "danger");
  }
};

async function selectMachine(id) {
  selectedMachineId = id;
  const machine = machines.find((m) => m.id === id);
  if (!machine) return;

  if (dom.machineNameDisplay) dom.machineNameDisplay.textContent = machine.name;
  if (dom.machineIdDisplay) dom.machineIdDisplay.textContent = machine.id;
  if (dom.maintenanceSection) dom.maintenanceSection.classList.remove("hidden");

  // Highlight
  document.querySelectorAll(".machine-list-item").forEach((el) => el.classList.remove("active"));
  const card = [...document.querySelectorAll(".machine-list-item")].find((el) =>
    el.querySelector(`.machine-name[data-machine-id="${id}"]`)
  );
  if (card) card.classList.add("active");

  try {
    const res = await fetch(`${API_URL}/machines/${id}/operations?limit=1000`);
    const json = await res.json();
    
    console.log("Réponse opérations:", json);
    
    const ops = json?.data || [];
    const preventive = ops.filter((o) => o.type === "preventive");
    const corrective = ops.filter((o) => o.type === "corrective");

    console.log("Preventive ops:", preventive);
    console.log("Corrective ops:", corrective);

    const lastPrev = preventive
      .filter((o) => o.last_intervention)
      .sort(
        (a, b) =>
          new Date(b.last_intervention).getTime() -
          new Date(a.last_intervention).getTime()
      )[0];
    if (dom.lastMaintenanceDate) {
      dom.lastMaintenanceDate.textContent = lastPrev
        ? formatDateTimeISOtoDisplay(lastPrev.last_intervention)
        : "Aucune";
    }

    renderPreventiveTable(preventive);
    renderCorrectiveTable(corrective);

    document.querySelectorAll(".machine-ops-count").forEach((span) => {
      if (span.dataset.mid === id) span.textContent = `${ops.length} opération(s)`;
    });

    // Charger les statistiques si l'onglet est actif
    if (document.querySelector('.tab-btn.active').getAttribute('data-tab') === 'statistics') {
      loadStatistics();
    }
  } catch (err) {
    console.error("Erreur chargement opérations:", err);
    showNotification("Erreur chargement opérations", "danger");
  }
}

// ===================== Rendu des tableaux =====================
function renderPreventiveTable(preventive) {
  if (!dom.preventiveTab) return;
  if (!preventive || preventive.length === 0) {
    dom.preventiveTab.innerHTML = "<div class='empty-state'><p><i class='fas fa-shield-alt'></i> Aucune opération préventive</p></div>";
    return;
  }
  dom.preventiveTab.innerHTML = `
    <table class="maintenance-table">
      <thead>
        <tr>
          <th>Opération</th><th>État</th><th>Intervenant</th><th>Périodicité</th><th>Durée</th><th>Dernière/Prochaine</th><th>Détails</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${preventive
          .map((op) => {
            const overdue =
              op.next_intervention &&
              new Date(op.next_intervention).getTime() < Date.now()
                ? "overdue"
                : "";
            return `
            <tr>
              <td title="${op.name || ""}">${op.name || "-"}</td>
              <td class="${op.state === "En marche" ? "status-running" : "status-stopped"}">
                <i class="fas ${op.state === "En marche" ? "fa-play-circle" : "fa-stop-circle"}"></i> ${op.state || "-"}
              </td>
              <td>${op.intervenant || "-"}</td>
              <td>${op.periodicity || "-"}</td>
              <td>${op.duration ? op.duration + "h" : "-"}</td>
              <td class="date-cell">
                <div>${formatDateTimeISOtoDisplay(op.last_intervention)}</div>
                <div class="due-date ${overdue}">${formatDateTimeISOtoDisplay(op.next_intervention)}</div>
              </td>
              <td>${op.details ? "<i class='fas fa-check-circle text-success'></i>" : "-"}</td>
              <td>
                <div class="action-buttons-container">
                  <button class="action-btn complete-btn" onclick="completeOperation(${op.id}, event)" title="Marquer comme réalisée">
                    <i class="fas fa-check"></i>
                  </button>
                  <button class="action-btn history-btn" onclick="showOperationHistory(${op.id}, event)" title="Historique">
                    <i class="fas fa-history"></i>
                  </button>
                  <button class="action-btn edit-btn" onclick="openEditOperation(${op.id}, event)" title="Modifier">
                    <i class="fas fa-edit"></i>
                  </button>
                  <button class="action-btn delete-btn" onclick="deleteOperation(${op.id}, event)" title="Supprimer">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </td>
            </tr>
          `;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

function renderCorrectiveTable(corrective) {
  if (!dom.correctiveTab) return;
  if (!corrective || corrective.length === 0) {
    dom.correctiveTab.innerHTML = "<div class='empty-state'><p><i class='fas fa-wrench'></i> Aucune opération corrective</p></div>";
    return;
  }
  dom.correctiveTab.innerHTML = `
    <table class="maintenance-table">
      <thead>
        <tr>
          <th>Opération</th><th>État</th><th>Intervenant</th><th>Dates</th><th>MTTR/MTRI</th><th>Détails</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${corrective
          .map((op) => {
            return `
            <tr>
              <td>${op.name || "-"}</td>
              <td class="${op.state === "En marche" ? "status-running" : "status-stopped"}">
                <i class="fas ${op.state === "En marche" ? "fa-play-circle" : "fa-stop-circle"}"></i> ${op.state || "-"}
              </td>
              <td>${op.intervenant || "-"}</td>
              <td class="date-cell">
                <div>Arrêt: ${formatDateTimeISOtoDisplay(op.stop_date)}</div>
                <div>Début: ${formatDateTimeISOtoDisplay(op.start_date)}</div>
                <div>Fin: ${formatDateTimeISOtoDisplay(op.end_date)}</div>
              </td>
              <td>MTTR: ${op.mttr || "N/A"}h<br/>MTRI: ${op.mtri || "N/A"}h</td>
              <td>${op.details ? "<i class='fas fa-check-circle text-success'></i>" : "-"}</td>
              <td>
                <div class="action-buttons-container">
                  <button class="action-btn complete-btn" onclick="completeOperation(${op.id}, event)" title="Marquer comme réalisée">
                    <i class="fas fa-check"></i>
                  </button>
                  <button class="action-btn history-btn" onclick="showOperationHistory(${op.id}, event)" title="Historique">
                    <i class="fas fa-history"></i>
                  </button>
                  <button class="action-btn edit-btn" onclick="openEditOperation(${op.id}, event)" title="Modifier">
                    <i class="fas fa-edit"></i>
                  </button>
                  <button class="action-btn delete-btn" onclick="deleteOperation(${op.id}, event)" title="Supprimer">
                    <i class="fas fa-trash"></i>
                  </button>
                </div>
              </td>
            </tr>
          `;
          })
          .join("")}
      </tbody>
    </table>
  `;
}

// ===================== Statistiques =====================
async function loadStatistics() {
  if (!selectedMachineId) {
    showNotification("Veuillez sélectionner une machine", "warning");
    return;
  }
  
  try {
    console.log("Chargement des statistiques pour machine:", selectedMachineId);
    
    const res = await fetch(`${API_URL}/machines/${selectedMachineId}/statistics`);
    
    if (!res.ok) {
      throw new Error(`Erreur HTTP ${res.status}`);
    }
    
    const json = await res.json();
    console.log("Réponse statistiques:", json);
    
    if (json.success) {
      renderStatistics(json.data);
    } else {
      showNotification("Erreur dans les données statistiques", "warning");
    }
  } catch (err) {
    console.error("Erreur chargement statistiques:", err);
    showNotification("Erreur chargement statistiques: " + err.message, "danger");
  }
}

function renderStatistics(data) {
  console.log('Données statistiques reçues:', data);
  
  // Mettre à jour les cartes de statistiques avec des valeurs par défaut
  const stats = data.general_stats || {};
  document.getElementById('totalOperations').textContent = stats.total_operations || 0;
  document.getElementById('preventiveCount').textContent = stats.preventive_count || 0;
  document.getElementById('correctiveCount').textContent = stats.corrective_count || 0;
  document.getElementById('avgMttr').textContent = `${stats.avg_mttr || 0}h`;
  
  // Créer les graphiques seulement si des données existent
  if (data.type_distribution && data.type_distribution.length > 0) {
    createTypeChart(data.type_distribution);
  } else {
    createEmptyChart('typeChart', 'Aucune donnée de répartition');
  }
  
  if (data.recent_activity && data.recent_activity.length > 0) {
    createRecentActivityChart(data.recent_activity);
  } else {
    createEmptyChart('recentActivityChart', 'Aucune activité récente');
  }
  
  if (data.monthly_trend && data.monthly_trend.length > 0) {
    createMonthlyTrendChart(data.monthly_trend);
  } else {
    createEmptyChart('monthlyTrendChart', 'Aucune tendance mensuelle');
  }
  
  if (data.longest_operations && data.longest_operations.length > 0) {
    createLongestOpsChart(data.longest_operations);
  } else {
    createEmptyChart('longestOpsChart', 'Aucune opération enregistrée');
  }
}

function createEmptyChart(canvasId, message) {
  const ctx = document.getElementById(canvasId).getContext('2d');
  
  // Détruire le graphique existant
  if (window[canvasId + 'Chart']) {
    window[canvasId + 'Chart'].destroy();
  }
  
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.font = '16px Arial';
  ctx.fillStyle = '#666';
  ctx.textAlign = 'center';
  ctx.fillText(message, ctx.canvas.width / 2, ctx.canvas.height / 2);
}

function createTypeChart(typeData) {
  const ctx = document.getElementById('typeChart').getContext('2d');
  
  if (typeChart) typeChart.destroy();
  
  const labels = typeData.map(item => item.type === 'preventive' ? 'Préventive' : 'Corrective');
  const data = typeData.map(item => item.count);
  
  typeChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: ['#4CAF50', '#F44336']
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: 'bottom'
        }
      }
    }
  });
}

function createRecentActivityChart(activityData) {
  const ctx = document.getElementById('recentActivityChart').getContext('2d');
  
  if (recentActivityChart) recentActivityChart.destroy();
  
  // Organiser les données par date
  const dates = [...new Set(activityData.map(item => item.date))].sort();
  const preventiveData = dates.map(date => {
    const item = activityData.find(d => d.date === date && d.type === 'preventive');
    return item ? item.count : 0;
  });
  
  const correctiveData = dates.map(date => {
    const item = activityData.find(d => d.date === date && d.type === 'corrective');
    return item ? item.count : 0;
  });
  
  recentActivityChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: dates,
      datasets: [
        {
          label: 'Préventives',
          data: preventiveData,
          backgroundColor: '#4CAF50'
        },
        {
          label: 'Correctives',
          data: correctiveData,
          backgroundColor: '#F44336'
        }
      ]
    },
    options: {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

function createMonthlyTrendChart(trendData) {
  const ctx = document.getElementById('monthlyTrendChart').getContext('2d');
  
  if (monthlyTrendChart) monthlyTrendChart.destroy();
  
  const labels = trendData.map(item => {
    const date = new Date(item.month);
    return `${date.getMonth() + 1}/${date.getFullYear()}`;
  }).reverse();
  
  const preventiveData = trendData.map(item => item.preventive_count).reverse();
  const correctiveData = trendData.map(item => item.corrective_count).reverse();
  
  monthlyTrendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Préventives',
          data: preventiveData,
          borderColor: '#4CAF50',
          fill: false
        },
        {
          label: 'Correctives',
          data: correctiveData,
          borderColor: '#F44336',
          fill: false
        }
      ]
    },
    options: {
      responsive: true
    }
  });
}

function createLongestOpsChart(longestOps) {
  const ctx = document.getElementById('longestOpsChart').getContext('2d');
  
  if (longestOpsChart) longestOpsChart.destroy();
  
  const labels = longestOps.map(op => op.name);
  const data = longestOps.map(op => op.duration || op.mttr || op.mtri || 0);
  
  longestOpsChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Durée (heures)',
        data: data,
        backgroundColor: '#2196F3'
      }]
    },
    options: {
      responsive: true,
      scales: {
        y: {
          beginAtZero: true
        }
      }
    }
  });
}

// Fonction pour rafraîchir les statistiques
window.refreshStatistics = function() {
  loadStatistics();
  showNotification("Statistiques actualisées", "success");
};

// ===================== Opérations: Ajout / Édition =====================
dom.addOperationBtn && (dom.addOperationBtn.onclick = function () {
  if (!selectedMachineId) return showNotification("Sélectionnez une machine d'abord", "warning");
  openAddOperation();
});

function toggleOperationFormFields() {
  const type = dom.opTypeSelect?.value || "preventive";
  document
    .querySelectorAll(".preventive-only")
    .forEach((el) => (el.style.display = type === "preventive" ? "" : "none"));
  document
    .querySelectorAll(".corrective-only")
    .forEach((el) => (el.style.display = type === "corrective" ? "" : "none"));
}

function openAddOperation() {
  if (!dom.operationForm) return;
  dom.operationForm.reset();
  document.getElementById("operationIdInput").value = "";

  if (userRole === "operateur") {
    dom.opTypeSelect.value = "corrective";
    dom.opTypeSelect.disabled = true;
    dom.opIntervenant.value = currentOperatorName;
    dom.opIntervenant.disabled = true;
  } else {
    dom.opTypeSelect.value = "preventive";
    dom.opTypeSelect.disabled = false;
    dom.opIntervenant.value = "";
    dom.opIntervenant.disabled = false;
  }

  toggleOperationFormFields();
  openModal(dom.operationModal);
}

window.openEditOperation = async function (opId, event) {
  if (event) event.stopPropagation();
  try {
    const res = await fetch(`${API_URL}/machines/${selectedMachineId}/operations`);
    const json = await res.json();
    const ops = json?.data || json || [];

    console.log("Opérations chargées pour édition:", ops);

    const op = ops.find((o) => String(o.id) === String(opId));
    if (!op) return showNotification("Opération introuvable", "warning");

    document.getElementById("operationIdInput").value = op.id;
    dom.opTypeSelect.value = op.type || "preventive";
    document.getElementById("opName").value = op.name || "";
    document.getElementById("opState").value = op.state || "En marche";
    document.getElementById("opIntervenant").value = op.intervenant || "";
    document.getElementById("opDetails").value = op.details || "";
    document.getElementById("opDuration").value = op.duration || "";
    document.getElementById("opPeriodicity").value = op.periodicity || "Mensuelle";
    document.getElementById("opLastIntervention").value = op.last_intervention ? formatDateTimeISOtoInput(op.last_intervention) : "";
    document.getElementById("opStopDate").value = op.stop_date ? formatDateTimeISOtoInput(op.stop_date) : "";
    document.getElementById("opStartDate").value = op.start_date ? formatDateTimeISOtoInput(op.start_date) : "";
    document.getElementById("opEndDate").value = op.end_date ? formatDateTimeISOtoInput(op.end_date) : "";

    if (userRole === "operateur") {
      dom.opIntervenant.value = currentOperatorName;
      dom.opIntervenant.disabled = true;
      dom.opTypeSelect.disabled = true;
    } else {
      dom.opIntervenant.disabled = false;
      dom.opTypeSelect.disabled = false;
    }

    toggleOperationFormFields();
    openModal(dom.operationModal);
  } catch (err) {
    console.error("Erreur chargement opération:", err);
    showNotification("Impossible de charger l'opération", "danger");
  }
};

dom.operationForm && (dom.operationForm.onsubmit = async function (e) {
  e.preventDefault();
  const opId = document.getElementById("operationIdInput").value;
  const type = userRole === "operateur" ? "corrective" : dom.opTypeSelect.value;

  const name = document.getElementById("opName").value.trim() || null;
  const state = document.getElementById("opState").value || null;
  let intervenant = document.getElementById("opIntervenant").value.trim() || null;
  if (userRole === "operateur") intervenant = currentOperatorName || null;

  const details = document.getElementById("opDetails").value.trim() || null;
  const duration = document.getElementById("opDuration").value ? Number(document.getElementById("opDuration").value) : null;
  const periodicity = document.getElementById("opPeriodicity").value || null;

  const last_intervention = parseDateStringToISO(
    document.getElementById("opLastIntervention").value
  );
  const stop_date = parseDateStringToISO(
    document.getElementById("opStopDate").value
  );
  const start_date = parseDateStringToISO(
    document.getElementById("opStartDate").value
  );
  const end_date = parseDateStringToISO(
    document.getElementById("opEndDate").value
  );

  const next_intervention =
    type === "preventive"
      ? calculateNextIntervention(
          last_intervention || new Date().toISOString(),
          duration
        )
      : null;

  const mttr = calculateMTTR(start_date, end_date);
  const mtri = calculateMTRI(stop_date, start_date);

  const payload = {
    type,
    name,
    state,
    intervenant,
    details,
    periodicity,
    duration,
    last_intervention,
    next_intervention,
    stop_date,
    start_date,
    end_date,
    mttr,
    mtri,
  };

  // Supprime les clés null pour compatibilité avec l'ancien machines.js
  Object.keys(payload).forEach(key => { if (payload[key] === null) delete payload[key]; });

  console.log("Payload envoyé (opération):", payload);

  try {
    let url = opId ? `${API_URL}/machines/operations/${opId}` : `${API_URL}/machines/${selectedMachineId}/operations`;
    let method = opId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(`Erreur HTTP ${res.status}: ${JSON.stringify(errorData)}`);
    }

    console.log("Réponse POST/PUT (opération):", await res.json());

    dom.operationForm.reset();
    document.getElementById("operationIdInput").value = "";
    closeModal(dom.operationModal);
    selectMachine(selectedMachineId);
    showNotification(opId ? "Opération modifiée" : "Opération ajoutée", "success");
  } catch (err) {
    console.error("Erreur enregistrement opération:", err);
    showNotification(`Erreur: ${err.message}`, "danger");
  }
});

// ===================== Opérations: Delete / Complete / Historique =====================
window.deleteOperation = async function (opId, event) {
  if (event) event.stopPropagation();
  if (userRole !== "superviseur")
    return showNotification("Accès refusé", "warning");
  if (!confirm("Supprimer cette opération ?")) return;

  try {
    const res = await fetch(`${API_URL}/machines/operations/${opId}`, { method: "DELETE" });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(`Erreur HTTP ${res.status}: ${JSON.stringify(errorData)}`);
    }
    showNotification("Opération supprimée", "info");
    selectMachine(selectedMachineId);
  } catch (err) {
    console.error("Erreur suppression opération:", err);
    showNotification(`Erreur: ${err.message}`, "danger");
  }
};

window.completeOperation = async function (opId, event) {
  if (event) event.stopPropagation();
  try {
    const res = await fetch(`${API_URL}/machines/${selectedMachineId}/operations`);
    const json = await res.json();
    const ops = json?.data || json || [];
    const op = ops.find((o) => String(o.id) === String(opId));
    if (!op) return showNotification("Opération introuvable", "warning");

    // Afficher pop-up pour détails supplémentaires
    if (!dom.alertMessage) return showNotification("Erreur: conteneur de modale manquant", "danger");
    dom.alertMessage.innerHTML = `
      <h3 style="margin-bottom: 12px;"><i class="fas fa-check-circle"></i> Marquer comme réalisée</h3>
      <textarea id="completeDetails" placeholder="Entrez les détails supplémentaires..." style="width: 100%; height: 100px; margin-bottom: 10px;"></textarea>
    `;
    dom.confirmAlertBtn.textContent = "Enregistrer";
    
    // Définir le gestionnaire du bouton Confirmer
    dom.confirmAlertBtn.onclick = async () => {
      const additionalDetails = document.getElementById("completeDetails")?.value.trim() || "";
      let payload = {
        details: (op.details || "") + (additionalDetails ? " " + additionalDetails : ""),
        __fromComplete: true,
        intervenant: currentOperatorName // AJOUTER CETTE LIGNE
      };

      const nowISO = setDefaultTime(new Date()).toISOString();

      if (op.type === "preventive") {
        payload.last_intervention = nowISO;
        payload.next_intervention = calculateNextIntervention(nowISO, op.duration || 24);
      } else {
        payload.end_date = nowISO;
        payload.mttr = calculateMTTR(op.start_date, nowISO);
        payload.mtri = calculateMTRI(op.stop_date, op.start_date);
      }

      Object.keys(payload).forEach(key => { if (payload[key] === null) delete payload[key]; });

      console.log("Payload envoyé (complétion):", payload);

      try {
        const resPut = await fetch(`${API_URL}/machines/operations/${opId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });

        if (!resPut.ok) {
          const errorData = await resPut.json();
          throw new Error(`Erreur HTTP ${resPut.status}: ${JSON.stringify(errorData)}`);
        }

        const responseData = await resPut.json();
        console.log("Réponse PUT (complétion):", responseData);

        showNotification("Opération marquée comme réalisée", "success");
        closeModal(dom.alertModal);
        selectMachine(selectedMachineId);
      } catch (err) {
        console.error("Erreur complétion opération:", err);
        showNotification(`Erreur: ${err.message}`, "danger");
      }
    };

    openModal(dom.alertModal);
  } catch (err) {
    console.error("Erreur chargement opération:", err);
    showNotification(`Erreur: ${err.message}`, "danger");
  }
};

window.showOperationHistory = async function (opId, event) {
  if (event) event.stopPropagation();
  try {
    const res = await fetch(`${API_URL}/machines/operations/${opId}/history`);
    const json = await res.json();
    const history = json?.data || [];

    if (!dom.alertMessage) return;
    if (!history.length) {
      dom.alertMessage.innerHTML = "<div class='empty-state'><p><i class='fas fa-history'></i> Aucun historique disponible</p></div>";
    } else {
      dom.alertMessage.innerHTML = `
        <h3 style="margin-bottom: 12px;"><i class="fas fa-history"></i> Historique des modifications</h3>
        <div style="max-height: 320px; overflow:auto;">
         <ul class="history-list">
           ${history
             .map(
               (h) => `
               <li class="history-item">
                 <div class="history-date"><i class="fas fa-calendar-alt"></i> ${formatDateTimeISOtoDisplay(h.date)}</div>
                 <div class="history-action">${h.action || ""}</div>
                 ${
                   h.details
                     ? `<div class="history-details">${h.details}</div>`
                     : ""
                 }
               </li>`
             )
             .join("")}
         </ul>
        </div>
      `;
    }
    openModal(dom.alertModal);
  } catch (err) {
    console.error("Erreur historique opération:", err);
    showNotification("Impossible de charger l'historique", "danger");
  }
};

// ===================== Machines: Ajout =====================
dom.machineForm && (dom.machineForm.onsubmit = async function (e) {
  e.preventDefault();
  const id = document.getElementById("machineIdInput").value.trim();
  const name = document.getElementById("machineNameInput").value.trim();
  if (!id || !name)
    return showNotification("Veuillez remplir l'ID et le nom", "warning");

  try {
    const res = await fetch(`${API_URL}/machines`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name }),
    });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(`Erreur HTTP ${res.status}: ${JSON.stringify(errorData)}`);
    }
    dom.machineForm.reset();
    closeModal(dom.machineModal);
    fetchMachines();
    showNotification("Machine ajoutée", "success");
  } catch (err) {
    console.error("Erreur ajout machine:", err);
    showNotification(`Erreur: ${err.message}`, "danger");
  }
});

// ===================== Événements UI de base =====================
dom.addMachineBtn && (dom.addMachineBtn.onclick = () => openModal(dom.machineModal));
dom.cancelMachineBtn && (dom.cancelMachineBtn.onclick = () => closeModal(dom.machineModal));
dom.closeMachineModalBtn && (dom.closeMachineModalBtn.onclick = () => closeModal(dom.machineModal));

dom.closeModalBtn && (dom.closeModalBtn.onclick = () => {
  closeModal(dom.operationModal);
  dom.operationForm?.reset();
  dom.opIntervenant && (dom.opIntervenant.disabled = false);
  dom.opTypeSelect && (dom.opTypeSelect.disabled = false);
  document.getElementById("operationIdInput").value = "";
});

dom.cancelOpBtn && (dom.cancelOpBtn.onclick = () => {
  closeModal(dom.operationModal);
  dom.operationForm?.reset();
  dom.opIntervenant && (dom.opIntervenant.disabled = false);
  dom.opTypeSelect && (dom.opTypeSelect.disabled = false);
  document.getElementById("operationIdInput").value = "";
});

dom.closeAlertBtn && (dom.closeAlertBtn.onclick = () => closeModal(dom.alertModal));

dom.modalOverlay && (dom.modalOverlay.onclick = (e) => {
  if (e.target === dom.modalOverlay) closeAllModals();
});

// ===================== Initialisation =====================
document.addEventListener("DOMContentLoaded", () => {
  dom.machineSearch && (dom.machineSearch.oninput = renderMachineList);
  dom.machineFilter && (dom.machineFilter.onchange = renderMachineList);
  dom.opTypeSelect && (dom.opTypeSelect.onchange = toggleOperationFormFields);
  dom.opTypeSelect && toggleOperationFormFields(); // Initialiser le toggle
});

// ===================== Système d'authentification =====================
const PASSWORDS = {
  operateur: "OPER2025",
  superviseur: "SUP2025"
};

function showPasswordPrompt(role) {
  const password = prompt(`Entrez le mot de passe pour accéder au rôle ${role}:`);
  
  if (password === PASSWORDS[role]) {
    setUserRole(role);
  } else if (password !== null) { // L'utilisateur a cliqué sur Annuler
    showNotification("Mot de passe incorrect", "danger");
    setTimeout(() => showPasswordPrompt(role), 1000); // Réessayer après 1 seconde
  }
}

// Modifier la fonction setUserRole pour gérer l'authentification
function setUserRole(role) {
  userRole = role;
  if (dom.roleSelector) dom.roleSelector.style.display = "none";

  if (userRole === "operateur") {
    currentOperatorName = prompt("Entrez votre nom d'opérateur :") || "Opérateur inconnu";
  }

  updateRoleIndicator();
  applyRolePermissions();
  fetchMachines();
}

window.setUserRole = setUserRole;

// Ajouter cette fonction pour réinitialiser complètement
function resetRole() {
  userRole = null;
  currentOperatorName = "";
  document.getElementById('roleSelector').style.display = 'flex';
  document.getElementById('maintenanceSection').classList.add('hidden');
  document.getElementById('currentRoleIndicator').textContent = '';
  applyRolePermissions();
}

window.resetRole = resetRole;

// Gestion des onglets
document.querySelectorAll('.tab-btn').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    button.classList.add('active');
    document.querySelectorAll('.tab-content > div').forEach(tab => tab.classList.add('hidden'));
    const tabId = button.getAttribute('data-tab') + 'Tab';
    document.getElementById(tabId).classList.remove('hidden');
    
    // Charger les statistiques quand l'onglet est activé
    if (tabId === 'statisticsTab' && selectedMachineId) {
      loadStatistics();
    }
  });
});

// Initialisation flatpickr
document.addEventListener('DOMContentLoaded', function() {
  if (typeof flatpickr !== 'undefined') {
    flatpickr.localize(flatpickr.l10ns.fr);
    const opts = { 
      dateFormat: "d/m/Y H:i", 
      enableTime: true, 
      time_24hr: true, 
      allowInput: true,
      locale: "fr"
    };
    flatpickr("#opLastIntervention", opts);
    flatpickr("#opStopDate", opts);
    flatpickr("#opStartDate", opts);
    flatpickr("#opEndDate", opts);
  }
});
// ===================== FONCTION BOUTON RETOUR =====================
function goToHomePage() {
  window.location.href = 'index.html';
}

// Modifier la fonction setUserRole pour cacher le sélecteur
function setUserRole(role) {
  userRole = role;
  document.getElementById('roleSelector').style.display = "none";

  if (userRole === "operateur") {
    currentOperatorName = prompt("Entrez votre nom d'opérateur :") || "Opérateur inconnu";
  }

  updateRoleIndicator();
  applyRolePermissions();
  fetchMachines();
}

// Modifier resetRole pour retourner à la sélection de rôle
function resetRole() {
  userRole = null;
  currentOperatorName = "";
  document.getElementById('roleSelector').style.display = "flex";
  document.getElementById('maintenanceSection').classList.add('hidden');
  document.getElementById('currentRoleIndicator').textContent = '';
  applyRolePermissions();
}