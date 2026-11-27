const API = "/api";

const elements = {
  sidebar: document.getElementById("sidebar"),
  menuToggle: document.getElementById("menuToggle"),
  breadcrumb: document.getElementById("breadcrumbCurrent"),
  modal: document.getElementById("clientModal"),
  form: document.getElementById("clientForm"),
  formError: document.getElementById("formError"),
  toast: document.getElementById("toast")
};

const state = { clients: [], toastTimer: null };

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    const details = payload.errors?.join(" ");
    throw new Error(details || payload.message || "Não foi possível concluir a operação.");
  }
  return payload;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function formatNumber(value, digits = 1) {
  return new Intl.NumberFormat("pt-PT", { maximumFractionDigits: digits }).format(Number(value) || 0);
}

function formatCurrency(value) {
  return `${new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 2 }).format(Number(value) || 0)} Kz`;
}

function classificationLabel(classification) {
  return ({
    NORMAL: ["Normal", "normal"],
    PROXIMO_LIMITE: ["Próximo do limite", "near"],
    ATINGIU_LIMITE: ["Limite atingido", "reached"],
    DADOS_INVALIDOS: ["Dados inválidos", "reached"]
  })[classification] || ["Desconhecido", "inactive"];
}

function progressHTML(client) {
  const percentage = Number(client.usage_percentage) || 0;
  const css = percentage >= 100 ? "danger" : percentage >= 80 ? "warning" : "";
  return `<div class="progress-cell"><div class="progress-label">${formatNumber(percentage, 0)}% · ${formatNumber(client.consumed_gb)} / ${formatNumber(client.data_limit_gb)} GB</div><div class="progress ${css}"><span style="width:${Math.min(percentage, 100)}%"></span></div></div>`;
}

function clientIdentity(client) {
  return `<div class="client-name">${escapeHTML(client.name)}</div><div class="client-phone">${escapeHTML(client.phone)}</div>`;
}

function statusPill(status) {
  return `<span class="pill ${status === "ATIVO" ? "active" : "inactive"}">${status === "ATIVO" ? "Activo" : "Inactivo"}</span>`;
}

function renderOverviewTable(clients) {
  const target = document.getElementById("overviewTable");
  if (!clients.length) {
    target.innerHTML = '<tr><td colspan="5" class="empty-cell">Ainda não existem clientes registados.</td></tr>';
    return;
  }

  target.innerHTML = clients.slice(0, 6).map(client => {
    const [label, css] = classificationLabel(client.classification);
    return `<tr>
      <td>${clientIdentity(client)}</td>
      <td>${escapeHTML(client.plan)}</td>
      <td>${formatNumber(client.consumed_gb)} / ${formatNumber(client.data_limit_gb)} GB</td>
      <td>${progressHTML(client)}</td>
      <td><span class="pill ${css}">${label}</span></td>
    </tr>`;
  }).join("");
}

function renderClients(clients) {
  const target = document.getElementById("clientsTable");
  if (!clients.length) {
    target.innerHTML = '<tr><td colspan="7" class="empty-cell">Nenhum cliente encontrado.</td></tr>';
    return;
  }

  target.innerHTML = clients.map(client => `
    <tr>
      <td>${clientIdentity(client)}</td>
      <td>${escapeHTML(client.phone)}</td>
      <td>${escapeHTML(client.plan)}</td>
      <td>${progressHTML(client)}</td>
      <td>${formatCurrency(client.balance_kz)}</td>
      <td>${statusPill(client.status)}</td>
      <td><div class="action-buttons">
        <button class="icon-button" title="Editar cliente" data-edit="${client.id}">✎</button>
        <button class="icon-button" title="Eliminar cliente" data-delete="${client.id}">×</button>
      </div></td>
    </tr>`).join("");
}

