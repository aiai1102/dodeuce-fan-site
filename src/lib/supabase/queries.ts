import { normalizeNewsUrl } from '@/lib/news';
import { createClient } from './client';
import type { MareWithCoverRecord, Mare, CoverRecord, News } from '@/lib/types';

export async function getMaresByYear(year: number): Promise<MareWithCoverRecord[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('cover_records')
    .select(`
      *,
      mares (
        id,
        netkeiba_id,
        name,
        birth_year,
        sire_name,
        netkeiba_url,
        total_prize,
        best_win_class
      )
    `)
    .eq('season_year', year)
    .order('cover_date', { ascending: false, nullsFirst: false });

  if (error) {
    console.error('Error fetching mares:', error);
    throw error;
  }

  return (data as MareWithCoverRecord[]) || [];
}

export async function getAllMares(): Promise<Mare[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('mares')
    .select('*')
    .order('name');

  if (error) {
    console.error('Error fetching all mares:', error);
    throw error;
  }

  return data || [];
}

export async function searchMares(query: string): Promise<Mare[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('mares')
    .select('*')
    .ilike('name', `%${query}%`)
    .order('name');

  if (error) {
    console.error('Error searching mares:', error);
    throw error;
  }

  return data || [];
}

export async function upsertMare(mare: Partial<Mare>): Promise<Mare> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('mares')
    .upsert(
      {
        netkeiba_id: mare.netkeiba_id,
        name: mare.name,
        birth_year: mare.birth_year,
        sire_name: mare.sire_name,
        netkeiba_url: mare.netkeiba_url,
        total_prize: mare.total_prize,
        best_win_class: mare.best_win_class,
      },
      { onConflict: 'netkeiba_id' }
    )
    .select()
    .single();

  if (error) {
    console.error('Error upserting mare:', error);
    throw error;
  }

  return data;
}

export async function upsertCoverRecord(record: Partial<CoverRecord>): Promise<CoverRecord> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('cover_records')
    .upsert(
      {
        stallion_name: record.stallion_name || 'ドウデュース',
        mare_id: record.mare_id,
        season_year: record.season_year,
        cover_date: record.cover_date,
        expected_foaling_date: record.expected_foaling_date,
        offsprings_started: record.offsprings_started,
        representative_offspring_name: record.representative_offspring_name,
        representative_offspring_url: record.representative_offspring_url,
      },
      { onConflict: 'season_year,mare_id' }
    )
    .select()
    .single();

  if (error) {
    console.error('Error upserting cover record:', error);
    throw error;
  }

  return data;
}

export async function deleteMare(mareId: string): Promise<void> {
  const supabase = createClient();

  const { error } = await supabase.from('mares').delete().eq('id', mareId);

  if (error) {
    console.error('Error deleting mare:', error);
    throw error;
  }
}

// ============================================
// News Queries
// ============================================

export async function getNews(limit?: number): Promise<News[]> {
  const supabase = createClient();

  let query = supabase
    .from('news')
    .select('*')
    .order('published_at', { ascending: false })
    .order('created_at', { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching news:', error);
    throw error;
  }

  return data || [];
}

// Read the whole public archive without relying on the Data API row cap.
export async function getAllNews(): Promise<News[]> {
  const supabase = createClient();
  const pageSize = 100;
  const items: News[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from('news')
      .select('id,title,url,source_name,published_at,created_at')
      .order('published_at', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) throw error;
    items.push(...data);
    if (data.length < pageSize) return items;
  }
}

export async function createNews(news: Omit<News, 'id' | 'created_at'>): Promise<News> {
  const supabase = createClient();

  const url = normalizeNewsUrl(news.url);
  if (!url) throw new Error('HTTPSの記事URLを入力してください。');

  const { data, error } = await supabase
    .from('news')
    .insert({
      title: news.title.trim(),
      url,
      source_name: news.source_name.trim(),
      published_at: news.published_at,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating news:', error);
    throw error;
  }

  return data;
}

export async function deleteNews(newsId: string): Promise<void> {
  const supabase = createClient();

  const { data, error } = await supabase.from('news').delete().eq('id', newsId).select('id');
  if (!error && data?.length !== 1) throw new Error('削除できませんでした。権限や記事の状態を確認してください。');

  if (error) {
    console.error('Error deleting news:', error);
    throw error;
  }
}