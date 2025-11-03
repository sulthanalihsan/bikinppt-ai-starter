# Security Guidelines for bikinppt-ai-starter

This document provides comprehensive security guidelines tailored for the **bikinppt-ai-starter** repository—a Next.js starter kit for building **bikinppt.ai**, a web application that generates presentations from user-supplied documents via AI. It embeds security by design, least-privilege, and defense-in-depth principles across authentication, data handling, infrastructure, and CI/CD.

---

## Table of Contents

1. [Introduction](#introduction)
2. [Core Security Principles](#core-security-principles)
3. [Authentication & Access Control](#authentication--access-control)
4. [Input Handling & Output Encoding](#input-handling--output-encoding)
5. [Data Protection & Privacy](#data-protection--privacy)
6. [API & Service Security](#api--service-security)
7. [Web Application Security Hygiene](#web-application-security-hygiene)
8. [Infrastructure & Configuration Management](#infrastructure--configuration-management)
9. [Dependency Management](#dependency-management)
10. [CI/CD & DevOps Security](#cicd--devops-security)
11. [Incident Response & Monitoring](#incident-response--monitoring)

---

## 1. Introduction

**bikinppt-ai-starter** provides an integrated foundation for building user-driven, AI-powered presentation workflows with Next.js, Clerk (authentication), Supabase (database & storage), and the Vercel AI SDK. Given its multi-tenant, file-processing, and AI streaming architecture, rigorous security controls are crucial to protect user data, application integrity, and service availability.

Goals:

- Embed security from design through deployment
- Enforce least-privilege and defense-in-depth
- Mitigate common web and data threats (XSS, injection, CSRF)
- Secure sensitive assets (PDFs, presentations, credentials)

---

## 2. Core Security Principles

1. **Security by Design**: Integrate threat analysis, risk assessments, and secure coding from the outset.
2. **Least Privilege**: Grant minimal permissions for services, database roles, and API endpoints.
3. **Defense in Depth**: Layer controls—application, network, database, and host levels.
4. **Fail Securely**: On errors or timeouts, avoid exposing sensitive details and ensure a secure fallback.
5. **Keep Security Simple**: Favor straightforward, maintainable controls over complexity.
6. **Secure Defaults**: Enable the most restrictive settings by default (CSP, CORS, RLS).

---

## 3. Authentication & Access Control

### 3.1 Clerk Integration

- **Enforce MFA for sensitive operations**: Offer TOTP or SMS second factors for account-critical changes.
- **JWT & Session Security**:
  - Validate `exp`, `iss`, and audience claims on every request.
  - Rotate signing keys via Clerk’s key management.
- **Protect Critical Routes**:
  - Use Next.js middleware (`src/middleware.ts`) to block unauthorized access to `/dashboard` and all `/api/*` routes.

### 3.2 Role-Based Access Control (RBAC)

- Define roles (e.g., `user`, `admin`) in Clerk metadata or in Supabase user tables.
- Enforce server-side authorization for every action:
  - Verify user’s role before granting admin or editorial privileges.

### 3.3 Session Management

- Configure idle and absolute session timeouts in Clerk settings.
- Implement logout endpoints that revoke tokens and clear cookies.
- Protect against session fixation by rotating session IDs after login.

---

## 4. Input Handling & Output Encoding

### 4.1 Prevent Injection Attacks

- **Database**: Use Supabase client’s parameterized queries or an ORM (e.g., Prisma).
- **Filesystem & Shell**: Never interpolate user data in shell commands.

### 4.2 File Upload Security

- Accept only allowed MIME types (`application/pdf`, `image/*` for OCR fallback).
- Enforce size limits (e.g., `maxFileSize = 10MB`).
- Sanitize filenames and store outside webroot in Supabase Storage.
- Scan uploads for malware using a virus-scan service or library.

### 4.3 Cross-Site Scripting (XSS)

- Sanitize HTML returned by the AI before rendering:
  - Use a robust library like DOMPurify in the browser.
  - In server contexts, validate or whitelist tags/attributes.
- Apply Content Security Policy (CSP) headers:
  ```http
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
  ```

### 4.4 CSRF Protection

- For non-idempotent routes (`POST`, `PUT`, `DELETE`), enforce anti-CSRF tokens (e.g., `@nextjs/csrf` or custom synchronizer tokens).
- Validate the `Origin` and `Referer` headers.

---

## 5. Data Protection & Privacy

### 5.1 Encryption

- **In Transit**: Enforce HTTPS/TLS 1.2+ for all endpoints (Next.js config and hosting platform).
- **At Rest**:
  - Supabase: Ensure disk encryption is enabled.
  - PostgreSQL: Use column-level encryption for sensitive fields (e.g., PII).

### 5.2 Secrets Management

- Store API keys (Clerk, Supabase, OCR, LLM) in a secrets vault or CI/CD environment variables—never commit to git.
- Rotate keys periodically or on suspicion of compromise.

### 5.3 Data Minimization

- Persist only necessary metadata: user ID, file references, generated slide structures.
- Do not log raw PDF content or LLM prompts containing PII.

### 5.4 Privacy Compliance

- Offer data export and deletion for GDPR/CCPA compliance.
- Anonymize or delete user-deleted presentations promptly.

---

## 6. API & Service Security

### 6.1 Rate Limiting & Throttling

- Implement per-user and IP rate limits on `/api/chat` and file upload endpoints using a middleware (e.g., `express-rate-limit` or edge functions).

### 6.2 CORS Configuration

- Restrict `Access-Control-Allow-Origin` to your application domains.
- Disallow wildcard origins in production.

### 6.3 Versioning & Least Exposure

- Prefix API routes with `/api/v1/`.
- Deprecate old versions gracefully and remove outdated endpoints.

### 6.4 Secure Third-Party Integrations

- Validate and sanitize all responses from OCR or LLM services before processing.
- Use HTTPS endpoints with pinned TLS certificates or trust bundles.

---

## 7. Web Application Security Hygiene

### 7.1 Secure Headers

- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`

### 7.2 Secure Cookies

- Set `Secure; HttpOnly; SameSite=Lax` for auth and session cookies.

### 7.3 Subresource Integrity (SRI)

- When loading third-party JS/CSS, include integrity hashes in `<script>` or `<link>` tags.

### 7.4 Client-Side Storage

- Avoid storing sensitive tokens in `localStorage` or `sessionStorage`. Prefer HTTP-only cookies.

---

## 8. Infrastructure & Configuration Management

### 8.1 Hosting & Networking

- Restrict network ingress: only allow ports 80/443 to the Next.js server.
- Use Vercel’s platform or a hardened container with minimal attack surface.

### 8.2 Server Hardening

- Disable root SSH access; use key-based authentication.
- Disable unused services and remove default accounts.

### 8.3 TLS/SSL Configuration

- Use Let’s Encrypt or a managed certificate provider.
- Disable weak ciphers (RC4, DES) and protocols (SSLv3/TLS1.0).

### 8.4 Configuration Secrets

- Validate all required environment variables at startup; fail fast if missing.
- Use feature flags to disable risky functionality in production.

---

## 9. Dependency Management

- Maintain up-to-date lockfiles (`package-lock.json`).
- Run automated SCA scans (e.g., Dependabot, Snyk) on pull requests.
- Remove unused or unmaintained packages (e.g., check weekly via npm audit).
- Vet large additions (e.g., `pdf-parse`, `tesseract.js`) for known CVEs.

---

## 10. CI/CD & DevOps Security

- **Pipeline Secrets**: Use least-privilege deploy tokens; do not echo secrets in logs.
- **Immutable Builds**: Build artifacts in CI, scan for secrets, then deploy immutable versions.
- **Dynamic Analysis**: Integrate SAST tools (e.g., ESLint security plugins, GitHub CodeQL).
- **Automated Testing**: Include security test suites:
  - Unit tests for input sanitization
  - Integration tests for authorization
  - Fuzz file uploads to detect parsing vulnerabilities

---

## 11. Incident Response & Monitoring

- **Logging**: Centralize logs (e.g., Datadog, Splunk). Omit sensitive PII.
- **Alerts**: Trigger on anomalies—high error rates, rate-limit trips, OCR failures.
- **Audit Trails**: Record user login events, file uploads, and presentation exports.
- **Response Plan**: Document steps for key compromise scenarios (leaked keys, RLS bypass).

---

## Conclusion

By adhering to these guidelines, **bikinppt-ai-starter** will maintain a robust security posture, protecting user data, ensuring application integrity, and minimizing operational risk. Regularly review and update these practices as the codebase evolves and new threats emerge.
