/* ════════════════════════════════════════════════════════
   BraTS Dashboard — JavaScript externo
   ESCOM · IPN · 2025-2026
   ════════════════════════════════════════════════════════ */

'use strict';

// ══════════════════════════════════════════════════════
// 1. NAVIGATION — SPA section switcher
// ══════════════════════════════════════════════════════
function showSection(target) {
  document.querySelectorAll('.section-panel').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));

  const panel = document.getElementById('sec-' + target);
  if (panel) panel.classList.add('active');

  const link = document.querySelector(`[data-target="${target}"]`);
  if (link) link.classList.add('active');

  // Lazy init charts
  if (target === 'resultados' && !chartsInitialized) initCharts();

  // Trigger timeline + hallazgos animations on first visit
  if (target === 'conclusiones') {
    setTimeout(animateHallazgos,  150);
    setTimeout(animateTimeline,   300);
  }

  // Init sim chart
  if (target === 'simulador') {
    initSimChart();
  }
}

// ══════════════════════════════════════════════════════
// 2. DATA — Tablas I · III · IV del documento
// ══════════════════════════════════════════════════════
const LABELS       = ['U-Net\nClásico', 'Mecanismos\nde Atención', 'Transformers\n/ Híbridos', 'Instancias', 'GANs'];
const LABELS_SHORT = ['U-Net', 'Atención', 'Transformers', 'Instancias', 'GANs'];

const DATA = {
  n:      [7,      10,      8,       10,      8],
  // Tabla I
  WT:     [0.9009, 0.8897, 0.9282,  0.9057,  0.8682],
  varWT:  [0.001025, 0.002395, 0.001499, 0.002787, 0.004117],
  stdWT:  [0.032014, 0.048939, 0.038721, 0.052794, 0.064162],
  // Tabla III
  TC:     [0.8766, 0.8290, 0.9328,  0.8310,  0.7879],
  ET:     [0.8517, 0.8081, 0.9107,  0.8122,  0.7602],
  // Tabla II — IC 95%
  icLo:   [0.8713, 0.8547, 0.8958,  0.8679,  0.8146],
  icHi:   [0.9305, 0.9247, 0.9606,  0.9435,  0.9219],
  // Tabla IV
  hd95:   [6.150,  3.387,  3.513,   11.050,  6.515],
};
DATA.dropET = DATA.WT.map((v, i) => +(v - DATA.ET[i]).toFixed(4));

const COLORS = {
  unet:  { main: '#C084FC', bg: '#C084FC22', border: '#C084FC' },
  aten:  { main: '#F59E0B', bg: '#F59E0B22', border: '#F59E0B' },
  trans: { main: '#38BDF8', bg: '#38BDF822', border: '#38BDF8' },
  inst:  { main: '#10B981', bg: '#10B98122', border: '#10B981' },
  gan:   { main: '#EF4444', bg: '#EF444422', border: '#EF4444' },
};
const COLOR_LIST = [COLORS.unet, COLORS.aten, COLORS.trans, COLORS.inst, COLORS.gan];

// Chart.js global defaults (dark)
Chart.defaults.color       = '#64748B';
Chart.defaults.borderColor = '#1E3A5F';
Chart.defaults.font.family = "'JetBrains Mono', monospace";
Chart.defaults.font.size   = 11;

let chartsInitialized = false;
let chartDice, chartHD95, chartRadar, chartDrop;
let currentSubregion = 'WT';

// ══════════════════════════════════════════════════════
// 3. CHART HELPERS
// ══════════════════════════════════════════════════════
function buildDiceData(subregion) {
  const vals = DATA[subregion];
  return {
    labels: LABELS_SHORT,
    datasets: [{
      label: `Dice ${subregion}`,
      data: vals,
      backgroundColor: COLOR_LIST.map(c => c.bg),
      borderColor:     COLOR_LIST.map(c => c.main),
      borderWidth: 2,
      borderRadius: 6,
      borderSkipped: false,
    }]
  };
}

function getSubregionColor(sr) {
  return sr === 'WT' ? '#38BDF8' : sr === 'TC' ? '#10B981' : '#F59E0B';
}

