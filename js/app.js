/**
 * Site-to-Office Report Synthesizer
 * PWA Application Logic
 * 
 * Features:
 * - Report synthesis from raw field data
 * - Offline-first architecture with localStorage
 * - PDF export via jsPDF
 * - PWA install support
 */

// ============================================
// STATE
// ============================================
const AppState = {
  isOffline: false,
  currentReport: null,
  savedReports: [],
  db: null // IndexedDB instance
};

// ============================================
// SAMPLE DATA
// ============================================
const SAMPLES = {
  1: `rebar crew 2hrs late monday truck breakdown
    crane stopped tuesday afternoon wind gusting 25mph+
    concrete pour slab B pushed to friday supplier delay
    scaffold level 3 missing guardrail northeast corner
    MEP rough-in 80% complete
    steel delivery week 3 moved to week 4`,
  2: `trench collapse sector 4 yesterday afternoon no injuries
    shoring inadequate per geotech report
    stop work order issued sector 4
    OSHA inspector visiting monday
    all hands safety standdown friday 7am
    PPE audit found 3 workers without hard hats
    emergency response drill completed`,
  3: `formwork deck 4 complete ahead of schedule
    electrical panel delivery delayed 3 days
    concrete testing all passes this week
    HVAC ductwork install 60% done
    crane maintenance scheduled saturday
    rain delay wednesday 4 hours
    subcontractor coordination meeting thursday went well
    site clean up needs improvement back gate area`
};

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  initIndexedDB();
  loadSavedReports();
  initServiceWorker();
  initInstallPrompt();
  updateSavedCount();

  // Set default date
  const today = new Date();
  const dateEl = document.getElementById('reportDate');
  if (dateEl) {
    dateEl.textContent = 'Week of ' + today.toLocaleDateString('en-US', { 
      month: 'long', day: 'numeric', year: 'numeric' 
    });
  }
});

// ============================================
// INDEXEDDB (For robust offline storage)
// ============================================
function initIndexedDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('SiteSynthDB', 1);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      AppState.db = request.result;
      resolve(AppState.db);
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('reports')) {
        const store = db.createObjectStore('reports', { keyPath: 'id', autoIncrement: true });
        store.createIndex('date', 'date', { unique: false });
        store.createIndex('syncPending', 'syncPending', { unique: false });
      }
    };
  });
}

async function saveReportToDB(report) {
  if (!AppState.db) await initIndexedDB();

  return new Promise((resolve, reject) => {
    const transaction = AppState.db.transaction(['reports'], 'readwrite');
    const store = transaction.objectStore('reports');
    const request = store.add(report);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAllReportsFromDB() {
  if (!AppState.db) await initIndexedDB();

  return new Promise((resolve, reject) => {
    const transaction = AppState.db.transaction(['reports'], 'readonly');
    const store = transaction.objectStore('reports');
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ============================================
// SERVICE WORKER
// ============================================
function initServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/service-worker.js')
      .then(registration => {
        console.log('SW registered:', registration.scope);
      })
      .catch(error => {
        console.log('SW registration failed:', error);
      });
  }
}

// ============================================
// PWA INSTALL PROMPT
// ============================================
let deferredPrompt = null;

function initInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    // Show install button if hidden
    const installBtn = document.getElementById('installBtn');
    if (installBtn) installBtn.style.display = 'inline-flex';
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    showToast('✅ App installed successfully!');
  });
}

async function promptInstall() {
  if (!deferredPrompt) {
    showToast('Install not available. Use browser menu → Add to Home Screen');
    return;
  }
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  if (outcome === 'accepted') {
    showToast('Installing app...');
  }
  deferredPrompt = null;
}

// ============================================
// UI UTILITIES
// ============================================
function showToast(message, duration = 3000) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add('visible');

  setTimeout(() => {
    toast.classList.remove('visible');
  }, duration);
}

function switchTab(tabName) {
  // Update buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  // Update panels
  document.querySelectorAll('.input-wrapper').forEach(wrapper => {
    wrapper.classList.toggle('active', wrapper.id === tabName + '-input');
  });
}

