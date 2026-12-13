import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PUBLIC_COVERING_SEASONS, resolveVerifiedCoverings } from '@/lib/offspring-coverings';
import type { Offspring } from '@/lib/offspring';
import { isOwnerDataReview, loadOffspring } from '@/lib/offspring';
import { getMaresByYear } from '@/lib/supabase/queries';
import type { MareListRow } from '@/lib/coverings-review';
import type { MareFilters, SortField, SortOrder } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, ExternalLink } from 'lucide-react';
import { formatDate, formatPrize, formatNumber } from '@/lib/utils/format';

// 2025年が初年度産駒（毎年9月頃に手動でデータ追加、必要に応じて年度を追加）
const SEASONS = {
  2025: { total: 202, report: 'https://shadai-ss.com/wp/wp-content/uploads/2025/09/covering_2025_sss.pdf' },
  2026: { total: 163, report: 'https://shadai-ss.com/wp/wp-content/uploads/2026/09/SSS_2026MaresBred.pdf' },
};
const YEARS = [2025, 2026];

function RelatedFoals({ foals }: { foals?: Offspring[] }) {
  if (!foals?.length) return null;
  return (
    <div className="mt-1">
      {foals.map(foal => (
        <Link key={foal.id} to={`/offspring/detail?horse=${encodeURIComponent(foal.id)}`}
          className="flex min-h-9 items-center text-sm font-medium text-primary underline underline-offset-4">
          {foal.birth_year}年産駒を見る{foals.length > 1 ? `（${foal.name}）` : ''}
        </Link>
      ))}
    </div>
  );
}

