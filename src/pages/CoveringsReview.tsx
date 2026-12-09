import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Covering = {
  mare_name: string;
  birth_year: number | null;
  sire_name: string | null;
  cover_date: string;
  not_final: boolean;
};

function isCovering(value: unknown): value is Covering {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  return typeof row.mare_name === 'string' && row.mare_name.length > 0
    && (row.birth_year === null || (typeof row.birth_year === 'number' && Number.isInteger(row.birth_year)))
    && (row.sire_name === null || typeof row.sire_name === 'string')
    && typeof row.cover_date === 'string' && /^2026-\d{2}-\d{2}$/.test(row.cover_date)
    && typeof row.not_final === 'boolean';
}

export default function CoveringsReview() {
  const [search, setSearch] = useState('');
  const query = useQuery({
    queryKey: ['coverings-review-2026'],
    retry: false,
    queryFn: async ({ signal }): Promise<Covering[]> => {
      const response = await fetch('/api/coverings-review', { signal, cache: 'no-store', credentials: 'same-origin' });
      if (!response.ok) throw new Error('取得に失敗しました');
      const data: { rows?: unknown } | null = await response.json();
      if (!Array.isArray(data?.rows) || !data.rows.every(isCovering)) throw new Error('データ形式が不正です');
      return data.rows;
    },
  });
  const term = search.trim().normalize('NFKC').toLowerCase();
  const found = (query.data ?? []).filter(row => [row.mare_name, row.sire_name]
    .some(name => name?.normalize('NFKC').toLowerCase().includes(term)));
  return (
    <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-gray-900">交配牝馬一覧（2026年）</h1>
      <p className="my-3 text-gray-600">本人向けの非公開検証。※は配合変更で最終種付けではない記録。受胎・出産結果ではありません。</p>
      <div className="mb-6 flex gap-2">
        <Button asChild variant="outline"><Link to="/mares/2025">2025年</Link></Button>
        <Button aria-current="page">2026年</Button>
      </div>
      <label className="block text-sm font-semibold" htmlFor="mare-query">牝馬名・父名</label>
      <Input id="mare-query" className="mb-4 mt-2 max-w-md" value={search} onChange={event => setSearch(event.target.value)} />
      {query.isPending && <p role="status">読み込み中…</p>}
      {query.isError && <div role="alert">交配牝馬を読み込めませんでした。<Button variant="outline" onClick={() => void query.refetch()} className="ml-2">再読み込み</Button></div>}
      {query.isSuccess && <>
        <p className="mb-3 text-sm text-gray-600" role="status">{found.length}頭表示 / 全{query.data.length}頭</p>
        <ul className="space-y-3">
          {found.map((row, index) => (
            <li key={row.mare_name + index} className="rounded-lg border bg-white p-4 shadow-sm">
              <p className="font-semibold">{row.mare_name}</p>
              <p className="mt-1 text-sm text-gray-600">生年：{row.birth_year ?? '—'}　父：{row.sire_name || '—'}</p>
              <p className="mt-1 text-sm">交配日：{row.cover_date.replaceAll('-', '/')}{row.not_final ? ' ※' : ''}</p>
            </li>
          ))}
        </ul>
      </>}
    </div>
  );
}
