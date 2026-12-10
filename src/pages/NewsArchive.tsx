import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Newspaper } from 'lucide-react';
import { NewsList } from '@/components/news/NewsList';
import { Button } from '@/components/ui/button';
import { getAllNews } from '@/lib/supabase/queries';
import type { News } from '@/lib/types';

export default function NewsArchive() {
  const [year, setYear] = useState('');
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['public-news-archive'],
    queryFn: getAllNews,
  });
  const byYear = useMemo(() => {
    const grouped = new Map<string, News[]>();
    for (const item of data ?? []) {
      const key = item.published_at.slice(0, 4);
      const group = grouped.get(key) ?? [];
      group.push(item);
      grouped.set(key, group);
    }
    return grouped;
  }, [data]);
  const selected = byYear.has(year) ? year : '';
  const groups = [...byYear].filter(([key]) => !selected || key === selected);
  const count = selected ? byYear.get(selected)?.length ?? 0 : data?.length ?? 0;

  return (
    <div className="container mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> トップに戻る
      </Link>
      <header>
        <h1 className="flex items-center gap-3 text-3xl font-bold sm:text-4xl">
          <Newspaper className="h-7 w-7 text-primary" aria-hidden="true" /> ニュース一覧
        </h1>
        <p className="mt-3 text-muted-foreground">ドウデュースと産駒のニュースを新しい順に掲載しています。</p>
      </header>
      {isPending ? (
        <p role="status" className="py-8 text-muted-foreground">ニュースを読み込んでいます…</p>
      ) : isError ? (
        <div role="alert" className="space-y-4 rounded-lg border p-5">
          <p>ニュースを読み込めませんでした。</p>
          <Button type="button" variant="outline" onClick={() => void refetch()}>再読み込み</Button>
        </div>
      ) : !data?.length ? (
        <p className="rounded-lg border p-5 text-muted-foreground">掲載中のニュースはありません。</p>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="news-year" className="text-sm font-medium">掲載年</label>
              <select
                id="news-year"
                value={selected}
                onChange={(event) => setYear(event.target.value)}
                className="rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="">すべての年</option>
                {[...byYear.keys()].map((key) => <option key={key} value={key}>{key}年</option>)}
              </select>
            </div>
            <p className="text-sm text-muted-foreground" aria-live="polite">{count}件</p>
          </div>
          {groups.map(([key, items]) => (
            <section key={key} aria-labelledby={`news-year-${key}`} className="space-y-4">
              <h2 id={`news-year-${key}`} className="text-2xl font-semibold">{key}年</h2>
              <NewsList news={items} animate={false} />
            </section>
          ))}
        </>
      )}
    </div>
  );
}
