# Backend Structure Document for bikinppt-ai-starter

This document outlines the backend architecture, hosting, and infrastructure details for the `bikinppt-ai-starter` project. It is written in everyday language so that anyone—technical or not—can understand how the system works, what technology is used, and how it all fits together.

## 1. Backend Architecture

Overall, the backend is built on Next.js with TypeScript and uses serverless functions to handle logic. Here’s how it’s structured and why:

• Next.js API Routes and Server Components  
  - API routes live in `src/app/api/` and handle everything from file uploads to AI requests.  
  - Server components fetch data and render parts of the page on the server for better performance.

• Design Patterns and Code Organization  
  - **Modular Structure:** Logic is split into small utilities (`src/lib/`), UI components (`src/components/`), and API routes.  
  - **Service Layer:** Core operations (PDF parsing, AI calls, database access) live in dedicated helper files for easier testing and maintenance.  
  - **Type Safety:** Using TypeScript everywhere prevents many common bugs and makes the code more self-documenting.

How it supports our goals:

• Scalability  
  - Serverless functions on Vercel auto-scale based on demand—no need to manually add servers.  
  - Supabase’s managed Postgres scales storage and queries behind the scenes.

• Maintainability  
  - Clear folder structure and TypeScript types make adding new features straightforward.  
  - Each piece of functionality (auth, database, AI) is isolated, so changes in one area don’t ripple across the codebase.

• Performance  
  - Streaming AI responses via the Vercel AI SDK gives users immediate feedback.  
  - Next.js server components reduce client-side JavaScript bundle sizes.

## 2. Database Management

We use Supabase, which gives us both a PostgreSQL database and file storage in one package.

• Database Type: SQL (PostgreSQL)  
• File Storage: Supabase Storage (object storage for PDFs)

Data Handling:

• Structured Data (presentations, slides, metadata) lives in Postgres tables.  
• User-uploaded files (PDFs) are stored in Supabase Storage buckets.  
• Supabase Row-Level Security (RLS) ties every row to a Clerk user ID, so users only see their own data.

Best Practices:

• Environment variables (`.env`) store API keys and database URLs—nothing is hard-coded.  
• Migrations live in `supabase/migrations/` so we can evolve the schema in a controlled way.  
• RLS policies enforce security at the database level, regardless of frontend logic.

## 3. Database Schema

Below is a human-readable description of the main tables, followed by SQL for a PostgreSQL setup.

### Human-Readable Schema

1. Users (handled by Clerk)  
   • We don’t store user profiles locally; Clerk IDs are stored in other tables.

2. Documents  
   • id: unique identifier  
   • user_id: Clerk ID of the uploader  
   • file_name: original name of the PDF  
   • file_path: location in Supabase Storage  
   • uploaded_at: timestamp

3. Presentations  
   • id: unique identifier  
   • user_id: Clerk ID of the creator  
   • document_id: reference to the source PDF  
   • title: name of the presentation  
   • created_at, updated_at: timestamps  
   • html_content: the full HTML/CSS output  
   • json_structure: optional JSON describing slides

4. Slides  
   • id: unique identifier  
   • presentation_id: reference to the presentation  
   • slide_number: order of the slide  
   • title: slide title text  
   • content: slide body text  
   • html: slide-specific HTML snippet  
   • created_at: timestamp

### SQL Schema (PostgreSQL)

