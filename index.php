<?php
$pageTitle = 'AI Anomaly Detector';
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= htmlspecialchars($pageTitle) ?></title>

  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Space+Mono:ital,wght@0,400;0,700;1,400&family=Syne:wght@400;600;700;800&display=swap" rel="stylesheet" />
  <script src="https://d3js.org/d3.v7.min.js"></script>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <nav class="navbar navbar-expand-lg" id="topNav">
    <div class="container-fluid px-4">
      <div class="navbar-brand d-flex align-items-center gap-3">
        <div class="brand-icon">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="32" height="32" rx="6" fill="var(--accent)" />
            <polyline points="4,22 10,14 15,18 20,8 28,16" stroke="#0a0a0a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
            <circle cx="20" cy="8" r="3" fill="#0a0a0a" />
          </svg>
        </div>
        <span class="brand-title">AI Anomaly Detector</span>
      </div>
      <div class="navbar-right d-flex align-items-center gap-3 ms-auto">
        <span class="nav-badge">BETA</span>
        <span class="nav-version">v1.0</span>
      </div>
    </div>
  </nav>

  <main class="container-fluid px-4 py-4">
    <div class="row g-4">
      <div class="col-lg-4 col-xl-3">
        <div class="lab-card mb-4">
          <div class="lab-card-header">
            <span class="card-label">01</span>
            <h6 class="card-title">Data Input</h6>
          </div>
          <div class="lab-card-body">
            <div class="field-group mb-4">
              <label class="field-label">Upload CSV / TXT</label>
              <div class="upload-zone" id="uploadZone">
                <input type="file" id="fileInput" accept=".csv,.txt" hidden />
                <div class="upload-inner" onclick="document.getElementById('fileInput').click()">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span id="uploadLabel">Drop file or click to browse</span>
                </div>
              </div>
              <p class="field-hint">Comma-separated or one value per line</p>
            </div>

            <div class="or-divider">
              <span>or paste values</span>
            </div>

            <div class="field-group mb-4">
              <label class="field-label" for="pasteArea">Paste Numeric Values</label>
              <textarea
                id="pasteArea"
                class="lab-textarea"
                rows="6"
                placeholder="e.g. 12, 15, 200, 13, 11, 14, 300, 12..."
              ></textarea>
              <p class="field-hint">Separate by commas, spaces, or newlines</p>
            </div>

            <div class="field-group mb-4">
              <label class="field-label" for="thresholdInput">
                Anomaly Threshold
                <span class="threshold-badge" id="thresholdDisplay">2.5 SD</span>
              </label>
              <input
                type="range"
                id="thresholdInput"
                class="lab-range"
                min="0.5"
                max="5"
                step="0.1"
                value="2.5"
              />
              <div class="range-labels">
                <span>Sensitive</span>
                <span>Strict</span>
              </div>
            </div>
          </div>
        </div>

        <div class="lab-card run-card mb-4">
          <div class="lab-card-body text-center">
            <button id="runBtn" class="run-button w-100">
              <span class="run-btn-text">Run Detection</span>
              <span class="run-btn-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </span>
              <span class="run-btn-loader" hidden>
                <span class="spinner-dot"></span>
                <span class="spinner-dot"></span>
                <span class="spinner-dot"></span>
              </span>
            </button>
            <button id="clearBtn" class="clear-button w-100 mt-2">Clear All</button>
          </div>
        </div>

        <div class="lab-card result-card" id="resultCard">
          <div class="lab-card-header">
            <span class="card-label">02</span>
            <h6 class="card-title">Result Summary</h6>
          </div>
          <div class="lab-card-body">
            <div class="stat-row stat-row-expanded">
              <div class="stat-box">
                <span class="stat-value" id="statTotal">-</span>
                <span class="stat-label">Total Points</span>
              </div>
              <div class="stat-box anomaly-stat">
                <span class="stat-value" id="statAnomalies">-</span>
                <span class="stat-label">Anomalies</span>
              </div>
              <div class="stat-box">
                <span class="stat-value" id="statMean">-</span>
                <span class="stat-label">Mean</span>
              </div>
              <div class="stat-box">
                <span class="stat-value" id="statStd">-</span>
                <span class="stat-label">Std. Dev.</span>
              </div>
              <div class="stat-box">
                <span class="stat-value" id="statThreshold">-</span>
                <span class="stat-label">Threshold</span>
              </div>
            </div>
            <div id="anomalyList" class="anomaly-list mt-3" hidden></div>
          </div>
        </div>
      </div>

      <div class="col-lg-8 col-xl-9">
        <div class="lab-card chart-card h-100">
          <div class="lab-card-header">
            <span class="card-label">03</span>
            <h6 class="card-title">Visualization</h6>
            <div class="chart-legend ms-auto">
              <span class="legend-dot normal"></span><span class="legend-text">Normal</span>
              <span class="legend-dot anomaly"></span><span class="legend-text">Anomaly</span>
            </div>
          </div>
          <div class="lab-card-body chart-body">
            <div id="chart">
              <div class="chart-empty-state" id="chartEmptyState">
                <div class="empty-icon">
                  <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                  </svg>
                </div>
                <p class="empty-title">No data loaded yet</p>
                <p class="empty-sub">Upload a file or paste values, then hit <strong>Run Detection</strong></p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>

  <div class="toast-stack" id="toastStack"></div>

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
  <script src="app.js"></script>
</body>
</html>
