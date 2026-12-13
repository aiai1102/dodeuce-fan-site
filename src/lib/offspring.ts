// Compiled from Vercel's server-side build environment (not a URL/query toggle).
declare const __DODEUCE_PREVIEW__: boolean;
const isOffspringReview = __DODEUCE_PREVIEW__;
export const isOwnerDataReview = isOffspringReview;
// Public mode reads only the independently sourced catalog.
export const isOffspringEnabled = true;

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
  trainer_name: string | null;
  trainer_status: 'registered' | 'planned' | 'listed' | null;
  source_name?: string;
  source_url?: string;
}

const nullableTextFields = [
  'sex', 'birth_date', 'mother_netkeiba_id', 'mother_name',
  'maternal_grandsire', 'breeder', 'owner', 'trainer_name',
] as const;

function isOffspringRow(value: unknown): value is Offspring {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === 'string' && row.id.trim().length > 0
    && typeof row.name === 'string' && row.name.trim().length > 0
    && (row.birth_year === null || (typeof row.birth_year === 'number' && Number.isInteger(row.birth_year)))
    && nullableTextFields.every((key) => row[key] === null || typeof row[key] === 'string')
    && (row.birth_date === null || (typeof row.birth_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(row.birth_date)))
    && (row.trainer_status === null || row.trainer_status === 'registered'
      || row.trainer_status === 'planned' || row.trainer_status === 'listed');
}

export function readBuiltOffspring(): Offspring[] | undefined {
  const payload = document.getElementById('public-offspring-seed')?.textContent;
  if (!payload) return undefined;
  try {
    const rows: unknown = JSON.parse(payload);
    if (Array.isArray(rows) && rows.every(isOffspringRow)
      && new Set(rows.map(({ id }) => id)).size === rows.length) return rows;
  } catch {
    // Fall back to the normal browser request if the initial payload is unavailable.
  }
  return undefined;
}

async function loadOwnerData(signal: AbortSignal): Promise<Offspring[]> {
  const response = await fetch('/api/offspring-review', {
    signal,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('産駒データの取得に失敗しました');

  const body = await response.json() as { rows?: unknown } | null;
  const rows = body?.rows;
  if (!Array.isArray(rows) || !rows.every(isOffspringRow)
    || new Set(rows.map(({ id }) => id)).size !== rows.length) {
    throw new Error('産駒データの形式が正しくありません');
  }
  return rows;
}

export async function loadOffspring(signal: AbortSignal): Promise<Offspring[]> {
  if (isOwnerDataReview) return loadOwnerData(signal);

  const { createClient } = await import('@/lib/supabase/client');
  const supabase = createClient();
  const rows: Offspring[] = [];
  const pageSize = 250;
  const publicColumns = 'id,name,sex,birth_year,birth_date,mother_name,maternal_grandsire,breeder,trainer_name,trainer_status,source_name,source_url' as const;
  const ownerColumns = `${publicColumns},owner` as const;
  let includeOwner = true;
  const fetchPage = (offset: number, columns: typeof publicColumns | typeof ownerColumns) => supabase
      .from('dodeuce_offspring_catalog')
      .select(columns)
      .order('birth_year', { ascending: false, nullsFirst: false })
      .order('name')
      .order('id')
      .range(offset, offset + pageSize - 1)
      .abortSignal(signal);

  for (let offset = 0; ; offset += pageSize) {
    let { data, error } = await fetchPage(offset, includeOwner ? ownerColumns : publicColumns);
    // A preview or a rolling deploy can still be connected to the pre-migration database.
    if (offset === 0 && includeOwner && error?.code === '42703') {
      includeOwner = false;
      ({ data, error } = await fetchPage(offset, publicColumns));
    }
    if (error) throw error;
    const page: unknown[] = data ?? [];
    const batch = page.map((row) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
      return { ...row, mother_netkeiba_id: null, owner: 'owner' in row ? row.owner : null };
    });
    if (!batch.every(isOffspringRow)) throw new Error('産駒データの形式が正しくありません');
    rows.push(...batch);
    if (page.length < pageSize) return rows;
  }
}
