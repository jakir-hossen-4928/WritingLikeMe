ALTER TABLE saved_outputs ADD COLUMN input_text TEXT
  CHECK (input_text IS NULL OR length(input_text) BETWEEN 1 AND 4000);
