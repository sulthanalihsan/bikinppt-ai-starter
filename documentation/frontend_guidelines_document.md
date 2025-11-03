# Frontend Guideline Document for bikinppt-ai

This document explains how the frontend of **bikinppt.ai** is built, how it’s organized, and the guiding principles behind it. You don’t need a deep technical background to follow along—everything is described in plain language.

---

## 1. Frontend Architecture

### Overview

- **Framework**: Next.js (App Router) with React and TypeScript.  
- **Styling**: Tailwind CSS utility classes, enhanced by the shadcn/ui component library.  
- **Authentication**: Clerk for sign-up, sign-in and session management.  
- **Data Layer**: Supabase client for database and storage operations.  
- **AI Integration**: Vercel AI SDK for streaming responses from the LLM.  
- **Theming**: next-themes to switch between light and dark modes.

### How It Supports Scalability, Maintainability, and Performance

- **Scalability**:  
  - Server and client code are separated via Next.js server components and API routes.  
  - Modular folder structure lets you add features (new pages, API endpoints) without clutter.  
- **Maintainability**:  
  - TypeScript enforces types throughout, reducing runtime errors.  
  - Component-based design encourages reusing small pieces of UI.  
  - Clear naming conventions in `src/app`, `src/components`, `src/lib`, etc.  
- **Performance**:  
  - Next.js server-side rendering and streaming delivers content faster.  
  - Tailwind’s tree-shaking keeps CSS bundles small.  
  - Lazy loading and code splitting (via dynamic imports) reduce initial load times.

---

## 2. Design Principles

### Key Principles

1. **Usability**  
   - Intuitive workflows: Upload a PDF, add instructions, see slide previews instantly.  
   - Clear feedback: Loading states and streamed AI results guide the user.  
2. **Accessibility**  
   - Semantic HTML, ARIA attributes on interactive components.  
   - Keyboard-friendly navigation and focus states on buttons and inputs.  
3. **Responsiveness**  
   - Mobile-first layout: All pages adapt from small screens to desktops.  
   - Fluid grid and flexbox via Tailwind to handle various viewports.  
4. **Consistency**  
   - Unified color palette and typography.  
   - Reusable shadcn/ui components for forms, buttons, modals.

### How They Apply

- **Forms and Buttons** use consistent padding, font sizes, and colors.  
- **Upload** and **Preview** areas resize gracefully on tablets and phones.  
- **Dark mode** toggles maintain contrast ratios for readability.

---

## 3. Styling and Theming

### Styling Approach

- **Utility-First CSS** with **Tailwind CSS (v4)**.  
- No separate Sass or CSS modules—Tailwind classes are applied directly in JSX.  
- **shadcn/ui** provides accessible, themeable components built on Tailwind.

### Theming

- **next-themes** manages light and dark modes.  
- Theme switch stored in `localStorage` to remember user preference.  
- All color values defined in `tailwind.config.js` under `theme.extend.colors`.

### Visual Style

- **Style**: Modern flat design—clean surfaces, minimal shadows, clear typography.  
- **Color Palette**:
  - Primary: #4F46E5 (indigo-600)  
  - Secondary: #EC4899 (pink-500)  
  - Background (light): #F9FAFB (gray-50)  
  - Background (dark): #111827 (gray-900)  
  - Surface (light card): #FFFFFF (white)  
  - Surface (dark card): #1F2937 (gray-800)  
  - Accent: #10B981 (emerald-500)  
- **Typography**: **Inter** font by default (system fallback: sans-serif).

---

## 4. Component Structure

### Organization

