#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
netkeiba 交配牝馬一覧 CSV生成ツール

種牡馬の交配牝馬一覧ページから、Phase1のCSVフォーマットに準拠したCSVを生成します。
"""

import argparse
import csv
import os
import re
import sys
import tempfile
import time
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Optional
from urllib.parse import parse_qs, urlencode, urljoin, urlparse

import requests
from bs4 import BeautifulSoup


class CollectionError(RuntimeError):
    """一覧を完全に照合できず、CSVを更新しない失敗。"""


class NetkeibaMatingCSVGenerator:
    """netkeiba交配牝馬一覧のスクレイピングとCSV生成"""
    
    BASE_URL = "https://own.netkeiba.com/db/sire_broodmare.html"
    
    def __init__(self, sleep_seconds: int = 4, from_html_dir: Optional[Path] = None):
        """
        Args:
            sleep_seconds: リクエスト間のスリープ時間（秒）
        """
        self.sleep_seconds = max(4, sleep_seconds)
        self.from_html_dir = from_html_dir
        self.session = requests.Session()
        self.session.headers.update({
            'User-Agent': 'dodeuce-fan-site mating-list verification (+https://www.do-deuce-fan.com/)'
        })
    
    def extract_netkeiba_id(self, url: str) -> Optional[str]:
        """URLからnetkeiba IDを抽出
        
        Args:
            url: 牝馬のURL（例: https://own.netkeiba.com/db/horse.html?id=2018104922）
        
        Returns:
            netkeiba ID（例: 2018104922）、抽出失敗時はNone
        """
        try:
            parsed = urlparse(url)
            params = parse_qs(parsed.query)
            if len(params.get('id', [])) == 1:
                return params['id'][0]
        except Exception as e:
            print(f"Warning: Failed to extract ID from URL {url}: {e}", file=sys.stderr)
        return None
    
    def parse_cover_date(self, date_str: str, year: int) -> Optional[str]:
        """種付け日を解析してYYYY-MM-DD形式に変換
        
        Args:
            date_str: 種付け日の文字列（例: "3月12日"）
            year: 年
        
        Returns:
            YYYY-MM-DD形式の日付文字列、解析失敗時はNone
        """
        try:
            # "3月12日" -> "03-12"
            match = re.fullmatch(r'(\d+)月(\d+)日', date_str.strip())
            if match:
                month = int(match.group(1))
                day = int(match.group(2))
                return datetime(year, month, day).date().isoformat()
        except Exception as e:
            print(f"Warning: Failed to parse cover date '{date_str}': {e}", file=sys.stderr)
        return None
    
    def parse_prize(self, prize_str: str) -> str:
        """獲得賞金を解析
        
        Args:
            prize_str: 賞金文字列（例: "8,197万円"）
        
        Returns:
            整形された賞金文字列
        """
        if not prize_str or prize_str.strip() == '-':
            return '0'
        # 数字とカンマのみ抽出
        prize_str = re.sub(r'[^\d,]', '', prize_str)
        return prize_str if prize_str else '0'
    
    def parse_best_win_class(self, class_str: str) -> str:
        """勝鞍クラスを解析
        
        Args:
            class_str: クラス文字列（例: "22'立雲峡S(3勝クラス)"）
        
        Returns:
            整形されたクラス文字列
        """
        if not class_str or class_str.strip() == '-':
            return ''
        return class_str.strip()
    
    def parse_offsprings_started(self, count_str: str) -> int:
        """既出走産駒頭数を解析
        
        Args:
            count_str: 頭数文字列
        
        Returns:
            頭数（整数）
        """
        try:
            return int(re.sub(r'\D', '', count_str))
        except:
            return 0
    
    def fetch_page(self, url: str, page: int = 1, stallion_id: str = None, year: int = None) -> Optional[BeautifulSoup]:
        """ページを取得してBeautifulSoupオブジェクトを返す

        Args:
            url: 取得するURL
            page: ページ番号（2以上の場合はPOSTリクエスト）
            stallion_id: 種牡馬ID（POSTリクエスト用）
            year: 年（POSTリクエスト用）

        Returns:
            BeautifulSoupオブジェクト、失敗時はNone
        """
        if self.from_html_dir is not None:
            try:
                html = (self.from_html_dir / f"list_page{page}.html").read_text(encoding="utf-8")
            except (OSError, UnicodeError) as exc:
                raise CollectionError(f"ページ{page}のローカルHTMLを読めません") from exc
            return BeautifulSoup(html, "html.parser")
        try:
            print(f"Fetching: {url} (page {page})", file=sys.stderr)

            if page == 1:
                response = self.session.get(url, timeout=30, allow_redirects=False)
            else:
                # ページ2以降はPOSTリクエストでページ番号を送信
                post_data = {'page': str(page)}
                url += "&_q=db%2Fsire_broodmare.html"
                headers = {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Referer': url
                }
                print(f"POST data: {post_data}", file=sys.stderr)
                response = self.session.post(url, data=post_data, headers=headers, timeout=30, allow_redirects=False)

            if response.status_code != 200:
                raise CollectionError(f"ページ{page}の取得がHTTP {response.status_code}で止まりました")
            response.encoding = response.apparent_encoding

            print(f"Response status: {response.status_code}, URL: {response.url}", file=sys.stderr)

            soup = BeautifulSoup(response.text, 'html.parser')
            return soup

        except requests.exceptions.RequestException as e:
            raise CollectionError(f"ページ{page}の取得に失敗しました") from e
    
    def parse_mare_row(self, row, year: int) -> Optional[Dict[str, str]]:
        """テーブル行から牝馬データを抽出
        
        Args:
            row: BeautifulSoupのtrタグ
            year: 年
        
        Returns:
            牝馬データの辞書、抽出失敗時はNone
        """
        try:
            cells = row.find_all(['th', 'td'])
            if len(cells) < 9:
                return None
            
            # 牝馬名とURL
            mare_link = cells[0].find('a')
            if not mare_link:
                return None
            
            mare_name = mare_link.text.strip()
            mare_url = mare_link.get('href', '')
            if mare_url and not mare_url.startswith('http'):
                mare_url = 'https://own.netkeiba.com' + mare_url
            
            parsed_mare_url = urlparse(mare_url)
            if parsed_mare_url.scheme != "https" or parsed_mare_url.netloc != "own.netkeiba.com" or parsed_mare_url.path != "/db/horse.html":
                return None
            netkeiba_id = self.extract_netkeiba_id(mare_url)
            if not netkeiba_id:
                print(f"Warning: Could not extract netkeiba_id for {mare_name}", file=sys.stderr)
                return None
            
            # 生年
            birth_year = cells[1].text.strip()
            
            # 父名
            sire_name = cells[2].text.strip()
            
            # 種付け日
            cover_date_link = cells[3].find('a')
            cover_date_text = cover_date_link.text.strip() if cover_date_link else cells[3].text.strip()
            cover_status = "not_final" if cover_date_text.rstrip().endswith("※") else ""
            cover_date = self.parse_cover_date(cover_date_text.removesuffix("※").strip(), year)
            
            # 交配日だけでは受胎や出産予定は確認できない。既存CSVの列は空欄で維持する。
            expected_foaling_date = ''
            
            # 獲得賞金
            total_prize = self.parse_prize(cells[4].text.strip())
            
            # 勝鞍クラス
            best_win_class = self.parse_best_win_class(cells[5].text.strip())
            
            # 既出走産駒頭数
            offsprings_started = self.parse_offsprings_started(cells[6].text.strip())
            
            # 代表産駒
            representative_offspring_name = ''
            representative_offspring_url = ''
            offspring_cell = cells[8]
            offspring_link = offspring_cell.find('a', href=True)
            if offspring_link:
                representative_offspring_name = offspring_link.text.strip()
                representative_offspring_url = offspring_link.get('href', '')
                if representative_offspring_url and not representative_offspring_url.startswith('http'):
                    representative_offspring_url = 'https://own.netkeiba.com' + representative_offspring_url
            
            return {
                'season_year': str(year),
                'netkeiba_id': netkeiba_id,
                'mare_name': mare_name,
                'mare_birth_year': birth_year,
                'mare_sire_name': sire_name,
                'cover_date': cover_date or '',
                'cover_status': cover_status,
                'expected_foaling_date': expected_foaling_date,
                'total_prize': total_prize,
                'best_win_class': best_win_class,
                'offsprings_started': str(offsprings_started),
                'representative_offspring_name': representative_offspring_name,
                'representative_offspring_url': representative_offspring_url,
                'mare_netkeiba_url': mare_url
            }
            
        except Exception as e:
            print(f"Warning: Failed to parse mare row: {e}", file=sys.stderr)
            return None
    
    def _verify_page(self, soup, stallion_id: str, year: int, page: int):
        season = {
            option.get("value", "").strip() or option.get_text(strip=True)
            for option in soup.select('select[name="year_select"] option[selected], '
                                      'select#year_select option[selected], '
                                      'select[name="year"] option[selected]')
        }
        # The live page populates its year selector using this server-rendered literal.
        live_year = {
            m[1] for tag in soup.select("script:not([src])")
            if (m := re.search(r'(?m)^\s*var year_select\s*=\s*["\x27]([0-9]{4})["\x27]\s*;', tag.string or ""))
            and '#page_select_order' in (tag.string or "")
        }
        year_options = {node.get("value") for node in soup.select('select#page_select_order[name="page_select"] option[value]')}
        if live_year and live_year <= year_options:
            season |= live_year
        if season != {str(year)}:
            raise CollectionError(f"ページ{page}の選択年度を{year}年と確認できません")

        # 交配牝馬の各行にある馬IDは使わず、種牡馬用ナビゲーションで照合する。
        stallion_paths = ("/db/progeny_list.html", "/db/sire_broodmare.html",
                          "/db/sire_crop_result.html", "/db/db_sire_fee.html")
        source_ids = set()
        for node in soup.select("a[href], link[rel=canonical][href]"):
            parsed = urlparse(urljoin(self.BASE_URL, node["href"]))
            if parsed.scheme != "https" or parsed.hostname != "own.netkeiba.com" or parsed.path not in stallion_paths:
                continue
            source_ids.update(parse_qs(parsed.query).get("id", []))
        if source_ids != {stallion_id}:
            raise CollectionError(f"ページ{page}の種牡馬IDが要求と一致しません")

        if stallion_id == "2019105283" and not any(
            re.match(r"^\s*ドウデュース(?:\s|$)", heading.get_text(" ", strip=True))
            for heading in soup.select("h1, h2")
        ):
            raise CollectionError(f"ページ{page}の見出しをドウデュースと確認できません")

        totals = {
            int(m[1].replace(",", ""))
            for node in soup.select(".Common_Pager .AllItemsNum, .ResultCurrentBox .Txt")
            if (m := re.fullmatch(r"\s*(?:全\s*)?([0-9]+(?:,[0-9]{3})*)\s*件\s*", node.get_text(" ", strip=True)))
        }
        if len(totals) != 1 or next(iter(totals)) <= 0:
            raise CollectionError(f"ページ{page}の掲載総件数を確認できません")
        active = {
            node.get_text(strip=True)
            for node in soup.select(".Common_Pager .Page_Active, .Pager [aria-current=page]")
        }
        if active != {str(page)}:
            raise CollectionError(f"ページ{page}の表示ページ番号を確認できません")
        return next(iter(totals))

    def scrape_mares(self, stallion_id: str, year: int) -> List[Dict[str, str]]:
        """全ページの掲載数・ページ番号・年度・種牡馬が一致するときだけ返す。"""
        if not re.fullmatch(r"[0-9a-zA-Z]{10}", stallion_id) or not 1900 <= year <= 9999:
            raise CollectionError("種牡馬IDまたは対象年度の形式が不正です")
        url = self.BASE_URL + "?" + urlencode({"id": stallion_id, "year_select": year})
        mares = []
        seen = set()
        total = None
        for page in range(1, 101):
            soup = self.fetch_page(url, page, stallion_id, year)
            if soup is None:
                raise CollectionError(f"ページ{page}の取得に失敗しました")
            page_total = self._verify_page(soup, stallion_id, year, page)
            if total is None:
                total = page_total
            elif total != page_total:
                raise CollectionError("ページ間で掲載総件数が一致しません")
            tbody = soup.select_one("table#Search_ResultTable tbody")
            rows = tbody.find_all("tr", recursive=False) if tbody is not None else []
            if not rows:
                raise CollectionError(f"ページ{page}に交配牝馬行がありません")

            for row_number, row in enumerate(rows, start=1):
                mare = self.parse_mare_row(row, year)
                mare_id = mare["netkeiba_id"] if mare else ""
                if not mare or not mare["mare_name"] or not re.fullmatch(r"[0-9a-zA-Z]{10}", mare_id):
                    raise CollectionError(f"ページ{page}の行{row_number}を交配牝馬として確認できません")
                if mare_id in seen:
                    raise CollectionError(f"ページ{page}に重複IDがあります")
                seen.add(mare_id)
                mares.append(mare)

            has_next = any(
                link.get("title", "").casefold() == "next" or "次" in link.get_text(strip=True)
                for link in soup.select(".Common_Pager a, .Pager a")
            )
            if len(mares) > total or (has_next and len(mares) == total):
                raise CollectionError("取得件数またはページ送りが掲載総件数と一致しません")
            if not has_next:
                if len(mares) != total:
                    raise CollectionError(f"取得件数{len(mares)}件が掲載総件数{total}件と一致しません")
                return mares
            if self.from_html_dir is None:
                time.sleep(self.sleep_seconds)
        raise CollectionError("ページ数の上限を超えました")

    def write_csv(self, mares: List[Dict[str, str]], output_path: str):
        """CSVファイルに書き込み
        
        Args:
            mares: 牝馬データのリスト
            output_path: 出力ファイルパス
        """
        fieldnames = [
            'season_year',
            'netkeiba_id',
            'mare_name',
            'mare_birth_year',
            'mare_sire_name',
            'cover_date',
            'expected_foaling_date',
            'total_prize',
            'best_win_class',
            'offsprings_started',
            'representative_offspring_name',
            'representative_offspring_url',
            'mare_netkeiba_url',
            'cover_status',
        ]
        
        target = Path(output_path)
        temporary = None
        try:
            years = {mare["season_year"] for mare in mares}
            if len(years) != 1:
                raise CollectionError("空または年度混在のCSVは書き出しません")
            if target.exists():
                with target.open(encoding="utf-8-sig", newline="") as original:
                    if {row.get("season_year") for row in csv.DictReader(original)} != years:
                        raise CollectionError("既存CSVの年度を同一と確認できないため上書きしません")
            with tempfile.NamedTemporaryFile(
                mode="w", newline="", encoding="utf-8", dir=target.parent, delete=False
            ) as csvfile:
                temporary = Path(csvfile.name)
                writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
                writer.writeheader()
                writer.writerows(mares)
            os.replace(temporary, target)
            print(f"Success: {len(mares)} mares", file=sys.stderr)
        except (OSError, UnicodeError, csv.Error) as exc:
            raise CollectionError("CSVの保存に失敗しました") from exc
        finally:
            if temporary is not None and temporary.exists():
                temporary.unlink()

    def run_from_stallion_id(self, stallion_id: str, year: int, output_path: str):
        """種牡馬IDから実行
        
        Args:
            stallion_id: 種牡馬ID
            year: 年
            output_path: 出力ファイルパス
        """
        print(f"Scraping mares for stallion ID: {stallion_id}, year: {year}", file=sys.stderr)
        mares = self.scrape_mares(stallion_id, year)

        self.write_csv(mares, output_path)
    
    def run_from_url(self, url: str, output_path: str):
        """URLから実行
        
        Args:
            url: 交配牝馬一覧ページのURL
            output_path: 出力ファイルパス
        """
        parsed = urlparse(url)
        base = urlparse(self.BASE_URL)
        if parsed.scheme != base.scheme or parsed.netloc != base.netloc or parsed.path != base.path:
            raise CollectionError("交配牝馬一覧の正規URLを指定してください")
        params = parse_qs(parsed.query)
        ids = params.get("id", [])
        years = params.get("year_select", []) + params.get("year", [])
        if len(ids) != 1 or len(set(years)) != 1 or not re.fullmatch(r"[0-9]{4}", years[0]):
            raise CollectionError("URLの種牡馬IDまたは年度を一意に確認できません")
        self.run_from_stallion_id(ids[0], int(years[0]), output_path)


def main(argv=None):
    parser = argparse.ArgumentParser(
        description='netkeiba 交配牝馬一覧 CSV生成ツール',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
使用例:
  # 種牡馬IDと年を指定
  python netkeiba_mating_csv_generator.py --stallion-id 2019105283 --year 2025 --output mares_2025.csv
  
  # URLを指定
  python netkeiba_mating_csv_generator.py --url "https://own.netkeiba.com/db/sire_broodmare.html?_q=db/sire_broodmare.html&id=2019105283&year_select=2025" --output mares_2025.csv
        """
    )
    
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--stallion-id', help='種牡馬ID（例: 2019105283）')
    group.add_argument('--url', help='交配牝馬一覧ページのURL')
    
    parser.add_argument('--year', type=int, help='年（--stallion-id使用時は必須）')
    parser.add_argument('--output', '-o', required=True, help='出力CSVファイルパス')
    parser.add_argument('--sleep', type=int, default=4, help='リクエスト間のスリープ時間（秒、デフォルト: 4）')
    
    parser.add_argument('--from-html-dir', type=Path, help='通信せず、保存済みのlist_page1.html等を検証する')
    args = parser.parse_args(argv)
    
    # バリデーション
    if args.stallion_id and not args.year:
        parser.error('--stallion-id を使用する場合は --year も指定してください')
    
    # 実行
    generator = NetkeibaMatingCSVGenerator(sleep_seconds=args.sleep, from_html_dir=args.from_html_dir)
    try:
        if args.stallion_id:
            generator.run_from_stallion_id(args.stallion_id, args.year, args.output)
        else:
            generator.run_from_url(args.url, args.output)
    except CollectionError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
