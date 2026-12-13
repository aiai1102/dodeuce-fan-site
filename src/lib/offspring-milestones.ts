import type { Offspring } from '@/lib/offspring';

export type OffspringMilestone = {
  date: string;
  label: string;
  description?: string;
  source?: { name: string; url: string };
};

// Hand-verified official references for the first preview. Match both year and dam,
// and never infer a news association from a partial name or the release date.
const clubMilestones: Record<string, OffspringMilestone> = {
  カスタディーヴァ: inselRecruitment(),
  コーステッド: inselRecruitment(),
  ヴォーセル: inselRecruitment(),
  ロベリア: {
    date: '2026-03-31',
    label: 'クラブ公式の馬体写真',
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
    description: 'インゼルサラブレッドクラブの当歳馬募集。',
    source: {
      name: 'インゼル公式の募集資料（PDF）',
      url: 'https://inseltc.com/look-for/bosyu_2026_age0.pdf',
    },
  };
}

export function getOffspringMilestones(horse: Offspring): OffspringMilestone[] {
  const events: OffspringMilestone[] = [];
  if (horse.birth_date) events.push({ date: horse.birth_date, label: '誕生' });
  const dam = horse.mother_name?.trim();
  if (horse.birth_year === 2026 && dam && Object.prototype.hasOwnProperty.call(clubMilestones, dam)) {
    events.push(clubMilestones[dam]);
  }
  return events.sort((a, b) => b.date.localeCompare(a.date));
}
