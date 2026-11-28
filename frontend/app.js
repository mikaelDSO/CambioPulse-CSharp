const BASE_URL = "http://localhost:5055";
const PAIRS = ["USD-BRL", "EUR-BRL", "BTC-BRL"];

const apiDot = document.getElementById("apiDot");
const apiStatusText = document.getElementById("apiStatusText");
const pairSelect = document.getElementById("pairSelect");
const amountInput = document.getElementById("amountInput");
const btnConsultar = document.getElementById("btnConsultar");
const errorBox = document.getElementById("errorBox");
const resultBox = document.getElementById("resultBox");
const resultLabel = document.getElementById("resultLabel");
const resultValue = document.getElementById("resultValue");
const resultMeta = document.getElementById("resultMeta");
const btnCopy = document.getElementById("btnCopy");
const historyList = document.getElementById("historyList");

const historyItems = [];
let lastFormattedTotal = "";

function formatBRL(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(value);
}

async function checkApiHealth() {
  try {
    const resp = await fetch(`${BASE_URL}/api/health`);
    if (resp.ok) {
      apiDot.className = "dot online";
      apiStatusText.textContent = "API C# Online";
      return true;
    }
  } catch {
    // falha silenciosa tratada abaixo
  }
  apiDot.className = "dot offline";
  apiStatusText.textContent = "API C# Offline";
  return false;
}

async function loadTickers() {
  for (const pair of PAIRS) {
    try {
      const resp = await fetch(`${BASE_URL}/api/quote?pair=${encodeURIComponent(pair)}`);
      if (!resp.ok) continue;
      const data = await resp.json();

      const priceEl = document.getElementById(`price-${pair}`);
      const pctEl = document.getElementById(`pct-${pair}`);
      const subEl = document.getElementById(`sub-${pair}`);

      if (priceEl) priceEl.textContent = formatBRL(data.bid);
      if (pctEl) {
        const sign = data.pctChange >= 0 ? "+" : "";
        pctEl.textContent = `${sign}${data.pctChange.toFixed(2)}%`;
        pctEl.className = `ticker-pct ${data.pctChange >= 0 ? "pct-up" : "pct-down"}`;
      }
      if (subEl) {
        subEl.textContent = data.fromCache ? "Cache ativo (60s)" : `Atualizado: ${data.createDate}`;
      }
    } catch {
      // mantém estado atual se falhar
    }
  }
}

function renderHistory() {
  if (historyItems.length === 0) {
    historyList.innerHTML = `<li class="history-empty">Nenhuma conversão realizada nesta sessão.</li>`;
    return;
  }

  historyList.innerHTML = historyItems
    .map(
      (item) => `
      <li class="history-item">
        <span><strong>${item.amount} ${item.base}</strong> → ${item.total}</span>
        <span style="color: #94a3b8; font-size: 0.8rem;">Taxa: ${formatBRL(item.rate)} • ${item.time}</span>
      </li>`
    )
    .join("");
}

async function handleConvert() {
  const pair = pairSelect.value;
  const amount = parseFloat(amountInput.value);

  errorBox.textContent = "";

  if (Number.isNaN(amount) || amount <= 0) {
    errorBox.textContent = "Informe uma quantidade válida maior que zero.";
    return;
  }

  btnConsultar.disabled = true;
  btnConsultar.textContent = "Convertendo...";

  try {
    const resp = await fetch(
      `${BASE_URL}/api/convert?pair=${encodeURIComponent(pair)}&amount=${encodeURIComponent(amount)}`
    );
    const data = await resp.json();

    if (!resp.ok) {
      errorBox.textContent = data.error || "Erro ao processar conversão.";
      return;
    }

    const baseCurrency = pair.split("-")[0];
    lastFormattedTotal = formatBRL(data.converted_total);

    resultLabel.textContent = `${amount} ${baseCurrency} (${data.name})`;
    resultValue.textContent = lastFormattedTotal;
    resultMeta.textContent = `Cotação aplicada: ${formatBRL(data.rate_bid)} • Atualizado em ${data.updated_at}`;
    resultBox.classList.add("visible");

    historyItems.unshift({
      amount,
      base: baseCurrency,
      total: lastFormattedTotal,
      rate: data.rate_bid,
      time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    });

    if (historyItems.length > 5) historyItems.pop();
    renderHistory();
  } catch (err) {
    errorBox.textContent = "Não foi possível conectar ao backend C# em http://localhost:5055.";
  } finally {
    btnConsultar.disabled = false;
    btnConsultar.textContent = "Converter";
  }
}

btnConsultar.addEventListener("click", handleConvert);

amountInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleConvert();
});

btnCopy.addEventListener("click", async () => {
  if (!lastFormattedTotal) return;
  await navigator.clipboard.writeText(lastFormattedTotal);
  btnCopy.textContent = "Copiado!";
  setTimeout(() => {
    btnCopy.textContent = "Copiar valor";
  }, 1500);
});

// Clique nos cards superiores seleciona o par e converte automaticamente
document.querySelectorAll(".ticker-card").forEach((card) => {
  card.addEventListener("click", () => {
    const selectedPair = card.getAttribute("data-pair");
    if (selectedPair) {
      pairSelect.value = selectedPair;
      handleConvert();
    }
  });
});

(async function init() {
  const online = await checkApiHealth();
  if (online) {
    await loadTickers();
  }
})();