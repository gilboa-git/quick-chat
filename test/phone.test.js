import test from 'node:test';
import assert from 'node:assert/strict';
import { splitInternational, toInternational, appLink, webLink } from '../phone.js';

const cases = [
  ['06 1234 5678', 'NL', '31612345678'],
  ['612345678', 'NL', '31612345678'],
  ['050-123-4567', 'IL', '972501234567'],
  ['972501234567', 'IL', '972501234567'],
  ['+972 50-123-4567', 'NL', '972501234567'],
  ['\u202a+972 50 123 4567\u202c', 'NL', '972501234567'],
  ['tel:+31612345678', 'US', '31612345678'],
  ['0031 6 12345678', 'IL', '31612345678'],
  ['+44 (0)20 7946 0958', 'NL', '442079460958'],
  ['(415) 555-2671', 'US', '14155552671'],
  ['1 415 555 2671', 'US', '14155552671'],
  ['06 6982 1234', 'IT', '390669821234'],
  ['8 912 345 67 89', 'RU', '79123456789'],
  ['812 345 67 89', 'RU', '78123456789'],
  ['06 20 123 4567', 'HU', '36201234567'],
  ['55 99123 4567', 'BR', '5555991234567'],
  ['', 'NL', null],
  ['hello', 'NL', null],
  ['0612', 'NL', null],
  ['+1234567890123456', 'NL', null],
];
for (const [input, country, expected] of cases) {
  test(`${JSON.stringify(input)} in ${country}`, () =>
    assert.equal(toInternational(input, country), expected));
}

const splits = [
  ['+972 50-123-4567', 'IL', '50-123-4567', '972501234567'],
  ['\u202a+972 50 123 4567\u202c', 'IL', '50 123 4567', '972501234567'],
  ['+972501234567', 'IL', '501234567', '972501234567'],
  ['+31612345678', 'NL', '612345678', '31612345678'],
  ['0031 6 12345678', 'NL', '6 12345678', '31612345678'],
  ['tel:+31612345678', 'NL', '612345678', '31612345678'],
  ['+44 (0)20 7946 0958', 'GB', '20 7946 0958', '442079460958'],
  ['+1 (415) 555-2671', 'US', '(415) 555-2671', '14155552671'],
  ['+39 06 6982 1234', 'IT', '06 6982 1234', '390669821234'],
  ['+49 4941 1234567', 'DE', '4941 1234567', '4949411234567'],
  ['+7 812 345 67 89', 'RU', '812 345 67 89', '78123456789'],
];
for (const [input, country, national, full] of splits) {
  test(`split ${JSON.stringify(input)}`, () => {
    const parts = splitInternational(input);
    assert.equal(parts.country, country);
    assert.equal(parts.national, national);
    assert.equal(toInternational(parts.national, parts.country), full);
  });
}
test('split: no country code', () => {
  for (const input of ['', '+', '+9', '+97', '00', '050-123-4567', '972501234567', '12+34']) {
    assert.equal(splitInternational(input), null);
  }
});
test('split: keeps a country sharing the code', () =>
  assert.equal(splitInternational('+1 416 555 0123', 'CA').country, 'CA'));

test('links', () => {
  assert.equal(appLink('31612345678'), 'whatsapp://send?phone=31612345678');
  assert.equal(appLink('31612345678', 'Hi & bye?'), 'whatsapp://send?phone=31612345678&text=Hi%20%26%20bye%3F');
  assert.equal(webLink('31612345678', 'שלום'), 'https://wa.me/31612345678?text=%D7%A9%D7%9C%D7%95%D7%9D');
});
