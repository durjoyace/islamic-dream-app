-- Sources table (books and texts)
CREATE TABLE sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title_en VARCHAR(255) NOT NULL,
  title_ar VARCHAR(255),
  title_ur VARCHAR(255),
  author_en VARCHAR(255) NOT NULL,
  author_ar VARCHAR(255),
  author_ur VARCHAR(255),
  school_id UUID REFERENCES schools_of_thought(id),
  publication_year INTEGER,
  description TEXT,
  is_primary_source BOOLEAN DEFAULT FALSE,
  source_type VARCHAR(50) DEFAULT 'book' CHECK (source_type IN ('book', 'hadith_collection', 'scholarly_work', 'commentary')),
  credibility_score INTEGER DEFAULT 80 CHECK (credibility_score >= 0 AND credibility_score <= 100),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for sources
CREATE INDEX idx_sources_school ON sources(school_id);
CREATE INDEX idx_sources_type ON sources(source_type);
CREATE INDEX idx_sources_primary ON sources(is_primary_source);

-- Dream Symbols table
CREATE TABLE dream_symbols (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug VARCHAR(100) UNIQUE NOT NULL,
  name_en VARCHAR(100) NOT NULL,
  name_ar VARCHAR(100),
  name_ur VARCHAR(100),
  description_en TEXT,
  description_ar TEXT,
  description_ur TEXT,
  category VARCHAR(50),
  aliases JSONB, -- {"en": ["water", "river"], "ar": ["ماء", "نهر"]}
  search_vector TSVECTOR,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create search vector trigger for multilingual search
CREATE OR REPLACE FUNCTION update_symbol_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', COALESCE(NEW.name_en, '')), 'A') ||
    setweight(to_tsvector('simple', COALESCE(NEW.name_ar, '')), 'A') ||
    setweight(to_tsvector('simple', COALESCE(NEW.name_ur, '')), 'A') ||
    setweight(to_tsvector('simple', COALESCE(NEW.description_en, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(NEW.description_ar, '')), 'B') ||
    setweight(to_tsvector('simple', COALESCE(NEW.description_ur, '')), 'B');
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_symbol_search_vector_trigger
  BEFORE INSERT OR UPDATE ON dream_symbols
  FOR EACH ROW
  EXECUTE FUNCTION update_symbol_search_vector();

-- Indexes for symbols
CREATE INDEX idx_symbols_slug ON dream_symbols(slug);
CREATE INDEX idx_symbols_category ON dream_symbols(category);
CREATE INDEX idx_symbols_search ON dream_symbols USING GIN(search_vector);
CREATE INDEX idx_symbols_name_en_trgm ON dream_symbols USING GIN(name_en gin_trgm_ops);
CREATE INDEX idx_symbols_name_ar_trgm ON dream_symbols USING GIN(name_ar gin_trgm_ops);
CREATE INDEX idx_symbols_name_ur_trgm ON dream_symbols USING GIN(name_ur gin_trgm_ops);

-- Interpretations table
CREATE TABLE interpretations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  symbol_id UUID NOT NULL REFERENCES dream_symbols(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES schools_of_thought(id),
  interpretation_en TEXT NOT NULL,
  interpretation_ar TEXT,
  interpretation_ur TEXT,
  page_reference VARCHAR(50),
  chapter_reference VARCHAR(100),
  hadith_reference VARCHAR(100),
  fidelity VARCHAR(20) DEFAULT 'scholarly' CHECK (fidelity IN ('verified', 'scholarly', 'interpreted', 'speculative')),
  scholar_verified BOOLEAN DEFAULT FALSE,
  verified_by UUID REFERENCES app_users(id),
  verified_at TIMESTAMPTZ,
  embedding_stored BOOLEAN DEFAULT FALSE,
  pinecone_id VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for interpretations
CREATE INDEX idx_interpretations_symbol ON interpretations(symbol_id);
CREATE INDEX idx_interpretations_source ON interpretations(source_id);
CREATE INDEX idx_interpretations_school ON interpretations(school_id);
CREATE INDEX idx_interpretations_fidelity ON interpretations(fidelity);
CREATE INDEX idx_interpretations_embedding ON interpretations(embedding_stored);

-- Updated at trigger for interpretations
CREATE TRIGGER update_interpretations_updated_at
  BEFORE UPDATE ON interpretations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Seed some initial sources
INSERT INTO sources (title_en, title_ar, author_en, author_ar, is_primary_source, source_type, credibility_score) VALUES
('Interpretation of Dreams', 'تفسير الأحلام', 'Muhammad ibn Sirin', 'محمد بن سيرين', TRUE, 'book', 100),
('Great Interpretation of Dreams', 'تعطير الأنام في تفسير المنام', 'Abd al-Ghani al-Nablusi', 'عبد الغني النابلسي', TRUE, 'book', 95),
('Sahih al-Bukhari - Book of Dreams', 'صحيح البخاري - كتاب التعبير', 'Imam al-Bukhari', 'الإمام البخاري', TRUE, 'hadith_collection', 100),
('Sahih Muslim - Book of Dreams', 'صحيح مسلم - كتاب الرؤيا', 'Imam Muslim', 'الإمام مسلم', TRUE, 'hadith_collection', 100);

-- Seed some initial categories
INSERT INTO dream_symbols (slug, name_en, name_ar, name_ur, category, description_en) VALUES
('water', 'Water', 'ماء', 'پانی', 'nature', 'Water in dreams often symbolizes life, purification, or the state of one''s faith.'),
('snake', 'Snake', 'ثعبان', 'سانپ', 'animals', 'Snakes in dreams can represent enemies, hidden dangers, or transformation.'),
('fire', 'Fire', 'نار', 'آگ', 'nature', 'Fire can symbolize trial, purification, passion, or divine presence.'),
('flying', 'Flying', 'طيران', 'اڑنا', 'actions', 'Flying in dreams may indicate spiritual elevation, freedom, or escape from difficulties.'),
('death', 'Death', 'موت', 'موت', 'actions', 'Death in dreams rarely indicates actual death; it often symbolizes major life changes or spiritual transformation.'),
('prayer', 'Prayer', 'صلاة', 'نماز', 'actions', 'Praying in dreams is generally positive, indicating spiritual connection and divine guidance.'),
('quran', 'Quran', 'قرآن', 'قرآن', 'objects', 'Seeing or reciting Quran in dreams symbolizes guidance, blessing, and divine knowledge.'),
('prophet', 'Prophet', 'النبي', 'نبی', 'people', 'Seeing the Prophet (PBUH) in dreams is considered a true vision and a great blessing.');
