import { openai } from '@ai-sdk/openai';
import { anthropic } from '@ai-sdk/anthropic';
import { generateText, streamText } from 'ai';
import {
  DocumentAnalysis,
  PresentationSlide,
  PresentationTheme,
  PresentationStructure,
  PRESENTATION_THEMES
} from './types';
import { AI_CONFIG } from './constants';

export interface SlideGenerationOptions {
  theme: PresentationTheme;
  slideCount?: number;
  language?: 'en' | 'id' | 'both';
  customInstructions?: string;
  model?: string;
  temperature?: number;
}

export class AIService {
  private readonly defaultModel = AI_CONFIG.MODELS.CLAUDE;
  private readonly defaultTemperature = AI_CONFIG.TEMPERATURE.BALANCED;

  /**
   * Analyze document content and extract key information
   */
  async analyzeDocument(
    text: string,
    options: { language?: 'en' | 'id' | 'both' } = {}
  ): Promise<DocumentAnalysis> {
    const prompt = this.createAnalysisPrompt(text, options.language);

    try {
      const { text: result } = await generateText({
        model: this.getModel(this.defaultModel),
        prompt,
        maxTokens: AI_CONFIG.MAX_TOKENS.ANALYSIS,
        temperature: AI_CONFIG.TEMPERATURE.CONSERVATIVE,
      });

      return this.parseAnalysisResult(result);
    } catch (error) {
      console.error('Document analysis failed:', error);
      throw new Error(`Failed to analyze document: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate presentation slides based on analysis
   */
  async generateSlides(
    analysis: DocumentAnalysis,
    options: SlideGenerationOptions
  ): Promise<PresentationSlide[]> {
    const prompt = this.createSlideGenerationPrompt(analysis, options);

    try {
      const { text: result } = await generateText({
        model: this.getModel(options.model || this.defaultModel),
        prompt,
        maxTokens: AI_CONFIG.MAX_TOKENS.SLIDE_GENERATION,
        temperature: options.temperature || this.defaultTemperature,
      });

      return this.parseSlideGenerationResult(result, options.theme);
    } catch (error) {
      console.error('Slide generation failed:', error);
      throw new Error(`Failed to generate slides: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Stream slide generation for real-time progress updates
   */
  async streamSlideGeneration(
    analysis: DocumentAnalysis,
    options: SlideGenerationOptions,
    onUpdate?: (progress: number, content: string) => void
  ): Promise<PresentationSlide[]> {
    const prompt = this.createSlideGenerationPrompt(analysis, options);

    try {
      const { textStream } = await streamText({
        model: this.getModel(options.model || this.defaultModel),
        prompt,
        maxTokens: AI_CONFIG.MAX_TOKENS.SLIDE_GENERATION,
        temperature: options.temperature || this.defaultTemperature,
      });

      let accumulatedContent = '';
      let lastProgress = 0;

      for await (const chunk of textStream) {
        accumulatedContent += chunk;

        // Estimate progress based on content length
        const estimatedProgress = Math.min(
          Math.floor((accumulatedContent.length / 2000) * 100),
          95
        );

        if (estimatedProgress > lastProgress && onUpdate) {
          onUpdate(estimatedProgress, accumulatedContent);
          lastProgress = estimatedProgress;
        }
      }

      return this.parseSlideGenerationResult(accumulatedContent, options.theme);
    } catch (error) {
      console.error('Stream slide generation failed:', error);
      throw new Error(`Failed to generate slides: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Create analysis prompt for the AI
   */
  private createAnalysisPrompt(text: string, language?: 'en' | 'id' | 'both'): string {
    const langInstruction = language === 'id' ? 'Jawab dalam Bahasa Indonesia.' :
                           language === 'both' ? 'Jawab dalam Bahasa Indonesia dan Inggris.' :
                           'Answer in English.';

    return `You are an expert presentation content analyzer. ${langInstruction}

Analyze the following document text and extract the most important information for creating a presentation.

Document text:
"""
${text.substring(0, 10000)} ${text.length > 10000 ? '...(truncated)' : ''}
"""

Please provide a structured analysis in the following JSON format:

\`\`\`json
{
  "summary": "A concise summary of the document's main purpose and key message",
  "keyPoints": [
    "Main point 1",
    "Main point 2",
    "Main point 3",
    "Main point 4",
    "Main point 5"
  ],
  "mainTopics": [
    "Topic 1",
    "Topic 2",
    "Topic 3"
  ],
  "suggestedStructure": [
    {
      "type": "title",
      "title": "Presentation Title",
      "description": "Brief description of the presentation",
      "estimatedSlides": 1,
      "keyPoints": ["Opening hook", "Main message"]
    },
    {
      "type": "section",
      "title": "Section 1: [Topic Name]",
      "description": "Overview of this section",
      "estimatedSlides": 2,
      "keyPoints": ["Key point 1", "Key point 2"]
    }
  ],
  "estimatedSlideCount": 8,
  "metadata": {
    "confidence": 0.9,
    "complexity": "medium"
  }
}
\`\`\`

Focus on extracting the most impactful and presentation-worthy content. Prioritize clarity and visual storytelling potential.`;
  }

  /**
   * Create slide generation prompt for the AI
   */
  private createSlideGenerationPrompt(
    analysis: DocumentAnalysis,
    options: SlideGenerationOptions
  ): string {
    const { theme, slideCount, language, customInstructions } = options;
    const targetCount = slideCount || Math.min(analysis.estimatedSlideCount, 10);

    const langInstruction = language === 'id' ? 'Generate slides in Bahasa Indonesia.' :
                           language === 'both' ? 'Generate slides in both Bahasa Indonesia and English where appropriate.' :
                           'Generate slides in English.';

    return `You are an expert presentation designer and content creator. ${langInstruction}

Based on the following document analysis, create a compelling presentation with ${targetCount} slides.

Document Analysis:
\`\`\`json
${JSON.stringify(analysis, null, 2)}
\`\`\`

Theme Configuration:
- Name: ${theme.name}
- Primary Color: ${theme.primaryColor}
- Secondary Color: ${theme.secondaryColor}
- Background Color: ${theme.backgroundColor}
- Text Color: ${theme.textColor}
- Font Family: ${theme.fontFamily}

${customInstructions ? `Custom Instructions: ${customInstructions}` : ''}

Generate presentation slides in the following JSON format:

\`\`\`json
{
  "slides": [
    {
      "id": "slide-1",
      "title": "Slide Title",
      "content": "Main content for this slide",
      "htmlContent": "<div class='slide'>...</div>",
      "cssContent": ".slide { ... }",
      "layout": "title",
      "order": 1,
      "metadata": {
        "keyPoints": ["Point 1", "Point 2"],
        "estimatedDuration": 60
      }
    }
  ]
}
\`\`\`

Requirements:
1. Create exactly ${targetCount} slides with logical flow
2. Each slide should have professional, visually appealing HTML and CSS
3. Use the theme colors and fonts consistently
4. Include proper CSS for responsive design
5. HTML should be semantic and accessible
6. CSS should include animations and transitions where appropriate
7. Content should be concise and presentation-ready
8. Include visual hierarchy with proper typography
9. Add relevant data visualizations or diagrams if applicable
10. Ensure slides are not text-heavy - use bullet points and visual elements

Generate modern, professional slides that engage the audience and communicate the key message effectively.`;
  }

  /**
   * Parse analysis result from AI response
   */
  private parseAnalysisResult(result: string): DocumentAnalysis {
    try {
      // Extract JSON from the response
      const jsonMatch = result.match(/```json\n([\s\S]*?)\n```/);
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response');
      }

      const parsed = JSON.parse(jsonMatch[1]);

      return {
        summary: parsed.summary || 'No summary available',
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
        suggestedStructure: Array.isArray(parsed.suggestedStructure) ? parsed.suggestedStructure : [],
        estimatedSlideCount: parsed.estimatedSlideCount || 5,
        mainTopics: Array.isArray(parsed.mainTopics) ? parsed.mainTopics : [],
        metadata: {
          wordCount: 0, // Will be calculated elsewhere
          pageCount: 1,  // Will be calculated elsewhere
          processingMethod: 'text',
          confidence: parsed.metadata?.confidence || 0.5,
        },
      };
    } catch (error) {
      console.error('Failed to parse analysis result:', error);
      // Fallback analysis
      return {
        summary: 'Analysis failed, using fallback',
        keyPoints: ['Unable to extract key points'],
        suggestedStructure: [],
        estimatedSlideCount: 3,
        mainTopics: ['Unknown'],
        metadata: {
          wordCount: 0,
          pageCount: 1,
          processingMethod: 'text',
          confidence: 0.1,
        },
      };
    }
  }

  /**
   * Parse slide generation result from AI response
   */
  private parseSlideGenerationResult(result: string, theme: PresentationTheme): PresentationSlide[] {
    try {
      // Extract JSON from the response
      const jsonMatch = result.match(/```json\n([\s\S]*?)\n```/);
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response');
      }

      const parsed = JSON.parse(jsonMatch[1]);
      const slides = Array.isArray(parsed.slides) ? parsed.slides : [];

      return slides.map((slide: any, index: number) => ({
        id: slide.id || `slide-${index + 1}`,
        title: slide.title || `Slide ${index + 1}`,
        content: slide.content || '',
        htmlContent: this.enhanceHTML(slide.htmlContent || '', theme),
        cssContent: this.enhanceCSS(slide.cssContent || '', theme),
        layout: slide.layout || 'bullet_points',
        order: slide.order || index + 1,
        metadata: slide.metadata || {
          estimatedDuration: 60,
          keyPoints: [],
        },
      }));
    } catch (error) {
      console.error('Failed to parse slide generation result:', error);
      // Fallback slides
      return this.generateFallbackSlides(theme);
    }
  }

  /**
   * Enhance HTML with theme-specific improvements
   */
  private enhanceHTML(html: string, theme: PresentationTheme): string {
    return `
<div class="slide" style="font-family: ${theme.fontFamily}; color: ${theme.textColor}; background-color: ${theme.backgroundColor};">
  ${html}
</div>
    `.trim();
  }

  /**
   * Enhance CSS with theme-specific improvements
   */
  private enhanceCSS(css: string, theme: PresentationTheme): string {
    const baseCSS = `
.slide {
  width: 100%;
  height: 100vh;
  padding: 2rem;
  box-sizing: border-box;
  overflow: hidden;
}

.slide h1 {
  color: ${theme.primaryColor};
  font-size: 2.5rem;
  margin-bottom: 1rem;
  font-weight: bold;
}

.slide h2 {
  color: ${theme.primaryColor};
  font-size: 2rem;
  margin-bottom: 0.75rem;
}

.slide h3 {
  color: ${theme.secondaryColor};
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
}

.slide p {
  font-size: 1.125rem;
  line-height: 1.6;
  margin-bottom: 1rem;
}

.slide ul, .slide ol {
  margin-left: 1.5rem;
  margin-bottom: 1rem;
}

.slide li {
  margin-bottom: 0.5rem;
  font-size: 1.125rem;
}

.slide .highlight {
  color: ${theme.primaryColor};
  font-weight: bold;
}

.slide .accent {
  color: ${theme.secondaryColor};
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.slide > * {
  animation: fadeIn 0.6s ease-out forwards;
}
    `;

    return `${baseCSS}\n${css}`;
  }

  /**
   * Generate fallback slides if AI fails
   */
  private generateFallbackSlides(theme: PresentationTheme): PresentationSlide[] {
    return [
      {
        id: 'slide-1',
        title: 'Presentation',
        content: 'Your presentation is being prepared',
        htmlContent: `
<div class="slide" style="font-family: ${theme.fontFamily}; color: ${theme.textColor}; background-color: ${theme.backgroundColor}; display: flex; align-items: center; justify-content: center; height: 100vh;">
  <div style="text-align: center;">
    <h1 style="color: ${theme.primaryColor};">Presentation</h1>
    <p style="font-size: 1.25rem;">Your presentation is being prepared...</p>
  </div>
</div>
        `,
        cssContent: `
.slide { font-family: ${theme.fontFamily}; color: ${theme.textColor}; background-color: ${theme.backgroundColor}; }
h1 { color: ${theme.primaryColor}; }
        `,
        layout: 'title',
        order: 1,
      },
    ];
  }

  /**
   * Get AI model instance
   */
  private getModel(modelName: string) {
    switch (modelName) {
      case AI_CONFIG.MODELS.GPT4:
      case AI_CONFIG.MODELS.GPT35:
        return openai(modelName);
      case AI_CONFIG.MODELS.CLAUDE:
      default:
        return anthropic(modelName);
    }
  }
}

// Singleton instance
export const aiService = new AIService();