function switchSubregion(sr, btn) {
  currentSubregion = sr;
  ['wt','tc','et'].forEach(k => {
    document.getElementById('btn-' + k).className = 'subregion-btn';
  });
  btn.className = `subregion-btn active-${sr.toLowerCase()}`;

  const vals = DATA[sr];
  chartDice.data.datasets[0].data  = vals;
  chartDice.data.datasets[0].label = `Dice ${sr}`;
  chartDice.options.scales.y.title.text = `Dice Score — ${sr}`;

  const pills = document.getElementById('stat-pills');
  pills.innerHTML = LABELS_SHORT.map((lbl, i) => {
    const c = COLOR_LIST[i];
    return `<span class="stat-pill" style="background:${c.main}18; color:${c.main};">
      <span class="stat-dot" style="background:${c.main};"></span>${lbl}: <strong>${vals[i].toFixed(4)}</strong>
    </span>`;
  }).join('');

  chartDice.update();
}

function buildDropChart(ctx) {
  return new Chart(ctx, {
    type: 'bar',
    data: {
      labels: LABELS_SHORT,
      datasets: [{
        label: 'Caída Dice WT → ET (Δ)',
        data: DATA.dropET,
        backgroundColor: COLOR_LIST.map(c => c.bg),
        borderColor:     COLOR_LIST.map(c => c.main),
        borderWidth: 2,
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 900, easing: 'easeOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0D1424', borderColor: '#1E3A5F', borderWidth: 1,
          titleColor: '#E2E8F0', bodyColor: '#94A3B8', padding: 12,
          callbacks: {
            label: (ctx) => {
              const i = ctx.dataIndex;
              return [
                `  Δ (WT→ET):  ${DATA.dropET[i].toFixed(4)}`,
                `  Dice WT:    ${DATA.WT[i].toFixed(4)}`,
                `  Dice ET:    ${DATA.ET[i].toFixed(4)}`,
              ];
            }
          }
        }
      },
      scales: {
        x: { grid: { color: '#1E3A5F55' }, ticks: { color: '#64748B' } },
        y: {
          grid: { color: '#1E3A5F55' },
          ticks: { color: '#64748B' },
          title: { display: true, text: 'Δ Dice Score', color: '#64748B' },
          min: 0, max: 0.16,
        }
      }
    }
  });
}

function buildTable() {
  const tbody = document.getElementById('stats-table-body');
  const rows = LABELS_SHORT.map((lbl, i) => {
    const c = COLOR_LIST[i];
    const isTopWT   = DATA.WT[i]   === Math.max(...DATA.WT);
    const isTopHD   = DATA.hd95[i] === Math.min(...DATA.hd95);
    const isWorstHD = DATA.hd95[i] === Math.max(...DATA.hd95);
    return `<tr style="border-bottom:1px solid #1E3A5F20; transition:background 0.15s;"
                onmouseover="this.style.background='#1E3A5F18'"
                onmouseout="this.style.background='transparent'">
      <td style="padding:9px 10px;">
        <span style="color:${c.main}; font-weight:500;">${lbl}</span>
      </td>
      <td style="text-align:center; padding:9px 10px; color:#64748B;">${DATA.n[i]}</td>
      <td style="text-align:center; padding:9px 10px;">
        <span style="color:${isTopWT ? '#38BDF8' : '#E2E8F0'}; font-weight:${isTopWT ? '600' : '400'};">
          ${DATA.WT[i].toFixed(4)} ${isTopWT ? '▲' : ''}
        </span>
      </td>
      <td style="text-align:center; padding:9px 10px; color:#475569;">${DATA.stdWT[i].toFixed(4)}</td>
      <td style="text-align:center; padding:9px 10px; color:#10B981;">${DATA.TC[i].toFixed(4)}</td>
      <td style="text-align:center; padding:9px 10px; color:#F59E0B;">${DATA.ET[i].toFixed(4)}</td>
      <td style="text-align:center; padding:9px 10px;">
        <span style="color:${isTopHD ? '#10B981' : isWorstHD ? '#EF4444' : '#94A3B8'}; font-weight:${(isTopHD||isWorstHD) ? '600' : '400'};">
          ${DATA.hd95[i].toFixed(3)} ${isTopHD ? '▼' : isWorstHD ? '▲' : ''}
        </span>
      </td>
      <td style="text-align:center; padding:9px 10px; color:#475569;">[${DATA.icLo[i].toFixed(4)}, ${DATA.icHi[i].toFixed(4)}]</td>
    </tr>`;
  });
  tbody.innerHTML = rows.join('');
}

