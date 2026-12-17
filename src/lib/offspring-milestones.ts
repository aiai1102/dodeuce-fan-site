import type { Offspring } from '@/lib/offspring';

export type OffspringMilestone = {
  date: string;
  label: string;
  status: 'completed' | 'planned';
  description?: string;
  source?: { name: string; url: string };
};

// Hand-verified official sources only. Match both year and dam,
// and never infer a news association from a partial name or the release date.
const clubMilestones: Record<string, OffspringMilestone> = {
  カスタディーヴァ: inselRecruitment(),
  コーステッド: inselRecruitment(),
  ヴォーセル: inselRecruitment(),
  ロベリア: {
    date: '2026-03-31',
    label: 'クラブ公式の馬体写真',
    status: 'completed',
    description: 'DMMバヌーシーが掲載した馬体写真の撮影日。募集開始・馬主登録を示すものではありません。',
    source: {
      name: 'DMMバヌーシー公式の掲載ページ',
      url: 'https://banusy.dmm.com/recruitment_horse/296756606/',
    },
  },
};

function inselRecruitment(): OffspringMilestone {
  return {
    date: '2026-11-16',
    label: 'クラブ募集の抽選受付開始',
    status: 'completed',
    description: 'インゼルサラブレッドクラブの当歳馬募集。',
    source: {
      name: 'インゼル公式の募集資料（PDF）',
      url: 'https://inseltc.com/look-for/bosyu_2026_age0.pdf',
    },
  };
}

const verifiedUpdates: ReadonlyMap<string, readonly OffspringMilestone[]> = new Map([
  ['カスタディーヴァ', [inselTrainerPlan('栗東・大久保龍志')]],
  ['コーステッド', [inselTrainerPlan('栗東・友道康夫'), mixedSaleResult('1億1,500万円', 29)]],
  ['ヴォーセル', [inselTrainerPlan('栗東・松永幹夫')]],
  ['ヴァシリカ', [mixedSaleResult('1億500万円', 7)]],
  ['マジックアティテュード', [mixedSaleResult('9,000万円', 42)]],
]);

function inselTrainerPlan(trainer: string): OffspringMilestone {
  return {
    // Date of the official announcement, not the date the horse entered the stable.
    date: '2026-11-13',
    label: '預託予定厩舎の発表',
    status: 'planned',
    description: `${trainer}厩舎。クラブの募集発表時点の予定で、実際の入厩を確認したものではありません。`,
    source: {
      name: 'インゼル公式の募集資料（PDF）',
      url: 'https://inseltc.com/look-for/bosyu_2026_age0.pdf',
    },
  };
}

function mixedSaleResult(price: string, lot: number): OffspringMilestone {
  return {
    date: '2026-10-19',
    label: 'ミックスセールで落札',
    status: 'completed',
    description: `当歳部門の上場番号${lot}。落札額は${price}（税抜）。`,
    source: {
      name: 'ノーザンファームミックスセール公式結果',
      url: 'https://www.northernfarm-mixed-sale.jp/resultdetail/?year=2026',
    },
  };
}

export function getOffspringMilestones(horse: Offspring): OffspringMilestone[] {
  const events: OffspringMilestone[] = [];
  if (horse.birth_date) events.push({ date: horse.birth_date, label: '誕生', status: 'completed' });
  const dam = horse.mother_name?.trim();
  if (horse.birth_year === 2026 && dam) {
    if (Object.prototype.hasOwnProperty.call(clubMilestones, dam)) events.push(clubMilestones[dam]);
    events.push(...(verifiedUpdates.get(dam) ?? []));
  }
  return events.sort((a, b) => b.date.localeCompare(a.date));
}
