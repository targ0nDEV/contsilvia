const STORAGE_KEY = "pagamentos-silvia";

const saleForm = document.querySelector("#saleForm");
const salesTable = document.querySelector("#salesTable");
const emptyState = document.querySelector("#emptyState");
const resultCount = document.querySelector("#resultCount");
const searchInput = document.querySelector("#searchInput");
const filterButtons = document.querySelectorAll(".filter-button");
const exportButton = document.querySelector("#exportButton");
const exportDialog = document.querySelector("#exportDialog");
const exportText = document.querySelector("#exportText");
const boletoDialog = document.querySelector("#boletoDialog");
const boletoPreview = document.querySelector("#boletoPreview");
const printBoletoButton = document.querySelector("#printBoletoButton");

const totals = {
  totalSales: document.querySelector("#totalSales"),
  paidAmount: document.querySelector("#paidAmount"),
  pendingAmount: document.querySelector("#pendingAmount"),
  overdueAmount: document.querySelector("#overdueAmount"),
};

let sales = loadSales();
let currentFilter = "all";

function loadSales() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return saved ? JSON.parse(saved) : [];
}

function saveSales() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sales));
}

function formatCurrency(value) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDate(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function todayDateOnly() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now;
}

function saleStatus(sale) {
  if (sale.paid) {
    return "paid";
  }

  const dueDate = new Date(`${sale.dueDate}T00:00:00`);
  return dueDate < todayDateOnly() ? "overdue" : "pending";
}

function statusLabel(status) {
  const labels = {
    paid: "Pago",
    pending: "Pendente",
    overdue: "Atrasado",
  };
  return labels[status];
}

function boletoNumber(sale) {
  const seed = `${sale.id}${Math.round(Number(sale.amount) * 100)}${sale.dueDate.replaceAll("-", "")}`;
  const digits = seed.replace(/\D/g, "").padEnd(47, "0").slice(0, 47);
  return `${digits.slice(0, 5)}.${digits.slice(5, 10)} ${digits.slice(10, 15)}.${digits.slice(15, 21)} ${digits.slice(21, 26)}.${digits.slice(26, 32)} ${digits.slice(32, 33)} ${digits.slice(33)}`;
}

function filteredSales() {
  const search = searchInput.value.trim().toLowerCase();

  return sales.filter((sale) => {
    const status = saleStatus(sale);
    const matchesFilter = currentFilter === "all" || status === currentFilter;
    const searchable = `${sale.clientName} ${sale.description} ${sale.paymentMethod}`.toLowerCase();
    return matchesFilter && searchable.includes(search);
  });
}

function updateSummary() {
  const summary = sales.reduce(
    (acc, sale) => {
      const amount = Number(sale.amount);
      const status = saleStatus(sale);

      acc.total += amount;
      if (status === "paid") acc.paid += amount;
      if (status === "pending") acc.pending += amount;
      if (status === "overdue") acc.overdue += amount;

      return acc;
    },
    { total: 0, paid: 0, pending: 0, overdue: 0 }
  );

  totals.totalSales.textContent = formatCurrency(summary.total);
  totals.paidAmount.textContent = formatCurrency(summary.paid);
  totals.pendingAmount.textContent = formatCurrency(summary.pending);
  totals.overdueAmount.textContent = formatCurrency(summary.overdue);
}

function renderSales() {
  const visibleSales = filteredSales();
  salesTable.innerHTML = "";

  visibleSales.forEach((sale) => {
    const status = saleStatus(sale);
    const row = document.createElement("tr");

    row.innerHTML = `
      <td>
        <strong>${escapeHtml(sale.clientName)}</strong>
        <span class="payment-meta">${escapeHtml(sale.paymentMethod)}</span>
      </td>
      <td>${escapeHtml(sale.description)}</td>
      <td>${formatCurrency(sale.amount)}</td>
      <td>${formatDate(sale.dueDate)}</td>
      <td><span class="status ${status}">${statusLabel(status)}</span></td>
      <td>
        <div class="actions">
          <button class="action-button" data-action="toggle" data-id="${sale.id}" type="button">
            ${sale.paid ? "Reabrir" : "Pagar"}
          </button>
          <button class="action-button" data-action="boleto" data-id="${sale.id}" type="button">
            Boleto
          </button>
          <button class="action-button delete" data-action="delete" data-id="${sale.id}" type="button">
            Excluir
          </button>
        </div>
      </td>
    `;

    salesTable.appendChild(row);
  });

  const count = visibleSales.length;
  resultCount.textContent =
    count === 1 ? "1 venda encontrada." : `${count} vendas encontradas.`;
  emptyState.style.display = count ? "none" : "block";
  updateSummary();
}

