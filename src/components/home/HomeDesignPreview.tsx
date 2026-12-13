import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { isOffspringEnabled } from '@/lib/offspring';

function FanHomeHero() {
  const entry = 'flex min-h-12 items-center justify-between gap-3 rounded-lg border border-[#583174] bg-white px-4 py-2.5 text-sm font-bold leading-snug text-[#44235f] transition-colors hover:bg-[#f3edf8] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#44235f]';
  const secondaryEntry = 'inline-flex min-h-11 items-center justify-center gap-1 rounded px-0.5 text-[13px] font-semibold text-[#44235f] underline underline-offset-4 hover:text-[#6f4290] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#44235f] sm:text-sm';

  return (
    <section aria-labelledby="fan-home-title" className="bg-[#f8f5fb]">
      <div className="relative isolate flex min-h-[23rem] items-start overflow-hidden bg-[#21142d] text-white sm:min-h-[29rem] lg:min-h-[35rem] lg:items-center">
        <img src="/images/tenno-sho-2024.jpg" alt="天皇賞（秋）の優勝馬着をまとったドウデュース" width="1620" height="1080" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-[69%_72%] lg:object-[center_70%]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_100%_69%_at_0%_0%,#160e20_24%,#160e20e6_49%,#160e2099_68%,transparent_100%)] lg:[background:linear-gradient(90deg,#160e20fa_0%,#160e20e6_20%,#160e20ac_37%,transparent_66%)]" />
        <div className="relative mx-auto w-full max-w-7xl px-5 pb-24 pt-6 sm:px-8 sm:pt-9 lg:px-12 lg:py-16">
          <h1 id="fan-home-title" className="text-[clamp(1.65rem,8.6vw,4rem)] font-black leading-[1.15] tracking-tight">
            <span className="block">ドウデュース</span><span className="block">応援サイト</span>
          </h1>
          <p className="mt-3 text-sm font-semibold leading-relaxed text-[#faf0df] sm:text-lg">夢の続きを、ともに。</p>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-4 py-3 sm:px-8 sm:py-5">
        <nav aria-label="ドウデュースをもっと知る" className="grid gap-2 sm:grid-cols-2 sm:gap-3">
          {isOffspringEnabled && <Link to="/offspring" className={entry}>産駒一覧を見る <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" /></Link>}
          <Link to="/mares/2025" className={entry}>交配牝馬一覧を見る（2025年） <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" /></Link>
        </nav>
        <p className="mx-auto mt-3 max-w-lg px-2 text-center text-sm leading-relaxed text-[#524761] sm:mt-4">
          種牡馬になったドウデュースを、これからも。<br />
          交配牝馬や産駒たちの情報を届けながら、その歩みを見守る応援サイトです。
        </p>
        <nav aria-label="ニュースとレース" className="mt-1 mx-auto grid w-fit max-w-full grid-cols-[auto_auto] items-center justify-center gap-x-3 text-center sm:gap-x-6">
          <a href="#news" className={secondaryEntry}>
            最新ニュースを見る <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          </a>
          <a href="#major-wins" className={secondaryEntry}>
            ドウデュースのレースを振り返る <ArrowDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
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