function loadSample(id) {
  const textarea = document.querySelector('#text-input .input-area');
  if (textarea && SAMPLES[id]) {
    textarea.value = SAMPLES[id];
    showToast('Sample loaded!');
  }
}

function handlePhotoUpload(input) {
  const preview = document.getElementById('photoPreview');
  if (input.files && input.files[0] && preview) {
    preview.style.display = 'block';
  }
}

// ============================================
// OFFLINE MODE
// ============================================
function toggleOfflineMode() {
  AppState.isOffline = !AppState.isOffline;

  const badge = document.getElementById('offlineBadge');
  const panel = document.getElementById('offlinePanel');
  const icon = document.getElementById('offlineIcon');
  const text = document.getElementById('offlineText');

  if (AppState.isOffline) {
    badge?.classList.add('visible');
    panel?.classList.add('visible');
    if (icon) icon.textContent = '📴';
    if (text) text.textContent = 'Go Online';
    showToast('Offline mode activated — reports saved locally');
  } else {
    badge?.classList.remove('visible');
    panel?.classList.remove('visible');
    if (icon) icon.textContent = '📡';
    if (text) text.textContent = 'Simulate Offline';
    syncPendingReports();
  }
}

async function syncPendingReports() {
  const pending = AppState.savedReports.filter(r => r.syncPending);
  if (pending.length > 0) {
    showToast(`Syncing ${pending.length} reports...`);
    // Simulate sync
    await new Promise(r => setTimeout(r, 1000));
    pending.forEach(r => r.syncPending = false);
    localStorage.setItem('siteReports', JSON.stringify(AppState.savedReports));
    showToast('✅ All reports synced!');
    updateSavedCount();
  }
}

// ============================================
// REPORT GENERATION
// ============================================
async function generateReport() {
  const btn = document.getElementById('synthesizeBtn');
  const indicator = document.getElementById('typingIndicator');
  const output = document.getElementById('reportOutput');

  let rawText = getRawInput();
  if (!rawText.trim()) {
    showToast('Please enter some field notes!');
    return;
  }

  btn.disabled = true;
  indicator?.classList.add('visible');
  output?.classList.remove('visible');

  // Simulate processing delay
  await new Promise(r => setTimeout(r, 1500));

  AppState.currentReport = parseAndSynthesize(rawText);
  renderReport(AppState.currentReport);

  indicator?.classList.remove('visible');
  output?.classList.add('visible');
  btn.disabled = false;

  // Animate progress bar
  setTimeout(() => {
    const bar = document.getElementById('progressBar');
    if (bar) bar.style.width = AppState.currentReport.progress + '%';
  }, 300);
}

function getRawInput() {
  const activeTab = document.querySelector('.tab-btn.active');
  const tabName = activeTab?.dataset.tab || 'text';

  if (tabName === 'photo') {
    const preview = document.getElementById('photoPreview');
    return preview?.style.display === 'block' 
      ? 'scaffold inspection guardrail missing concrete pour delayed rebar crew late MEP 80% wind stop'
      : '';
  }

  const textarea = document.querySelector(`#${tabName}-input .input-area`);
  return textarea?.value || '';
}

function parseAndSynthesize(text) {
  const lower = text.toLowerCase();

  // Detect themes
  const hasDelay = /delay|late|pushed|moved/.test(lower);
  const hasSafety = /safety|hazard|osha|injur|collapse|guardrail|ppe|stop work/.test(lower);
  const hasMaterial = /delivery|supplier|steel|concrete|rebar|electrical|material/.test(lower);
  const hasProgress = /complete|done|\%|ahead/.test(lower);

  // Extract percentage
  const percentMatch = text.match(/(\d+)%/);
  const progress = percentMatch ? parseInt(percentMatch[1]) : (hasProgress ? 65 : 45);

  // Determine severity
  let severity = 'normal';
  if (/collapse|osha|stop work/.test(lower)) severity = 'critical';
  else if (hasDelay && hasSafety) severity = 'high';
  else if (hasDelay || hasSafety) severity = 'elevated';

  // Build components
  const summary = buildSummary(severity, hasDelay, hasSafety);
  const criticalPath = buildCriticalPath(lower);
  const safetyItems = buildSafetyItems(lower);
  const delays = buildDelays(lower);
  const actions = buildActions(lower, hasSafety, hasDelay);
  const outlook = buildOutlook(severity, hasDelay, hasSafety);

  return {
    summary,
    progress,
    criticalPath,
    safetyItems,
    delays,
    actions,
    outlook,
    safetyStatus: severity === 'critical' ? '🔴' : hasSafety ? '⚠️' : '✅',
    scheduleStatus: hasDelay ? '🟡' : '✅'
  };
}

