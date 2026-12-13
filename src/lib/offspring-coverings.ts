// Use only years whose individual covering records are already shown to the public.
export const PUBLIC_COVERING_SEASONS = [2025] as const;

type Foal = {
  id: string; name: string; birth_year: number | null; birth_date: string | null;
  mother_netkeiba_id: string | null; mother_name: string | null; maternal_grandsire: string | null;
};
type Covering = {
  id: string; season_year: number; stallion_name: string; cover_date: string | null;
  expected_foaling_date: string | null;
  mares: { id: string; netkeiba_id: string; name: string; sire_name: string | null } | null;
};

const key = (s: string | null | undefined) => s?.normalize('NFKC').trim().toLowerCase() ?? '';
const dateYear = (s: string | null) => s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? Number(s.slice(0, 4)) : null;

export function resolveVerifiedCoverings<T extends Covering>(foals: readonly Foal[], coverings: readonly T[]) {
  const byName = new Map<string, T[]>();
  const byId = new Map<string, T[]>();
  function add(index: Map<string, T[]>, v: string, covering: T) {
    if (!v) return;
    const rows = index.get(v);
    if (rows) rows.push(covering);
    else index.set(v, [covering]);
  }
  for (const covering of coverings) {
    if (covering.stallion_name !== 'ドウデュース' || !covering.mares) continue;
    add(byName, key(covering.mares.name), covering);
    add(byId, key(covering.mares.netkeiba_id), covering);
  }
  const matches = new Map<string, T>();
  for (const foal of foals) {
    const birthDate = foal.birth_date;
    const birthYear = dateYear(birthDate);
    if (!birthDate || !birthYear || birthYear !== foal.birth_year) continue;
    const damId = key(foal.mother_netkeiba_id);
    const damName = key(foal.mother_name);
    const damsSire = key(foal.maternal_grandsire);
    const candidates = damId ? byId.get(damId) : byName.get(damName);
    if (!candidates || (!damId && !damsSire)) continue;
    if (new Set(candidates.map(row => row.mares?.id)).size !== 1) continue;
    // Disambiguate by actual expected year, not a hard-coded birth-year subtraction.
    const seasonCandidates = candidates.filter(row => dateYear(row.expected_foaling_date) === birthYear);
    if (seasonCandidates.length !== 1) continue;
    const [record] = seasonCandidates;
    if (!record.cover_date || dateYear(record.cover_date) !== record.season_year ||
        record.cover_date >= birthDate) continue;
    if (damName && key(record.mares?.name) !== damName) continue;
    if (damsSire && key(record.mares?.sire_name) !== damsSire) continue;
    matches.set(foal.id, record);
  }
  return matches;
}
