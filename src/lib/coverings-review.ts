import type { MareWithCoverRecord } from '@/lib/types';

export type MareListRow = MareWithCoverRecord & { cover_not_final?: boolean };
type ReviewCovering = {
  source_mare_id: string;
  mare_name: string;
  birth_year: number | null;
  sire_name: string | null;
  cover_date: string;
  not_final: boolean;
  prize_man_yen: number | null;
  best_win_class: string | null;
  offsprings_started: number | null;
  representative_name: string | null;
  representative_id: string | null;
};
const isHorseId = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9]{10}$/.test(value);
const horseUrl = (id: string) => 'https://own.netkeiba.com/db/horse.html?id=' + id;
const nullableNatural = (value: unknown) => value === null || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
const nullableString = (value: unknown) => value === null || typeof value === 'string';

function validRow(value: unknown): value is ReviewCovering {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const r = value as Record<string, unknown>;
  return isHorseId(r.source_mare_id) && typeof r.mare_name === 'string' && r.mare_name.length > 0
    && nullableNatural(r.birth_year) && nullableString(r.sire_name)
    && typeof r.cover_date === 'string' && /^2026-\d{2}-\d{2}$/.test(r.cover_date)
    && typeof r.not_final === 'boolean'
    && nullableNatural(r.prize_man_yen) && nullableString(r.best_win_class)
    && nullableNatural(r.offsprings_started) && nullableString(r.representative_name)
    && (r.representative_id === null || isHorseId(r.representative_id));
}

export async function getReviewCoverings(signal: AbortSignal): Promise<MareListRow[]> {
  const response = await fetch('/api/coverings-review', { signal, cache: 'no-store', credentials: 'same-origin' });
  if (!response.ok) throw new Error('検証用の交配牝馬を読み込めませんでした');
  const data: { rows?: unknown } | null = await response.json();
  const rows = data?.rows;
  if (!Array.isArray(rows) || !rows.every(validRow) || new Set(rows.map(r => r.source_mare_id)).size !== rows.length) {
    throw new Error('検証用の交配牝馬データの形式が不正です');
  }
  return rows.map(r => ({
    id: r.source_mare_id,
    stallion_name: 'ドウデュース',
    mare_id: r.source_mare_id,
    season_year: 2026,
    cover_date: r.cover_date,
    cover_not_final: r.not_final,
    expected_foaling_date: null,
    offsprings_started: r.offsprings_started,
    representative_offspring_name: r.representative_name,
    representative_offspring_url: r.representative_id ? horseUrl(r.representative_id) : null,
    created_at: '',
    mares: {
      id: r.source_mare_id,
      netkeiba_id: r.source_mare_id,
      name: r.mare_name,
      birth_year: r.birth_year,
      sire_name: r.sire_name,
      netkeiba_url: horseUrl(r.source_mare_id),
      total_prize: r.prize_man_yen,
      best_win_class: r.best_win_class,
      created_at: '',
    },
  }));
}
