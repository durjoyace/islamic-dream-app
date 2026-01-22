-- Dream Submissions table
CREATE TABLE dream_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  dream_text TEXT NOT NULL,
  context TEXT, -- Life situation context
  dream_timing VARCHAR(50), -- e.g., 'after_fajr', 'late_night', etc.
  preferred_school_id UUID NOT NULL REFERENCES schools_of_thought(id),

  -- AI Interpretation Results
  ai_interpretation TEXT,
  fidelity_score INTEGER CHECK (fidelity_score >= 0 AND fidelity_score <= 100),
  fidelity_level VARCHAR(20) CHECK (fidelity_level IN ('verified', 'scholarly', 'interpreted', 'speculative')),
  citations JSONB, -- Array of citation objects
  detected_symbols JSONB, -- Array of detected symbol IDs
  rag_context_used JSONB, -- For debugging: what context was retrieved

  -- Review Status
  review_status VARCHAR(20) DEFAULT 'pending' CHECK (review_status IN ('pending', 'in_review', 'approved', 'revised', 'rejected')),
  review_requested BOOLEAN DEFAULT FALSE,

  -- Metadata
  language VARCHAR(5) DEFAULT 'en',
  is_public BOOLEAN DEFAULT FALSE, -- Can be shown anonymously in examples
  tokens_used INTEGER,
  processing_time_ms INTEGER,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for dream submissions
CREATE INDEX idx_dreams_user ON dream_submissions(user_id);
CREATE INDEX idx_dreams_school ON dream_submissions(preferred_school_id);
CREATE INDEX idx_dreams_status ON dream_submissions(review_status);
CREATE INDEX idx_dreams_review_requested ON dream_submissions(review_requested) WHERE review_requested = TRUE;
CREATE INDEX idx_dreams_created ON dream_submissions(created_at DESC);
CREATE INDEX idx_dreams_public ON dream_submissions(is_public) WHERE is_public = TRUE;

-- Full-text search on dream text
CREATE INDEX idx_dreams_text_search ON dream_submissions USING GIN(to_tsvector('simple', dream_text));

-- Updated at trigger
CREATE TRIGGER update_dreams_updated_at
  BEFORE UPDATE ON dream_submissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Dream Bookmarks table (users can save dreams for later reference)
CREATE TABLE dream_bookmarks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  dream_id UUID NOT NULL REFERENCES dream_submissions(id) ON DELETE CASCADE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, dream_id)
);

CREATE INDEX idx_bookmarks_user ON dream_bookmarks(user_id);