- **src/app/**: Page files and layout definitions.  
- **src/components/**: Reusable UI pieces (e.g., `FileUpload.tsx`, `ChatBox.tsx`, `PresentationPreview.tsx`).  
- **src/lib/**: Utility code (e.g., `supabase.ts`, `pdfParser.ts`, `ocrClient.ts`).

### Reusability

- Small, focused components (single responsibility):  
  - Example: `Button.tsx` can accept `variant` props (primary, secondary, outline).  
- Custom hooks for shared logic (e.g., `useSupabase()`, `useThemeToggle()`).

### Benefits of Component-Based Architecture

- Easier to test individual components.  
- Clear ownership: each component has its own styles and logic.  
- Faster feature development by composing existing pieces.

---

## 5. State Management

### Approach

- **Local State**: React `useState` and `useReducer` for form inputs, file upload progress, and streaming chat data.  
- **Context API**: Shared global state like theme or authentication status.  
- **API Data**:  
  - Directly via Next.js server calls (using `fetch`) or  
  - Future option: React Query for caching, automatic refetching.

### Sharing State

- `AuthContext` provides user session from Clerk.  
- `ThemeContext` from next-themes exposes current mode and toggle function.  
- Streaming AI responses use local state arrays to build slide previews in real time.

> Note: As the app grows (slide editor, multi-presentation dashboard), you may adopt a lightweight library like Zustand or Jotai.

---

## 6. Routing and Navigation

### Library

- **Next.js App Router**—file-based routing under `src/app`.  
- API routes under `src/app/api/` for backend logic (e.g., `/api/chat/route.ts`).

### Structure

- `/` → Home page with upload form and AI preview.  
- `/dashboard` → User’s saved presentations (protected by middleware).  
- `/settings` → User preferences (theme toggle, account settings).  
- `/api/*` → API endpoints for AI chat, PPTX/PDF export, file uploads.

### Navigation

- `next/link` for client-side transitions.  
- Visual cues for active links via CSS classes.  
- Middleware (`src/middleware.ts`) checks Clerk session before accessing private pages.

---

## 7. Performance Optimization

### Strategies

- **Server Components**: Offload as much rendering as possible to the server.  
- **Code Splitting**: Dynamic imports (`next/dynamic`) for heavy components (chart preview, PPTX generator).  
- **Lazy Loading**: Defer loading of non-critical UI elements until needed.  
- **Asset Optimization**:  
  - Tree-shake unused Tailwind styles.  
  - Serve compressed images via `next/image`.  
  - Minify JavaScript and CSS in production.

### User Experience Benefits

- Faster initial page loads.  
- Smooth transitions when moving between views.  
- Immediate feedback during AI streaming, reducing perceived wait time.

---

## 8. Testing and Quality Assurance

### Unit Tests

- **Jest** + **React Testing Library** for isolated component tests.  
- Focus on business logic: PDF parsing utilities, prompt construction.

### Integration Tests

- Test combined flows: file upload → API call → slide preview.  
- Use **Vitest** or **Jest** with **supertest** for API route tests.

### End-to-End Tests

- **Playwright** or **Cypress** to simulate user flows: sign-in, upload PDF, view generated slides, export.  

### Linting and Formatting

- **ESLint** with Next.js and Tailwind plugins.  
- **Prettier** for consistent code style.  
- **husky** + **lint-staged** to run checks on pre-commit.

---

## 9. Conclusion and Overall Frontend Summary

The bikinppt.ai frontend is built on a solid, modern foundation that balances performance, scalability, and ease of use. We have:

- A **clear architecture** powered by Next.js, TypeScript, and server components.  
- **Design principles** ensuring usability, accessibility, and responsiveness.  
- A **utility-first styling system** (Tailwind) and a consistent theme (light/dark).  
- A **component-based structure** that promotes reuse and maintainability.  
- Simple **state management** with room to grow, plus secure routing and navigation.  
- **Performance optimizations** like code splitting and streaming AI responses.  
- A **testing strategy** that spans unit, integration, and end-to-end tests.

This setup aligns perfectly with the goal of letting users upload documents and instantly see AI-generated, Tailwind-styled slide previews. Unique aspects like streaming AI slides and built-in theme switching set bikinppt.ai apart, making it both a pleasure to build and a delight to use.