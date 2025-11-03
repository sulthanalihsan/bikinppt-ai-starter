# BikinPPT.ai

🤖 **AI-Powered Presentation Generator** - Transform your PDF documents into beautiful presentations with AI

![BikinPPT.ai](https://img.shields.io/badge/BikinPPT.ai-AI%20Presentation-blue)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-blue)
![Tailwind](https://img.shields.io/badge/Tailwind-06B6D4)
![Clerk](https://img.shields.io/badge/Clerk-purple)

Upload PDF documents and let AI create stunning presentations in minutes. Export to PowerPoint or PDF.

## ✨ Features

- 📄 **Smart PDF Processing** - Extract text with OCR fallback for image-based PDFs
- 🤖 **AI Analysis** - Claude/GPT-powered content analysis and key point extraction
- 🎨 **Beautiful HTML/CSS Slides** - Professional, responsive slide designs
- 🎭 **Multiple Themes** - Choose from Modern, Corporate, Creative, Minimal, and Academic themes
- 📱 **Fully Responsive** - Works perfectly on desktop, tablet, and mobile
- 📊 **Export Options** - Download as PowerPoint (.pptx) or PDF
- 🔐 **Secure Authentication** - User login with Clerk
- 📚 **Presentation Library** - Save, organize, and manage all your presentations
- 🌍 **Multi-language** - Support for Bahasa Indonesia and English
- ⚡ **Real-time Progress** - Live generation status with step-by-step updates

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ installed
- [Clerk](https://clerk.com/) account for authentication
- [Supabase](https://supabase.com/) account for database
- [OpenAI](https://platform.openai.com/) or [Anthropic](https://console.anthropic.com/) API key for AI features

### 1. Clone and Install

```bash
git clone <repository-url>
cd bikinppt-ai
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env.local
```

Fill in your API keys in `.env.local`:
```env
# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Supabase Database
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# AI Services (at least one required)
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
```

### 3. Database Setup

1. Go to your Supabase project
2. Open the SQL Editor
3. Run the migration: `supabase/migrations/001_initial_schema.sql`

### 4. Start Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see your app!

## 🏗️ Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Authentication:** [Clerk](https://clerk.com/)
- **Database:** [Supabase](https://supabase.com/) with Row Level Security
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **UI Components:** [shadcn/ui](https://ui.shadcn.com/)
- **AI Integration:** [Vercel AI SDK](https://sdk.vercel.ai/) with OpenAI & Anthropic
- **PDF Processing:** pdf-parse, tesseract.js
- **Export:** Puppeteer, PptxGenJS

## 📋 How It Works

1. **Upload PDF** - Users upload their PDF documents
2. **Content Analysis** - AI extracts and analyzes the content
3. **Slide Generation** - AI creates HTML/CSS slides with professional designs
4. **Preview & Edit** - Users can preview and make adjustments
5. **Export** - Download as PowerPoint or PDF

## 🎯 Project Structure

```
bikinppt-ai/
├── src/
│   ├── app/                        # Next.js app router
│   │   ├── api/
│   │   │   ├── generate/           # Main generation API
│   │   │   ├── download/           # Export endpoints
│   │   │   ├── presentations/      # CRUD operations
│   │   │   └── status/             # Job status tracking
│   │   ├── page.tsx                # Main application page
│   │   └── layout.tsx              # Root layout
│   ├── components/
│   │   ├── ui/                     # shadcn/ui components
│   │   ├── presentation-generator.tsx
│   │   ├── presentation-viewer.tsx
│   │   └── presentation-list.tsx
│   └── lib/
│       ├── pdf.ts                  # PDF processing service
│       ├── ai-service.ts           # AI integration
│       ├── export-service.ts       # Export functionality
│       ├── supabase-client.ts      # Database client
│       ├── file-utils.ts           # File utilities
│       ├── types.ts                # Type definitions
│       └── constants.ts            # App constants
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql  # Database schema
├── documentation/
│   └── setup.md                    # Setup guide
├── .env.example                    # Environment template
└── README.md                       # This file
```

## 🎨 Available Themes

- **Modern** - Clean, contemporary design with blue accents
- **Corporate** - Professional gray palette for business presentations
- **Creative** - Vibrant colors for artistic presentations
- **Minimal** - Simple, elegant black and white design
- **Academic** - Traditional scholarly theme with serif fonts

## 🔧 Configuration

### Required Services

#### 1. Clerk Authentication
1. Create account at [Clerk Dashboard](https://dashboard.clerk.com/)
2. Create new application
3. Copy Publishable Key and Secret Key to `.env.local`

#### 2. Supabase Database
1. Create project at [Supabase Dashboard](https://supabase.com/dashboard)
2. Run the provided migration
3. Copy URL and Anon Key to `.env.local`

#### 3. AI Services (Choose at least one)

**OpenAI:**
```
OPENAI_API_KEY=sk-...
```

**Anthropic (Claude):**
```
ANTHROPIC_API_KEY=sk-ant-...
```

## 🚀 Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import repository in Vercel
3. Add environment variables
4. Deploy!

### Docker

```bash
docker build -t bikinppt-ai .
docker run -p 3000:3000 --env-file .env.local bikinppt-ai
```

## 🔒 Security Features

- 🔐 User authentication with Clerk
- 🛡️ Row Level Security (RLS) for data isolation
- 📊 Rate limiting to prevent abuse
- 🔍 File validation and size limits
- 🚫 No sensitive data exposure to clients

## 📊 Features in Detail

### PDF Processing
- Text extraction from native PDFs
- OCR support for image-based PDFs
- Automatic content type detection
- File size and format validation

### AI Analysis
- Intelligent content summarization
- Key point extraction
- Structure suggestion
- Multi-language support (Indonesian/English)

### Export System
- High-quality PowerPoint (.pptx) generation
- PDF export with proper formatting
- Theme-based styling preservation
- Batch export capabilities

## 🐛 Troubleshooting

Common issues and solutions:

1. **Authentication errors** - Check Clerk keys
2. **Database connection** - Verify Supabase configuration
3. **AI generation fails** - Check API keys and quotas
4. **Export issues** - Ensure sufficient system resources

For detailed troubleshooting, see [documentation/setup.md](documentation/setup.md)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Clerk](https://clerk.com/) for authentication
- [Supabase](https://supabase.com/) for database services
- [Vercel](https://vercel.com/) for hosting and AI SDK
- [shadcn/ui](https://ui.shadcn.com/) for beautiful components