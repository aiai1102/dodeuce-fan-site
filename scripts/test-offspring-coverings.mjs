import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveVerifiedCoverings } from '../src/lib/offspring-coverings.ts';

const dam = { id: 'm1', netkeiba_id: 'mare001', name: 'サンプル', sire_name: 'Ｓｉｒｅ' };
const foal = { id: 'f1', name: '産駒', birth_year: 2026, birth_date: '2026-02-17',
  mother_netkeiba_id: null, mother_name: ' ｻﾝﾌﾟﾙ ', maternal_grandsire: 'Sire' };
const cover = { id: 'c1', season_year: 2025, stallion_name: 'ドウデュース', mares: dam,
  cover_date: '2025-03-04', expected_foaling_date: '2026-02-14' };
const lookup = (f = foal, rows = [cover]) => resolveVerifiedCoverings([f], rows).get(f.id);

test('unique normalized dam and damsire select the covering', () => assert.equal(lookup(), cover));
test('a trusted matching dam ID can work without maternal grandsire', () => {
  assert.equal(lookup({ ...foal, mother_netkeiba_id: 'mare001', maternal_grandsire: null }), cover);
});
test('a conflicting explicit ID does not fall back to a name', () => {
  assert.equal(lookup({ ...foal, mother_netkeiba_id: 'other' }), undefined);
});
test('same-name different mares, repeat covers in the same season and missing sire all hold', () => {
  assert.equal(lookup(foal, [cover, { ...cover, id: 'c2', mares: { ...dam, id: 'm2' } }]), undefined);
  assert.equal(lookup(foal, [cover, { ...cover, id: 'c2' }]), undefined);
  assert.equal(lookup({ ...foal, maternal_grandsire: null }), undefined);
});
test('date, year and sire conflicts hold', () => {
  assert.equal(lookup(foal, [{ ...cover, expected_foaling_date: '2027-01-01' }]), undefined);
  assert.equal(lookup(foal, [{ ...cover, cover_date: '2026-02-17' }]), undefined);
  assert.equal(lookup(foal, [{ ...cover, cover_date: null }]), undefined);
  assert.equal(lookup({ ...foal, maternal_grandsire: 'Other' }), undefined);
  assert.equal(lookup(foal, [{ ...cover, stallion_name: '別の種牡馬' }]), undefined);
});
test('the same dam can have covers in multiple seasons', () => {
  const earlier = { ...cover, id: 'old', season_year: 2024, cover_date: '2024-12-01', expected_foaling_date: '2025-11-01' };
  assert.equal(lookup(foal, [earlier, cover]), cover);
});