export default function MaresListPage() {
  const { year } = useParams<{ year: string }>();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const currentYear = year === '2026' ? 2026 : 2025;
  const season = SEASONS[currentYear];
  const reviewSeason = isOwnerDataReview && currentYear === 2026;
  const publicSummary = !isOwnerDataReview && currentYear === 2026;

  const [mares, setMares] = useState<MareListRow[]>([]);
  const [filteredMares, setFilteredMares] = useState<MareListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<MareFilters>({});
  const [sortField, setSortField] = useState<SortField>('cover_date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const relatedEnabled = !isOwnerDataReview && PUBLIC_COVERING_SEASONS.some(year => year === currentYear);
  const coverId = relatedEnabled ? params.get('cover') : null;
  const { data: offspring } = useQuery({
    queryKey: ['offspring-list'],
    queryFn: ({ signal }) => loadOffspring(signal),
    enabled: relatedEnabled,
  });
  const byCover = useMemo(() => {
    const grouped = new Map<string, Offspring[]>();
    if (!relatedEnabled || !offspring) return grouped;
    const matched = resolveVerifiedCoverings(offspring, mares);
    for (const foal of offspring) {
      const record = matched.get(foal.id);
      if (record) grouped.set(record.id, [...(grouped.get(record.id) ?? []), foal]);
    }
    return grouped;
  }, [offspring, mares, relatedEnabled]);
  const displayMares = coverId ? mares.filter(mare => mare.id === coverId) : filteredMares;
  const clearCover = () => {
    const next = new URLSearchParams(params);
    next.delete('cover');
    setParams(next);
  };

  useEffect(() => {
    const controller = new AbortController();
    async function fetchMares() {
      try {
        setLoading(true);
        setError(null);
        const data = reviewSeason
          ? await (await import('@/lib/coverings-review')).getReviewCoverings(controller.signal)
          : await getMaresByYear(currentYear);
        if (controller.signal.aborted) return;
        setMares(data);
        setFilteredMares(data);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Error fetching mares:', err);
        setError(err instanceof Error ? err.message : 'データの取得に失敗しました');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    if (!publicSummary) void fetchMares();
    return () => controller.abort();
  }, [currentYear, reviewSeason, publicSummary]);

  useEffect(() => {
    let result = [...mares];

    if (filters.mareName) {
      result = result.filter((mare) =>
        mare.mares.name.toLowerCase().includes(filters.mareName!.toLowerCase())
      );
    }

    if (filters.sireName) {
      result = result.filter(
        (mare) =>
          mare.mares.sire_name &&
          mare.mares.sire_name.toLowerCase().includes(filters.sireName!.toLowerCase())
      );
    }

    result.sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      if (sortField === 'cover_date') {
        aValue = a.cover_date || '';
        bValue = b.cover_date || '';
      } else if (sortField === 'name') {
        aValue = a.mares.name;
        bValue = b.mares.name;
      } else if (sortField === 'total_prize') {
        aValue = a.mares.total_prize || 0;
        bValue = b.mares.total_prize || 0;
      } else if (sortField === 'birth_year') {
        aValue = a.mares.birth_year || 0;
        bValue = b.mares.birth_year || 0;
      } else {
        aValue = '';
        bValue = '';
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    setFilteredMares(result);
  }, [mares, filters, sortField, sortOrder]);

  const handleSortChange = (value: string) => {
    const [field, order] = value.split('-') as [SortField, SortOrder];
    setSortField(field);
    setSortOrder(order);
  };

  const handleYearChange = (selectedYear: number) => {
    navigate(`/mares/${selectedYear}`);
  };

  return (
    <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">交配牝馬一覧</h1>
        <p className="text-gray-600">ドウデュースが交配した牝馬の情報を年別に閲覧できます</p>
      </div>

      <div className="mb-6">
        <div className="flex gap-2">
          {YEARS.map((y) => (
            <Button
              key={y}
              variant={y === currentYear ? 'default' : 'outline'}
              onClick={() => handleYearChange(y)}
              className="flex-1 md:flex-none"
            >
              {y}年
            </Button>
          ))}
        </div>
      </div>

      {publicSummary ? (
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>{currentYear}年の種付頭数：{season.total}頭</CardTitle>
            <CardDescription>社台スタリオンステーション発表。受胎頭数や産駒頭数ではありません。</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-start gap-4">
            <a href={season.report} className="inline-flex items-center gap-2 text-primary underline underline-offset-2">
              社台スタリオンステーションの発表 <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
            <a href={`https://own.netkeiba.com/db/sire_broodmare.html?id=2019105283&year_select=${currentYear}`} className="inline-flex items-center gap-2 text-primary underline underline-offset-2">
              交配牝馬の個別一覧を見る（netkeiba） <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
          </CardContent>
        </Card>
      ) : (<>
      {reviewSeason && (
        <Alert className="mb-6">
          <AlertTitle>非公開の検証 · 2026年</AlertTitle>
          <AlertDescription>※は配合変更で最終種付けではない記録です。受胎や出産結果ではありません。生産予定日は確認できていないため「-」で表示します。</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>エラー</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {!loading && !error && (
        <>
          <div className="mb-6 space-y-4 rounded-lg border bg-white p-4 shadow-sm">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <Label htmlFor="mareName">牝馬名で検索</Label>
                <Input
                  id="mareName"
                  placeholder="例: アール"
                  value={filters.mareName || ''}
                  onChange={(e) => setFilters({ ...filters, mareName: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="sireName">父馬名で検索</Label>
                <Input
                  id="sireName"
                  placeholder="例: キングカメハメハ"
                  value={filters.sireName || ''}
                  onChange={(e) => setFilters({ ...filters, sireName: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="sort">並び替え</Label>
                <Select value={`${sortField}-${sortOrder}`} onValueChange={handleSortChange}>
                  <SelectTrigger id="sort">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cover_date-desc">種付け日（新しい順）</SelectItem>
                    <SelectItem value="cover_date-asc">種付け日（古い順）</SelectItem>
                    <SelectItem value="name-asc">牝馬名（あいうえお順）</SelectItem>
                    <SelectItem value="name-desc">牝馬名（逆順）</SelectItem>
                    <SelectItem value="total_prize-desc">獲得賞金（高い順）</SelectItem>
                    <SelectItem value="total_prize-asc">獲得賞金（低い順）</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {coverId && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <span>{displayMares.length ? '産駒の母馬を表示中' : '指定された交配記録が見つかりません'}</span>
              <Button variant="outline" size="sm" onClick={clearCover}>一覧に戻る</Button>
            </div>
          )}
          <div className="mb-4 text-sm text-gray-600">{displayMares.length}件の牝馬が見つかりました</div>

          {/* PC版テーブル */}
          <div className="hidden overflow-x-auto rounded-lg border bg-white shadow-sm md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">牝馬名</TableHead>
                  <TableHead className="w-[80px]">生年</TableHead>
                  <TableHead className="w-[150px]">父</TableHead>
                  <TableHead className="w-[120px]">種付け日</TableHead>
                  <TableHead className="w-[120px]">生産予定日</TableHead>
                  <TableHead className="w-[120px] text-right">獲得賞金</TableHead>
                  <TableHead className="w-[120px]">勝鞍クラス</TableHead>
                  <TableHead className="w-[100px] text-center">既出走産駒</TableHead>
                  <TableHead className="w-[180px]">代表産駒</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayMares.map((mare) => (
                  <TableRow key={mare.id}>
                    <TableCell className="font-medium">
                      {mare.mares.netkeiba_url ? (
                        <a
                          href={mare.mares.netkeiba_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-blue-600 hover:underline"
                        >
                          {mare.mares.name}
                          <ExternalLink className="ml-1 h-3 w-3" />
                        </a>
                      ) : (
                        mare.mares.name
                      )}
                      <RelatedFoals foals={byCover.get(mare.id)} />
                    </TableCell>
                    <TableCell>{mare.mares.birth_year || '-'}</TableCell>
                    <TableCell>{mare.mares.sire_name || '-'}</TableCell>
                    <TableCell>{reviewSeason ? (mare.cover_date?.replace(/-/g, '/') ?? '-') : formatDate(mare.cover_date)}{mare.cover_not_final ? ' ※' : ''}</TableCell>
                    <TableCell>{formatDate(mare.expected_foaling_date)}</TableCell>
                    <TableCell className="text-right">{formatPrize(mare.mares.total_prize)}</TableCell>
                    <TableCell>{mare.mares.best_win_class || '-'}</TableCell>
                    <TableCell className="text-center">{formatNumber(mare.offsprings_started)}</TableCell>
                    <TableCell>
                      {mare.representative_offspring_name ? (
                        mare.representative_offspring_url ? (
                          <a
                            href={mare.representative_offspring_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-blue-600 hover:underline"
                          >
                            {mare.representative_offspring_name}
                            <ExternalLink className="ml-1 h-3 w-3" />
                          </a>
                        ) : (
                          mare.representative_offspring_name
                        )
                      ) : (
                        '-'
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* スマホ版カード */}
          <div className="space-y-4 md:hidden">
            {displayMares.map((mare) => (
              <Card key={mare.id}>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {mare.mares.netkeiba_url ? (
                      <a
                        href={mare.mares.netkeiba_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center text-blue-600 hover:underline"
                      >
                        {mare.mares.name}
                        <ExternalLink className="ml-1 h-4 w-4" />
                      </a>
                    ) : (
                      mare.mares.name
                    )}
                  </CardTitle>
                  <CardDescription>
                    父: {mare.mares.sire_name || '-'} / 生年: {mare.mares.birth_year || '-'}
                  </CardDescription>
                  <RelatedFoals foals={byCover.get(mare.id)} />
                </CardHeader>
                <CardContent>
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <dt className="font-semibold text-gray-700">種付け日:</dt>
                      <dd className="text-gray-900">{reviewSeason ? (mare.cover_date?.replace(/-/g, '/') ?? '-') : formatDate(mare.cover_date)}{mare.cover_not_final ? ' ※' : ''}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="font-semibold text-gray-700">生産予定日:</dt>
                      <dd className="text-gray-900">{formatDate(mare.expected_foaling_date)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="font-semibold text-gray-700">獲得賞金:</dt>
                      <dd className="text-gray-900">{formatPrize(mare.mares.total_prize)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="font-semibold text-gray-700">勝鞍クラス:</dt>
                      <dd className="text-gray-900">{mare.mares.best_win_class || '-'}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="font-semibold text-gray-700">既出走産駒:</dt>
                      <dd className="text-gray-900">{formatNumber(mare.offsprings_started)}頭</dd>
                    </div>
                    {mare.representative_offspring_name && (
                      <div className="flex justify-between">
                        <dt className="font-semibold text-gray-700">代表産駒:</dt>
                        <dd className="text-gray-900">
                          {mare.representative_offspring_url ? (
                            <a
                              href={mare.representative_offspring_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center text-blue-600 hover:underline"
                            >
                              {mare.representative_offspring_name}
                              <ExternalLink className="ml-1 h-3 w-3" />
                            </a>
                          ) : (
                            mare.representative_offspring_name
                          )}
                        </dd>
                      </div>
                    )}
                  </dl>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
            <p className="text-gray-600">読み込み中...</p>
          </div>
        </div>
      )}
      </>)}
    </div>
  );
}