function renderAlerts(alerts) {
  const target = document.getElementById("alertsList");
  document.getElementById("alertCount").textContent = alerts.length;

  if (!alerts.length) {
    target.innerHTML = '<div class="panel empty-state">Não existem alertas neste momento.</div>';
    return;
  }

  target.innerHTML = alerts.map(client => {
    const reached = client.classification === "ATINGIU_LIMITE";
    const title = reached ? "Limite de dados atingido" :
      client.classification === "PROXIMO_LIMITE" ? "Consumo próximo do limite" : "Saldo baixo";
    const description = reached
      ? `${formatNumber(client.consumed_gb)} GB consumidos de ${formatNumber(client.data_limit_gb)} GB.`
      : client.classification === "PROXIMO_LIMITE"
        ? `${formatNumber(client.usage_percentage, 0)}% do pacote utilizado.`
        : `Saldo disponível: ${formatCurrency(client.balance_kz)}.`;

    return `<article class="alert-card ${reached ? "danger" : ""}">
      <div><h3>${escapeHTML(client.name)} · ${title}</h3><p>${description} Contacto: ${escapeHTML(client.phone)}</p></div>
      <div class="alert-meta">${formatNumber(client.usage_percentage, 0)}% de utilização</div>
    </article>`;
  }).join("");
}

function renderRecommendations(clients) {
  const target = document.getElementById("recommendationsList");
  if (!clients.length) {
    target.innerHTML = '<div class="panel empty-state">Não existem recomendações pendentes.</div>';
    return;
  }

  target.innerHTML = clients.map(client => {
    const [label, css] = classificationLabel(client.classification);
    return `<article class="recommendation-card">
      <span class="pill ${css}">${label}</span>
      <h3>${escapeHTML(client.name)}</h3>
      <p>${escapeHTML(client.recommendation)}</p>
      <div class="rec-footer"><span>${escapeHTML(client.plan)}</span><strong>${formatCurrency(client.balance_kz)}</strong></div>
    </article>`;
  }).join("");
}

async function loadDashboard() {
  const [dashboard, clients, alerts, recommendations] = await Promise.all([
    apiRequest("/dashboard"),
    apiRequest("/clients"),
    apiRequest("/alerts"),
    apiRequest("/recommendations")
  ]);

  const data = dashboard.data;
  document.getElementById("totalClients").textContent = data.total_clients;
  document.getElementById("activeClients").textContent = data.active_clients;
  document.getElementById("nearLimit").textContent = data.near_limit;
  document.getElementById("reachedLimit").textContent = data.reached_limit;
  document.getElementById("totalConsumption").textContent = `${formatNumber(data.total_consumption_gb)} GB`;
  document.getElementById("lowBalance").textContent = data.low_balance_clients;
  document.getElementById("normalClients").textContent = data.normal;

  state.clients = clients.data;
  renderOverviewTable(state.clients);
  renderClients(state.clients);
  renderAlerts(alerts.data);
  renderRecommendations(recommendations.data);
}

function showToast(message, isError = false) {
  elements.toast.textContent = message;
  elements.toast.classList.toggle("error", isError);
  elements.toast.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => elements.toast.classList.remove("show"), 3200);
}

function openModal(client = null) {
  elements.form.reset();
  elements.formError.textContent = "";
  document.getElementById("clientId").value = client?.id || "";
  document.getElementById("modalTitle").textContent = client ? "Editar cliente" : "Novo cliente";
  document.getElementById("name").value = client?.name || "";
  document.getElementById("phone").value = client?.phone || "";
  document.getElementById("plan").value = client?.plan || "";
  document.getElementById("consumed").value = client?.consumed_gb ?? 0;
  document.getElementById("limit").value = client?.data_limit_gb ?? 10;
  document.getElementById("balance").value = client?.balance_kz ?? 0;
  document.getElementById("status").value = client?.status || "ATIVO";
  elements.modal.classList.add("open");
  elements.modal.setAttribute("aria-hidden", "false");
  document.getElementById("name").focus();
}

function closeModal() {
  elements.modal.classList.remove("open");
  elements.modal.setAttribute("aria-hidden", "true");
}

