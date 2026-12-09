// Compiled from Vercel's server-side build environment (not a URL/query toggle).
declare const __DODEUCE_PREVIEW__: boolean;
declare const __DODEUCE_PREVIEW_ROWS__: Offspring[] | null;
export const isOwnerDataReview = __DODEUCE_PREVIEW__ && __DODEUCE_PREVIEW_ROWS__ !== null;
export const isOffspringReview = import.meta.env.DEV || __DODEUCE_PREVIEW__;
// Production must explicitly opt in after the published-data source is approved and available.
export const isOffspringEnabled = isOffspringReview || import.meta.env.VITE_ENABLE_OFFSPRING === 'true';

export interface Offspring {
  id: string;
  name: string;
  sex: string | null;
  birth_year: number | null;
  birth_date: string | null;
  mother_netkeiba_id: string | null;
  mother_name: string | null;
  maternal_grandsire: string | null;
  breeder: string | null;
  owner: string | null;
}

export async function loadOffspring(signal: AbortSignal): Promise<Offspring[]> {
  if (isOwnerDataReview && __DODEUCE_PREVIEW_ROWS__) return __DODEUCE_PREVIEW_ROWS__;
  if (isOffspringReview) {
    // Invented solely to verify UI interactions. No actual horses or scraped records.
    return [
      {
        id: 'sample-a', name: '架空の産駒 A', sex: '牡', birth_year: 2026, birth_date: '2026-02-10',
        mother_netkeiba_id: 'sample-mare-a', mother_name: '架空の母馬 A',
        maternal_grandsire: '架空の母父 A', breeder: '架空の牧場 A', owner: null,
      },
      {
        id: 'sample-b', name: '架空の産駒 B', sex: '牝', birth_year: 2026, birth_date: null,
        mother_netkeiba_id: 'sample-mare-b', mother_name: '架空の母馬 B',
        maternal_grandsire: null, breeder: null, owner: '架空の馬主 B',
      },
    ];
  }

  if (!isOffspringEnabled) return [];

  const { createClient } = await import('@/lib/supabase/client');
  const supabase = createClient();
  const rows: Offspring[] = [];
  const pageSize = 250;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('offspring')
      .select('id,name,sex,birth_year,birth_date,mother_netkeiba_id,mother_name,maternal_grandsire,breeder,owner')
      .order('birth_year', { ascending: false, nullsFirst: false })
      .order('name')
      .order('id')
      .range(offset, offset + pageSize - 1)
      .abortSignal(signal);

    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}