```sql
-- Documents table
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT now()
);

-- Presentations table
CREATE TABLE presentations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  html_content TEXT,
  json_structure JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Slides table
CREATE TABLE slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  presentation_id UUID REFERENCES presentations(id) ON DELETE CASCADE,
  slide_number INT NOT NULL,
  title TEXT,
  content TEXT,
  html TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

> Note: Clerk user profiles are managed externally. We only store the Clerk ID (`TEXT`) in our tables.

## 4. API Design and Endpoints

We use REST-style API routes under `src/app/api/`. Here are the key ones:

• **POST /api/chat**  
  - Purpose: Main AI engine. Receives a file reference and instructions, runs PDF parse/OCR, constructs prompts, and streams slide HTML back.

• **POST /api/upload**  
  - Purpose: Accepts PDF uploads (multipart/form-data), stores them in Supabase Storage, and creates a `documents` row.

• **GET /api/presentations**  
  - Purpose: Lists all presentations for the logged-in user.

• **GET /api/presentations/[id]**  
  - Purpose: Fetches a single presentation and its slides by ID.

• **POST /api/presentations/[id]/export/pdf**  
  - Purpose: Uses Puppeteer to render the presentation page and output a PDF file.

• **POST /api/presentations/[id]/export/pptx**  
  - Purpose: Uses `pptxgenjs` to convert stored JSON slide data into a PPTX file.

> Authentication middleware ensures every request has a valid Clerk session.

## 5. Hosting Solutions

• **Next.js on Vercel**  
  - Serverless functions (API routes) deploy automatically.  
  - Global CDN for edge caching of static assets.  
  - Automatic SSL and domain management.

• **Supabase**  
  - Managed Postgres database with built-in high availability.  
  - Object storage for files, backed by a CDN.

Why these choices:

- Reliability: Vercel and Supabase both offer 99.99% uptime SLAs.  
- Scalability: Both platforms auto-scale without manual intervention.  
- Cost-effectiveness: Pay for what you use, with free tiers that cover early development.

## 6. Infrastructure Components

• **Load Balancer**  
  - Vercel’s edge network automatically routes traffic to healthy serverless regions.

• **Caching Mechanisms**  
  - Next.js ISR (Incremental Static Regeneration) for cacheable pages.  
  - Edge caching for static assets on Vercel.  
  - Optional in-memory or Redis cache (if you add one) for heavy AI prompt results.

• **Content Delivery Network (CDN)**  
  - Vercel CDN delivers your frontend assets worldwide.  
  - Supabase Storage also serves files via a CDN endpoint.

These components work together so users get fast load times, and the system can handle traffic spikes without slowing down.

## 7. Security Measures

• **Authentication & Authorization**  
  - Clerk handles sign-up, login, and session tokens.  
  - Middleware in `src/middleware.ts` restricts API and dashboard access.

• **Row-Level Security (RLS)**  
  - Supabase policies ensure users only see and modify their own rows.

• **Encryption**  
  - HTTPS everywhere (Vercel and Supabase provide valid SSL certificates).  
  - Data at rest is encrypted in Supabase’s managed database.

• **Input Sanitization**  
  - We sanitize AI-generated HTML with a library like DOMPurify before rendering.  
  - File uploads are validated by type and size on both frontend and backend.

• **Environment Variables**  
  - API keys and secrets (LLM keys, Clerk keys, Supabase URL) live in `.env` and are never checked into version control.

• **Content Security Policy (CSP)**  
  - We recommend setting a CSP header to limit where scripts and styles can load from.

## 8. Monitoring and Maintenance

• **Logging and Error Tracking**  
  - Use Supabase’s SQL query logs and Vercel’s function logs for debugging.  
  - Integrate a service like Sentry for real-time error tracking.

• **Performance Monitoring**  
  - Vercel Analytics provides metrics on response times and bandwidth.  
  - Supabase has built-in query performance dashboards.

• **Automated Testing and CI**  
  - GitHub Actions can run unit tests (Jest) on every push.  
  - Integration tests for critical API flows (upload → AI generation → save).

• **Maintenance Strategy**  
  - Regularly review Supabase migrations and clean up unused storage.  
  - Keep dependencies up to date with a monthly schedule and automated PRs from Dependabot.

## 9. Conclusion and Overall Backend Summary

In summary, the backend of `bikinppt-ai-starter` is a modern, scalable, and secure foundation for an AI-powered presentation generator. It uses:

• Next.js API routes and server components for flexible, auto-scaling logic.  
• Supabase (Postgres + Storage) for secure, scalable data and file management with row-level security.  
• Clerk for user management and authentication.  
• Vercel’s edge network and CDN for fast, reliable hosting.

This setup ensures that developers can focus on the core AI features—like PDF processing, prompt engineering, and export formats—while relying on a rock-solid backend that handles authentication, data storage, and infrastructure concerns out of the box.