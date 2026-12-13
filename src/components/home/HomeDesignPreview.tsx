import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { isOffspringEnabled } from '@/lib/offspring';
import type { News } from '@/lib/types';


const variants = [
  ['cover', '① 表紙'],
  ['gallery', '② ギャラリー'],
  ['news', '③ ニュース'],
  ['current', '現行'],
] as const;

const photo = '/images/tenno-sho-2024.jpg';
const photoAlt = '天皇賞（秋）の優勝馬着をまとったドウデュース';

function Photo({ className }: { className: string }) {
  return <img src={photo} alt={photoAlt} width="1620" height="1080" fetchPriority="high" className={className} />;
}

function EntryLinks({ className = '' }: { className?: string }) {
  const button = 'flex min-h-12 items-center justify-between gap-2 rounded-lg border border-[#4b246d] bg-[#4b246d] px-4 py-2.5 text-sm font-semibold leading-snug text-white transition-colors hover:bg-[#36194f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4b246d]';
  return (
    <nav aria-label="産駒・交配牝馬" className={`grid gap-2.5 ${className}`}>
      {isOffspringEnabled && <Link to="/offspring" className={button}>産駒一覧を見る <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /></Link>}
      <Link to="/mares/2025" className={button}>交配牝馬一覧を見る（2025年） <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /></Link>
    </nav>
  );
}

function Cover() {
  return (
    <section aria-labelledby="home-cover-title" className="bg-[#f6f2fa]">
      <div className="relative isolate grid min-h-[20rem] grid-rows-[1fr_auto] sm:min-h-[26rem] lg:min-h-[35rem]">
        <Photo className="absolute inset-0 h-full w-full object-cover object-[72%_72%] lg:object-[center_70%]" />
        <div className="relative row-start-2 bg-gradient-to-t from-black/95 via-black/80 to-transparent px-5 pb-5 pt-14 text-white sm:px-10 sm:pb-8 lg:px-[max(2.5rem,calc((100vw-72rem)/2))]">
          <p className="mb-1 text-xs font-bold tracking-[0.25em] text-[#f5eaff] sm:text-sm">種牡馬</p>
          <h1 id="home-cover-title" className="text-[clamp(1.9rem,8vw,4.5rem)] font-black leading-tight">ドウデュース</h1>
          <p className="mt-2 text-xs font-medium text-white/90 sm:text-sm">2024年 天皇賞（秋）</p>
        </div>
      </div>
      <EntryLinks className="mx-auto max-w-4xl px-5 py-4 sm:grid-cols-2 sm:py-6" />
    </section>
  );
}

function Gallery() {
  return (
    <section aria-labelledby="home-gallery-title" className="border-b border-[#e7dfdb] bg-[#fbf8f2] text-[#2b2030]">
      <div className="mx-auto grid max-w-7xl items-center gap-4 px-4 py-5 sm:gap-8 sm:px-8 sm:py-10 lg:grid-cols-[1.2fr_1fr]">
        <figure className="overflow-hidden rounded-sm border border-[#dfd6d0] bg-white p-1.5">
          <Photo className="block aspect-[3/2] h-auto w-full" />
          <figcaption className="px-2 py-1.5 text-xs text-[#514353]">2024年 天皇賞（秋）</figcaption>
        </figure>
        <div className="px-1 pb-2 sm:px-2 lg:px-4">
          <p className="mb-2 text-xs font-bold tracking-[0.24em] text-[#663c7e]">種牡馬</p>
          <h1 id="home-gallery-title" className="font-serif text-[clamp(1.75rem,7vw,3.6rem)] font-bold leading-tight">ドウデュース</h1>
          <p className="mt-2 text-sm leading-relaxed text-[#514353] sm:text-base">現役時代の記憶と、種牡馬としての新たな歩み。</p>
          <EntryLinks className="mt-4 max-w-md" />
        </div>
      </div>
    </section>
  );
}

function NewsFirst({ latest }: { latest?: News }) {
  return (
    <section aria-labelledby="home-news-title" className="border-b border-[#ece4f1] bg-[#f9f6fb]">
      <div className="mx-auto max-w-6xl px-4 py-4 sm:px-8 sm:py-7">
        <div className="relative isolate grid min-h-[11rem] grid-rows-[1fr_auto] overflow-hidden rounded-lg sm:min-h-[17rem] lg:min-h-[21rem]">
          <Photo className="absolute inset-0 h-full w-full object-cover object-[69%_72%]" />
          <div className="relative row-start-2 bg-gradient-to-t from-black/95 via-black/80 to-transparent px-4 pb-3 pt-9 text-white sm:px-6 sm:pb-5">
            <p className="text-xs font-bold tracking-widest text-white/95">種牡馬</p>
            <h1 id="home-news-title" className="mt-0.5 text-[clamp(1.6rem,6.5vw,3rem)] font-bold leading-tight">ドウデュース</h1>
          </div>
        </div>
        <section aria-labelledby="home-news-latest" className="my-3 rounded-lg border border-[#e5d9eb] bg-white px-4 py-3 sm:my-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <h2 id="home-news-latest" className="text-sm font-bold text-[#4b246d]">最新ニュース</h2>
            <Link to="/news" className="text-xs font-semibold text-[#4b246d] underline underline-offset-4">ニュース一覧へ</Link>
          </div>
          {latest ? (
            <a href={latest.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 flex min-h-10 items-center justify-between gap-2 text-sm font-bold leading-snug text-[#2b2030] underline-offset-4 hover:underline [overflow-wrap:anywhere]">
              <span><time dateTime={latest.published_at} className="mr-2 inline-block text-xs font-medium text-[#5a4e62]">{latest.published_at.replace(/-/g, '/')}</time>{latest.title}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#4b246d]" aria-hidden="true" />
            </a>
          ) : <p className="mt-2 text-xs text-[#5a4e62]">ニュースは一覧から確認できます。</p>}
        </section>
        <EntryLinks className="sm:grid-cols-2" />
      </div>
    </section>
  );
}

export function HomeDesignPreview({ latest, current }: { latest?: News; current: ReactNode }) {
  const [params] = useSearchParams();
  const requested = params.get('design');
  const selected = variants.find(([id]) => id === requested)?.[0] ?? 'cover';

  return (
    <>
      <nav aria-label="トップページの検証案" className="border-b border-[#e7dff0] bg-white px-2 py-2 text-[#352442]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span className="text-[11px] font-bold tracking-widest">検証版</span>
          <div className="flex flex-wrap justify-center gap-1">
            {variants.map(([id, label]) => (
              <Link key={id} to={`/?design=${id}`} replace preventScrollReset aria-current={id === selected ? 'page' : undefined} className="inline-flex min-h-9 items-center rounded-full border border-transparent px-2 text-[11px] font-semibold hover:bg-[#f3edf7] aria-[current=page]:border-[#4b246d] aria-[current=page]:bg-[#4b246d] aria-[current=page]:text-white sm:px-3 sm:text-xs">{label}</Link>
            ))}
          </div>
        </div>
      </nav>
      {selected === 'gallery' ? <Gallery /> : selected === 'news' ? <NewsFirst latest={latest} /> : selected === 'current' ? current : <Cover />}
    </>
  );
}
