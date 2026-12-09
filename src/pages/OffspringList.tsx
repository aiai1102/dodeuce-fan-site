import { useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { isOffspringReview, loadOffspring } from '@/lib/offspring';
import type { Offspring } from '@/lib/offspring';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, ArrowLeft, X } from 'lucide-react';
import { formatDate } from '@/lib/utils/format';

const NOT_LISTED_NOTE = '掲載がないことは、産駒がいないことや未誕生であることを意味しません。';

function MotherCell({ offspring }: { offspring: Offspring }) {
  const name = offspring.mother_name || '—';
  if (!offspring.mother_netkeiba_id) return <>{name}</>;
  return (
    <Link
      to={`/offspring?mother=${encodeURIComponent(offspring.mother_netkeiba_id)}`}
      className="text-primary underline underline-offset-2"
    >
      {name}
    </Link>
  );
}

const EMPTY_OFFSPRING: Offspring[] = [];

// A Preview-only personal file stays in component memory; it is never sent or saved.
function decodePreviewFile(text: string): Offspring[] {
  const raw: unknown = JSON.parse(text);
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 1000) throw new Error('Invalid rows');
  const ids = new Set<string>();
  return raw.map((row: unknown) => {
    if (typeof row !== 'object' || row === null || Array.isArray(row)) throw new Error('Invalid row');
    const r = row as Record<string, unknown>;
    const str = (key: string) => {
      const v = r[key];
      if (v == null) return null;
      if (typeof v !== 'string' || v.length > 180) throw new Error('Invalid text');
      return v.trim() || null;
    };
    const id = str('id');
    const name = str('name');
    const year = r.birth_year;
    const sex = str('sex');
    if (!id || !/^[a-zA-Z0-9_-]{1,80}$/.test(id) || ids.has(id) || !name ||
        typeof year !== 'number' || !Number.isInteger(year) || year < 1900 || year > 2100 ||
        (sex && !['牡', '牝', 'セ'].includes(sex))) throw new Error('Invalid values');
    ids.add(id);
    const birthDate = str('birth_date');
    if (birthDate && (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || Number(birthDate.slice(0, 4)) !== year ||
        !Number.isFinite(Date.parse(birthDate)) || new Date(birthDate).toISOString().slice(0, 10) !== birthDate)) {
      throw new Error('Invalid date');
    }
    return {
      id, name, sex, birth_year: year, birth_date: birthDate,
      mother_netkeiba_id: null,
      mother_name: str('mother_name'), maternal_grandsire: str('maternal_grandsire'),
      breeder: str('breeder'), owner: str('owner'),
    };
  });
}

