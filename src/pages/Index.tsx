import { Link, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { isOffspringEnabled } from '@/lib/offspring';
import { Calendar, Award, Newspaper, Play } from 'lucide-react';
import { NewsList } from '@/components/news/NewsList';
import { getNews } from '@/lib/supabase/queries';
import type { News } from '@/lib/types';
import { HomeDesignPreview } from '@/components/home/HomeDesignPreview';

declare const __DODEUCE_HOME_DESIGN_REVIEW__: boolean;
const isHomeDesignReview = __DODEUCE_HOME_DESIGN_REVIEW__;

export default function HomePage() {
  const [params] = useSearchParams();
  const showFanNewsAnchor = isHomeDesignReview && params.get('design') !== 'current';
  const [news, setNews] = useState<News[]>([]);
  const [newsStatus, setNewsStatus] = useState<'loading' | 'loaded' | 'error'>('loading');

  useEffect(() => {
    async function fetchNews() {
      try {
        const data = await getNews(5);
        setNews(data);
        setNewsStatus('loaded');
      } catch (error) {
        console.error('Error fetching news:', error);
        setNewsStatus('error');
      }
    }
    fetchNews();
  }, []);

  const fadeInUp = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6 }
  };

  const stagger = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const currentHero = (
      <section className="relative h-[600px] sm:h-[700px] overflow-hidden w-full">
        {/* 背景画像 */}
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(/images/tenno-sho-2024.jpg)',
            backgroundPosition: 'center 40%'
          }}
        />

        {/* グラデーションオーバーレイ */}
        <div className="absolute inset-0 bg-gradient-to-b from-purple-900/80 via-purple-800/70 to-purple-900/90" />

        {/* コンテンツ */}
        <motion.div
          className="relative z-10 container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-center items-center text-center"
          initial="initial"
          animate="animate"
          variants={stagger}
        >
          <motion.h1
            variants={fadeInUp}
            className="mb-6 text-5xl sm:text-6xl md:text-7xl font-bold text-white drop-shadow-2xl leading-tight"
          >
            種牡馬<br className="sm:hidden" />
            <span className="hidden sm:inline"> </span>
            ドウデュース
          </motion.h1>

          <motion.p
            variants={fadeInUp}
            className="mx-auto mb-10 max-w-3xl text-xl sm:text-2xl text-white/95 drop-shadow-lg leading-relaxed"
          >
            数々の大舞台を制し、時代を代表する名馬となったドウデュース。
            <br />
            種牡馬として新たなスタートを切った彼の歩みと、
            <br />
            交配牝馬の情報を中心にまとめています。
          </motion.p>

          <motion.div variants={fadeInUp} className="flex max-w-full flex-col gap-3">
            {isOffspringEnabled && (
              <Button asChild size="lg" className="w-full text-lg px-8 py-6 shadow-2xl hover:scale-105 transition-transform">
                <Link to="/offspring">産駒一覧を見る</Link>
              </Button>
            )}
            <Button asChild size="lg" className="w-full text-lg px-8 py-6 shadow-2xl hover:scale-105 transition-transform">
              <Link to="/mares/2025">交配牝馬一覧を見る（2025年）</Link>
            </Button>
          </motion.div>
        </motion.div>
      </section>
  );

  return (
    <div className="overflow-x-hidden">
      {isHomeDesignReview ? <HomeDesignPreview current={currentHero} /> : currentHero}

      <div className="container mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 overflow-x-hidden">

      {/* ドウデュースについて */}
      <motion.section
        className="mb-16"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
      >
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-3xl">ドウデュースについて</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-foreground/90">
            <div className="grid md:grid-cols-2 gap-4 p-4 bg-secondary/50 rounded-lg">
              <div>
                <strong className="text-primary">父:</strong> ハーツクライ
              </div>
              <div>
                <strong className="text-primary">母:</strong> ダストアンドダイヤモンズ
              </div>
              <div>
                <strong className="text-primary">母父:</strong> Vindication
              </div>
              <div>
                <strong className="text-primary">馬主:</strong> キーファーズ
              </div>
              <div>
                <strong className="text-primary">生産:</strong> ノーザンファーム
              </div>
              <div>
                <strong className="text-primary">毛色:</strong> 鹿毛
              </div>
            </div>
            <p className="leading-relaxed">
              2019年生まれの鹿毛の牡馬。2歳時に朝日杯フューチュリティステークスを制し、
              早くから世代の頂点候補として注目を集めました。
            </p>
            <p className="leading-relaxed">
              その後、2022年の日本ダービーを制覇。さらに有馬記念、天皇賞（秋）、
              ジャパンカップといった最高峰の舞台で勝利を重ね、
              多くの競馬ファンの記憶に深く刻まれる存在となりました。
            </p>
            <p className="leading-relaxed">
              2024年をもって現役を引退し、現在は種牡馬として新たな物語を歩み始めています。
              その血を受け継ぐ産駒たちの未来に、大きな期待が寄せられています。
            </p>
          </CardContent>
        </Card>
      </motion.section>

      {/* 検証案では、読込中や0件でもニュースのスクロール先を表示する。 */}
      {(showFanNewsAnchor || news.length > 0) && (
        <motion.section
          id={showFanNewsAnchor ? 'news' : undefined}
          className={showFanNewsAnchor ? 'mb-16 scroll-mt-6' : 'mb-16'}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <div className="flex items-center justify-center gap-3 mb-8">
            <Newspaper className="w-8 h-8 text-primary" />
            <h2 className="text-center text-4xl font-bold">ニュース</h2>
          </div>
          {news.length > 0 ? (
            <NewsList news={news} />
          ) : (
            <p role="status" className="text-center text-muted-foreground">
              {newsStatus === 'loading'
                ? 'ニュースを読み込み中です…'
                : newsStatus === 'error'
                  ? 'ニュースを読み込めませんでした。'
                  : 'ニュースはまだありません。'}
            </p>
          )}
          <div className="mt-6 flex justify-center">
            <Button asChild variant="outline">
              <Link to="/news">ニュース一覧を見る</Link>
            </Button>
          </div>
        </motion.section>
      )}

      {/* 主要勝鞍 */}
      <motion.section
        id={isHomeDesignReview ? 'major-wins' : undefined}
        className={isHomeDesignReview ? 'mb-16 scroll-mt-24' : 'mb-16'}
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <h2 className="mb-8 text-center text-4xl font-bold">主要勝鞍</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            { year: '2021', race: '朝日杯フューチュリティステークス', grade: 'G1', place: '阪神', replayUrl: 'https://www.youtube.com/watch?v=y1SbRBaO8wQ' },
            { year: '2022', race: '東京優駿（日本ダービー）', grade: 'G1', place: '東京', replayUrl: 'https://www.youtube.com/watch?v=KbWXWvJM_4k' },
            { year: '2023', race: '京都記念', grade: 'G2', place: '阪神', replayUrl: 'https://www.youtube.com/watch?v=m0kHvpKKjPM' },
            { year: '2023', race: '有馬記念', grade: 'G1', place: '中山', replayUrl: 'https://www.youtube.com/watch?v=L-fEJ6xvcPQ' },
            { year: '2024', race: '天皇賞（秋）', grade: 'G1', place: '東京', replayUrl: 'https://www.youtube.com/watch?v=yMsQ4AC60xk' },
            { year: '2024', race: 'ジャパンカップ', grade: 'G1', place: '東京', replayUrl: 'https://www.youtube.com/watch?v=E7ZkMYq2mlQ' },
          ].map((race, index) => (
            <motion.div
              key={race.race}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
            >
              <Card className="flex h-full flex-col hover:shadow-xl transition-all">
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                      race.grade === 'G1' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
                    }`}>
                      {race.grade}
                    </span>
                  </div>
                  <CardTitle className="text-lg">{race.race}</CardTitle>
                  <CardDescription className="flex items-center gap-4 mt-2">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {race.year}年
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="w-4 h-4" />
                      {race.place}
                    </span>
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto">
                  <Button asChild variant="outline" className="w-full">
                    <a
                      href={race.replayUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${race.race}のレース映像を見る（JRA公式・別タブ）`}
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      レース映像を見る
                    </a>
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.section>
      </div>
    </div>
  );
}
