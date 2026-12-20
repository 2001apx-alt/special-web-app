# Security Policy

## Reporting a Vulnerability

If you discover a security issue in `special-web-app`, please avoid opening a public issue containing sensitive exploit details. Instead, contact the maintainer privately via GitHub security advisories or profile contact links.

## API Key Safety

- Store production gateway keys in server-side `.env` variables (never commit `.env`).
- Browser-entered gateway keys are stored only in `localStorage` for local convenience and forwarded only to your running `/api/generate` proxy.
- When deploying publicly, restrict CORS origins and add authentication/rate limiting in front of `/api/generate`.