export default function OffspringListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const yearParam = searchParams.get('year');
  const motherParam = searchParams.get('mother');
  const selectedYear = yearParam && /^\d{4}$/.test(yearParam) ? Number(yearParam) : null;

  const chooser = useRef<HTMLInputElement>(null);
  const [localRows, setLocalRows] = useState<Offspring[] | null>(null);
  const [fileError, setFileError] = useState(false);
  const { data: remoteRows = EMPTY_OFFSPRING, isPending: loading, isError: error, refetch } = useQuery({
    queryKey: ['offspring-list'],
    queryFn: ({ signal }) => loadOffspring(signal),
    retry: false,
  });

  const offspring = isOffspringReview && localRows ? localRows : remoteRows;
  async function openPreviewFile(event: ChangeEvent<HTMLInputElement>) {
    if (!isOffspringReview) return;
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    try {
      if (file.size > 512_000) throw new Error('File too large');
      setLocalRows(decodePreviewFile(await file.text()));
      setFileError(false);
      setSearchParams(new URLSearchParams());
    } catch {
      setFileError(true);
    }
  }

  // 登録データから生年を集めるため、2026年・2027年…と自動で増える
  const years = useMemo(
    () =>
      [...new Set(offspring.map((o) => o.birth_year).filter((y): y is number => y !== null))].sort((a, b) => b - a),
    [offspring]
  );

  const motherName = useMemo(() => {
    if (!motherParam) return null;
    return offspring.find((o) => o.mother_netkeiba_id === motherParam)?.mother_name || motherParam;
  }, [offspring, motherParam]);

  const filteredOffspring = useMemo(
    () =>
      offspring.filter(
        (o) =>
          (selectedYear === null || o.birth_year === selectedYear) &&
          (!motherParam || o.mother_netkeiba_id === motherParam)
      ),
    [offspring, selectedYear, motherParam]
  );

  const updateParam = (key: 'year' | 'mother', value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value === null) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  return (
    <div className="container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link to="/" className="mb-4 inline-flex items-center gap-2 text-sm text-primary underline underline-offset-4">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> トップに戻る
        </Link>
        <h1 className="mb-2 text-3xl font-bold text-gray-900">産駒一覧</h1>
        <p className="text-gray-600">ドウデュース産駒の情報を生年別に閲覧できます</p>
      </div>

      {isOffspringReview && (
        <Alert className="mb-6">
          <AlertTitle>{localRows ? '手元の検証データ' : 'プレビュー · 架空データ'}</AlertTitle>
          <AlertDescription>
            {localRows
              ? '選んだファイルをこの画面でだけ表示しています。サーバーには送信しません。'
              : '実データを確認するには、手元に保存した検証データ（JSON）を選んでください。'}
          </AlertDescription>
          <input ref={chooser} type="file" accept=".json,application/json" onChange={openPreviewFile} hidden />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => chooser.current?.click()}>検証データを開く</Button>
            {localRows && (
              <Button type="button" variant="ghost" onClick={() => {
                setLocalRows(null); setFileError(false); setSearchParams(new URLSearchParams());
              }}>架空データに戻す</Button>
            )}
          </div>
          {fileError && (
            <p role="alert" className="mt-3 text-sm text-destructive">このファイルは読み込めません。検証データのJSONを選び直してください。</p>
          )}
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>エラー</AlertTitle>
          <AlertDescription>産駒の情報を読み込めませんでした。もう一度お試しください。</AlertDescription>
          <Button className="mt-3" variant="outline" size="sm" onClick={() => void refetch()}>再読み込み</Button>
        </Alert>
      )}

      {!loading && !error && (
        <>
          {years.length > 0 && (
            <div className="mb-6">
              <div className="flex flex-wrap gap-2">
                <Button
                  aria-pressed={selectedYear === null}
                  variant={selectedYear === null ? 'default' : 'outline'}
                  onClick={() => updateParam('year', null)}
                  className="flex-1 md:flex-none"
                >
                  すべて
                </Button>
                {years.map((y) => (
                  <Button
                    key={y}
                    aria-pressed={y === selectedYear}
                    variant={y === selectedYear ? 'default' : 'outline'}
                    onClick={() => updateParam('year', String(y))}
                    className="flex-1 md:flex-none"
                  >
                    {y}年産
                  </Button>
                ))}
              </div>
            </div>
          )}

          {motherParam && (
            <div className="mb-6 flex flex-wrap items-center gap-2 rounded-lg border bg-white p-4 shadow-sm">
              <span className="text-gray-700">
                母: <span className="font-semibold">{motherName}</span> のドウデュース産駒を表示中
              </span>
              <Button variant="outline" size="sm" onClick={() => updateParam('mother', null)}>
                <X className="mr-1 h-4 w-4" />
                解除
              </Button>
            </div>
          )}

          {filteredOffspring.length === 0 ? (
            <div className="rounded-lg border bg-white p-8 text-center shadow-sm">
              <p className="font-semibold text-gray-900">
                {offspring.length === 0 ? '現在、掲載している産駒はありません' : '条件に該当する産駒は掲載されていません'}
              </p>
              <p className="mt-2 text-sm text-gray-600">{NOT_LISTED_NOTE}</p>
            </div>
          ) : (
            <>
              <div className="mb-4 text-sm text-gray-600">{filteredOffspring.length}頭の産駒が見つかりました</div>

              {/* PC版テーブル */}
              <div className="hidden overflow-x-auto rounded-lg border bg-white shadow-sm md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[180px]">産駒名</TableHead>
                      <TableHead className="w-[60px]">性別</TableHead>
                      <TableHead className="w-[70px]">生年</TableHead>
                      <TableHead className="w-[110px]">生年月日</TableHead>
                      <TableHead className="w-[170px]">母</TableHead>
                      <TableHead className="w-[150px]">母父</TableHead>
                      <TableHead className="w-[150px]">生産者</TableHead>
                      <TableHead className="w-[150px]">馬主</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOffspring.map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="font-medium">
                          {o.name}
                        </TableCell>
                        <TableCell>{o.sex || '-'}</TableCell>
                        <TableCell>{o.birth_year || '-'}</TableCell>
                        <TableCell>{formatDate(o.birth_date)}</TableCell>
                        <TableCell>
                          <MotherCell offspring={o} />
                        </TableCell>
                        <TableCell>{o.maternal_grandsire || '-'}</TableCell>
                        <TableCell>{o.breeder || '-'}</TableCell>
                        <TableCell>{o.owner || '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* スマホ版カード */}
              <div className="space-y-4 md:hidden">
                {filteredOffspring.map((o) => (
                  <Card key={o.id}>
                    <CardHeader>
                      <CardTitle className="text-lg">
                        {o.name}
                      </CardTitle>
                      <CardDescription>
                        性別: {o.sex || '-'} / 生年: {o.birth_year || '-'}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <dl className="space-y-2 text-sm">
                        <div className="flex justify-between gap-4">
                          <dt className="shrink-0 font-semibold text-gray-700">生年月日:</dt>
                          <dd className="text-right text-gray-900">{formatDate(o.birth_date)}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="shrink-0 font-semibold text-gray-700">母:</dt>
                          <dd className="text-right text-gray-900">
                            <MotherCell offspring={o} />
                          </dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="shrink-0 font-semibold text-gray-700">母父:</dt>
                          <dd className="text-right text-gray-900">{o.maternal_grandsire || '-'}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="shrink-0 font-semibold text-gray-700">生産者:</dt>
                          <dd className="text-right text-gray-900">{o.breeder || '-'}</dd>
                        </div>
                        <div className="flex justify-between gap-4">
                          <dt className="shrink-0 font-semibold text-gray-700">馬主:</dt>
                          <dd className="text-right text-gray-900">{o.owner || '-'}</dd>
                        </div>
                      </dl>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}

          <p className="mt-6 text-xs text-gray-500">
            ※ 母父は母馬の父です。未掲載の項目は「-」で表示しています。 
            {NOT_LISTED_NOTE}
          </p>
        </>
      )}

      {loading && (
        <div role="status" className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
            <p className="text-gray-600">読み込み中...</p>
          </div>
        </div>
      )}
    </div>
  );
}
