// charts.js — controla todos os gráficos do controle financeiro

let pieChart, lineChart, categoriaChart;

function initCharts() {
  const pieCtx = document.getElementById("pieChart").getContext("2d");
  const lineCtx = document.getElementById("lineChart").getContext("2d");
  const catCtx = document.getElementById("categoriaChart").getContext("2d");

  // gráfico de pizza
  pieChart = new Chart(pieCtx, {
    type: "doughnut",
    data: {
      labels: ["Receitas", "Despesas"],
      datasets: [
        {
          data: [0, 0],
          backgroundColor: ["#4f46e5", "#ef4444"],
          borderWidth: 1,
        },
      ],
    },
    options: {
      plugins: { legend: { position: "bottom" } },
    },
  });

  // gráfico de linha
  lineChart = new Chart(lineCtx, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: "Saldo acumulado",
          data: [],
          fill: false,
          borderColor: "#06b6d4",
          tension: 0.3,
          pointRadius: 4,
        },
      ],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } },
    },
  });

  // gráfico de categorias
  categoriaChart = new Chart(catCtx, {
    type: "bar",
    data: {
      labels: [],
      datasets: [
        {
          label: "Gastos por Categoria",
          data: [],
          backgroundColor: [
            "#4f46e5",
            "#06b6d4",
            "#10b981",
            "#f59e0b",
            "#ef4444",
            "#8b5cf6",
          ],
        },
      ],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } },
    },
  });
}

// gráfico principal (pizza + linha)
function updateCharts(transactions) {
  const income = transactions
    .filter((t) => t.type === "in")
    .reduce((a, t) => a + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.type === "out")
    .reduce((a, t) => a + t.amount, 0);
  pieChart.data.datasets[0].data = [income, expenses];
  pieChart.update();

  const sorted = [...transactions].sort(
    (a, b) => new Date(a.date) - new Date(b.date)
  );
  const labels = [];
  const saldoData = [];
  let acc = 0;
  sorted.forEach((t) => {
    acc += t.type === "in" ? t.amount : -t.amount;
    labels.push(t.date);
    saldoData.push(acc.toFixed(2));
  });

  lineChart.data.labels = labels;
  lineChart.data.datasets[0].data = saldoData;
  lineChart.update();
}

// gráfico por categoria
function updateCategoriaChart(categorias) {
  const labels = Object.keys(categorias);
  const valores = Object.values(categorias);

  categoriaChart.data.labels = labels;
  categoriaChart.data.datasets[0].data = valores;
  categoriaChart.update();
}

// expõe para uso global em app.js
window.initCharts = initCharts;
window.updateCharts = updateCharts;
window.updateCategoriaChart = updateCategoriaChart;
