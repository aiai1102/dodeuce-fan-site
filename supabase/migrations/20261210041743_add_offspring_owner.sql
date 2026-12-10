-- Add a nullable display label for the published catalogue; keep its grants and RLS unchanged.
ALTER TABLE public.dodeuce_offspring_catalog ADD COLUMN IF NOT EXISTS owner text;

COMMENT ON COLUMN public.dodeuce_offspring_catalog.owner IS
  'Public owner display label. Use （予定） when only the planned racing owner is supported. NULL means not verified.';

-- Three horses are named in the 2026 foal offer and covered by the club-company terms.
-- https://inseltc.com/look-for/bosyu_2026_age0.pdf
-- https://inseltc.com/terms/kiyaku_2026.pdf?v=261115#page=2
-- https://inseltc.com/terms/kiyaku_2026.pdf?v=261115#page=50
-- Club documentation describes planned registration; it does not establish current JRA registration.
DO $$
DECLARE
  matched integer;
BEGIN
  WITH confirmed(id, name, birth_date) AS (
    VALUES
      ('000a02d0cb', 'ヴォーセルの2026', DATE '2026-01-14'),
      ('2026101645', 'カスタディーヴァの2026', DATE '2026-02-24'),
      ('000a02d842', 'コーステッドの2026', DATE '2026-01-23')
  ), present AS (
    SELECT c.id
    FROM confirmed c
    JOIN public.dodeuce_offspring_catalog p
      ON (p.id, p.name, p.birth_date) = (c.id, c.name, c.birth_date)
  ), filled AS (
    UPDATE public.dodeuce_offspring_catalog p
    SET owner = 'インゼルレーシング（予定）'
    FROM present
    WHERE p.id = present.id AND p.owner IS NULL
    RETURNING p.id
  )
  SELECT count(*) INTO matched FROM present;

  IF matched <> 3 THEN
    RAISE EXCEPTION 'Expected 3 sourced catalogue rows but matched %', matched;
  END IF;
END $$;
