import { useLayoutEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OffspringFavoriteButton } from '@/components/offspring/OffspringFavoriteButton';
import { PUBLIC_COVERING_SEASONS, resolveVerifiedCoverings } from '@/lib/offspring-coverings';
import { getMaresByYear } from '@/lib/supabase/queries';
import { isOwnerDataReview, loadOffspring, type Offspring } from '@/lib/offspring';
import { useOffspringFavorites } from '@/lib/offspring-favorites';
import { getListPosition, type OffspringNavigationState } from '@/lib/offspring-list-position';
import { getOffspringMilestones } from '@/lib/offspring-milestones';
const formatCalendarDate = (date: string) => date.replace(/-/g, '/');

function GrowthTimeline({ horse }: { horse: Offspring }) {
  const milestones = getOffspringMilestones(horse);

  return (
    <section aria-labelledby="growth-heading" className="rounded-2xl border bg-card px-5 py-6 sm:px-7">
      <h2 id="growth-heading" className="flex items-center gap-2 text-xl font-bold">
        <CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" /> 成長の記録
      </h2>
      {milestones.length > 0 ? (
        <ol className="mt-5 space-y-6 border-l-2 border-primary/20 pl-5">
          {milestones.map(({ date, label, description, source }) => (
            <li key={`${date}:${label}`} className="relative before:absolute before:-left-[26px] before:top-1.5 before:h-2.5 before:w-2.5 before:rounded-full before:bg-primary before:content-['']">
              <time dateTime={date} className="text-sm text-muted-foreground">{formatCalendarDate(date)}</time>
              <h3 className="mt-0.5 font-semibold">{label}</h3>
              {description && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>}
              {source && (
                <a href={source.url} className="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary underline underline-offset-4">
                  {source.name} <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              )}
            </li>
          ))}
        </ol>
      ) : <p className="mt-3 text-sm text-muted-foreground">掲載中の記録はまだありません。</p>}
    </section>
  );
}

export default function OffspringDetail() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const navState = location.state as OffspringNavigationState | null;
  const horseId = params.get('horse');
  const { favorites, storageFailed, toggleFavorite } = useOffspringFavorites();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['offspring-list'],
    queryFn: ({ signal }) => loadOffspring(signal),
    enabled: Boolean(horseId),
  });

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [horseId]);

  const horse = data?.find(({ id }) => id === horseId);
  const { data: publicCoverings } = useQuery({
    queryKey: ['published-coverings', ...PUBLIC_COVERING_SEASONS],
    queryFn: async () => (await Promise.all(PUBLIC_COVERING_SEASONS.map(getMaresByYear))).flat(),
    enabled: Boolean(horse && !isOwnerDataReview),
    staleTime: 5 * 60 * 1000,
  });
  const covering = useMemo(() => horse && publicCoverings && !isOwnerDataReview
    ? resolveVerifiedCoverings([horse], publicCoverings).get(horse.id)
    : undefined, [horse, publicCoverings]);
  const trainerStatus = horse?.trainer_status === 'planned' ? '（予定）'
    : horse?.trainer_status === 'listed' ? '（掲載情報）' : '';

  const fields = horse ? [
    ['母父', horse.maternal_grandsire],
    ['生産牧場', horse.breeder],
    ['厩舎', horse.trainer_name ? horse.trainer_name + trainerStatus : null],
    ['馬主', horse.owner],
  ] : [];
  const profile = horse ? [
    ['性別', horse.sex],
    ['生年月日', horse.birth_date ? formatCalendarDate(horse.birth_date) : horse.birth_year ? `${horse.birth_year}年` : null],
    ['母', horse.mother_name],
  ] : [];

  return (
    <section aria-label="産駒詳細" className="mx-auto max-w-3xl px-4 py-7 sm:px-6 sm:py-11">
      <Link
        to={{ pathname: '/offspring', search: navState?.listSearch ?? '' }}
        onClick={(event) => {
          if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
              getListPosition(navState?.listKey)) {
            event.preventDefault();
            navigate(-1);
          }
        }}
        className="mb-5 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-primary underline underline-offset-4"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> 産駒一覧に戻る
      </Link>
      {horse ? (
        <div className="space-y-5">
          <header className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 to-card px-5 py-5 sm:px-7 sm:py-7">
            <p className="mb-2 text-sm font-medium text-primary">父 ドウデュース</p>
            <div className="flex items-start justify-between gap-2">
              <h1 className="min-w-0 break-words text-2xl font-bold leading-tight sm:text-3xl">{horse.name}</h1>
              <OffspringFavoriteButton name={horse.name} selected={favorites.has(horse.id)} onToggle={() => toggleFavorite(horse.id)} />
            </div>
            {storageFailed && <p role="status" className="mt-2 text-sm text-muted-foreground">このブラウザーではお気に入りを保存できません。</p>}
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              {profile.map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-xl border border-primary/10 bg-card/80 px-3 py-2.5 last:col-span-2 sm:last:col-span-1">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 break-words font-semibold">{value?.trim() || '—'}</dd>
                </div>
              ))}
            </dl>
            {covering && (
              <Link to={`/mares/${covering.season_year}?cover=${encodeURIComponent(covering.id)}`}
                className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4">
                母の{covering.season_year}年の交配記録を見る
              </Link>
            )}
          </header>
          <GrowthTimeline horse={horse} />
          <section aria-labelledby="details-heading" className="rounded-2xl border bg-card px-5 py-6 sm:px-7">
            <h2 id="details-heading" className="text-xl font-bold">基本データ</h2>
            <dl className="mt-3 divide-y">
              {fields.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 py-3 text-sm">
                  <dt className="font-medium text-muted-foreground">{label}</dt>
                  <dd className="break-words">{value?.trim() || '—'}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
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
