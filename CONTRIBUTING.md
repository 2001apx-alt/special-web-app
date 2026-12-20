# Contributing to APX Studio (`special-web-app`)

Thank you for helping improve this open-source documentary and animated video studio!

## Development Workflow

1. Fork this repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Keep changes focused and dependency-free where possible.
3. Run tests before committing:

   ```bash
   npm test
   ```

4. Open a Pull Request describing:
   - What changed and why
   - How you verified it locally
   - Screenshots/GIFs if the UI changed

## Code Guidelines

- Keep API keys out of source files and commits.
- Reuse shared logic in `lib/sceneUtils.js` between `server.js` and `app.js`.
- Add unit tests in `tests/` for any new parsing, validation, or gateway behavior.
