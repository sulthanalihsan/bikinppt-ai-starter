import { z } from 'zod';

// Core Types
export interface PresentationSlide {
  id: string;
  title: string;
  content: string;
  htmlContent: string;
  cssContent: string;
  layout: string;
  order: number;
  metadata?: {
    estimatedDuration?: number; // in seconds
    keyPoints?: string[];
  };
}

export interface Presentation {
  id: string;
  title: string;
  description?: string;
  slides: PresentationSlide[];
  theme: PresentationTheme;
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    userId?: string;
    sourceFile?: string;
    processingTime: number;
    slideCount: number;
    estimatedDuration: number; // in minutes
  };
  status: PresentationStatus;
}

export interface PresentationTheme {
  name: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
  customStyles?: Record<string, string>;
}

export interface DocumentAnalysis {
  summary: string;
  keyPoints: string[];
  suggestedStructure: PresentationStructure[];
  estimatedSlideCount: number;
  mainTopics: string[];
  metadata: {
    wordCount: number;
    pageCount: number;
    processingMethod: 'text' | 'ocr' | 'mixed';
    confidence: number; // 0-1
  };
}

export interface PresentationStructure {
  type: 'title' | 'section' | 'content' | 'conclusion';
  title: string;
  description: string;
  estimatedSlides: number;
  keyPoints: string[];
}

export type PresentationStatus =
  | 'pending'
  | 'analyzing'
  | 'generating'
  | 'completed'
  | 'failed'
  | 'cancelled';

// API Types
export interface GenerationRequest {
  file: File;
  instructions?: string;
  theme: PresentationTheme;
  slideCount?: number;
  language?: 'en' | 'id' | 'both';
  exportFormat?: 'pptx' | 'pdf';
}

export interface GenerationJob {
  id: string;
  userId: string;
  status: PresentationStatus;
  progress: number; // 0-100
  currentStep: string;
  result?: Presentation;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
  estimatedCompletion?: Date;
}

export interface GenerationResponse {
  jobId: string;
  status: PresentationStatus;
  message: string;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// File Processing Types
export interface ProcessedPDFContent {
  text: string;
  metadata: {
    pageCount: number;
    hasImages: boolean;
    processingMethod: 'text' | 'ocr' | 'mixed';
    processingTime: number;
  };
}

export interface FileMetadata {
  name: string;
  size: number;
  type: string;
  lastModified?: Date;
}

// UI Component Types
export interface UploadZoneProps {
  onFileSelect: (file: File) => void;
  isProcessing: boolean;
  acceptedTypes: string[];
  maxSize: number;
}

export interface SlidePreviewProps {
  slides: PresentationSlide[];
  currentSlideIndex: number;
  onSlideChange: (index: number) => void;
  theme: PresentationTheme;
}

export interface ProgressBarProps {
  progress: number;
  status: PresentationStatus;
  message: string;
}

export interface ThemeSelectorProps {
  themes: PresentationTheme[];
  selectedTheme: PresentationTheme;
  onThemeChange: (theme: PresentationTheme) => void;
}

// Validation Schemas
export const FileUploadSchema = z.object({
  file: z.instanceof(File),
  instructions: z.string().optional(),
  theme: z.object({
    name: z.string(),
    primaryColor: z.string(),
    secondaryColor: z.string(),
    backgroundColor: z.string(),
    textColor: z.string(),
    fontFamily: z.string(),
  }),
  slideCount: z.number().min(1).max(50).optional(),
  language: z.enum(['en', 'id', 'both']).optional(),
  exportFormat: z.enum(['pptx', 'pdf']).optional(),
});

export const PresentationSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  description: z.string().optional(),
  slides: z.array(z.object({
    id: z.string(),
    title: z.string(),
    content: z.string(),
    htmlContent: z.string(),
    cssContent: z.string(),
    layout: z.string(),
    order: z.number(),
  })),
  theme: z.object({
    name: z.string(),
    primaryColor: z.string(),
    secondaryColor: z.string(),
    backgroundColor: z.string(),
    textColor: z.string(),
    fontFamily: z.string(),
  }),
  metadata: z.object({
    createdAt: z.date(),
    updatedAt: z.date(),
    userId: z.string().optional(),
    sourceFile: z.string().optional(),
    processingTime: z.number(),
    slideCount: z.number(),
    estimatedDuration: z.number(),
  }),
  status: z.enum(['pending', 'analyzing', 'generating', 'completed', 'failed', 'cancelled']),
});

export const GenerationJobSchema = z.object({
  id: z.string(),
  userId: z.string(),
  status: z.enum(['pending', 'analyzing', 'generating', 'completed', 'failed', 'cancelled']),
  progress: z.number().min(0).max(100),
  currentStep: z.string(),
  result: PresentationSchema.optional(),
  error: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
  estimatedCompletion: z.date().optional(),
});

// Database Types (for Supabase)
export interface DatabasePresentation {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  slides: PresentationSlide[];
  theme: PresentationTheme;
  status: PresentationStatus;
  source_file_url?: string;
  metadata: {
    processing_time: number;
    slide_count: number;
    estimated_duration: number;
  };
  created_at: string;
  updated_at: string;
}

export interface DatabaseJob {
  id: string;
  user_id: string;
  status: PresentationStatus;
  progress: number;
  current_step: string;
  result?: DatabasePresentation;
  error?: string;
  created_at: string;
  updated_at: string;
  estimated_completion?: string;
}

// Export Types
export interface ExportOptions {
  format: 'pptx' | 'pdf';
  quality: 'low' | 'medium' | 'high';
  includeNotes?: boolean;
  includeAnimations?: boolean;
}

export interface ExportResult {
  fileUrl: string;
  fileName: string;
  fileSize: number;
  format: string;
  expiresAt: Date;
}

// Error Types
export interface AppError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

// Utility Types
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;