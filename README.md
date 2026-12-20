# APX Studio (`special-web-app`)

An open-source **documentary, animated video, and timeline video editing web app** with a pluggable **custom OpenAI-compatible AI gateway**.

Built for creators and developers who want a lightweight, browser-based storyboard-to-video workflow in **Hindi, Hinglish, or English** without heavy desktop editors or locked-in cloud providers.

## Features

- **Custom AI Gateway Integration:** Route storyboard generation through any OpenAI-compatible endpoint (`OpenAI`, `OpenRouter`, `Groq`, `Ollama`, or your own self-hosted proxy) via `server.js` or the in-app gateway modal.
- **Offline Template Mode:** Works out of the box even before configuring an API key by generating structured documentary storyboards locally.
- **Animated Canvas Preview Engine:** Real-time HTML5 `<canvas>` playback with Ken Burns pan/zoom, cross-fade, slide transitions, particle motion backgrounds, and color grading (`Clean`, `Cinema Contrast`, `Archival Sepia`, `Noir B&W`).
- **Devanagari / Hindi Subtitle Support:** Crisp lower-third captions styled for YouTube (`16:9`), Shorts/Reels (`9:16`), and Square (`1:1`).
- **Scene Timeline Editor:** Add, edit, duplicate, reorder, delete scenes, attach custom background images, and save/import `.json` project files.
- **In-Browser WebM Video Export:** Records the live canvas stream via `MediaRecorder` and downloads a `.webm` video directly.
- **Zero External npm Dependencies:** Pure Node.js server + HTML/CSS/JS frontend.

## Quick Start

### Prerequisites

- **Node.js 18+** (for the local gateway proxy & test suite)
- A modern Chromium-based browser (Chrome/Edge) for `MediaRecorder` `.webm` export

### 1. Clone & Configure

```bash
git clone https://github.com/2001apx-alt/special-web-app.git
cd special-web-app
cp .env.example .env
```

Edit `.env` if you want server-side custom gateway credentials (recommended so API keys stay off the client):

```env
PORT=3000
GATEWAY_BASE_URL=https://api.openai.com/v1
GATEWAY_API_KEY=your_api_key_here
GATEWAY_MODEL=gpt-4o-mini
```

### 2. Run Locally

```bash
npm start
```

Open `http://localhost:3000` in your browser.

### 3. Run Tests

```bash
npm test
```

## Project Structure

```text
special-web-app/
├── index.html          # Studio UI layout & gateway modal
├── styles.css          # Dark studio theme
├── app.js              # Timeline state, Canvas renderer, WebM exporter
├── server.js           # Zero-dependency Node.js server & /api/generate proxy
├── lib/
│   └── sceneUtils.js   # Shared scene validation, JSON extraction, time helpers
├── tests/
│   └── gateway.test.js # Automated tests (node:test)
├── sample-project.json # Sample Hindi documentary storyboard
├── .env.example        # Custom gateway env template
├── CHANGELOG.md
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE             # MIT License
```

## Keyboard Shortcuts

- `Space` — Play / Pause timeline preview

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Security

Never commit `.env` files or API keys to GitHub. See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## License

Released under the [MIT License](LICENSE).
