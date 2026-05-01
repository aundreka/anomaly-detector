'use strict';

const state = {
  rawData: [],
  response: null,
  threshold: 2.5,
  algorithm: 'zscore',
  isLoading: false,
};

const fileInput = document.getElementById('fileInput');
const uploadZone = document.getElementById('uploadZone');
const uploadLabel = document.getElementById('uploadLabel');
const pasteArea = document.getElementById('pasteArea');
const thresholdInput = document.getElementById('thresholdInput');
const thresholdDisplay = document.getElementById('thresholdDisplay');
const runBtn = document.getElementById('runBtn');
const clearBtn = document.getElementById('clearBtn');
const statTotal = document.getElementById('statTotal');
const statAnomalies = document.getElementById('statAnomalies');
const statMean = document.getElementById('statMean');
const statStd = document.getElementById('statStd');
const statThreshold = document.getElementById('statThreshold');
const anomalyList = document.getElementById('anomalyList');
const chartContainer = document.getElementById('chart');
const chartEmptyState = document.getElementById('chartEmptyState');

let resizeTimer;
let thresholdRequestTimer;

thresholdInput.addEventListener('input', () => {
  state.threshold = parseFloat(thresholdInput.value);
  thresholdDisplay.textContent = `${state.threshold.toFixed(1)} SD`;

  clearTimeout(thresholdRequestTimer);
  thresholdRequestTimer = window.setTimeout(() => {
    if (state.rawData.length >= 3 && !state.isLoading) {
      runDetection();
    }
  }, 180);
});

fileInput.addEventListener('change', (event) => {
  const [file] = event.target.files;
  if (file) {
    handleFile(file);
  }
});

uploadZone.addEventListener('dragover', (event) => {
  event.preventDefault();
  uploadZone.classList.add('drag-over');
});

uploadZone.addEventListener('dragleave', () => {
  uploadZone.classList.remove('drag-over');
});

uploadZone.addEventListener('drop', (event) => {
  event.preventDefault();
  uploadZone.classList.remove('drag-over');
  const [file] = event.dataTransfer.files;
  if (file) {
    handleFile(file);
  }
});

runBtn.addEventListener('click', runDetection);
clearBtn.addEventListener('click', clearAll);

function handleFile(file) {
  const allowed = ['text/csv', 'text/plain', 'application/csv'];
  if (!allowed.includes(file.type) && !file.name.match(/\.(csv|txt)$/i)) {
    showToast('Only .csv or .txt files are supported.', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    pasteArea.value = event.target.result;
    uploadLabel.textContent = `Loaded: ${file.name}`;
    uploadZone.classList.add('has-file');
    showToast(`Loaded ${file.name}`, 'success');
  };
  reader.readAsText(file);
}

function parseValues(raw) {
  return raw
    .replace(/[\s;]+/g, ',')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => parseFloat(value))
    .filter((value) => !Number.isNaN(value));
}

async function runDetection() {
  const raw = pasteArea.value.trim();
  if (!raw) {
    showToast('Paste or upload some data first.', 'error');
    return;
  }

  const values = parseValues(raw);
  if (values.length < 3) {
    showToast('Need at least 3 numeric values.', 'error');
    return;
  }

  state.rawData = values;
  setLoading(true);

  try {
    const payload = new FormData();
    payload.append('data', JSON.stringify(values));
    payload.append('threshold', String(state.threshold));
    payload.append('algorithm', state.algorithm);

    const response = await fetch('detect.php', {
      method: 'POST',
      body: payload,
    });

    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('The server returned an unreadable response.');
    }

    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Detection failed.');
    }

    state.response = result;
    updateStats(result);
    renderChart(result);

    const anomalyCount = result.results.filter((point) => point.anomaly).length;
    showToast(`Detection complete: ${anomalyCount} anomalies found.`, 'success');
  } catch (error) {
    showToast(error.message || 'Something went wrong while analyzing your data.', 'error');
  } finally {
    setLoading(false);
  }
}

