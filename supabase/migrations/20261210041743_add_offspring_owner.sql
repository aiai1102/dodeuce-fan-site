-- Add a nullable display label for the published catalogue; keep grants and RLS unchanged.
ALTER TABLE public.dodeuce_offspring_catalog ADD COLUMN IF NOT EXISTS owner text;

COMMENT ON COLUMN public.dodeuce_offspring_catalog.owner IS
  'Public owner display label. Annotate planned or publicly listed owners; NULL means not verified.';

-- Official Insel offer and applicable club-company terms name the three foals and support planned racing ownership.
-- https://inseltc.com/look-for/bosyu_2026_age0.pdf
-- https://inseltc.com/terms/kiyaku_2026.pdf?v=261115#page=2
-- https://inseltc.com/terms/kiyaku_2026.pdf?v=261115#page=50
-- DMM lists the foal on its own site; the public individual profile names the listed owner.
-- https://banusy.dmm.com/recruitment_horse/296756606/
-- https://own.netkeiba.com/db/horse.html?id=000a02c86e
-- Neither category asserts current JRA racehorse registration.
DO $$
DECLARE
  matched integer;
BEGIN
  WITH confirmed(id, name, birth_date, owner_label) AS (
    VALUES
      ('000a02d0cb', 'ヴォーセルの2026', DATE '2026-01-14', 'インゼルレーシング（予定）'),
      ('2026101645', 'カスタディーヴァの2026', DATE '2026-02-24', 'インゼルレーシング（予定）'),
      ('000a02d842', 'コーステッドの2026', DATE '2026-01-23', 'インゼルレーシング（予定）'),
      ('2026101628', 'ロベリアの2026', DATE '2026-03-15', 'DMMドリームクラブ（掲載情報）')
  ), present AS (
    SELECT c.id, c.owner_label
    FROM confirmed c
    JOIN public.dodeuce_offspring_catalog p
      ON (p.id, p.name, p.birth_date) = (c.id, c.name, c.birth_date)
  ), filled AS (
    UPDATE public.dodeuce_offspring_catalog p
    SET owner = present.owner_label
    FROM present
    WHERE p.id = present.id AND p.owner IS NULL
    RETURNING p.id
  )
  SELECT count(*) INTO matched FROM present;

  IF matched <> 4 THEN
    RAISE EXCEPTION 'Expected 4 sourced catalogue rows but matched %', matched;
  END IF;
END $$;