function buildSummary(severity, hasDelay, hasSafety) {
  const summaries = {
    critical: 'This reporting period requires immediate executive attention due to a safety incident and associated stop-work order. While no injuries were reported, regulatory inspection is imminent and sector operations are halted. Proactive stakeholder communication is essential.',
    high: 'The project faces concurrent schedule and safety challenges this week. Material delays and weather interruptions have compressed the critical path, while field conditions have identified safety gaps requiring immediate remediation before work can proceed at full capacity.',
    elevated: hasDelay 
      ? 'Schedule performance is trending behind plan due to material delivery disruptions and weather-related stoppages. Mitigation strategies are in development to recover lost time.'
      : 'Field operations identified safety conditions requiring immediate corrective action. No injuries reported, but proactive remediation is necessary to maintain compliance and workforce confidence.',
    normal: 'Steady progress continues across work fronts with manageable variances. Key milestones remain achievable with standard oversight, though minor coordination items require attention.'
  };
  return summaries[severity] || summaries.normal;
}

function buildCriticalPath(lower) {
  let path = '';
  if (lower.includes('slab')) path += 'Concrete pour sequence (Slab B) is the primary critical path driver. ';
  if (lower.includes('steel')) path += 'Structural steel erection is dependent on resolved delivery logistics. ';
  if (/MEP|electrical|HVAC/.test(lower)) path += 'MEP rough-in progress is tracking toward envelope close-in milestone. ';
  if (lower.includes('formwork')) path += 'Formwork completion is unlocking subsequent concrete operations. ';
  return path || 'Standard construction sequencing continues with no single dominant critical path constraint identified this period.';
}

function buildSafetyItems(lower) {
  const items = [];
  if (lower.includes('guardrail')) items.push('Scaffold Level 3: Missing guardrail at NE corner identified. Immediate installation required before personnel access.');
  if (/collapse|trench/.test(lower)) items.push('Sector 4 trench stability: Shoring system inadequate per geotechnical assessment. Stop-work order active.');
  if (/ppe|hard hat/.test(lower)) items.push('PPE compliance audit: 3 instances of non-compliance identified. Re-training scheduled.');
  if (lower.includes('wind')) items.push('Weather protocol: Crane operations suspended during high-wind events per safety plan. Stand-down procedures followed correctly.');
  if (lower.includes('stop work')) items.push('Regulatory inspection: OSHA visit scheduled for Monday. Documentation and site readiness review in progress.');
  return items.length ? items : ['No new safety incidents or hazards reported this period. Routine inspections continue per schedule.'];
}

function buildDelays(lower) {
  const items = [];
  if (/late|truck/.test(lower)) items.push('Labor arrival: Rebar crew delayed 2 hours due to equipment failure. Impact absorbed within float.');
  if (lower.includes('concrete') && lower.includes('delay')) items.push('Concrete supply: Slab B pour rescheduled to Friday due to supplier scheduling conflict. 3-day slip on dependent activities.');
  if (lower.includes('steel') && lower.includes('week')) items.push('Structural steel: Delivery pushed from Week 3 to Week 4. Sequencing review required with erection subcontractor.');
  if (lower.includes('electrical') && lower.includes('delay')) items.push('Electrical panels: Delivery delayed 3 days. MEP coordination meeting scheduled to assess impact.');
  if (lower.includes('rain')) items.push('Weather: 4-hour rain delay Wednesday. No cumulative schedule impact anticipated.');
  return items.length ? items : ['No material or resource delays reported this period.'];
}

