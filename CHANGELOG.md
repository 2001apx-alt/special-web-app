# Changelog

All notable changes to `special-web-app` are documented in this file.

## [1.0.0] - 2026-12-20

### Added
- Initial open-source release of **APX Studio** — documentary, animated video, and timeline editor web app.
- Zero-dependency Node.js server (`server.js`) with `/api/health` and `/api/generate` custom OpenAI-compatible AI gateway proxy.
- Offline fallback storyboard generator for Hindi, Hinglish, and English topics.
- Real-time HTML5 `<canvas>` renderer with Ken Burns zoom, fade, slide, and cut transitions plus color grading filters.
- Multi-aspect preview and export (`16:9`, `9:16`, `1:1`) with `.webm` recording via `MediaRecorder`.
- Scene inspector, image uploads, JSON project import/export, and included Hindi documentary sample (`sample-project.json`).
- Automated test suite (`node --test`) and GitHub Actions CI workflow.
