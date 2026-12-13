export const FOAL_ORIGIN = 'https://www.do-deuce-fan.com';
export const FOAL_ID = /^[0-9a-z_-]{1,80}$/i;

export function foalSeo(horse) {
  const name = horse.name.trim();
  const dam = horse.mother_name?.trim();
  const dob = horse.birth_date?.trim();
  const breeder = horse.breeder?.trim();
  const facts = [dob ? '生年月日：' + dob.replaceAll('-', '/') : null,
    dam ? '母：' + dam : null, breeder ? '生産牧場：' + breeder : null].filter(Boolean);
  return {
    title: name + ' | ドウデュース産駒',
    description: name + 'はドウデュースの産駒です。' + (facts.length ? facts.join('、') + '。' : ''),
    name,
    indexable: Boolean(dam && dob && /^\d{4}-\d{2}-\d{2}$/.test(dob)),
  };
}
