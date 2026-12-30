const STORAGE_KEY = "catatan-kas-harian";
const THEME_KEY = "catatan-kas-theme";

const form = document.querySelector("#transactionForm");
const descriptionInput = document.querySelector("#description");
const amountInput = document.querySelector("#amount");
const dateInput = document.querySelector("#date");
const transactionList = document.querySelector("#transactionList");
const clearButton = document.querySelector("#clearButton");
const themeButton = document.querySelector("#themeButton");
const themeIcon = document.querySelector("#themeIcon");
const toast = document.querySelector("#toast");

let transactions = loadTransactions();
let activeFilter = "all";
let toastTimer;

dateInput.value = new Date().toISOString().slice(0, 10);
applySavedTheme();
render();

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const amount = Number(amountInput.value);
  if (!descriptionInput.value.trim() || !dateInput.value || !Number.isFinite(amount) || amount <= 0) {
    showToast("Lengkapi semua data dengan benar.");
    return;
  }

  transactions.unshift({
    id: crypto.randomUUID(),
    description: descriptionInput.value.trim(),
    amount,
    date: dateInput.value,
    type: new FormData(form).get("type"),
  });

  saveTransactions();
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  form.querySelector('[name="type"][value="income"]').checked = true;
  activeFilter = "all";
  setActiveFilter();
  render();
  showToast("Transaksi berhasil disimpan.");
});

document.querySelectorAll(".filter-button").forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    setActiveFilter();
    render();
  });
});

clearButton.addEventListener("click", () => {
  if (!transactions.length) {
    showToast("Belum ada transaksi untuk dihapus.");
    return;
  }

  if (window.confirm("Hapus seluruh riwayat transaksi?")) {
    transactions = [];
    saveTransactions();
    render();
    showToast("Semua transaksi dihapus.");
  }
});

themeButton.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = nextTheme;
  localStorage.setItem(THEME_KEY, nextTheme);
  themeIcon.textContent = nextTheme === "dark" ? "☀️" : "🌙";
});

function loadTransactions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  const theme = savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.dataset.theme = theme;
  themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
}

function setActiveFilter() {
  document.querySelectorAll(".filter-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.filter === activeFilter);
  });
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${dateString}T00:00:00`));
}

function render() {
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);
  const expense = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  document.querySelector("#income").textContent = formatCurrency(income);
  document.querySelector("#expense").textContent = formatCurrency(expense);
  document.querySelector("#balance").textContent = formatCurrency(income - expense);

  const filtered = activeFilter === "all"
    ? transactions
    : transactions.filter((item) => item.type === activeFilter);

  transactionList.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "Belum ada transaksi.";
    transactionList.append(empty);
    return;
  }

  filtered.forEach((item) => {
    const row = document.createElement("article");
    row.className = `transaction-row ${item.type}`;

    const main = document.createElement("div");
    main.className = "transaction-main";

    const icon = document.createElement("div");
    icon.className = "transaction-icon";
    icon.textContent = item.type === "income" ? "↑" : "↓";

    const copy = document.createElement("div");
    copy.className = "transaction-copy";
    const description = document.createElement("strong");
    description.textContent = item.description;
    const date = document.createElement("span");
    date.textContent = formatDate(item.date);
    copy.append(description, date);
    main.append(icon, copy);

    const actions = document.createElement("div");
    actions.className = "transaction-actions";
    const amount = document.createElement("span");
    amount.className = "transaction-amount";
    amount.textContent = `${item.type === "income" ? "+" : "-"}${formatCurrency(item.amount)}`;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.dataset.id = item.id;
    deleteButton.setAttribute("aria-label", `Hapus ${item.description}`);
    deleteButton.textContent = "×";
    deleteButton.addEventListener("click", () => deleteTransaction(item.id));
    actions.append(amount, deleteButton);

    row.append(main, actions);
    transactionList.append(row);
  });
}

function deleteTransaction(id) {
  transactions = transactions.filter((item) => item.id !== id);
  saveTransactions();
  render();
  showToast("Transaksi dihapus.");
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add("show");
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2400);
}
