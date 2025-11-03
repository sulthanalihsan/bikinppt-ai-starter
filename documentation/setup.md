# BikinPPT.ai - Setup Guide

## Overview

BikinPPT.ai adalah aplikasi web yang menggunakan AI untuk mengubah dokumen PDF menjadi presentasi yang menarik dalam format HTML/CSS yang dapat di-download sebagai PPTX atau PDF.

## Features

- 📄 **PDF Processing**: Extract text from PDF files with OCR fallback
- 🤖 **AI Analysis**: Analyze content and generate key points using Claude or GPT models
- 🎨 **HTML/CSS Generation**: Create beautiful, responsive presentation slides
- 📊 **Multiple Themes**: Choose from various professional themes
- 📱 **Responsive Design**: Works on all device sizes
- 💾 **Export Options**: Download as PowerPoint (.pptx) or PDF
- 🔒 **User Authentication**: Secure login with Clerk
- 📊 **Presentation Management**: Save, organize, and manage presentations

## Prerequisites

- Node.js 18+
- npm or yarn
- Git

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd bikinppt-ai
npm install
```

### 2. Environment Setup

Copy the environment template and fill in your API keys:

```bash
cp .env.example .env.local
```

### 3. Required Services

#### Clerk Authentication
1. Go to [Clerk Dashboard](https://dashboard.clerk.com)
2. Create a new application
3. Copy the Publishable Key and Secret Key to your `.env.local`:
   ```
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_SECRET_KEY=sk_test_...
   ```

#### Supabase Database
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Create a new project
3. Run the migration file: `supabase/migrations/001_initial_schema.sql`
4. Copy the URL and Anon Key to your `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   ```

#### AI Services (Choose at least one)

**OpenAI** (for GPT models):
```
OPENAI_API_KEY=sk-...
```

**Anthropic** (for Claude models):
```
ANTHROPIC_API_KEY=sk-ant-...
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | ✅ | Clerk publishable key |
| `CLERK_SECRET_KEY` | ✅ | Clerk secret key |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase anonymous key |
| `OPENAI_API_KEY` | ✅* | OpenAI API key (or Anthropic) |
| `ANTHROPIC_API_KEY` | ✅* | Anthropic API key (or OpenAI) |
| `NEXT_PUBLIC_BASE_URL` | ❌ | Base URL for the application |
| `MAX_FILE_SIZE` | ❌ | Maximum file size in bytes (default: 50MB) |

*At least one AI service key is required.

## Production Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import your repository in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Docker

```bash
# Build image
docker build -t bikinppt-ai .

# Run container
docker run -p 3000:3000 --env-file .env.local bikinppt-ai
```

### Manual Deployment

```bash
# Build for production
npm run build

# Start production server
npm start
```

## Database Setup

### Supabase Migration

The application uses Supabase for data persistence. Run the migration:

```sql
-- In Supabase SQL Editor, run:
-- supabase/migrations/001_initial_schema.sql
```

### Tables Created

- `presentations`: Store presentation data
- `generation_jobs`: Track generation progress
- `user_presentation_stats`: User analytics

### Row Level Security

All tables have RLS policies enabled to ensure users can only access their own data.

## Architecture Overview

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend      │    │    API Routes    │    │   Services      │
│   (Next.js)     │◄──►│   (/api/*)       │◄──►│   (PDF/AI/Export)│
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   UI Components │    │   Authentication │    │   External APIs │
│   (React)       │    │   (Clerk)        │    │   (OpenAI, etc) │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## Key Services

### PDF Processing (`/lib/pdf.ts`)
- Text extraction using `pdf-parse`
- OCR fallback with `tesseract.js`
- File validation and metadata extraction

### AI Service (`/lib/ai-service.ts`)
- Document analysis using AI models
- HTML/CSS slide generation
- Structured content creation

### Export Service (`/lib/export-service.ts`)
- PowerPoint generation with `pptxgenjs`
- PDF generation with `puppeteer`
- High-quality image conversion

## Troubleshooting

### Common Issues

**"Clerk authentication failed"**
- Check that your Clerk keys are correct in `.env.local`
- Ensure your Clerk application is properly configured

**"Supabase connection failed"**
- Verify your Supabase URL and keys
- Check that the migration has been run
- Ensure RLS policies are properly set

**"AI generation failed"**
- Check your API keys (OpenAI/Anthropic)
- Verify you have sufficient credits/quota
- Check the API rate limits

**"Export failed"**
- Ensure Puppeteer can run in your environment
- Check available system memory
- Verify file permissions

### Debug Mode

Enable debug logging by setting:
```
LOG_LEVEL=debug
```

### Performance Optimization

- Increase `MAX_FILE_SIZE` for larger documents
- Adjust `RATE_LIMIT_REQUESTS_PER_HOUR` for your needs
- Configure Puppeteer settings for your server environment

## Security Considerations

- All API routes are protected with Clerk authentication
- Row Level Security ensures data isolation
- File uploads are validated and size-limited
- Rate limiting prevents abuse
- No sensitive data is exposed to the client

## Monitoring

The application includes basic monitoring:

- User presentation statistics
- Generation job tracking
- Error logging
- Performance metrics

For advanced monitoring, consider integrating:

- Sentry for error tracking
- Vercel Analytics for user insights
- Custom logging solutions

## Support

For issues and questions:

1. Check the [Troubleshooting](#troubleshooting) section
2. Review the code documentation
3. Check API responses in browser dev tools
4. Verify environment variables are set correctly

## License

This project is licensed under the MIT License.