-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE presentation_status AS ENUM (
  'pending',
  'analyzing',
  'generating',
  'completed',
  'failed',
  'cancelled'
);

-- Create presentations table
CREATE TABLE IF NOT EXISTS presentations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  slides JSONB NOT NULL DEFAULT '[]'::jsonb,
  theme JSONB NOT NULL DEFAULT '{}'::jsonb,
  status presentation_status NOT NULL DEFAULT 'pending',
  source_file_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create generation_jobs table
CREATE TABLE IF NOT EXISTS generation_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL,
  status presentation_status NOT NULL DEFAULT 'pending',
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  current_step TEXT NOT NULL DEFAULT 'Starting...',
  result_id UUID REFERENCES presentations(id) ON DELETE SET NULL,
  error TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  estimated_completion TIMESTAMPTZ
);

-- Create user_presentation_stats table for analytics
CREATE TABLE IF NOT EXISTS user_presentation_stats (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT NOT NULL UNIQUE,
  total_presentations INTEGER NOT NULL DEFAULT 0,
  completed_presentations INTEGER NOT NULL DEFAULT 0,
  total_slides_generated INTEGER NOT NULL DEFAULT 0,
  last_generation_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_presentations_user_id ON presentations(user_id);
CREATE INDEX IF NOT EXISTS idx_presentations_status ON presentations(status);
CREATE INDEX IF NOT EXISTS idx_presentations_created_at ON presentations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_presentations_user_status ON presentations(user_id, status);

CREATE INDEX IF NOT EXISTS idx_generation_jobs_user_id ON generation_jobs(user_id);
CREATE INDEX IF NOT EXISTS idx_generation_jobs_status ON generation_jobs(status);
CREATE INDEX IF NOT EXISTS idx_generation_jobs_created_at ON generation_jobs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_stats_user_id ON user_presentation_stats(user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_presentations_updated_at
  BEFORE UPDATE ON presentations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_generation_jobs_updated_at
  BEFORE UPDATE ON generation_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_stats_updated_at
  BEFORE UPDATE ON user_presentation_stats
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update user presentation stats
CREATE OR REPLACE FUNCTION update_user_presentation_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Update stats when presentation is created or updated
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    INSERT INTO user_presentation_stats (user_id, total_presentations, completed_presentations, total_slides_generated, last_generation_at)
    VALUES (
      NEW.user_id,
      1,
      CASE WHEN NEW.status = 'completed' THEN 1 ELSE 0 END,
      (SELECT jsonb_array_length(NEW.slides) WHERE jsonb_typeof(NEW.slides) = 'array'),
      NEW.created_at
    )
    ON CONFLICT (user_id)
    DO UPDATE SET
      total_presentations = user_presentation_stats.total_presentations + 1,
      completed_presentations = user_presentation_stats.completed_presentations +
        CASE WHEN NEW.status = 'completed' AND OLD.status IS DISTINCT FROM NEW.status THEN 1 ELSE 0 END,
      total_slides_generated = user_presentation_stats.total_slides_generated +
        CASE WHEN TG_OP = 'INSERT' THEN (SELECT jsonb_array_length(NEW.slides) WHERE jsonb_typeof(NEW.slides) = 'array')
             WHEN TG_OP = 'UPDATE' THEN (SELECT jsonb_array_length(NEW.slides) WHERE jsonb_typeof(NEW.slides) = 'array') -
                                        (SELECT jsonb_array_length(OLD.slides) WHERE jsonb_typeof(OLD.slides) = 'array')
             ELSE 0 END,
      last_generation_at = GREATEST(user_presentation_stats.last_generation_at, NEW.created_at),
      updated_at = NOW();

    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    -- Update stats when presentation is deleted
    UPDATE user_presentation_stats SET
      total_presentations = GREATEST(total_presentations - 1, 0),
      completed_presentations = GREATEST(completed_presentations -
        CASE WHEN OLD.status = 'completed' THEN 1 ELSE 0 END, 0),
      total_slides_generated = GREATEST(total_slides_generated -
        (SELECT jsonb_array_length(OLD.slides) WHERE jsonb_typeof(OLD.slides) = 'array'), 0),
      updated_at = NOW()
    WHERE user_id = OLD.user_id;

    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for user stats
CREATE TRIGGER update_user_stats_trigger
  AFTER INSERT OR UPDATE OR DELETE ON presentations
  FOR EACH ROW EXECUTE FUNCTION update_user_presentation_stats();

-- Row Level Security (RLS) Policies
ALTER TABLE presentations ENABLE ROW LEVEL SECURITY;
ALTER TABLE generation_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_presentation_stats ENABLE ROW LEVEL SECURITY;

-- Presentations RLS policies
CREATE POLICY "Users can view own presentations"
  ON presentations FOR SELECT
  USING (user_id = auth.jwt() ->> 'sub');

CREATE POLICY "Users can insert own presentations"
  ON presentations FOR INSERT
  WITH CHECK (user_id = auth.jwt() ->> 'sub');

CREATE POLICY "Users can update own presentations"
  ON presentations FOR UPDATE
  USING (user_id = auth.jwt() ->> 'sub');

CREATE POLICY "Users can delete own presentations"
  ON presentations FOR DELETE
  USING (user_id = auth.jwt() ->> 'sub');

-- Generation Jobs RLS policies
CREATE POLICY "Users can view own generation jobs"
  ON generation_jobs FOR SELECT
  USING (user_id = auth.jwt() ->> 'sub');

CREATE POLICY "Users can insert own generation jobs"
  ON generation_jobs FOR INSERT
  WITH CHECK (user_id = auth.jwt() ->> 'sub');

CREATE POLICY "Users can update own generation jobs"
  ON generation_jobs FOR UPDATE
  USING (user_id = auth.jwt() ->> 'sub');

CREATE POLICY "Users can delete own generation jobs"
  ON generation_jobs FOR DELETE
  USING (user_id = auth.jwt() ->> 'sub');

-- User Stats RLS policies
CREATE POLICY "Users can view own stats"
  ON user_presentation_stats FOR SELECT
  USING (user_id = auth.jwt() ->> 'sub');

CREATE POLICY "Users can update own stats"
  ON user_presentation_stats FOR UPDATE
  USING (user_id = auth.jwt() ->> 'sub');

-- Function to clean up old data
CREATE OR REPLACE FUNCTION cleanup_old_data(days_to_keep INTEGER DEFAULT 30)
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER := 0;
  cutoff_date TIMESTAMPTZ := NOW() - (days_to_keep || ' days')::INTERVAL;
BEGIN
  -- Clean up old generation jobs
  DELETE FROM generation_jobs
  WHERE created_at < cutoff_date
  AND status IN ('completed', 'failed', 'cancelled');

  GET DIAGNOSTICS deleted_count = ROW_COUNT;

  -- Clean up old completed presentations (keep for longer)
  DELETE FROM presentations
  WHERE created_at < (cutoff_date - (days_to_keep || ' days')::INTERVAL)
  AND status = 'completed';

  GET DIAGNOSTICS deleted_count = deleted_count + ROW_COUNT;

  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Create function for presentation analytics
CREATE OR REPLACE FUNCTION get_presentation_analytics(user_param TEXT DEFAULT NULL)
RETURNS TABLE(
  total_presentations BIGINT,
  completed_presentations BIGINT,
  average_slides_per_presentation DECIMAL,
  most_used_theme TEXT,
  total_generation_time_seconds BIGINT,
  success_rate DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*) as total_presentations,
    COUNT(*) FILTER (WHERE status = 'completed') as completed_presentations,
    ROUND(AVG(jsonb_array_length(slides)) FILTER (WHERE jsonb_typeof(slides) = 'array'), 2) as average_slides_per_presentation,
    (theme ->> 'name') as most_used_theme,
    COALESCE(SUM((metadata ->> 'processingTime')::BIGINT), 0) as total_generation_time_seconds,
    ROUND(
      COUNT(*) FILTER (WHERE status = 'completed')::DECIMAL /
      NULLIF(COUNT(*), 0) * 100, 2
    ) as success_rate
  FROM presentations
  WHERE (user_param IS NULL OR user_id = user_param);
END;
$$ LANGUAGE plpgsql;

-- Create a view for presentation summaries
CREATE OR REPLACE VIEW presentation_summaries AS
SELECT
  id,
  user_id,
  title,
  status,
  theme ->> 'name' as theme_name,
  jsonb_array_length(slides) as slide_count,
  created_at,
  updated_at,
  metadata ->> 'processingTime' as processing_time_ms,
  metadata ->> 'estimatedDuration' as estimated_duration_minutes
FROM presentations;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;
GRANT SELECT ON ALL VIEWS IN SCHEMA public TO authenticated;