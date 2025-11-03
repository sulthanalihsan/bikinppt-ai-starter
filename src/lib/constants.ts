export const API_ENDPOINTS = {
  GENERATE: '/api/generate',
  UPLOAD: '/api/upload',
  DOWNLOAD: '/api/download',
  STATUS: '/api/status',
  PRESENTATIONS: '/api/presentations',
} as const;

export const FILE_CONSTRAINTS = {
  MAX_FILE_SIZE: 50 * 1024 * 1024, // 50MB
  ALLOWED_FILE_TYPES: ['application/pdf'],
  SUPPORTED_EXPORT_FORMATS: ['pptx', 'pdf'],
  MAX_SLIDE_COUNT: 50,
  MIN_SLIDE_COUNT: 1,
} as const;

export const OCR_CONFIG = {
  LANGUAGES: {
    ENGLISH: 'eng',
    INDONESIAN: 'ind',
    BOTH: 'eng+ind',
  },
  TIMEOUT: 300000, // 5 minutes
  QUALITY: {
    LOW: '1',
    MEDIUM: '2',
    HIGH: '3',
  },
} as const;

export const AI_CONFIG = {
  MODELS: {
    CLAUDE: 'claude-3-5-sonnet-20241022',
    GPT4: 'gpt-4-turbo',
    GPT35: 'gpt-3.5-turbo',
  },
  MAX_TOKENS: {
    ANALYSIS: 4000,
    SLIDE_GENERATION: 8000,
    TOTAL: 12000,
  },
  TEMPERATURE: {
    CONSERVATIVE: 0.1,
    BALANCED: 0.3,
    CREATIVE: 0.7,
  },
} as const;

export const PRESENTATION_THEMES = {
  MODERN: {
    name: 'Modern',
    primaryColor: '#3B82F6',
    secondaryColor: '#10B981',
    backgroundColor: '#FFFFFF',
    textColor: '#1F2937',
    fontFamily: 'Inter, sans-serif',
  },
  CORPORATE: {
    name: 'Corporate',
    primaryColor: '#1F2937',
    secondaryColor: '#6B7280',
    backgroundColor: '#F9FAFB',
    textColor: '#111827',
    fontFamily: 'Georgia, serif',
  },
  CREATIVE: {
    name: 'Creative',
    primaryColor: '#8B5CF6',
    secondaryColor: '#EC4899',
    backgroundColor: '#FEF3C7',
    textColor: '#581C87',
    fontFamily: 'Poppins, sans-serif',
  },
  MINIMAL: {
    name: 'Minimal',
    primaryColor: '#000000',
    secondaryColor: '#6B7280',
    backgroundColor: '#FFFFFF',
    textColor: '#374151',
    fontFamily: 'system-ui, sans-serif',
  },
  ACADEMIC: {
    name: 'Academic',
    primaryColor: '#1E40AF',
    secondaryColor: '#DC2626',
    backgroundColor: '#F8FAFC',
    textColor: '#1E293B',
    fontFamily: 'Times New Roman, serif',
  },
} as const;

export const SLIDE_LAYOUTS = {
  TITLE: 'title',
  TITLE_AND_SUBTITLE: 'title_and_subtitle',
  SECTION_HEADER: 'section_header',
  BULLET_POINTS: 'bullet_points',
  TWO_COLUMN: 'two_column',
  IMAGE_AND_TEXT: 'image_and_text',
  QUOTE: 'quote',
  COMPARISON: 'comparison',
  TIMELINE: 'timeline',
  DIAGRAM: 'diagram',
} as const;

export const JOB_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  ANALYZING: 'analyzing',
  GENERATING: 'generating',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled',
} as const;

export const ERROR_MESSAGES = {
  FILE_TOO_LARGE: 'File size exceeds the maximum limit of 50MB',
  INVALID_FILE_TYPE: 'Only PDF files are supported',
  UPLOAD_FAILED: 'Failed to upload file. Please try again.',
  PROCESSING_FAILED: 'Failed to process the file. Please check if it contains readable content.',
  AI_ERROR: 'AI service is temporarily unavailable. Please try again later.',
  GENERATION_FAILED: 'Failed to generate presentation. Please try again.',
  DOWNLOAD_FAILED: 'Failed to download file. Please try again.',
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  TIMEOUT: 'Processing timed out. Please try with a smaller file.',
  QUOTA_EXCEEDED: 'You have exceeded your usage limit. Please try again later.',
} as const;

export const SUCCESS_MESSAGES = {
  FILE_UPLOADED: 'File uploaded successfully',
  ANALYSIS_COMPLETE: 'Document analysis complete',
  GENERATION_COMPLETE: 'Presentation generated successfully',
  DOWNLOAD_READY: 'Your file is ready for download',
  SAVED: 'Presentation saved successfully',
} as const;

export const ANIMATION_DURATION = {
  FAST: 150,
  NORMAL: 300,
  SLOW: 500,
} as const;

export const BREAKPOINTS = {
  SM: '640px',
  MD: '768px',
  LG: '1024px',
  XL: '1280px',
  '2XL': '1536px',
} as const;