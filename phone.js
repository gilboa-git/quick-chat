// Country calling codes, keyed by ISO region. Names come from Intl.DisplayNames.
const CODES = `AD376 AE971 AF93 AG1 AL355 AM374 AO244 AR54 AT43 AU61 AW297 AZ994 BA387 BB1 BD880 BE32 BF226
BG359 BH973 BI257 BJ229 BN673 BO591 BR55 BS1 BT975 BW267 BY375 BZ501 CA1 CD243 CF236 CG242 CH41 CI225 CL56
CM237 CN86 CO57 CR506 CU53 CV238 CW599 CY357 CZ420 DE49 DJ253 DK45 DM1 DO1 DZ213 EC593 EE372 EG20 ER291 ES34
ET251 FI358 FJ679 FO298 FR33 GA241 GB44 GD1 GE995 GF594 GH233 GI350 GL299 GM220 GN224 GP590 GQ240 GR30 GT502
GW245 GY592 HK852 HN504 HR385 HT509 HU36 ID62 IE353 IL972 IN91 IQ964 IR98 IS354 IT39 JM1 JO962 JP81 KE254
KG996 KH855 KM269 KR82 KW965 KZ7 LA856 LB961 LI423 LK94 LR231 LS266 LT370 LU352 LV371 LY218 MA212 MC377 MD373
ME382 MG261 MK389 ML223 MM95 MN976 MO853 MQ596 MR222 MT356 MU230 MV960 MW265 MX52 MY60 MZ258 NA264 NC687 NE227
NG234 NI505 NL31 NO47 NP977 NZ64 OM968 PA507 PE51 PF689 PG675 PH63 PK92 PL48 PR1 PS970 PT351 PY595 QA974 RE262
RO40 RS381 RU7 RW250 SA966 SC248 SD249 SE46 SG65 SI386 SK421 SL232 SM378 SN221 SO252 SR597 SS211 SV503 SY963
SZ268 TD235 TG228 TH66 TJ992 TL670 TM993 TN216 TR90 TT1 TW886 TZ255 UA380 UG256 US1 UY598 UZ998 VE58 VN84
WS685 XK383 YE967 ZA27 ZM260 ZW263`;

export const COUNTRIES = Object.fromEntries(
  CODES.split(/\s+/).map((entry) => [entry.slice(0, 2), entry.slice(2)]),
);

// Digits dialled before a national number that are dropped in international format.
const TRUNK = { HU: '06', RU: '8', KZ: '8' };
// Countries sharing a calling code: the one to show for it.
const MAIN = { 1: 'US', 7: 'RU' };
// Here a leading 0 is part of the number itself.
const KEEPS_ZERO = new Set(['IT', 'SM', 'CI', 'GA', 'CG', 'BJ']);

/**
 * Split a number that starts with + or 00 into its country and the rest.
 * Returns null when it has no such prefix, or the country code is unknown or incomplete.
 * `current` is kept when it shares the calling code (e.g. Canada for +1).
 */
export function splitInternational(input, current) {
  const match = input.match(/^[^\d+]*(?:\+|00)(.*)$/s);
  if (!match) return null;
  const rest = match[1].replace(/^\D+/, '');
  for (let length = 1; length <= 3; length++) {
    // The code's digits may be spaced out, as in "+9 72".
    const prefix = rest.match(new RegExp(`^(?:\\d[^\\d(]*){${length}}`))?.[0];
    if (!prefix) return null;
    const code = prefix.replace(/\D/g, '');
    const country = COUNTRIES[current] === code ? current
      : MAIN[code] ?? Object.keys(COUNTRIES).find((iso) => COUNTRIES[iso] === code);
    if (country) {
      const national = rest.slice(prefix.length).replace(/^\(0\)\s*/, '').replace(/\D+$/, '');
      return { country, national };
    }
  }
  return null;
}

/**
 * Turn whatever was typed or pasted into full international digits (no "+").
 * Returns null when it can't be a valid phone number.
 */
export function toInternational(input, country) {
  const text = input.trim();
  const digits = text.replace(/\D/g, '');
  const code = COUNTRIES[country];
  let full;

  // Bidi marks and "tel:" can come before the + when pasting.
  if (/^[^\d]*\+/.test(text)) {
    // "+44 (0)20 ..." : the bracketed zero is only for domestic callers.
    full = text.replace(/\(0\)/g, '').replace(/\D/g, '');
  } else if (digits.startsWith('00')) {
    full = digits.slice(2);
  } else if (code && country === 'IL' && digits.startsWith(code) && digits.length >= 11) {
    full = digits; // 972... without the +; Israeli numbers are never this long themselves
  } else {
    if (!code || digits.length < 5) return null;
    const trunk = code === '1' ? '1' : TRUNK[country] ?? '0';
    // Russia/Kazakhstan: only an 11-digit number has the 8 prefix (8 also starts area codes).
    const hasTrunk = digits.startsWith(trunk) && !KEEPS_ZERO.has(country) &&
      (trunk !== '8' || digits.length === 11);
    full = code + (hasTrunk ? digits.slice(trunk.length) : digits);
  }

  return /^[1-9]\d{7,14}$/.test(full) ? full : null;
}

const query = (message) => encodeURIComponent(message.trim());

/** Opens the installed app directly. */
export const appLink = (number, message = '') =>
  `whatsapp://send?phone=${number}${message.trim() ? `&text=${query(message)}` : ''}`;

/** WhatsApp's own web page, for when the app isn't installed. */
export const webLink = (number, message = '') =>
  `https://wa.me/${number}${message.trim() ? `?text=${query(message)}` : ''}`;
