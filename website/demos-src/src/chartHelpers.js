// chartHelpers.js — plain-JS adapters for chart libraries.
// Clarity components import these and call them from their lifecycle hooks.
// (Kept in plain JS so library config keys like `data:` are unrestricted.)
// Chart, ApexCharts, echarts are loaded as globals from CDN by the host HTML.

// ── Chart.js (line) ──────────────────────────────────────────────────────────
export function makeLine(el, series, labels) {
  return new Chart(el, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: "Revenue ($k)",
        data: series,
        borderColor: "#6c63ff",
        backgroundColor: "rgba(108,99,255,0.15)",
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 400 },
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: "#1d2230" }, ticks: { color: "#8892a4" } },
        y: { grid: { color: "#1d2230" }, ticks: { color: "#8892a4" } },
      },
    },
  });
}

export function updateLine(chart, series, labels) {
  chart.data.labels = labels;
  chart.data.datasets[0].data = series;
  chart.update("none");
}

export function destroyChart(chart) {
  if (chart) chart.destroy();
}

// ── ApexCharts (area) ─────────────────────────────────────────────────────────
export function makeArea(el, series) {
  const apex = new ApexCharts(el, {
    chart: { type: "area", height: 220, toolbar: { show: false }, background: "transparent", animations: { easing: "easeinout" } },
    theme: { mode: "dark" },
    series: [{ name: "Visitors", data: series }],
    colors: ["#4ade80"],
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: 2 },
    fill: { type: "gradient", gradient: { opacityFrom: 0.5, opacityTo: 0.05 } },
    grid: { borderColor: "#1d2230" },
    xaxis: { labels: { style: { colors: "#8892a4" } } },
    yaxis: { labels: { style: { colors: "#8892a4" } } },
  });
  apex.render();
  return apex;
}

export function updateArea(apex, series) {
  apex.updateSeries([{ name: "Visitors", data: series }]);
}

export function destroyApex(apex) {
  if (apex) apex.destroy();
}

// ── ECharts (gauge) ───────────────────────────────────────────────────────────
export function makeGauge(el, value) {
  const g = echarts.init(el, "dark");
  g.setOption({
    backgroundColor: "transparent",
    series: [{
      type: "gauge",
      progress: { show: true, width: 14 },
      axisLine: { lineStyle: { width: 14 } },
      pointer: { width: 5 },
      axisTick: { show: false },
      splitLine: { length: 10 },
      detail: { valueAnimation: true, formatter: "{value}%", color: "#e6e9f0", fontSize: 22 },
      data: [{ value }],
    }],
  });
  return g;
}

export function updateGauge(g, value) {
  g.setOption({ series: [{ data: [{ value }] }] });
}

export function destroyGauge(g) {
  if (g) g.dispose();
}