// ══════════════════════════════════════════════════════
// 4. INIT CHARTS
// ══════════════════════════════════════════════════════
function initCharts() {
  chartsInitialized = true;

  // Chart 1: Dice Score bar
  const ctxDice = document.getElementById('chartDice').getContext('2d');
  chartDice = new Chart(ctxDice, {
    type: 'bar',
    data: buildDiceData('WT'),
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 1000, easing: 'easeOutQuart' },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0D1424', borderColor: '#1E3A5F', borderWidth: 1,
          titleColor: '#E2E8F0', bodyColor: '#94A3B8', padding: 14,
          callbacks: {
            title: (items) => LABELS_SHORT[items[0].dataIndex],
            label: (ctx) => {
              const i  = ctx.dataIndex;
              const sr = currentSubregion;
              const lines = [`  Dice ${sr}:   ${DATA[sr][i].toFixed(4)}`];
              if (sr === 'WT') {
                lines.push(`  Varianza:  ${DATA.varWT[i].toFixed(6)}`);
                lines.push(`  σ:         ${DATA.stdWT[i].toFixed(4)}`);
                lines.push(`  IC 95%:    [${DATA.icLo[i].toFixed(4)}, ${DATA.icHi[i].toFixed(4)}]`);
                lines.push(`  n:         ${DATA.n[i]} artículos`);
              } else {
                lines.push(`  Dice WT:   ${DATA.WT[i].toFixed(4)}`);
                lines.push(`  Δ vs WT:   −${(DATA.WT[i] - DATA[sr][i]).toFixed(4)}`);
              }
              return lines;
            }
          }
        }
      },
      scales: {
        x: { grid: { color: '#1E3A5F55' }, ticks: { color: '#64748B', font: { size: 11 } } },
        y: {
          grid: { color: '#1E3A5F55' },
          ticks: { color: '#64748B', callback: v => v.toFixed(2) },
          title: { display: true, text: 'Dice Score — WT', color: '#64748B', font: { size: 11 } },
          min: 0.80, max: 0.97,
        }
      }
    }
  });

  // Chart 2: HD95 barras horizontales
  const ctxHD = document.getElementById('chartHD95').getContext('2d');
  chartHD95 = new Chart(ctxHD, {
    type: 'bar',
    data: {
      labels: LABELS_SHORT,
      datasets: [{
        label: 'HD95 (mm)',
        data: DATA.hd95,
        backgroundColor: DATA.hd95.map(v =>
          v === Math.min(...DATA.hd95) ? '#10B98133' :
          v === Math.max(...DATA.hd95) ? '#EF444433' : '#38BDF822'
        ),
        borderColor: DATA.hd95.map(v =>
          v === Math.min(...DATA.hd95) ? '#10B981' :
          v === Math.max(...DATA.hd95) ? '#EF4444' : '#38BDF8'
        ),
        borderWidth: 2, borderRadius: 5, borderSkipped: false,
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 1100, easing: 'easeOutQuart', delay: 150 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0D1424', borderColor: '#1E3A5F', borderWidth: 1,
          titleColor: '#E2E8F0', bodyColor: '#94A3B8', padding: 12,
          callbacks: {
            label: (ctx) => {
              const i = ctx.dataIndex;
              const isMin = DATA.hd95[i] === Math.min(...DATA.hd95);
              const isMax = DATA.hd95[i] === Math.max(...DATA.hd95);
              return [
                `  HD95:     ${DATA.hd95[i].toFixed(3)} mm`,
                `  Dice WT:  ${DATA.WT[i].toFixed(4)}`,
                isMin ? '  ✓ Mejor precisión de contorno' :
                isMax ? '  ✗ Mayor error de contorno' : ''
              ].filter(Boolean);
            }
          }
        }
      },
      scales: {
        x: {
          grid: { color: '#1E3A5F55' },
          ticks: { color: '#64748B', callback: v => v + ' mm' },
          title: { display: true, text: 'HD95 (mm) — menor es mejor', color: '#64748B' },
        },
        y: { grid: { display: false }, ticks: { color: '#94A3B8' } }
      }
    }
  });

  // Chart 3: Radar WT/TC/ET
  const ctxRadar = document.getElementById('chartRadar').getContext('2d');
  chartRadar = new Chart(ctxRadar, {
    type: 'radar',
    data: {
      labels: ['Dice WT', 'Dice TC', 'Dice ET'],
      datasets: LABELS_SHORT.map((lbl, i) => ({
        label: lbl,
        data: [DATA.WT[i], DATA.TC[i], DATA.ET[i]],
        borderColor: COLOR_LIST[i].main,
        backgroundColor: COLOR_LIST[i].bg,
        borderWidth: 2,
        pointBackgroundColor: COLOR_LIST[i].main,
        pointRadius: 4, pointHoverRadius: 6,
      }))
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      animation: { duration: 1200, easing: 'easeOutQuart', delay: 200 },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: '#64748B', boxWidth: 10, padding: 10, font: { size: 10 } }
        },
        tooltip: {
          backgroundColor: '#0D1424', borderColor: '#1E3A5F', borderWidth: 1,
          titleColor: '#E2E8F0', bodyColor: '#94A3B8', padding: 12,
        }
      },
      scales: {
        r: {
          min: 0.72, max: 0.96,
          grid: { color: '#1E3A5F66' },
          angleLines: { color: '#1E3A5F88' },
          pointLabels: { color: '#94A3B8', font: { size: 11 } },
          ticks: { color: '#475569', backdropColor: 'transparent', stepSize: 0.04, callback: v => v.toFixed(2) },
        }
      }
    }
  });

  // Chart 4: Drop WT→ET
  const ctxDrop = document.getElementById('chartDrop').getContext('2d');
  chartDrop = buildDropChart(ctxDrop);

  buildTable();
}

