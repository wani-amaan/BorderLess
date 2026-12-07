# Security Policy

## Reporting a Vulnerability

Please do **not** open a public GitHub issue for security vulnerabilities. Use GitHub's private Security Advisories tab on the repository to report issues responsibly.

## Security Practices

- API keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`) are strictly server-side environment variables and are never exposed to the browser.
- All API inputs and outputs are validated using shared Zod schemas (`lib/schemas.ts`).
