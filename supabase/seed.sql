-- Sample roster for local development (used by `supabase db reset`).
-- The same data is available via `npm run seed` for hosted projects.

insert into public.customers (name, domain, industry, segment, region, country, is_active, metadata)
values
  ('Stripe',        'stripe.com',      'Fintech',        'Enterprise', 'NA',   'United States',  true, '{}'),
  ('Ramp',          'ramp.com',        'Fintech',        'Enterprise', 'NA',   'United States',  true, '{}'),
  ('Plaid',         'plaid.com',       'Fintech',        'SMB',        'NA',   'United States',  true, '{}'),
  ('Coinbase',      'coinbase.com',    'Fintech',        'Enterprise', 'NA',   'United States',  true, '{}'),
  ('Robinhood',     'robinhood.com',   'Fintech',        'SMB',        'NA',   'United States',  true, '{}'),
  ('Notion',        'notion.so',       'Software',       'SMB',        'NA',   'United States',  true, '{}'),
  ('Figma',         'figma.com',       'Software',       'Enterprise', 'NA',   'United States',  true, '{}'),
  ('Datadog',       'datadoghq.com',   'Software',       'Enterprise', 'NA',   'United States',  true, '{}'),
  ('Airbnb',        'airbnb.com',      'Travel',         'Enterprise', 'NA',   'United States',  true, '{}'),
  ('Shopify',       'shopify.com',     'E-commerce',     'Enterprise', 'NA',   'Canada',         true, '{}'),
  ('Revolut',       'revolut.com',     'Fintech',        'Enterprise', 'EMEA', 'United Kingdom', true, '{}'),
  ('Monzo',         'monzo.com',       'Fintech',        'SMB',        'EMEA', 'United Kingdom', true, '{}'),
  ('Klarna',        'klarna.com',      'Fintech',        'Enterprise', 'EMEA', 'Sweden',         true, '{}'),
  ('Adyen',         'adyen.com',       'Fintech',        'Enterprise', 'EMEA', 'Netherlands',    true, '{}'),
  ('N26',           'n26.com',         'Fintech',        'SMB',        'EMEA', 'Germany',        true, '{}'),
  ('Spotify',       'spotify.com',     'Media',          'Enterprise', 'EMEA', 'Sweden',         true, '{}'),
  ('Louis Vuitton', 'louisvuitton.com','Retail',         'Luxury',     'EMEA', 'France',         true, '{}'),
  ('Gucci',         'gucci.com',       'Retail',         'Luxury',     'EMEA', 'Italy',          true, '{}'),
  ('Canva',         'canva.com',       'Software',       'Enterprise', 'APAC', 'Australia',      true, '{}'),
  ('Atlassian',     'atlassian.com',   'Software',       'Enterprise', 'APAC', 'Australia',      true, '{}'),
  ('Afterpay',      'afterpay.com',    'Fintech',        'SMB',        'APAC', 'Australia',      true, '{}'),
  ('Grab',          'grab.com',        'Transportation', 'Enterprise', 'APAC', 'Singapore',      true, '{}'),
  ('Sea',           'sea.com',         'E-commerce',     'Enterprise', 'APAC', 'Singapore',      true, '{}'),
  ('Rakuten',       'rakuten.com',     'E-commerce',     'Enterprise', 'APAC', 'Japan',          true, '{}')
on conflict (domain) do update set
  name      = excluded.name,
  industry  = excluded.industry,
  segment   = excluded.segment,
  region    = excluded.region,
  country   = excluded.country,
  is_active = excluded.is_active,
  synced_at = now();
