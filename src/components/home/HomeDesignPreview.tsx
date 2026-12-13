import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { isOffspringEnabled } from '@/lib/offspring';

function FanHomeHero() {
  const entry = 'flex min-h-12 items-center justify-between gap-3 rounded-lg border border-[#583174] bg-white px-4 py-2.5 text-sm font-bold leading-snug text-[#44235f] transition-colors hover:bg-[#f3edf8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#44235f]';

  return (
    <section aria-labelledby="fan-home-title" className="bg-[#f8f5fb]">
      <div className="bg-[#21142d] text-white">
        <div className="mx-auto grid max-w-7xl items-center lg:grid-cols-[0.9fr_1.1fr] lg:gap-7 lg:px-8 lg:py-10">
          <div className="px-5 pb-4 pt-5 sm:px-8 sm:py-7 lg:px-4">
            <p className="mb-2 inline-flex items-center gap-2 text-xs font-semibold tracking-wider text-[#f8dfaa]">
              <span className="h-px w-5 bg-current" aria-hidden="true" /> 非公式ファンサイト
            </p>
            <h1 id="fan-home-title" className="text-[clamp(1.5rem,7.6vw,3.3rem)] font-black leading-[1.15] tracking-tight">
              <span className="block">ドウデュース</span><span className="block">応援サイト</span>
            </h1>
            <p className="mt-3 text-sm font-semibold leading-relaxed text-[#faf0df] sm:text-lg">あの走りを、これからも。</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#eee5f4] sm:mt-2 sm:text-sm">名レースを振り返りながら、種牡馬としての歩みと産駒たちを応援する場所です。</p>
          </div>
          <figure className="relative mx-4 mb-4 overflow-hidden rounded-lg sm:mx-8 sm:mb-6 lg:mx-0 lg:mb-0">
            <img src="/images/tenno-sho-2024.jpg" alt="天皇賞（秋）の優勝馬着をまとったドウデュース" width="1620" height="1080" fetchPriority="high" className="block aspect-[2/1] w-full object-cover object-[69%_78%] sm:aspect-[2.4] lg:aspect-[3/2]" />
            <figcaption className="absolute bottom-2 right-2 rounded bg-[#21142d] px-2 py-1 text-[11px] font-semibold leading-snug text-white sm:bottom-3 sm:right-3">
              2024年 天皇賞（秋）
            </figcaption>
          </figure>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 py-3 sm:px-8 sm:py-5">
        <nav aria-label="ドウデュースをもっと知る" className="grid gap-2 sm:grid-cols-2 sm:gap-3">
          {isOffspringEnabled && <Link to="/offspring" className={entry}>産駒一覧を見る <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" /></Link>}
          <Link to="/mares/2025" className={entry}>交配牝馬一覧を見る（2025年） <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" /></Link>
          <a href="#major-wins" className="inline-flex min-h-10 items-center justify-center gap-1.5 text-sm font-semibold text-[#44235f] underline underline-offset-4 sm:col-span-2">
            名レースを振り返る <ArrowDown aria-hidden="true" className="h-4 w-4" />
          </a>
        </nav>
      </div>
    </section>
  );
}

export function HomeDesignPreview({ current }: { current: ReactNode }) {
  const [params] = useSearchParams();
  const selected = params.get('design') === 'current' ? 'current' : 'fan';
  const variants = [['fan', '応援サイト案'], ['current', '現行']] as const;

  return (
    <>
      <nav aria-label="トップページの検証案" className="flex items-center justify-center gap-2 border-b border-[#e7dff0] bg-white px-2 py-1 text-[#352442]">
        <span className="text-[11px] font-bold tracking-wider">検証版</span>
        {variants.map(([id, label]) => (
          <Link key={id} to={`/?design=${id}`} replace preventScrollReset aria-current={id === selected ? 'page' : undefined} className="inline-flex min-h-9 items-center rounded-full border border-transparent px-3 text-xs font-semibold hover:bg-[#f3edf7] aria-[current=page]:border-[#4b246d] aria-[current=page]:bg-[#4b246d] aria-[current=page]:text-white">{label}</Link>
        ))}
      </nav>
      {selected === 'current' ? current : <FanHomeHero />}
    </>
  );
}