// ══════════════════════════════════════════════════════
// 5. CONCLUSIONES — Hallazgos animation
// ══════════════════════════════════════════════════════
function animateCounter(el, target, decimals, duration) {
  const start     = performance.now();
  const startVal  = 0;
  const isFloat   = decimals > 0;

  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    // ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = startVal + (target - startVal) * eased;
    el.textContent = isFloat ? current.toFixed(decimals) : Math.round(current);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function animateRing(svgEl, percent) {
  const circle = svgEl.querySelector('.ring-fill');
  if (!circle) return;
  const r   = parseFloat(circle.getAttribute('r'));
  const circ = 2 * Math.PI * r;
  circle.style.strokeDasharray  = `${circ}`;
  circle.style.strokeDashoffset = `${circ}`;
  setTimeout(() => {
    circle.style.strokeDashoffset = `${circ * (1 - percent / 100)}`;
  }, 200);
}

function animateHallazgos() {
  // Counters
  document.querySelectorAll('[data-count]').forEach(el => {
    const target   = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0');
    animateCounter(el, target, decimals, 1600);
  });
  // Rings
  document.querySelectorAll('[data-ring]').forEach(svg => {
    animateRing(svg, parseFloat(svg.dataset.ring));
  });
}

// ══════════════════════════════════════════════════════
// 6. TIMELINE — Intersection Observer entrance animation
// ══════════════════════════════════════════════════════
function animateTimeline() {
  const steps = document.querySelectorAll('.timeline-step');
  steps.forEach((step, idx) => {
    setTimeout(() => {
      step.classList.add('visible');
    }, idx * 220);
  });
}

// Re-trigger on revisit
const _origShowSection = showSection;

// ══════════════════════════════════════════════════════
// 7. SIMULADOR INTERACTIVO
// ══════════════════════════════════════════════════════
let chartSim;
let simArch = 'unet';

// Parámetros base para la simulación
const simBase = {
  unet:  { baseDice: 0.88, baseHD95: 7.0, colorDice: '#C084FC', colorHD95: '#F59E0B' },
  trans: { baseDice: 0.90, baseHD95: 4.5, colorDice: '#38BDF8', colorHD95: '#F59E0B' }
};

function initSimChart() {
  if (chartSim) return;

  const ctxSim = document.getElementById('chartSim').getContext('2d');
  chartSim = new Chart(ctxSim, {
    type: 'line',
    data: {
      labels: ['0', 'Época 10', 'Época 20', 'Época 30', 'Época 40', 'Final'],
      datasets: [
        {
          label: 'Dice WT (Proyectado)',
          data: [0.3, 0.5, 0.7, 0.8, 0.85, 0.901],
          borderColor: '#38BDF8',
          backgroundColor: '#38BDF822',
          borderWidth: 3,
          tension: 0.4,
          fill: true,
          yAxisID: 'y'
        },
        {
          label: 'HD95 mm (Proyectado)',
          data: [20, 15, 10, 8, 7, 6.15],
          borderColor: '#F59E0B',
          backgroundColor: 'transparent',
          borderWidth: 2,
          borderDash: [5, 5],
          tension: 0.4,
          yAxisID: 'y1'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { color: '#64748B', font: { family: "'JetBrains Mono', monospace", size: 10 } } },
        tooltip: {
          backgroundColor: '#0D1424', borderColor: '#1E3A5F', borderWidth: 1,
          titleColor: '#E2E8F0', bodyColor: '#94A3B8', padding: 12
        }
      },
      scales: {
        x: { grid: { color: '#1E3A5F40' }, ticks: { color: '#64748B' } },
        y: {
          type: 'linear', display: true, position: 'left',
          grid: { color: '#1E3A5F40' }, ticks: { color: '#38BDF8' },
          title: { display: true, text: 'Dice WT (Mayor es mejor)', color: '#38BDF8', font: {size: 10} },
          min: 0, max: 1
        },
        y1: {
          type: 'linear', display: true, position: 'right',
          grid: { drawOnChartArea: false }, ticks: { color: '#F59E0B' },
          title: { display: true, text: 'HD95 mm (Menor es mejor)', color: '#F59E0B', font: {size: 10} },
          min: 0, max: 25
        }
      }
    }
  });
  
  updateSimulator();
}

function setSimArch(arch, btnEl) {
  simArch = arch;
  document.querySelectorAll('.sim-btn').forEach(b => b.classList.remove('sim-btn-active'));
  btnEl.classList.add('sim-btn-active');
  
  // Cambiar colores base según arquitectura
  chartSim.data.datasets[0].borderColor = simBase[arch].colorDice;
  chartSim.data.datasets[0].backgroundColor = simBase[arch].colorDice + '22';
  document.getElementById('sim-live-dice').style.color = simBase[arch].colorDice;
  
  updateSimulator();
}

function updateSimulator() {
  const params = parseInt(document.getElementById('sim-params').value);
  const dataVol = parseInt(document.getElementById('sim-data').value);
  
  document.getElementById('sim-val-params').textContent = params + ' M';
  const dataLabels = ['Muy Escaso', 'Escaso', 'Medio', 'Abundante', 'Masivo'];
  document.getElementById('sim-val-data').textContent = dataLabels[dataVol - 1];

  const base = simBase[simArch];
  
  // Lógica de simulación simple
  // Más parámetros sube el Dice, pero si hay pocos datos (overfitting), el Dice final cae
  let diceBonus = (params / 150) * 0.05;
  let overfitPenalty = 0;
  if (params > 80 && dataVol < 3) overfitPenalty = 0.08; // Red grande, pocos datos = overfitting
  if (simArch === 'trans' && dataVol < 3) overfitPenalty += 0.05; // Transformers sufren más sin datos

  let finalDice = base.baseDice + diceBonus + (dataVol * 0.01) - overfitPenalty;
  if (finalDice > 0.98) finalDice = 0.98; // Límite teórico realista
  
  // HD95 mejora (baja) con más parámetros y datos, pero empeora con overfitting
  let finalHD95 = base.baseHD95 - (params / 150) * 1.5 - (dataVol * 0.5) + (overfitPenalty * 50);
  if (finalHD95 < 2.0) finalHD95 = 2.0;

  // Actualizar UI de texto
  document.getElementById('sim-live-dice').textContent = finalDice.toFixed(3);
  document.getElementById('sim-live-hd95').textContent = finalHD95.toFixed(2) + ' mm';
  
  if (overfitPenalty > 0) {
    document.getElementById('sim-live-dice').style.color = '#EF4444'; // Rojo si hay overfitting severo
    document.getElementById('sim-live-hd95').style.color = '#EF4444';
  } else {
    document.getElementById('sim-live-dice').style.color = base.colorDice;
    document.getElementById('sim-live-hd95').style.color = base.colorHD95;
  }

  // Generar curva simulada hasta el valor final
  const curveDice = [0.3, 0.45, 0.6 + (finalDice - 0.8)/2, finalDice - 0.05, finalDice - 0.01, finalDice];
  const curveHD95 = [22, 16, 12, finalHD95 + 4, finalHD95 + 1, finalHD95];
  
  // Si hay overfitting, la curva sube y luego cae (o el error baja y luego sube)
  if (overfitPenalty > 0) {
    curveDice[4] = curveDice[4] + 0.04; // Pico de validación
    curveHD95[4] = curveHD95[4] - 2;
  }

  chartSim.data.datasets[0].data = curveDice;
  chartSim.data.datasets[1].data = curveHD95;
  chartSim.update();
}

// Event Listeners para sliders
document.addEventListener('DOMContentLoaded', () => {
  const elParams = document.getElementById('sim-params');
  const elData = document.getElementById('sim-data');
  if(elParams) elParams.addEventListener('input', updateSimulator);
  if(elData) elData.addEventListener('input', updateSimulator);
});

// ══════════════════════════════════════════════════════
// 8. DOMContentLoaded bootstrap
// ══════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  // Default section is resumen — no action needed
});
