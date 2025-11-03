# Project Requirements Document (PRD)

## 1. Project Overview

bikinppt.ai is a web application that lets users upload documents (especially PDFs) and automatically turns them into polished, web-based presentations. Building on the `bikinppt-ai-starter` (a Next.js starter kit), the app handles user authentication, file handling, AI-driven content extraction, and slide generation out of the box. It provides a streamlined developer experience with built-in UI components, theming, and a ready-to-use AI chat interface.

The main purpose is to speed up the creation of slide decks by leveraging large language models (LLMs) and modern web technologies. Users save time by avoiding manual slide design—bikinppt.ai analyzes document text (and images via OCR), identifies key points, and outputs HTML/CSS slides styled with Tailwind. Success is measured by a smooth upload flow, accurate slide generation, fast preview rendering, and secure storage of presentations tied to individual user accounts.

## 2. In-Scope vs. Out-of-Scope

**In-Scope (Version 1.0)**
- User sign-up, login, and session management via Clerk.
- Secure file upload (PDF) and storage in Supabase Storage.
- Server-side PDF parsing (using `pdf-parse`) and OCR fallback (e.g., Tesseract.js).
- AI integration using Vercel AI SDK and a chosen LLM (e.g., GPT-4) to extract content and generate an array of slide objects.
- Live preview of HTML/CSS slides with Tailwind classes (via an `iframe` or sanitized HTML insert).
- Persistence of generated slides and metadata in Supabase PostgreSQL with Row Level Security.
- Dashboard for viewing and managing past presentations.
- Light/dark mode support with `next-themes`.

**Out-of-Scope (Phase 2+ or Later)**
- Native PPTX or PDF export endpoints (using Puppeteer, `pptxgenjs`).
- Collaborative editing or real-time co-authoring.
- Slide order reordering, manual slide editing UI.
- Advanced analytics or usage reporting.
- Multi-language or localization support.
- Mobile app or React Native version.

## 3. User Flow

A new user arrives at bikinppt.ai and signs up using their email or social account via Clerk. After email verification (if enabled), they land on the main dashboard page. The dashboard displays past presentations (if any) and a prominent button to “Create New Presentation.” The left sidebar (or top nav on mobile) offers links to Dashboard, Settings, and Logout.

When creating a new presentation, the user uploads a PDF file and can optionally type extra instructions (e.g., “Focus on marketing stats”). They click “Generate Slides,” triggering an API call. A progress indicator shows real-time streaming as the AI extracts text, runs OCR if needed, and builds styled slide HTML. Once complete, the user sees a live preview of each slide. They can then save, name the deck, and return to the dashboard to view or delete it.

## 4. Core Features

- **Authentication & Authorization**: Clerk handles sign-up, login, and protects API routes & pages. Sessions persist across reloads.
- **File Upload & Storage**: Frontend file input posts to an API route; files are stored in Supabase Storage under user buckets.
- **PDF Parsing & OCR**: Server uses `pdf-parse` for text extraction and Tesseract.js (or cloud OCR) for image-based PDFs.
- **AI Slide Generation**: API orchestrates prompt creation, sending extracted text to an LLM via Vercel AI SDK, and receives a JSON array of `{ title, content, html }` objects.
- **Live Slide Preview**: Client streams HTML snippets into a preview area using `iframe` or sanitized `dangerouslySetInnerHTML` (with DOMPurify).
- **Data Persistence**: Slides and metadata (title, timestamps) are saved in Supabase PostgreSQL with RLS policies tied to Clerk user IDs.
- **Dashboard Management**: List, view, delete past presentations.
- **Theming & Layout**: Responsive UI built with Next.js App Router, shadcn/ui components, Tailwind CSS, and `next-themes` for light/dark modes.

## 5. Tech Stack & Tools

- **Frontend**: Next.js (App Router) with React + TypeScript
- **Styling**: Tailwind CSS v4, shadcn/ui components
- **Auth**: Clerk
- **Backend & Database**: Supabase (PostgreSQL + Storage) with Row Level Security
- **AI Integration**: Vercel AI SDK calling GPT-4 (or another LLM)
- **PDF Parsing**: `pdf-parse` npm library
- **OCR**: Tesseract.js or cloud OCR API (e.g., Google Cloud Vision)
- **Theming**: `next-themes`
- **Sanitization**: DOMPurify
- **Potential Future Tools**: Puppeteer (PDF export), `pptxgenjs` (PPTX export)
- **Developer Tools**: ESLint, Prettier, TypeScript, VSCode (with Cursor or Windsurf plugins optional)

## 6. Non-Functional Requirements

- **Performance**: 90th-percentile slide generation (end-to-end) under 10 seconds for average 20-page PDFs.
- **Scalability**: Support 1,000 concurrent users; database queries per request under 100ms.
- **Security**: All API endpoints require Clerk auth; data at rest encrypted by Supabase; RLS prevents data leaks.
- **Usability**: 95+ Lighthouse accessibility score; mobile-responsive design.
- **Compliance**: GDPR-ready (data deletion on user request); privacy policy covering AI data use.
- **Reliability**: 99.9% uptime, retries on transient AI or OCR failures.

## 7. Constraints & Assumptions

- **LLM Access**: Requires stable GPT-4 API keys and Vercel AI SDK availability.
- **Supabase Limits**: Storage and database within free or paid tier quotas.
- **Environment**: Node.js v18+, Next.js 14+, modern browsers (Chrome, Firefox, Safari).
- **File Sizes**: Expect PDF uploads under 50MB; larger files may be trimmed.
- **OCR Accuracy**: Assumes clear, machine-generated PDFs; handwritten text may fail.
- **User Base**: Targeting tech-savvy users; minimal handholding.

## 8. Known Issues & Potential Pitfalls

- **PDF Parsing Errors**: Some PDFs have unusual encodings. Mitigation: catch parse errors and show user-friendly messages.
- **OCR Rate Limits**: Tesseract.js is CPU-heavy; cloud OCR may incur latency/cost. Mitigation: fallback strategies and user warnings for long scans.
- **API Rate Limits**: Hitting LLM rate caps can delay responses. Mitigation: implement queuing or exponential backoff.
- **Untrusted HTML**: AI-generated HTML might contain unsafe tags. Mitigation: sanitize with DOMPurify before rendering.
- **RLS Misconfiguration**: Incorrect policies can expose data. Mitigation: write integration tests for data isolation.
- **Prompt Drift**: Over time, prompt engineering may degrade. Mitigation: store and version prompts; monitor output quality.

---

This PRD captures all the essential details for bikinppt.ai’s first version. It provides clear guidance on features, user journeys, tech stack, and potential risks—enabling AI or developer tools to generate subsequent technical documentation and code without ambiguity.