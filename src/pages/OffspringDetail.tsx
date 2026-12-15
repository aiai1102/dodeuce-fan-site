import { useEffect, useLayoutEffect } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OffspringFavoriteButton } from '@/components/offspring/OffspringFavoriteButton';
import { loadOffspring, type Offspring } from '@/lib/offspring';
import { useOffspringFavorites } from '@/lib/offspring-favorites';
import { getListPosition, type OffspringNavigationState } from '@/lib/offspring-list-position';
import { getOffspringMilestones } from '@/lib/offspring-milestones';
import { setPageHead } from '@/lib/route-head';
import { foalSeo, FOAL_ORIGIN, FOAL_ID } from '@/lib/foal-seo.mjs';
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

function Pedigree({ horse }: { horse: Offspring }) {
  const dam = horse.mother_name?.trim();
  const damsire = horse.maternal_grandsire?.trim();

  return (
    <section aria-labelledby="pedigree-heading" className="rounded-2xl border bg-card px-5 py-6 sm:px-7">
      <h2 id="pedigree-heading" className="text-xl font-bold">ミニ血統図</h2>
      <p className="mt-1 text-sm text-muted-foreground">父と母、母の父をひと目で。</p>
      <div className="mt-5">
        <div className="mx-auto w-fit max-w-full rounded-lg border border-primary/20 bg-primary/5 px-4 py-2 text-center text-sm font-semibold [overflow-wrap:anywhere]">
          {horse.name}
        </div>
        <div aria-hidden="true" className="mx-auto h-3 w-px bg-primary/30" />
        <dl className="grid grid-cols-2 gap-3 sm:gap-5">
          <div className="relative min-w-0 pt-3">
            <div aria-hidden="true" className="pointer-events-none absolute -right-1.5 left-1/2 top-0 h-3 rounded-tl border-l border-t border-primary/30 sm:-right-2.5" />
            <div className="rounded-lg border border-primary/15 bg-primary/5 px-3 py-2.5">
              <dt className="text-xs font-medium text-primary">父</dt>
              <dd className="mt-0.5 text-sm font-semibold [overflow-wrap:anywhere]">ドウデュース</dd>
            </div>
          </div>
          <div className="relative min-w-0 pt-3">
            <div aria-hidden="true" className="pointer-events-none absolute -left-1.5 right-1/2 top-0 h-3 rounded-tr border-r border-t border-primary/30 sm:-left-2.5" />
            <div className="rounded-lg border bg-muted/30 px-3 py-2.5">
              <dt className="text-xs font-medium text-muted-foreground">母</dt>
              <dd className="mt-0.5 text-sm font-semibold [overflow-wrap:anywhere]">{dam || '情報未掲載'}</dd>
            </div>
          </div>
          {damsire && (
            <div className="relative col-start-2 ml-3 min-w-0 rounded-lg border bg-muted/30 px-3 py-2.5 before:absolute before:-top-3 before:left-3 before:h-3 before:w-px before:bg-primary/30 before:content-[\x27\x27] sm:before:-top-5 sm:before:h-5">
              <dt className="text-xs font-medium text-muted-foreground">母の父</dt>
              <dd className="mt-0.5 text-sm font-semibold [overflow-wrap:anywhere]">{damsire}</dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}

export default function OffspringDetail() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const navState = location.state as OffspringNavigationState | null;
  const { catalogId } = useParams<{ catalogId: string }>();
  const requestedId = catalogId ?? params.get('horse');
  const horseId = requestedId && FOAL_ID.test(requestedId) ? requestedId : null;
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
  useEffect(() => {
    // Preserve server-authored metadata while the client query is loading.
    if (horse) setPageHead(foalSeo(horse), FOAL_ORIGIN + '/offspring/' + encodeURIComponent(horse.id));
    else if (!isPending || !horseId) setPageHead({ title: '産駒詳細 | ドウデュース応援サイト', description: 'ドウデュース産駒のプロフィール。' }, null);
  }, [horse, horseId, isPending]);
  const trainerStatus = horse?.trainer_status === 'planned' ? '（予定）'
    : horse?.trainer_status === 'listed' ? '（掲載情報）' : '';

  const fields = horse ? [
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
          </header>
          <GrowthTimeline horse={horse} />
          <Pedigree horse={horse} />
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
