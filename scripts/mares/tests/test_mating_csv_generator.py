"""Only fictional local HTML fixtures are used; no external requests."""
import csv
import io
import sys
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from netkeiba_mating_csv_generator import main


SIRE_ID = "2019105283"
IDENTIFIERS = ("f000000001", "f000000002", "f000000003")


def listing(ids, *, year=2026, sire=SIRE_ID, page=1, total=3, has_next=False,
            heading="ドウデュース", cover_date="4月3日"):
    rows = "".join(
        f'<tr><td><a href="/db/horse.html?id={id}">架空の牝馬{id[-1]}</a></td>'
        f"<td>2020</td><td>架空の父</td><td>{cover_date}</td><td>0万円</td>"
        "<td>-</td><td>0</td><td>-</td><td>-</td></tr>"
        for id in ids
    )
    count = "" if total is None else f'<li class="AllItemsNum">{total} 件</li>'
    pager = '<a href="#" title="Next">次へ</a>' if has_next else ""
    return f"""<h1>{heading}</h1>
    <a href="/db/progeny_list.html?id={sire}">産駒一覧</a>
    <select name="year_select"><option value="{year}" selected>{year}年</option></select>
    <div class="Common_Pager"><ul>{count}<li class="Page_Active">{page}</li></ul>{pager}</div>
    <table id="Search_ResultTable"><tbody>{rows}</tbody></table>"""


class MaresOfflineTests(unittest.TestCase):
    def setUp(self):
        ctx = tempfile.TemporaryDirectory()
        self.addCleanup(ctx.cleanup)
        self.folder = Path(ctx.name)
        self.output = self.folder / "out.csv"
        self.before = b"season_year,netkeiba_id\n2025,f000000001\n"

    def put(self, number, html):
        (self.folder / f"list_page{number}.html").write_text(html, encoding="utf-8")

    def run_cli(self, year=2026, *, from_url=False):
        selection = ["--stallion-id", SIRE_ID, "--year", str(year)]
        if from_url:
            selection = ["--url", f"https://own.netkeiba.com/db/sire_broodmare.html?id={SIRE_ID}&year_select={year}"]
        return main([*selection, "--from-html-dir", str(self.folder), "--output", str(self.output)])

    def failure_preserves_prior(self, reason):
        self.output.write_bytes(self.before)
        log = io.StringIO()
        with redirect_stderr(log):
            self.assertEqual(self.run_cli(), 1)
        self.assertIn(reason, log.getvalue())
        self.assertEqual(self.output.read_bytes(), self.before)

    def test_two_pages_preserve_year_and_do_not_infer_foaling(self):
        self.put(1, listing(IDENTIFIERS[:2], has_next=True))
        self.put(2, listing(IDENTIFIERS[2:], page=2, cover_date="4月3日 ※"))
        self.assertEqual(self.run_cli(from_url=True), 0)
        with self.output.open(encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        self.assertEqual([row["netkeiba_id"] for row in rows], list(IDENTIFIERS))
        self.assertEqual({row["season_year"] for row in rows}, {"2026"})
        self.assertEqual(rows[0]["cover_date"], "2026-04-03")
        self.assertEqual(rows[2]["cover_date"], "2026-04-03")
        self.assertEqual(rows[2]["cover_status"], "not_final")
        self.assertEqual(rows[0]["cover_status"], "")
        self.assertEqual({row["expected_foaling_date"] for row in rows}, {""})

    def test_server_script_selects_year_and_full_count_label(self):
        page = listing(IDENTIFIERS).replace(
            '<select name="year_select"><option value="2026" selected>2026年</option></select>',
            """<select name="page_select" id="page_select_order">
            <option value="2026">2026年</option><option value="2025">2025年</option></select>
            <script>
            var year_select = "2026";
            $("#page_select_order").val(year_select);
            </script>""",
        ).replace('3 件', '全3件')
        self.put(1, page)
        self.assertEqual(self.run_cli(), 0)
        self.put(1, page.replace('var year_select = "2026"', 'var year_select = "2025"'))
        self.failure_preserves_prior("選択年度")

    def test_2025_is_a_valid_explicit_season(self):
        self.put(1, listing(IDENTIFIERS, year=2025))
        self.output.write_bytes(self.before)
        self.assertEqual(self.run_cli(year=2025), 0)
        self.assertIn(b"2025,f000000003", self.output.read_bytes())

    def test_refuse_overwriting_2025_with_complete_2026(self):
        self.put(1, listing(IDENTIFIERS))
        self.failure_preserves_prior("既存CSVの年度")

    def test_wrong_year_from_response(self):
        self.put(1, listing(IDENTIFIERS, year=2025))
        self.failure_preserves_prior("選択年度")

    def test_wrong_sire_from_response(self):
        self.put(1, listing(IDENTIFIERS, sire="f000000004"))
        self.failure_preserves_prior("種牡馬ID")

    def test_wrong_visible_sire(self):
        self.put(1, listing(IDENTIFIERS, heading="架空の種牡馬"))
        self.failure_preserves_prior("見出し")

    def test_missing_advertised_total(self):
        self.put(1, listing(IDENTIFIERS, total=None))
        self.failure_preserves_prior("掲載総件数を確認")

    def test_partial_list(self):
        self.put(1, listing(IDENTIFIERS[:2]))
        self.failure_preserves_prior("掲載総件数3件と一致しません")

    def test_missing_second_page(self):
        self.put(1, listing(IDENTIFIERS[:2], has_next=True))
        self.failure_preserves_prior("ローカルHTMLを読めません")

    def test_repeated_page_number(self):
        self.put(1, listing(IDENTIFIERS[:2], has_next=True))
        self.put(2, listing(IDENTIFIERS[2:]))
        self.failure_preserves_prior("表示ページ番号")

    def test_repeated_id_across_pages(self):
        self.put(1, listing(IDENTIFIERS[:2], has_next=True))
        self.put(2, listing(IDENTIFIERS[1:], page=2))
        self.failure_preserves_prior("重複ID")

    def test_totals_change_across_pages(self):
        self.put(1, listing(IDENTIFIERS[:2], has_next=True))
        self.put(2, listing(IDENTIFIERS[2:], page=2, total=4))
        self.failure_preserves_prior("ページ間で掲載総件数")

    def test_malformed_row_id(self):
        self.put(1, listing([*IDENTIFIERS[:2], "invalid"]))
        self.failure_preserves_prior("交配牝馬として確認できません")


if __name__ == "__main__":
    unittest.main()
