# 🏗️ Site-to-Office Report Synthesizer

Transform messy field data — voice notes, WhatsApp bullet points, handwritten site logs — into professional, executive-ready weekly progress reports. Built as a Progressive Web App (PWA) with offline-first architecture.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![PWA](https://img.shields.io/badge/PWA-Ready-success.svg)
![Offline](https://img.shields.io/badge/Offline-First-orange.svg)

## ✨ Features

- **Multi-input support**: Accept text notes, voice transcripts, or photo logs (simulated OCR)
- **AI-powered synthesis**: Automatically detects delays, safety issues, material problems, and progress milestones
- **Executive-ready output**: Translates technical jargon into stakeholder-friendly language
- **PDF Export**: Client-side PDF generation via jsPDF — no server, no data leaves the device
- **Offline-first**: Full functionality without internet. Reports saved locally via IndexedDB + localStorage
- **PWA Installable**: Add to home screen on iOS/Android/Desktop. Works like a native app
- **Auto-sync**: Queued reports sync automatically when connection is restored
- **Dark mode support**: Respects `prefers-color-scheme`
- **Accessibility**: Focus-visible outlines, reduced-motion support

## 🚀 Quick Start

### 1. Host on GitHub Pages (Free)

```bash
# Fork this repo, then enable GitHub Pages:
# Settings → Pages → Source → Deploy from a branch → main → / (root)
```

Your app will be live at `https://yourusername.github.io/site-report-synthesizer/`

### 2. Local Development

```bash
# Clone the repo
git clone https://github.com/yourusername/site-report-synthesizer.git
cd site-report-synthesizer

# Serve locally (any static server works)
python3 -m http.server 8000
# or
npx serve .
# or
php -S localhost:8000

# Open http://localhost:8000
```

### 3. Install as PWA

| Platform | Steps |
|----------|-------|
| **Chrome/Edge (Desktop)** | Address bar → Install icon → Install |
| **Chrome (Android)** | Menu → "Add to Home screen" |
| **Safari (iOS)** | Share → "Add to Home Screen" |
| **Safari (macOS)** | File → "Add to Dock" |

## 📁 File Structure

```
site-report-synthesizer/
├── index.html              # Main app shell
├── manifest.json           # PWA manifest
├── service-worker.js       # Offline caching & background sync
├── css/
│   └── styles.css          # All styles (responsive, dark mode, print)
├── js/
│   └── app.js              # Application logic
├── icons/
│   ├── icon-72x72.png      # PWA icons (generate your own)
│   ├── icon-96x96.png
│   ├── icon-128x128.png
│   ├── icon-144x144.png
│   ├── icon-152x152.png
│   ├── icon-192x192.png
│   ├── icon-384x384.png
│   └── icon-512x512.png
└── README.md               # This file
```

## 🛠️ How It Works

### Report Synthesis Engine

The app parses raw field input and extracts:

| Detection | Keywords | Output Section |
|-----------|----------|----------------|
| **Delays** | `delay`, `late`, `pushed`, `moved` | Material & Resource Delays |
| **Safety** | `safety`, `hazard`, `OSHA`, `collapse`, `guardrail`, `PPE` | Safety & Risk |
| **Progress** | `complete`, `done`, `%`, `ahead` | Project Health |
| **Weather** | `wind`, `rain`, `weather` | Material Delays |
| **Critical Path** | `slab`, `steel`, `MEP`, `formwork` | Critical Path Updates |

Severity is auto-calculated:
- 🔴 **Critical**: Stop-work orders, OSHA incidents, collapses
- 🟡 **Elevated**: Single delay or safety issue
- 🟢 **Normal**: Steady progress with minor variances

### Offline Architecture

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   User Input    │────▶│  Report Engine  │────▶│  Render Output  │
└─────────────────┘     └─────────────────┘     └─────────────────┘
         │                       │
         ▼                       ▼
┌─────────────────┐     ┌─────────────────┐
│  localStorage   │     │   IndexedDB     │
│  (fallback)     │     │  (primary store)│
└─────────────────┘     └─────────────────┘
         │                       │
         └──────────┬────────────┘
                    ▼
         ┌─────────────────┐
         │  Service Worker │
         │  (Cache API)    │
         └─────────────────┘
                    │
         ┌──────────┴──────────┐
         ▼                     ▼
┌─────────────────┐   ┌─────────────────┐
│  Background Sync│   │  Static Assets  │
│  (when online)  │   │  (offline use)  │
└─────────────────┘   └─────────────────┘
```

## 📱 Export Options

### PWA (Recommended)
Zero config. Users install from browser. Auto-updates when you push to `main`.

### Desktop (Electron)
```bash
npm install -g electron
# Add package.json + main.js wrapper
# See: https://www.electronjs.org/docs/latest/
```

### Mobile (Capacitor)
```bash
npm install @capacitor/core @capacitor/cli
npx cap init
npx cap add ios
npx cap add android
npx cap sync
# Open in Xcode/Android Studio for build
```

## 🎨 Customization

### Brand Colors
Edit CSS variables in `css/styles.css`:

```css
:root {
  --primary: #e94560;      /* Your brand accent */
  --secondary: #1a1a2e;    /* Your dark color */
  --success: #20c997;      /* Positive indicators */
  --warning: #ffc107;      /* Caution indicators */
  --danger: #dc3545;       /* Critical alerts */
}
```

### Report Templates
Modify the synthesis logic in `js/app.js`:

```javascript
function buildSummary(severity, hasDelay, hasSafety) {
  // Customize executive summary language
}

function buildActions(lower, hasSafety, hasDelay) {
  // Add company-specific action items
}
```

### Icon Generation
Generate PWA icons from your logo:

```bash
npm install -g pwa-asset-generator
pwa-asset-generator logo.png icons/ --padding 10%
```

Or use [Favicon.io](https://favicon.io/) or [PWA Builder](https://www.pwabuilder.com/).

## 🔒 Privacy & Security

- **100% client-side**: No data sent to any server
- **Local storage only**: Reports stored in browser's IndexedDB/localStorage
- **No tracking**: No analytics, no cookies, no external calls except jsPDF CDN
- **HTTPS required**: For PWA install (enforced by browsers, not the app)

## 🧪 Browser Support

| Feature | Chrome | Firefox | Safari | Edge |
|---------|--------|---------|--------|------|
| PWA Install | ✅ 80+ | ⚠️ Android only | ✅ 16.4+ | ✅ 80+ |
| Service Worker | ✅ | ✅ | ✅ | ✅ |
| IndexedDB | ✅ | ✅ | ✅ | ✅ |
| PDF Export | ✅ | ✅ | ✅ | ✅ |
| Offline | ✅ | ✅ | ✅ | ✅ |

## 📄 License

MIT License — free for personal and commercial use.

## 🙋 FAQ

**Q: Can I use this without internet?**  
A: Yes. After first load, the app works entirely offline. All features function without a connection.

**Q: Where is my data stored?**  
A: Only in your browser's local storage. Nothing is uploaded anywhere.

**Q: How do I update the app?**  
A: If hosted on GitHub Pages, push to `main` and the Service Worker will auto-update on next visit.

**Q: Can I add real OCR for handwritten logs?**  
A: Yes. Replace the simulated OCR with [Tesseract.js](https://github.com/naptha/tesseract.js) — it runs entirely client-side.

**Q: Can I connect this to my project management tool?**  
A: Yes. Extend `syncPendingReports()` in `service-worker.js` to POST to your API when online.

---

Built for engineering project managers who bridge the gap between technical teams and business stakeholders.
