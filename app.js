import { COUNTRIES, toInternational, appLink, webLink } from './phone.js';

const $ = (id) => document.getElementById(id);
const MAX_RECENT = 8;

// Storage can be blocked (private mode); the app still works without it.
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* not saved */ }
  },
};

const ZONES = {
  'Asia/Jerusalem': 'IL', 'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE', 'Europe/London': 'GB',
  'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Europe/Madrid': 'ES', 'Europe/Rome': 'IT',
  'Europe/Lisbon': 'PT', 'Europe/Zurich': 'CH', 'Europe/Vienna': 'AT', 'Europe/Warsaw': 'PL',
  'Asia/Kolkata': 'IN', 'Asia/Dubai': 'AE', 'America/Sao_Paulo': 'BR', 'America/Mexico_City': 'MX',
};

// Time zone first: many people outside the US have their browser set to en-US.
function guessCountry() {
  const zone = ZONES[Intl.DateTimeFormat().resolvedOptions().timeZone];
  const region = navigator.language.split('-').pop().toUpperCase();
  return zone ?? (region in COUNTRIES ? region : 'US');
}

function fillCountries() {
  const names = new Intl.DisplayNames(['en'], { type: 'region' });
  const options = Object.keys(COUNTRIES)
    .map((iso) => [names.of(iso), iso])
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, iso]) => new Option(`${name} (+${COUNTRIES[iso]})`, iso));
  $('country').append(...options);
  const saved = store.get('country');
  $('country').value = saved in COUNTRIES ? saved : guessCountry();
}

const currentNumber = () => toInternational($('number').value, $('country').value);

function update() {
  $('code').textContent = `+${COUNTRIES[$('country').value]}`;
  const number = currentNumber();
  $('status').className = '';
  $('status').textContent = number ? `Opens a chat with +${number}` : '';
  $('fallback').hidden = true;
}

function renderRecent() {
  const recent = store.get('recent', []);
  $('recent').hidden = recent.length === 0;
  $('list').replaceChildren(...recent.map((number) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = `+${number}`;
    button.addEventListener('click', () => {
      $('number').value = `+${number}`;
      update();
      scrollTo({ top: 0 });
    });
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
}

$('form').addEventListener('submit', (event) => {
  event.preventDefault();
  const number = currentNumber();
  if (!number) {
    $('status').className = 'error';
    $('status').textContent = $('number').value.trim()
      ? 'That doesn’t look like a full phone number. Check the digits.'
      : 'Enter a phone number first.';
    $('number').focus();
    return;
  }
  const message = $('message').value;
  store.set('recent', [number, ...store.get('recent', []).filter((n) => n !== number)].slice(0, MAX_RECENT));
  renderRecent();
  $('web').href = webLink(number, message);
  $('fallback').hidden = false;
  location.href = appLink(number, message);
});

$('number').addEventListener('input', update);
$('message').addEventListener('input', () => { $('fallback').hidden = true; });
$('country').addEventListener('change', () => {
  store.set('country', $('country').value);
  update();
});
$('clear').addEventListener('click', () => {
  store.set('recent', []);
  renderRecent();
});

fillCountries();
update();
renderRecent();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
