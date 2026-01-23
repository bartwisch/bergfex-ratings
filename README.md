# Bergfex Ratings

[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install-blue?logo=google-chrome)](https://chrome.google.com/webstore/detail/bergfex-ratings)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A Chrome extension that displays user ratings on Bergfex ski resort and summer destination overview pages.

![Screenshot](screenshots/screenshot-1.png)

## ✨ Features

- **Rating Badges** – Shows aggregate ratings next to each resort/destination name
- **Color Coding**:
  - 🟢 Green (≥4.5) – Excellent
  - 🟢 Lime (≥4.0) – Very Good  
  - 🟡 Gold (≥3.5) – Good
  - 🟠 Orange (≥3.0) – Okay
  - 🔴 Red (<3.0) – Poor
- **Sort & Filter** – Sort by rating and filter by minimum rating
- **Statistics** – Shows average rating and resort count
- **International** – Works on ALL Bergfex sites worldwide
- **Summer Support** – Also works on summer destination pages

## 🌍 Supported Domains

| Domain | Country |
|--------|---------|
| bergfex.at | Austria 🇦🇹 |
| bergfex.ch | Switzerland 🇨🇭 |
| bergfex.it | Italy 🇮🇹 |
| bergfex.de | Germany 🇩🇪 |
| bergfex.si | Slovenia 🇸🇮 |
| bergfex.fr | France 🇫🇷 |
| bergfex.es | Spain 🇪🇸 |
| bergfex.pl | Poland 🇵🇱 |
| bergfex.nl | Netherlands 🇳🇱 |
| bergfex.be | Belgium 🇧🇪 |
| bergfex.cz | Czech Republic 🇨🇿 |
| bergfex.sk | Slovakia 🇸🇰 |
| bergfex.hr | Croatia 🇭🇷 |
| bergfex.ro | Romania 🇷🇴 |
| bergfex.com | International 🌐 |

## 🚀 Installation

### Chrome Web Store
[Install from Chrome Web Store](https://chrome.google.com/webstore/detail/bergfex-ratings)

### Manual Installation
1. Download or clone this repository
2. Open `chrome://extensions/` in Chrome
3. Enable **Developer mode** (top right)
4. Click **Load unpacked**
5. Select the `bergfex-rating-extension` folder

## 📖 Usage

Navigate to any regional overview page on Bergfex:

**Winter (Ski Resorts):**
- https://www.bergfex.at/tirol/
- https://www.bergfex.ch/schweiz/
- https://www.bergfex.it/suedtirol/
- https://www.bergfex.fr/frankreich/

**Summer (Destinations):**
- https://www.bergfex.at/sommer/kaernten/
- https://www.bergfex.at/sommer/oberes-drautal/
- https://www.bergfex.it/estate/suedtirol/

The extension automatically:
1. Detects you're on an overview page
2. Fetches ratings for all listed resorts/destinations
3. Displays color-coded rating badges
4. Adds sorting and filtering controls

## 🔒 Privacy

This extension:
- Does **NOT** collect any personal data
- Does **NOT** use cookies, storage, or tracking
- Does **NOT** require any sensitive permissions
- Only fetches rating data from Bergfex pages you visit

All processing happens locally in your browser. See [PRIVACY.md](PRIVACY.md) for full details.

## 🛠️ Development

```bash
# Clone the repository
git clone https://github.com/bartwisch/bergfex-ratings.git

# Load in Chrome
# 1. Open chrome://extensions/
# 2. Enable Developer mode
# 3. Click "Load unpacked"
# 4. Select the cloned folder
```

### Files

| File | Description |
|------|-------------|
| `manifest.json` | Extension configuration |
| `content.js` | Main script - detects pages, fetches ratings, injects UI |
| `styles.css` | Styling for the rating badges and controls |
| `icon48.png` | Toolbar icon |
| `icon128.png` | Store icon |

## 📄 License

[MIT](LICENSE)

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Open issues for bugs or feature requests
- Submit pull requests
- Improve documentation

## 📝 Changelog

### v1.3.0
- Initial Chrome Web Store release
- Rating badges with color coding
- Sort & filter by rating
- Works on all 15 Bergfex international domains
- Summer destination support (/sommer/, /estate/, /ete/, /verano/, /poletje/)