function updateStats(result) {
  const anomalies = result.results.filter((point) => point.anomaly);

  statTotal.textContent = String(result.originalData.length);
  statAnomalies.textContent = String(anomalies.length);
  statMean.textContent = formatNumber(result.mean);
  statStd.textContent = formatNumber(result.standardDeviation);
  statThreshold.textContent = `${result.threshold.toFixed(1)} SD`;

  anomalyList.innerHTML = '';
  if (!anomalies.length) {
    anomalyList.setAttribute('hidden', '');
    return;
  }

  anomalyList.removeAttribute('hidden');
  anomalies.forEach((point, index) => {
    const item = document.createElement('div');
    item.className = 'anomaly-item';
    item.style.animationDelay = `${index * 40}ms`;
    item.innerHTML = `
      <span class="anomaly-index">#${point.index}</span>
      <span class="anomaly-value">${formatNumber(point.value)}</span>
      <span class="anomaly-sigma">z ${formatSigned(point.z)}</span>
    `;
    anomalyList.appendChild(item);
  });
}

function renderChart(result) {
  d3.select('#chart svg').remove();
  d3.select('.d3-tooltip').remove();

  if (chartEmptyState) {
    chartEmptyState.style.display = 'none';
  }

  const points = result.results;
  const containerRect = chartContainer.getBoundingClientRect();
  const width = Math.max(containerRect.width || 720, 400);
  const height = Math.max(containerRect.height || 460, 320);
  const margin = { top: 72, right: 24, bottom: 56, left: 64 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const values = points.map((point) => point.value);
  const minValue = d3.min(values);
  const maxValue = d3.max(values);
  const padding = (maxValue - minValue) * 0.18 || 1;

  const xScale = d3.scaleLinear()
    .domain([0, Math.max(points.length - 1, 1)])
    .range([0, innerWidth]);

  const yScale = d3.scaleLinear()
    .domain([minValue - padding, maxValue + padding])
    .nice()
    .range([innerHeight, 0]);

  const svg = d3.select('#chart')
    .append('svg')
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', `0 0 ${width} ${height}`);

  svg.append('text')
    .attr('class', 'chart-title')
    .attr('x', margin.left)
    .attr('y', 28)
    .text('Anomaly Detection Results');

  svg.append('text')
    .attr('class', 'chart-subtitle')
    .attr('x', margin.left)
    .attr('y', 48)
    .text(`Z-score threshold: ${result.threshold.toFixed(1)} SD`);

  const plot = svg.append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`);

  plot.append('g')
    .attr('class', 'chart-grid')
    .call(d3.axisLeft(yScale).ticks(6).tickSize(-innerWidth).tickFormat(''));

  plot.append('g')
    .attr('class', 'chart-axis')
    .attr('transform', `translate(0, ${innerHeight})`)
    .call(d3.axisBottom(xScale).ticks(Math.min(points.length, 10)).tickFormat((value) => `#${value}`));

  plot.append('g')
    .attr('class', 'chart-axis')
    .call(d3.axisLeft(yScale).ticks(6));

  plot.append('text')
    .attr('class', 'axis-label')
    .attr('x', innerWidth / 2)
    .attr('y', innerHeight + 42)
    .attr('text-anchor', 'middle')
    .text('Data Point Index');

  plot.append('text')
    .attr('class', 'axis-label')
    .attr('transform', 'rotate(-90)')
    .attr('x', -innerHeight / 2)
    .attr('y', -46)
    .attr('text-anchor', 'middle')
    .text('Value');

  const line = d3.line()
    .x((point) => xScale(point.index))
    .y((point) => yScale(point.value))
    .curve(d3.curveMonotoneX);

  plot.append('path')
    .datum(points)
    .attr('class', 'data-line')
    .attr('d', line);

  const mean = result.mean;
  const std = result.standardDeviation;
  const upperThreshold = mean + result.threshold * std;
  const lowerThreshold = mean - result.threshold * std;

  plot.append('line')
    .attr('class', 'mean-line')
    .attr('x1', 0)
    .attr('x2', innerWidth)
    .attr('y1', yScale(mean))
    .attr('y2', yScale(mean));

  renderThresholdLine(plot, yScale, innerWidth, upperThreshold, `+${result.threshold.toFixed(1)} SD`);
  renderThresholdLine(plot, yScale, innerWidth, lowerThreshold, `-${result.threshold.toFixed(1)} SD`);

  const tooltip = d3.select('#chart')
    .append('div')
    .attr('class', 'd3-tooltip');

  const dots = plot.selectAll('.data-point')
    .data(points)
    .join('circle')
    .attr('class', (point) => point.anomaly ? 'dot-anomaly' : 'dot-normal')
    .attr('cx', (point) => xScale(point.index))
    .attr('cy', (point) => yScale(point.value))
    .attr('r', (point) => point.anomaly ? 7 : 5)
    .style('opacity', 0);

  dots.transition()
    .delay((_, index) => index * 18)
    .duration(220)
    .style('opacity', 1);

  dots
    .on('mouseover', function onMouseOver(event, point) {
      d3.select(this)
        .raise()
        .transition()
        .duration(120)
        .attr('r', point.anomaly ? 10 : 8);

      tooltip
        .classed('visible', true)
        .html(`
          <div class="tooltip-index">Point #${point.index}</div>
          <div class="tooltip-value">${formatNumber(point.value)}</div>
          <div class="tooltip-sigma">z-score: ${formatSigned(point.z)}</div>
          <div class="tooltip-tag ${point.anomaly ? 'anomaly' : 'normal'}">
            ${point.anomaly ? 'Anomaly' : 'Normal'}
          </div>
        `);
    })
    .on('mousemove', (event) => {
      const [mouseX, mouseY] = d3.pointer(event, chartContainer);
      tooltip
        .style('left', `${mouseX + 14}px`)
        .style('top', `${mouseY - 16}px`);
    })
    .on('mouseleave', function onMouseLeave(event, point) {
      d3.select(this)
        .transition()
        .duration(120)
        .attr('r', point.anomaly ? 7 : 5);
      tooltip.classed('visible', false);
    });
}

function renderThresholdLine(plot, yScale, width, value, label) {
  const y = yScale(value);
  if (!Number.isFinite(y)) {
    return;
  }

  plot.append('line')
    .attr('class', 'threshold-line')
    .attr('x1', 0)
    .attr('x2', width)
    .attr('y1', y)
    .attr('y2', y);

  plot.append('text')
    .attr('class', 'threshold-label')
    .attr('x', width - 4)
    .attr('y', y - 6)
    .attr('text-anchor', 'end')
    .text(label);
}

function clearAll() {
  pasteArea.value = '';
  fileInput.value = '';
  uploadLabel.textContent = 'Drop file or click to browse';
  uploadZone.classList.remove('has-file');

  state.rawData = [];
  state.response = null;

  statTotal.textContent = '-';
  statAnomalies.textContent = '-';
  statMean.textContent = '-';
  statStd.textContent = '-';
  statThreshold.textContent = '-';

  anomalyList.innerHTML = '';
  anomalyList.setAttribute('hidden', '');

  d3.select('#chart svg').remove();
  d3.select('.d3-tooltip').remove();

  if (chartEmptyState) {
    chartEmptyState.style.display = '';
  }
}

function setLoading(isLoading) {
  state.isLoading = isLoading;
  runBtn.disabled = isLoading;
  thresholdInput.disabled = isLoading;
  runBtn.querySelector('.run-btn-text').hidden = isLoading;
  runBtn.querySelector('.run-btn-icon').hidden = isLoading;
  runBtn.querySelector('.run-btn-loader').hidden = !isLoading;
}

function showToast(message, type = 'info') {
  const stack = document.getElementById('toastStack');
  const toast = document.createElement('div');
  toast.className = `toast-msg ${type}`;
  toast.textContent = message;
  stack.appendChild(toast);

  window.setTimeout(() => {
    toast.style.animation = 'toastOut 0.3s ease forwards';
    window.setTimeout(() => toast.remove(), 300);
  }, 3200);
}

function formatNumber(value) {
  return Number(value).toFixed(2);
}

function formatSigned(value) {
  return Number(value) >= 0
    ? `+${Number(value).toFixed(2)}`
    : Number(value).toFixed(2);
}

window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    if (state.response) {
      renderChart(state.response);
    }
  }, 200);
});
