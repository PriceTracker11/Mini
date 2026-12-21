CREATE TABLE IF NOT EXISTS price_watches (
  id SERIAL PRIMARY KEY,
  product_name TEXT NOT NULL,
  store TEXT NOT NULL,
  current_price NUMERIC(12, 2) NOT NULL,
  target_price NUMERIC(12, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  product_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_price_watches_store ON price_watches (store);
CREATE INDEX IF NOT EXISTS idx_price_watches_created_at ON price_watches (created_at DESC);
