-- Schools of Thought table
CREATE TABLE schools_of_thought (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug VARCHAR(50) UNIQUE NOT NULL,
  name_en VARCHAR(100) NOT NULL,
  name_ar VARCHAR(100),
  name_ur VARCHAR(100),
  branch VARCHAR(50) NOT NULL CHECK (branch IN ('sunni', 'shia', 'south_asian')),
  description_en TEXT,
  description_ar TEXT,
  description_ur TEXT,
  authority_hierarchy JSONB, -- For RAG prompt: list of primary scholars/texts
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for quick lookup
CREATE INDEX idx_schools_branch ON schools_of_thought(branch);
CREATE INDEX idx_schools_slug ON schools_of_thought(slug);

-- Seed data for schools of thought
INSERT INTO schools_of_thought (slug, name_en, name_ar, name_ur, branch, description_en, authority_hierarchy) VALUES
-- Sunni schools
('sunni_hanafi', 'Hanafi', 'الحنفي', 'حنفی', 'sunni',
 'The Hanafi school is one of the four major Sunni schools of Islamic jurisprudence, founded by Imam Abu Hanifa.',
 '["Ibn Sirin", "Imam Abu Hanifa", "Al-Nablusi"]'),

('sunni_maliki', 'Maliki', 'المالكي', 'مالکی', 'sunni',
 'The Maliki school is based on the teachings of Imam Malik ibn Anas, emphasizing the practices of the people of Medina.',
 '["Ibn Sirin", "Imam Malik", "Ibn Rushd"]'),

('sunni_shafii', 'Shafi''i', 'الشافعي', 'شافعی', 'sunni',
 'The Shafi''i school was founded by Imam al-Shafi''i and is known for its systematic approach to jurisprudence.',
 '["Ibn Sirin", "Imam al-Shafii", "Al-Nawawi"]'),

('sunni_hanbali', 'Hanbali', 'الحنبلي', 'حنبلی', 'sunni',
 'The Hanbali school follows the teachings of Imam Ahmad ibn Hanbal, known for its strict adherence to hadith.',
 '["Ibn Sirin", "Imam Ahmad", "Ibn Qudama"]'),

-- Shia schools
('shia_jafari', 'Ja''fari (Twelver)', 'الجعفري', 'جعفری (اثنا عشری)', 'shia',
 'The Ja''fari school is the predominant school of Twelver Shia Islam, based on the teachings of Imam Ja''far al-Sadiq.',
 '["Imam Jafar al-Sadiq", "Allama Majlisi", "Ayatollah Khomeini"]'),

('shia_ismaili', 'Ismaili', 'الإسماعيلي', 'اسماعیلی', 'shia',
 'The Ismaili school follows the Ismaili branch of Shia Islam, with emphasis on esoteric interpretation.',
 '["Ismaili Imams", "Nasir Khusraw"]'),

-- South Asian schools
('south_asian_deobandi', 'Deobandi', 'الديوبندي', 'دیوبندی', 'south_asian',
 'The Deobandi movement originated in British India at the Darul Uloom Deoband, emphasizing traditional Islamic scholarship.',
 '["Ibn Sirin", "Maulana Ashraf Ali Thanvi", "Maulana Qasim Nanautavi"]'),

('south_asian_barelvi', 'Barelvi', 'البريلوي', 'بریلوی', 'south_asian',
 'The Barelvi movement emphasizes the spiritual aspects of Islam and veneration of the Prophet Muhammad.',
 '["Ibn Sirin", "Ahmed Raza Khan Barelvi", "Shah Abdul Haq Dehlvi"]');