function addSale(event) {
  event.preventDefault();
  const formData = new FormData(saleForm);

  sales.unshift({
    id: crypto.randomUUID(),
    clientName: formData.get("clientName").trim(),
    description: formData.get("description").trim(),
    amount: Number(formData.get("amount")),
    dueDate: formData.get("dueDate"),
    paymentMethod: formData.get("paymentMethod"),
    paid: false,
    createdAt: new Date().toISOString(),
  });

  saveSales();
  saleForm.reset();
  document.querySelector("#clientName").focus();
  renderSales();
}

function handleTableClick(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;
  const sale = sales.find((item) => item.id === id);

  if (action === "toggle") {
    sales = sales.map((sale) =>
      sale.id === id ? { ...sale, paid: !sale.paid, paidAt: sale.paid ? null : new Date().toISOString() } : sale
    );
  }

  if (action === "delete") {
    sales = sales.filter((sale) => sale.id !== id);
  }

  if (action === "boleto" && sale) {
    showBoleto(sale);
    return;
  }

  saveSales();
  renderSales();
}

function handleFilterClick(event) {
  const button = event.target.closest(".filter-button");
  if (!button) return;

  currentFilter = button.dataset.filter;
  filterButtons.forEach((item) => item.classList.toggle("active", item === button));
  renderSales();
}

function exportSales() {
  const data = {
    sistema: "Pagamentos Silvia",
    geradoEm: new Date().toLocaleString("pt-BR"),
    vendas: sales.map((sale) => ({
      cliente: sale.clientName,
      descricao: sale.description,
      valor: sale.amount,
      vencimento: formatDate(sale.dueDate),
      formaPagamento: sale.paymentMethod,
      status: statusLabel(saleStatus(sale)),
    })),
  };

  exportText.value = JSON.stringify(data, null, 2);
  exportDialog.showModal();
}

function showBoleto(sale) {
  const status = saleStatus(sale);
  const safeClient = escapeHtml(sale.clientName);
  const safeDescription = escapeHtml(sale.description);
  const safeMethod = escapeHtml(sale.paymentMethod);
  const generatedAt = new Date().toLocaleString("pt-BR");

  boletoPreview.innerHTML = `
    <div class="boleto-alert">
      Boleto demonstrativo para controle interno. Nao possui registro bancario.
    </div>
    <div class="boleto-topline">
      <strong>Pagamentos Silvia</strong>
      <span>${boletoNumber(sale)}</span>
    </div>
    <div class="boleto-grid">
      <div>
        <span>Beneficiaria</span>
        <strong>Silvia - Vendedora autonoma</strong>
      </div>
      <div>
        <span>Comprador</span>
        <strong>${safeClient}</strong>
      </div>
      <div>
        <span>Produto/servico</span>
        <strong>${safeDescription}</strong>
      </div>
      <div>
        <span>Forma informada</span>
        <strong>${safeMethod}</strong>
      </div>
      <div>
        <span>Vencimento</span>
        <strong>${formatDate(sale.dueDate)}</strong>
      </div>
      <div>
        <span>Valor do documento</span>
        <strong>${formatCurrency(sale.amount)}</strong>
      </div>
      <div>
        <span>Status atual</span>
        <strong>${statusLabel(status)}</strong>
      </div>
      <div>
        <span>Emissao</span>
        <strong>${generatedAt}</strong>
      </div>
    </div>
    <div class="boleto-line">
      <span>Linha digitavel demonstrativa</span>
      <strong>${boletoNumber(sale)}</strong>
    </div>
    <div class="barcode" aria-label="Codigo de barras demonstrativo">
      <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
      <i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>
    </div>
    <p class="boleto-note">
      Este documento foi gerado pelo sistema Pagamentos Silvia para organizar cobrancas da vendedora autonoma.
    </p>
  `;

  boletoDialog.showModal();
}

function printBoleto() {
  window.print();
}

saleForm.addEventListener("submit", addSale);
salesTable.addEventListener("click", handleTableClick);
searchInput.addEventListener("input", renderSales);
document.querySelector(".filters").addEventListener("click", handleFilterClick);
exportButton.addEventListener("click", exportSales);
printBoletoButton.addEventListener("click", printBoleto);

renderSales();