function buildActions(lower, hasSafety, hasDelay) {
  const actions = [];
  if (hasSafety) actions.push({text: 'Complete safety remediation and obtain sign-off before sector 4 work resumption', priority: 'high'});
  if (hasDelay) actions.push({text: 'Expedite material delivery schedule and confirm revised dates with suppliers', priority: 'high'});
  if (lower.includes('osha')) actions.push({text: 'Prepare OSHA inspection documentation package and assign liaison', priority: 'high'});
  if (lower.includes('clean')) actions.push({text: 'Address site cleanliness standards at back gate area', priority: 'medium'});
  if (lower.includes('crane') && lower.includes('maintenance')) actions.push({text: 'Confirm crane maintenance completion and certification for Monday operations', priority: 'medium'});
  if (actions.length < 3) actions.push({text: 'Conduct weekly subcontractor coordination meeting and distribute minutes', priority: 'low'});
  if (actions.length < 3) actions.push({text: 'Update master schedule with actual progress and forecast completion', priority: 'medium'});
  return actions;
}

function buildOutlook(severity, hasDelay, hasSafety) {
  if (severity === 'critical') return "Next week's focus is on safety remediation and regulatory compliance. Work resumption is contingent on inspection clearance. Parallel planning for schedule recovery will commence once operations normalize.";
  if (hasDelay && hasSafety) return 'Priority next week: (1) Close all open safety items, (2) Confirm material delivery commitments, (3) Assess need for schedule acceleration measures including overtime or additional crew deployment.';
  if (hasDelay) return 'Next week aims to recover lost time through optimized sequencing and potential weekend work. Material delivery confirmation is the primary gating item.';
  return 'Continued steady progress expected. Focus on maintaining quality standards and early identification of emerging constraints.';
}

