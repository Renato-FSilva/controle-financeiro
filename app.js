// app.js (substitua o conteúdo atual por este)

// storage key
const LS_KEY = "finances_v1";

// elementos (IDs conforme seu index.html)
const form = document.getElementById("form");
const typeInput = document.getElementById("type"); // select (in/out)
const descriptionInput = document.getElementById("description");
const categoryInput = document.getElementById("categoria"); // você colocou fora do form, ainda funciona
const amountInput = document.getElementById("amount");
const dateInput = document.getElementById("date");

const listEl = document.getElementById("list");
const balanceEl = document.getElementById("balance");
const incomeEl = document.getElementById("income");
const expensesEl = document.getElementById("expenses");
const countEl = document.getElementById("count");
const lastUpdateEl = document.getElementById("lastUpdate");

const exportBtn = document.getElementById("exportBtn");
const clearBtn = document.getElementById("clearBtn");
const search = document.getElementById("search");
const filterType = document.getElementById("filterType");
const filterFrom = document.getElementById("filterFrom");

let transactions = [];

// persistence
function save() {
  localStorage.setItem(LS_KEY, JSON.stringify(transactions));
}
function load() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

// render
function render() {
  // filtros (search + tipo + mes)
  const q = (search?.value || "").toLowerCase();
  const typeFilter = filterType ? filterType.value : "all";
  const monthFilter = filterFrom ? filterFrom.value : "";

  const filtered = transactions
    .filter((t) => {
      if (typeFilter !== "all" && t.type !== typeFilter) return false;
      if (
        q &&
        !t.description.toLowerCase().includes(q) &&
        !t.category.toLowerCase().includes(q)
      )
        return false;
      if (monthFilter) {
        const [y, m] = monthFilter.split("-");
        const td = new Date(t.date);
        if (
          td.getFullYear() !== parseInt(y) ||
          td.getMonth() + 1 !== parseInt(m)
        )
          return false;
      }
      return true;
    })
    .sort((a, b) => b.id - a.id);

  // lista
  listEl.innerHTML = "";
  if (filtered.length === 0) {
    listEl.innerHTML = `<div style="color:var(--muted);padding:10px">Nenhuma transação</div>`;
  } else {
    filtered.forEach((t, i) => {
      const div = document.createElement("div");
      div.className = "transacao";
      const left = document.createElement("div");
      left.className = "left";

      const badge = document.createElement("div");
      badge.className = "badge " + (t.type === "in" ? "in" : "out");
      badge.textContent = t.type === "in" ? "+" : "-";

      const meta = document.createElement("div");
      meta.className = "meta";
      const strong = document.createElement("strong");
      strong.textContent = t.description;
      const small = document.createElement("small");
      small.textContent = `${t.date} • ${t.category} • ${formatMoney(
        t.amount
      )}`;

      meta.appendChild(strong);
      meta.appendChild(small);
      left.appendChild(badge);
      left.appendChild(meta);

      const actions = document.createElement("div");
      actions.className = "actions";
      const amountEl = document.createElement("div");
      amountEl.innerHTML = `<strong>${formatMoney(
        t.amount * (t.type === "in" ? 1 : -1)
      )}</strong>`;

      const editBtn = document.createElement("button");
      editBtn.title = "Editar";
      editBtn.innerHTML = "✏️";
      editBtn.addEventListener("click", () => startEdit(t.id));

      const delBtn = document.createElement("button");
      delBtn.title = "Excluir";
      delBtn.innerHTML = "🗑️";
      delBtn.addEventListener("click", () => {
        if (confirm("Excluir esta transação?")) {
          transactions = transactions.filter((x) => x.id !== t.id);
          save();
          render();
        }
      });

      actions.appendChild(amountEl);
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);

      div.appendChild(left);
      div.appendChild(actions);
      listEl.appendChild(div);
    });
  }

  updateSummary();
  // atualiza gráficos (charts.js fornece window.updateCharts e window.updateCategoriaChart)
  if (window.updateCharts) window.updateCharts(transactions);
  // categoria chart é chamada dentro de updateCharts ou separada:
  // build categorias:
  if (window.updateCategoriaChart) {
    const categorias = {};
    transactions.forEach((t) => {
      const cat = t.category || "Outros";
      categorias[cat] = (categorias[cat] || 0) + t.amount;
    });
    window.updateCategoriaChart(categorias);
  }
}

function updateSummary() {
  const income = transactions
    .filter((t) => t.type === "in")
    .reduce((s, t) => s + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.type === "out")
    .reduce((s, t) => s + t.amount, 0);
  const balance = income - expenses;

  balanceEl.textContent = formatMoney(balance);
  incomeEl.textContent = formatMoney(income);
  expensesEl.textContent = formatMoney(expenses);
  countEl.textContent = transactions.length;
  lastUpdateEl.textContent = transactions.length
    ? transactions[transactions.length - 1].date
    : "Nenhuma";
}

function formatMoney(v) {
  const sign = v < 0 ? "-" : "";
  const abs = Math.abs(v).toFixed(2);
  // pt-BR format
  return sign + "R$ " + Number(abs).toLocaleString("pt-BR");
}

// editar: preenche form e remove a transação antiga (como seu comportamento anterior)
function startEdit(id) {
  const tx = transactions.find((t) => t.id === id);
  if (!tx) return;
  typeInput.value = tx.type;
  descriptionInput.value = tx.description;
  categoryInput.value = tx.category || "";
  amountInput.value = tx.amount;
  dateInput.value = tx.date;
  // remove old (ao submeter, será criado novo)
  transactions = transactions.filter((t) => t.id !== id);
  save();
  render();
}

// formulário -> cria transação
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const type = typeInput.value; // in / out
  const description = descriptionInput.value.trim();
  const category = (categoryInput?.value || "").trim() || "Outros";
  const amount = parseFloat(amountInput.value);
  const date = dateInput.value || new Date().toISOString().slice(0, 10);

  if (!description || isNaN(amount)) {
    alert("Preencha descrição e valor corretamente.");
    return;
  }

  const tx = {
    id: Date.now(),
    type,
    description,
    category,
    amount: Math.abs(amount),
    date,
  };

  transactions.push(tx);
  save();
  render();
  form.reset();
});

// limpar todos os dados
if (clearBtn) {
  clearBtn.addEventListener("click", () => {
    if (
      confirm(
        "Deseja realmente apagar todas as transações salvas no navegador?"
      )
    ) {
      transactions = [];
      save();
      render();
    }
  });
}

// export CSV (se existe botão)
if (exportBtn) {
  exportBtn.addEventListener("click", () => {
    const csv = toCSV(transactions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transacoes.csv";
    a.click();
    URL.revokeObjectURL(url);
  });
}

// pesquisa e filtros
if (search) search.addEventListener("input", () => render());
if (filterType) filterType.addEventListener("change", () => render());
if (filterFrom) filterFrom.addEventListener("change", () => render());

// CSV helper
function toCSV(list) {
  const header = ["id", "type", "description", "category", "amount", "date"];
  const rows = [header.join(",")];
  list.forEach((r) =>
    rows.push(
      [
        r.id,
        r.type,
        `"${(r.description || "").replace(/"/g, '""')}"`,
        `"${(r.category || "").replace(/"/g, '""')}"`,
        r.amount,
        r.date,
      ].join(",")
    )
  );
  return rows.join("\n");
}

// init seguro - só carregar/transações após DOM e charts estarem prontos
window.addEventListener("DOMContentLoaded", () => {
  // load
  transactions = load();

  // inicializa charts se disponível (charts.js expõe initCharts)
  if (window.initCharts) window.initCharts();

  // render inicial
  render();
});
