import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { loadOffspring } from '@/lib/offspring';
import { formatDate } from '@/lib/utils/format';

export default function OffspringDetail() {
  const [params] = useSearchParams();
  const horseId = params.get('horse');
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['offspring-list'],
    queryFn: ({ signal }) => loadOffspring(signal),
    enabled: Boolean(horseId),
  });
  const horse = data?.find(({ id }) => id === horseId);
  const trainerStatus = horse?.trainer_status === 'planned' ? '（予定）'
    : horse?.trainer_status === 'listed' ? '（掲載情報）' : '';

  const fields = horse ? [
    ['性別', horse.sex],
    ['生年', horse.birth_year ? `${horse.birth_year}年` : null],
    ['生年月日', horse.birth_date ? formatDate(horse.birth_date) : null],
    ['母', horse.mother_name],
    ['母父', horse.maternal_grandsire],
    ['生産牧場', horse.breeder],
    ['厩舎', horse.trainer_name ? horse.trainer_name + trainerStatus : null],
    ['馬主', horse.owner],
  ] : [];

  async function copyLink() {
    if (!horse) return;
    const url = new URL('/offspring/detail', window.location.origin);
    url.searchParams.set('horse', horse.id);
    try {
      await navigator.clipboard.writeText(url.href);
      toast.success('リンクをコピーしました');
    } catch {
      toast.error('コピーできませんでした。ブラウザの共有メニューをご利用ください。');
    }
  }

  return (
    <section aria-label="産駒詳細" className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <Link to="/offspring" className="mb-6 inline-flex items-center gap-2 text-sm text-primary underline underline-offset-4">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> 産駒一覧に戻る
      </Link>
      {horse ? (
        <article className="rounded-xl border bg-card p-5 text-card-foreground shadow-sm sm:p-8">
          <h1 className="break-words text-2xl font-bold sm:text-3xl">{horse.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">父 ドウデュース</p>
            <Button type="button" variant="outline" className="mt-5 gap-2" onClick={copyLink}>
              <Copy className="h-4 w-4" aria-hidden="true" /> リンクをコピー
            </Button>
          <dl className="mt-6 divide-y border-t">
            {fields.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3 py-3 text-sm">
                <dt className="font-medium">{label}</dt>
                <dd className="break-words">{value?.trim() || '—'}</dd>
              </div>
            ))}
          </dl>
        </article>
      ) : (
        <>
          <h1 className="mb-4 text-2xl font-bold">産駒詳細</h1>
          {!horseId ? <p>指定された産駒が見つかりません。</p>
            : isPending ? <p role="status">読み込み中…</p>
            : isError ? (
              <div role="alert">
                <p>産駒データを取得できませんでした。</p>
                <Button className="mt-3" variant="outline" onClick={() => void refetch()}>再読み込み</Button>
              </div>
            ) : <p>指定された産駒が見つかりません。</p>}
        </>
      )}
    </section>
  );
}