function navigate(view) {
  const validViews = ["overview", "clients", "alerts", "recommendations"];
  const selected = validViews.includes(view) ? view : "overview";
  document.querySelectorAll(".page-section").forEach(section => section.classList.remove("active"));
  document.getElementById(`view-${selected}`).classList.add("active");
  document.querySelectorAll(".nav-link").forEach(link => link.classList.toggle("active", link.dataset.view === selected));
  const labels = { overview: "Visão geral", clients: "Clientes", alerts: "Alertas", recommendations: "Recomendações" };
  elements.breadcrumb.textContent = labels[selected];
  elements.sidebar.classList.remove("open");
}

document.querySelectorAll("[data-view]").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    const view = link.dataset.view;
    navigate(view);
    history.replaceState(null, "", `#${view}`);
  });
});

document.getElementById("addClientBtn").addEventListener("click", () => openModal());
document.getElementById("addClientBtn2").addEventListener("click", () => openModal());
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);
elements.modal.addEventListener("click", event => {
  if (event.target === elements.modal) closeModal();
});
elements.menuToggle.addEventListener("click", () => elements.sidebar.classList.toggle("open"));

elements.form.addEventListener("submit", async event => {
  event.preventDefault();
  elements.formError.textContent = "";

  const id = document.getElementById("clientId").value;
  const payload = {
    name: document.getElementById("name").value.trim(),
    phone: document.getElementById("phone").value.trim(),
    plan: document.getElementById("plan").value.trim(),
    consumed_gb: Number(document.getElementById("consumed").value),
    data_limit_gb: Number(document.getElementById("limit").value),
    balance_kz: Number(document.getElementById("balance").value),
    status: document.getElementById("status").value
  };

  const button = document.getElementById("saveClientBtn");
  button.disabled = true;
  button.textContent = "A guardar...";

  try {
    await apiRequest(id ? `/clients/${id}` : "/clients", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload)
    });
    closeModal();
    await loadDashboard();
    showToast(id ? "Cliente actualizado com sucesso." : "Cliente registado com sucesso.");
  } catch (error) {
    elements.formError.textContent = error.message;
  } finally {
    button.disabled = false;
    button.textContent = "Guardar cliente";
  }
});

document.getElementById("clientsTable").addEventListener("click", async event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");

  if (editButton) {
    const client = state.clients.find(item => item.id === Number(editButton.dataset.edit));
    if (client) openModal(client);
  }

  if (deleteButton) {
    const id = Number(deleteButton.dataset.delete);
    const client = state.clients.find(item => item.id === id);
    if (!client || !confirm(`Tens a certeza de que pretendes eliminar ${client.name}?`)) return;

    try {
      await apiRequest(`/clients/${id}`, { method: "DELETE" });
      await loadDashboard();
      showToast("Cliente eliminado com sucesso.");
    } catch (error) {
      showToast(error.message, true);
    }
  }
});

let searchTimer;
document.getElementById("clientSearch").addEventListener("input", event => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(filterClients, 250);
});
document.getElementById("statusFilter").addEventListener("change", filterClients);

function filterClients() {
  const query = document.getElementById("clientSearch").value.toLowerCase().trim();
  const status = document.getElementById("statusFilter").value;
  const filtered = state.clients.filter(client => {
    const matchesText = [client.name, client.phone, client.plan].some(value => String(value).toLowerCase().includes(query));
    return matchesText && (!status || client.status === status);
  });
  renderClients(filtered);
}

async function init() {
  try {
    const health = await apiRequest("/health");
    if (health.success) await loadDashboard();
  } catch (error) {
    showToast("Não foi possível carregar os dados. Verifique a ligação à base de dados.", true);
    document.getElementById("overviewTable").innerHTML = `<tr><td colspan="5" class="empty-cell">${escapeHTML(error.message)}</td></tr>`;
  }

  const initialView = location.hash.replace("#", "");
  if (initialView) navigate(initialView);
}

init();