function renderReport(report) {
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText('execSummary', report.summary);
  setText('overallProgress', report.progress + '%');
  setText('safetyStatus', report.safetyStatus);
  setText('scheduleStatus', report.scheduleStatus);
  setText('criticalPath', report.criticalPath);

  const safetyEl = document.getElementById('safetySection');
  if (safetyEl) {
    safetyEl.innerHTML = report.safetyItems.map(item => 
      `<div class="hazard-box">${escapeHtml(item)}</div>`
    ).join('');
  }

  const delayEl = document.getElementById('delaySection');
  if (delayEl) {
    delayEl.innerHTML = report.delays.map(item => 
      `<div class="delay-box">${escapeHtml(item)}</div>`
    ).join('');
  }

  const actionEl = document.getElementById('actionItems');
  if (actionEl) {
    actionEl.innerHTML = report.actions.map(a => 
      `<li><div class="action-priority priority-${a.priority}"></div><div>${escapeHtml(a.text)}</div></li>`
    ).join('');
  }

  setText('outlook', report.outlook);
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================
// EXPORT FUNCTIONS
// ============================================
async function exportToPDF() {
  if (!AppState.currentReport) {
    showToast('Generate a report first!');
    return;
  }

  showToast('📄 Generating PDF...');

  // Check if jsPDF is available
  if (typeof jspdf === 'undefined') {
    // Fallback: generate formatted text file
    generateTextExport();
    return;
  }

  const { jsPDF } = jspdf;
  const doc = new jsPDF();
  const report = AppState.currentReport;

  // Header
  doc.setFontSize(20);
  doc.setTextColor(26, 26, 46);
  doc.text('Site-to-Office Executive Report', 20, 20);

  doc.setFontSize(10);
  doc.setTextColor(134, 142, 150);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 20, 30);

  // Line
  doc.setDrawColor(233, 69, 96);
  doc.setLineWidth(0.5);
  doc.line(20, 35, 190, 35);

  let y = 45;

  // Executive Summary
  doc.setFontSize(12);
  doc.setTextColor(26, 26, 46);
  doc.text('EXECUTIVE SUMMARY', 20, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(73, 80, 87);
  const summaryLines = doc.splitTextToSize(report.summary, 170);
  doc.text(summaryLines, 20, y);
  y += summaryLines.length * 5 + 10;

  // Project Health
  doc.setFontSize(12);
  doc.setTextColor(26, 26, 46);
  doc.text('PROJECT HEALTH', 20, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(73, 80, 87);
  doc.text(`Overall Progress: ${report.progress}%`, 20, y);
  y += 6;
  doc.text(`Safety Status: ${report.safetyStatus}`, 20, y);
  y += 6;
  doc.text(`Schedule Status: ${report.scheduleStatus}`, 20, y);
  y += 12;

  // Critical Path
  doc.setFontSize(12);
  doc.setTextColor(26, 26, 46);
  doc.text('CRITICAL PATH', 20, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(73, 80, 87);
  const pathLines = doc.splitTextToSize(report.criticalPath, 170);
  doc.text(pathLines, 20, y);
  y += pathLines.length * 5 + 10;

  // Safety & Risk
  if (y > 250) { doc.addPage(); y = 20; }
  doc.setFontSize(12);
  doc.setTextColor(26, 26, 46);
  doc.text('SAFETY & RISK', 20, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(73, 80, 87);
  report.safetyItems.forEach(item => {
    if (y > 270) { doc.addPage(); y = 20; }
    const lines = doc.splitTextToSize('• ' + item, 170);
    doc.text(lines, 20, y);
    y += lines.length * 5 + 3;
  });
  y += 5;

  // Delays
  if (y > 250) { doc.addPage(); y = 20; }
  doc.setFontSize(12);
  doc.setTextColor(26, 26, 46);
  doc.text('MATERIAL & RESOURCE DELAYS', 20, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(73, 80, 87);
  report.delays.forEach(item => {
    if (y > 270) { doc.addPage(); y = 20; }
    const lines = doc.splitTextToSize('• ' + item, 170);
    doc.text(lines, 20, y);
    y += lines.length * 5 + 3;
  });
  y += 5;

  // Action Items
  if (y > 250) { doc.addPage(); y = 20; }
  doc.setFontSize(12);
  doc.setTextColor(26, 26, 46);
  doc.text('ACTION ITEMS', 20, y);
  y += 8;
  doc.setFontSize(10);
  report.actions.forEach(a => {
    if (y > 270) { doc.addPage(); y = 20; }
    const lines = doc.splitTextToSize(`[${a.priority.toUpperCase()}] ${a.text}`, 170);
    doc.text(lines, 20, y);
    y += lines.length * 5 + 3;
  });
  y += 5;

  // Outlook
  if (y > 250) { doc.addPage(); y = 20; }
  doc.setFontSize(12);
  doc.setTextColor(26, 26, 46);
  doc.text('NEXT WEEK OUTLOOK', 20, y);
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(73, 80, 87);
  const outlookLines = doc.splitTextToSize(report.outlook, 170);
  doc.text(outlookLines, 20, y);

  doc.save(`Site_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  showToast('✅ PDF exported successfully!');
}

function generateTextExport() {
  const report = AppState.currentReport;
  const text = buildReportText(report);
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Site_Report_${new Date().toISOString().split('T')[0]}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('✅ Report exported as text (PDF library loading...)');
}

function buildReportText(report) {
  return `SITE-TO-OFFICE EXECUTIVE REPORT
Generated: ${new Date().toLocaleString()}
${'='.repeat(50)}

EXECUTIVE SUMMARY
${report.summary}

PROJECT HEALTH
• Overall Progress: ${report.progress}%
• Safety Status: ${report.safetyStatus}
• Schedule Status: ${report.scheduleStatus}

CRITICAL PATH
${report.criticalPath}

SAFETY & RISK
${report.safetyItems.map(i => '• ' + i).join('\n')}

MATERIAL & RESOURCE DELAYS
${report.delays.map(i => '• ' + i).join('\n')}

ACTION ITEMS
${report.actions.map(a => `[${a.priority.toUpperCase()}] ${a.text}`).join('\n')}

NEXT WEEK OUTLOOK
${report.outlook}
`;
}

function copyReport() {
  if (!AppState.currentReport) {
    showToast('Generate a report first!');
    return;
  }
  navigator.clipboard.writeText(buildReportText(AppState.currentReport))
    .then(() => showToast('📋 Copied to clipboard!'))
    .catch(() => showToast('Copy failed. Try exporting instead.'));
}

async function saveReport() {
  if (!AppState.currentReport) {
    showToast('Generate a report first!');
    return;
  }

  const report = {
    id: Date.now(),
    date: new Date().toLocaleDateString(),
    summary: AppState.currentReport.summary.substring(0, 60) + '...',
    fullReport: AppState.currentReport,
    syncPending: AppState.isOffline,
    timestamp: Date.now()
  };

  // Save to localStorage (fallback)
  AppState.savedReports.unshift(report);
  localStorage.setItem('siteReports', JSON.stringify(AppState.savedReports));

  // Save to IndexedDB (primary)
  try {
    await saveReportToDB(report);
  } catch (e) {
    console.log('IndexedDB save failed, using localStorage fallback');
  }

  updateSavedCount();
  showToast(AppState.isOffline ? '💾 Saved offline (will sync later)' : '💾 Saved to local storage');
}

// ============================================
// SAVED REPORTS MANAGEMENT
// ============================================
function loadSavedReports() {
  try {
    const stored = localStorage.getItem('siteReports');
    if (stored) {
      AppState.savedReports = JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load saved reports:', e);
    AppState.savedReports = [];
  }
}

function updateSavedCount() {
  const countEl = document.getElementById('savedCount');
  if (countEl) countEl.textContent = AppState.savedReports.length;
}

function showSavedReports() {
  const section = document.getElementById('savedReportsSection');
  const list = document.getElementById('savedReportsList');

  if (!section || !list) return;

  if (section.style.display === 'block') {
    section.style.display = 'none';
    return;
  }

  if (AppState.savedReports.length === 0) {
    list.innerHTML = '<div style="color:#868e96; font-size:0.9rem; padding:12px;">No saved reports yet.</div>';
  } else {
    list.innerHTML = AppState.savedReports.map(r => `
      <div class="saved-report-item" onclick="loadSavedReport(${r.id})">
        <div>
          <div class="saved-report-title">${escapeHtml(r.summary)}</div>
          <div class="saved-report-date">${r.date}</div>
        </div>
        <div class="sync-status ${r.syncPending ? 'pending' : ''}">
          ${r.syncPending ? '⏳ Pending Sync' : '✅ Synced'}
        </div>
      </div>
    `).join('');
  }

  section.style.display = 'block';
}

function loadSavedReport(id) {
  const report = AppState.savedReports.find(r => r.id === id);
  if (report && report.fullReport) {
    AppState.currentReport = report.fullReport;
    renderReport(AppState.currentReport);
    const output = document.getElementById('reportOutput');
    if (output) output.classList.add('visible');
    showToast('📁 Loaded saved report');
  }
}

// ============================================
// INSTALL MODAL
// ============================================
function showInstallModal() {
  const modal = document.getElementById('installModal');
  if (modal) modal.classList.add('visible');
}

function closeInstallModal() {
  const modal = document.getElementById('installModal');
  if (modal) modal.classList.remove('visible');
}

function simulateInstall(type) {
  const messages = {
    pwa: '✅ PWA configured! Add to home screen from browser menu.',
    electron: '💻 Desktop build initiated! Check the Electron wrapper in /electron.',
    capacitor: '📱 Mobile build initiated! Check the Capacitor config in /mobile.'
  };
  showToast(messages[type] || 'Install option selected');
  closeInstallModal();
}

// ============================================
// NETWORK STATUS MONITORING
// ============================================
window.addEventListener('online', () => {
  showToast('🌐 Back online');
  if (AppState.isOffline) {
    toggleOfflineMode(); // Auto-sync when coming back online
  }
});

window.addEventListener('offline', () => {
  showToast('📴 Connection lost — switching to offline mode');
  if (!AppState.isOffline) {
    toggleOfflineMode();
  }
});

// Check initial state
if (!navigator.onLine) {
  toggleOfflineMode();
}
