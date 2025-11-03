# Tech Stack Document

## Frontend Technologies
Our frontend is built to give users a smooth, attractive, and responsive experience without slowing down development.

- **Next.js (App Router)**
  - Provides both server-side and client-side rendering for fast page loads
  - Offers built-in API routes to handle backend logic alongside UI code
- **TypeScript**
  - Adds static typing to catch errors early and improve code maintainability
- **Tailwind CSS (v4)**
  - Utility-first CSS framework for rapid styling without writing custom CSS
  - Ensures consistent design and easy theming by applying classes directly in markup
- **shadcn/ui**
  - A library of accessible, pre-built React components that integrate seamlessly with Tailwind CSS
- **next-themes**
  - Provides light/dark mode support out of the box, letting users switch themes easily
- **DOMPurify (for HTML sanitization)**
  - Ensures any AI-generated HTML is cleaned before rendering, preventing XSS risks

## Backend Technologies
The backend handles user data, file uploads, AI requests, and secure storage.

- **Next.js API Routes**
  - Serverless endpoints (`src/app/api/*`) to process uploads, call AI services, and return results
- **Clerk**
  - Manages user sign-up, sign-in, and session handling
  - Simplifies authentication and authorization without extra boilerplate
- **Supabase**
  - **PostgreSQL database** for storing user profiles, presentation records, and metadata
  - **Supabase Storage** for securely uploading and serving PDF files
  - **Row-Level Security (RLS)** tied to Clerk user IDs to ensure each user can only access their own data
- **Vercel AI SDK**
  - Streams AI-generated responses in real time, improving perceived performance
- **PDF Parsing & OCR**
  - **pdf-parse** for extracting text from standard PDFs
  - **Tesseract.js** (or Google Cloud Vision) as a fallback for image-based documents
- **Presentation Export Libraries**
  - **Puppeteer** for converting HTML previews into downloadable PDF files
  - **pptxgenjs** for generating native PowerPoint (`.pptx`) exports from structured data

## Infrastructure and Deployment
We’ve chosen tools and workflows that make deployments reliable, repeatable, and easy to manage.

- **Hosting: Vercel**
  - Automatic deployments on every git push
  - Built-in support for Next.js, environment variables, and serverless functions
- **Version Control: GitHub**
  - Central repository for code, issues, and pull requests
- **CI/CD Pipeline**
  - Vercel’s integrated CI system runs builds and tests on every commit
  - (Optional) GitHub Actions can be added for custom checks, linting, or multi-environment deployments
- **Environment Variable Management**
  - Securely stored in Vercel’s dashboard or `.env` files locally
  - Keeps API keys and secrets out of the codebase
- **Database Migrations**
  - Supabase’s migration tool (under `supabase/migrations/`) tracks schema changes over time

## Third-Party Integrations
These services plug into our app to handle specialized tasks without reinventing the wheel.

- **Clerk** for user authentication and authorization
- **Supabase** (database + storage) for a unified backend
- **Vercel AI SDK** for streaming AI chat & content generation
- **pdf-parse** and **Tesseract.js / Google Cloud Vision** for document parsing
- **Puppeteer** for PDF export
- **pptxgenjs** for PowerPoint export
- **DOMPurify** for safe HTML rendering

## Security and Performance Considerations
We’ve baked in measures to keep user data safe and pages loading quickly.

Security:

- **Authentication & Authorization**
  - All API routes and the dashboard are protected by Clerk middleware
- **Row-Level Security (RLS)**
  - Supabase policies ensure users can only access their own records
- **Sanitization**
  - AI-generated HTML is cleaned with DOMPurify before being injected
- **Environment Variables**
  - No secrets are hardcoded; everything lives in a secure vault

Performance:

- **Streaming AI Responses**
  - Users see slides as they’re generated, rather than waiting for the full result
- **Tailwind CSS**
  - Generates a minimal CSS bundle through tree-shaking
- **Next.js Optimizations**
  - Automatic code splitting and image optimization
- **Server Components**
  - Reduce client-side JavaScript by doing data fetching on the server

## Conclusion and Overall Tech Stack Summary
Our chosen technologies work together to deliver a fast, secure, and user-friendly AI-powered presentation builder:

- Frontend built with **Next.js**, **TypeScript**, **Tailwind CSS**, and **shadcn/ui**, ensuring a polished, responsive interface
- Backend powered by **Next.js API routes**, **Clerk** authentication, and **Supabase** (PostgreSQL + Storage) for robust data management and security
- **Vercel AI SDK** for seamless AI integration and real-time slide generation
- Hosted on **Vercel** with GitHub–based CI/CD for effortless deployments
- Third-party libraries like **pdf-parse**, **Tesseract.js**, **Puppeteer**, and **pptxgenjs** round out critical functionality

This stack aligns perfectly with the goals of **bikinppt.ai**: to quickly turn user documents into beautiful, shareable presentations while keeping development smooth, deployment painless, and data secure.