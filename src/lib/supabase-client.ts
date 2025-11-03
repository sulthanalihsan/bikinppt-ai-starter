import { createClient } from '@supabase/supabase-js';
import {
  DatabasePresentation,
  DatabaseJob,
  Presentation,
  GenerationJob,
  PresentationStatus
} from './types';

// Environment variables should be set in .env.local
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export class SupabaseService {
  /**
   * Save a presentation to the database
   */
  async savePresentation(presentation: Presentation, userId: string): Promise<string> {
    try {
      const dbPresentation: Omit<DatabasePresentation, 'created_at' | 'updated_at'> = {
        id: presentation.id,
        user_id: userId,
        title: presentation.title,
        description: presentation.description,
        slides: presentation.slides,
        theme: presentation.theme,
        status: presentation.status,
        source_file_url: presentation.metadata.sourceFile,
        metadata: {
          processing_time: presentation.metadata.processingTime,
          slide_count: presentation.metadata.slideCount,
          estimated_duration: presentation.metadata.estimatedDuration,
        },
      };

      const { data, error } = await supabase
        .from('presentations')
        .upsert(dbPresentation)
        .select('id')
        .single();

      if (error) {
        console.error('Error saving presentation:', error);
        throw new Error(`Failed to save presentation: ${error.message}`);
      }

      return data.id;
    } catch (error) {
      console.error('Save presentation error:', error);
      throw error;
    }
  }

  /**
   * Get a presentation by ID
   */
  async getPresentation(id: string, userId: string): Promise<Presentation | null> {
    try {
      const { data, error } = await supabase
        .from('presentations')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Not found
        }
        throw new Error(`Failed to get presentation: ${error.message}`);
      }

      return this.mapDatabaseToPresentation(data);
    } catch (error) {
      console.error('Get presentation error:', error);
      throw error;
    }
  }

  /**
   * Get all presentations for a user
   */
  async getUserPresentations(
    userId: string,
    options: {
      limit?: number;
      offset?: number;
      status?: PresentationStatus;
    } = {}
  ): Promise<Presentation[]> {
    try {
      let query = supabase
        .from('presentations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (options.status) {
        query = query.eq('status', options.status);
      }

      if (options.limit) {
        query = query.limit(options.limit);
      }

      if (options.offset) {
        query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to get user presentations: ${error.message}`);
      }

      return (data || []).map(this.mapDatabaseToPresentation);
    } catch (error) {
      console.error('Get user presentations error:', error);
      throw error;
    }
  }

  /**
   * Delete a presentation
   */
  async deletePresentation(id: string, userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('presentations')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        throw new Error(`Failed to delete presentation: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Delete presentation error:', error);
      throw error;
    }
  }

  /**
   * Save/update a generation job
   */
  async saveJob(job: GenerationJob): Promise<string> {
    try {
      const dbJob: Omit<DatabaseJob, 'created_at' | 'updated_at'> = {
        id: job.id,
        user_id: job.userId,
        status: job.status,
        progress: job.progress,
        current_step: job.currentStep,
        error: job.error,
        estimated_completion: job.estimatedCompletion?.toISOString(),
        result: job.result ? this.mapPresentationToDatabase(job.result) : undefined,
      };

      const { data, error } = await supabase
        .from('generation_jobs')
        .upsert(dbJob)
        .select('id')
        .single();

      if (error) {
        throw new Error(`Failed to save job: ${error.message}`);
      }

      return data.id;
    } catch (error) {
      console.error('Save job error:', error);
      throw error;
    }
  }

  /**
   * Get a job by ID
   */
  async getJob(id: string, userId: string): Promise<GenerationJob | null> {
    try {
      const { data, error } = await supabase
        .from('generation_jobs')
        .select('*')
        .eq('id', id)
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Not found
        }
        throw new Error(`Failed to get job: ${error.message}`);
      }

      return this.mapDatabaseToJob(data);
    } catch (error) {
      console.error('Get job error:', error);
      throw error;
    }
  }

  /**
   * Update job status and progress
   */
  async updateJobProgress(
    id: string,
    userId: string,
    updates: {
      status?: PresentationStatus;
      progress?: number;
      currentStep?: string;
      error?: string;
      result?: Presentation;
    }
  ): Promise<void> {
    try {
      const updateData: any = {
        updated_at: new Date().toISOString(),
      };

      if (updates.status !== undefined) updateData.status = updates.status;
      if (updates.progress !== undefined) updateData.progress = updates.progress;
      if (updates.currentStep !== undefined) updateData.current_step = updates.currentStep;
      if (updates.error !== undefined) updateData.error = updates.error;
      if (updates.result !== undefined) {
        updateData.result = this.mapPresentationToDatabase(updates.result);
      }

      const { error } = await supabase
        .from('generation_jobs')
        .update(updateData)
        .eq('id', id)
        .eq('user_id', userId);

      if (error) {
        throw new Error(`Failed to update job: ${error.message}`);
      }
    } catch (error) {
      console.error('Update job error:', error);
      throw error;
    }
  }

  /**
   * Clean up old jobs and presentations
   */
  async cleanupOldData(daysOld: number = 30): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      // Clean up old jobs
      const { error: jobError } = await supabase
        .from('generation_jobs')
        .delete()
        .lt('created_at', cutoffDate.toISOString())
        .in('status', ['completed', 'failed', 'cancelled']);

      if (jobError) {
        console.error('Error cleaning up old jobs:', jobError);
      }

      // Clean up old completed presentations (keep for longer)
      const presentationCutoff = new Date();
      presentationCutoff.setDate(presentationCutoff.getDate() - (daysOld * 3));

      const { error: presError } = await supabase
        .from('presentations')
        .delete()
        .lt('created_at', presentationCutoff.toISOString())
        .eq('status', 'completed');

      if (presError) {
        console.error('Error cleaning up old presentations:', presError);
      }

      console.log('Cleanup completed');
    } catch (error) {
      console.error('Cleanup error:', error);
    }
  }

  /**
   * Map database presentation to application presentation
   */
  private mapDatabaseToPresentation(data: DatabasePresentation): Presentation {
    return {
      id: data.id,
      title: data.title,
      description: data.description,
      slides: data.slides,
      theme: data.theme,
      metadata: {
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
        userId: data.user_id,
        sourceFile: data.source_file_url,
        processingTime: data.metadata.processing_time,
        slideCount: data.metadata.slide_count,
        estimatedDuration: data.metadata.estimated_duration,
      },
      status: data.status,
    };
  }

  /**
   * Map application presentation to database presentation
   */
  private mapPresentationToDatabase(presentation: Presentation): Omit<DatabasePresentation, 'created_at' | 'updated_at'> {
    return {
      id: presentation.id,
      user_id: presentation.metadata.userId!,
      title: presentation.title,
      description: presentation.description,
      slides: presentation.slides,
      theme: presentation.theme,
      status: presentation.status,
      source_file_url: presentation.metadata.sourceFile,
      metadata: {
        processing_time: presentation.metadata.processingTime,
        slide_count: presentation.metadata.slideCount,
        estimated_duration: presentation.metadata.estimatedDuration,
      },
    };
  }

  /**
   * Map database job to application job
   */
  private mapDatabaseToJob(data: DatabaseJob): GenerationJob {
    return {
      id: data.id,
      userId: data.user_id,
      status: data.status,
      progress: data.progress,
      currentStep: data.current_step,
      error: data.error,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
      estimatedCompletion: data.estimated_completion ? new Date(data.estimated_completion) : undefined,
      result: data.result ? this.mapDatabaseToPresentation(data.result) : undefined,
    };
  }
}

// Singleton instance
export const supabaseService = new SupabaseService();