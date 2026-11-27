"""Questions generated from structured data, so the answers are right by construction.

Countries: world-countries (mledoze/countries, ODbL 1.0) - capitals, flags, currencies, borders, languages, areas.
Elements: periodic-table npm package (ISC) - symbols and atomic numbers.
Each question: (category, tier, question, correct, [wrong, wrong, wrong]).
"""
import random

# How well known a country is decides the tier of questions about it. Everything else is "hard".
EASY = set('''United States|Canada|Mexico|Brazil|Argentina|United Kingdom|France|Germany|Italy|Spain|Portugal|Ireland|
Netherlands|Belgium|Switzerland|Austria|Sweden|Norway|Denmark|Finland|Greece|Turkey|Russia|Poland|Egypt|South Africa|
Nigeria|Kenya|Morocco|China|Japan|India|South Korea|Thailand|Vietnam|Indonesia|Philippines|Australia|New Zealand|
Saudi Arabia|Iran|Iraq|Pakistan|Chile|Peru|Colombia|Cuba|Jamaica|Ukraine'''.replace('\n', '').split('|'))
MEDIUM = set('''Iceland|Czechia|Hungary|Romania|Bulgaria|Croatia|Serbia|Slovakia|Slovenia|Estonia|Latvia|Lithuania|Belarus|
Luxembourg|Monaco|Malta|Cyprus|Albania|Georgia|Armenia|Kazakhstan|Uzbekistan|Afghanistan|Syria|Lebanon|Jordan|
United Arab Emirates|Qatar|Kuwait|Oman|Yemen|Bangladesh|Sri Lanka|Nepal|Myanmar|Cambodia|Laos|Malaysia|Singapore|
North Korea|Mongolia|Ethiopia|Ghana|Algeria|Tunisia|Libya|Sudan|Tanzania|Uganda|Senegal|Madagascar|Zimbabwe|Angola|
DR Congo|Cameroon|Venezuela|Ecuador|Paraguay|Uruguay|Costa Rica|Panama|Guatemala|Honduras|Haiti|Dominican Republic|
Fiji|Papua New Guinea|Bahamas|Barbados|Trinidad and Tobago|Liechtenstein|Andorra|San Marino|Vatican City|Israel'''
             .replace('\n', '').split('|'))
# Capitals that are disputed or split between cities are left out.
SKIP_CAPITAL = {'Israel', 'Bolivia', 'South Africa', 'Palestine', 'Western Sahara'}
TRANSCONTINENTAL = {'Russia', 'Turkey', 'Kazakhstan', 'Azerbaijan', 'Georgia', 'Egypt', 'Armenia', 'Cyprus', 'Panama',
                    'Indonesia', 'Timor-Leste', 'Papua New Guinea'}


DISPLAY_NAME = {'Türkiye': 'Turkey'}


def _tier(name):
    return 0 if name in EASY else 1 if name in MEDIUM else 2


def _continent(c):
    if c['region'] == 'Americas':
        return 'South America' if c['subregion'] == 'South America' else 'North America'
    return {'Africa': 'Africa', 'Asia': 'Asia', 'Europe': 'Europe', 'Oceania': 'Oceania'}.get(c['region'])


def countries(data, rng):
    cs = [c for c in data if c.get('unMember') or c['name']['common'] == 'Vatican City']
    for c in cs:
        c['_name'] = DISPLAY_NAME.get(c['name']['common'], c['name']['common'])
        c['_t'] = _tier(c['_name'])
    by_code = {c['cca3']: c for c in cs}
    out = []

    def near(c, key, n=3, exclude=()):
        """Wrong answers from the same subregion first, then region, then anywhere."""
        picks, seen = [], set(exclude)
        for scope in ('subregion', 'region', None):
            pool = [o for o in cs if o is not c and (scope is None or o.get(scope) == c.get(scope))]
            rng.shuffle(pool)
            for o in pool:
                v = key(o)
                if v and v not in seen:
                    seen.add(v)
                    picks.append(v)
                    if len(picks) == n:
                        return picks
        return picks

    for c in cs:
        n, t = c['_name'], c['_t']
        caps = c.get('capital') or []
        if len(caps) == 1 and n not in SKIP_CAPITAL and caps[0] != n:
            cap = caps[0]
            wrong = near(c, lambda o: (o.get('capital') or [None])[0] if len(o.get('capital') or []) == 1 else None, exclude={cap})
            out.append(('Capitals', t, f'What is the capital of {n}?', cap, wrong))
            wrong = near(c, lambda o: o['_name'], exclude={n})
            out.append(('Capitals', t, f'{cap} is the capital of which country?', n, wrong))
        flag = c.get('flag')
        if flag:
            wrong = near(c, lambda o: o['_name'], exclude={n})
            out.append(('Flags', t, f"Which country's flag is this? {flag}", n, wrong))
        cur = c.get('currencies') or {}
        if len(cur) == 1 and t <= 1 and n[:4].lower() not in list(cur.values())[0]['name'].lower():
            name = list(cur.values())[0]['name']
            wrong = near(c, lambda o: list(o['currencies'].values())[0]['name']
                         if len(o.get('currencies') or {}) == 1 else None, exclude={name})
            out.append(('World', min(2, t + 1), f'What is the official currency of {n}?', name, wrong))
        langs = c.get('languages') or {}
        if len(langs) == 1 and t <= 1:
            lang = list(langs.values())[0]
            wrong = near(c, lambda o: list(o['languages'].values())[0] if len(o.get('languages') or {}) == 1 else None,
                         exclude={lang})
            if lang not in n:
                out.append(('Language', t, f'What is the official language of {n}?', lang, wrong))
        dem = ((c.get('demonyms') or {}).get('eng') or {}).get('m')
        if dem and t <= 1 and ' or ' not in dem and dem[:4].lower() != n[:4].lower():
            wrong = near(c, lambda o: ((o.get('demonyms') or {}).get('eng') or {}).get('m'), exclude={dem})
            out.append(('World', min(2, t + 1), f'Which word describes someone or something from {n}?', dem, wrong))
        borders = [by_code[b] for b in c.get('borders') or [] if b in by_code]
        if borders:
            nb = rng.choice(borders)
            nbset = {b['_name'] for b in borders} | {n}
            wrong = near(c, lambda o: o['_name'], exclude=nbset)
            out.append(('Geography', min(2, max(t, nb['_t']) + 1), f'Which of these countries shares a border with {n}?',
                        nb['_name'], wrong))
        cont = _continent(c)
        if cont and t >= 1 and n not in TRANSCONTINENTAL:
            wrong = [x for x in ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'] if x != cont]
            rng.shuffle(wrong)
            out.append(('Geography', t - 1, f'On which continent is {n}?', cont, wrong[:3]))

    # Landlocked: one landlocked country among three coastal neighbours-in-region.
    for c in cs:
        if c.get('landlocked') and c['_t'] <= 1:
            coastal = [o['_name'] for o in cs if not o.get('landlocked') and o['region'] == c['region'] and o['_t'] <= 1]
            if len(coastal) >= 3:
                out.append(('Geography', 1 + (c['_t'] > 0), 'Which of these countries is landlocked?', c['_name'],
                            rng.sample(coastal, 3)))

    # Largest / smallest by area among well-known countries, only when the gap is clear.
    known = [c for c in cs if c['_t'] <= 1 and c.get('area')]
    made, largest, smallest, used = set(), 0, 0, {}
    for _ in range(6000):
        four = sorted(rng.sample(known, 4), key=lambda c: c['area'], reverse=True)
        key = tuple(sorted(c['_name'] for c in four))
        if key in made:
            continue
        tier = 1
        if largest < 160 and used.get(four[0]['_name'], 0) < 3 and four[0]['area'] >= 1.4 * four[1]['area']:
            made.add(key)
            largest += 1
            used[four[0]['_name']] = used.get(four[0]['_name'], 0) + 1
            out.append(('Geography', tier, 'Which of these countries is the largest by area?', four[0]['_name'],
                        [c['_name'] for c in four[1:]]))
        elif smallest < 160 and four[2]['area'] >= 1.4 * four[3]['area'] and used.get(four[3]['_name'], 0) < 3:
            made.add(key)
            smallest += 1
            used[four[3]['_name']] = used.get(four[3]['_name'], 0) + 1
            out.append(('Geography', tier, 'Which of these countries is the smallest by area?', four[3]['_name'],
                        [c['_name'] for c in four[:3]]))
    return out


FAMOUS_ELEMENTS = {'Fe', 'Cu', 'Ag', 'Au', 'Hg', 'Pb', 'Sn', 'Zn', 'U', 'Pt', 'Ni', 'I'}
NAME_SPELLING = {'Aluminum': 'Aluminium', 'Cesium': 'Caesium'}


def elements(data, rng):
    els = [{'z': e['atomicNumber'], 'sym': e['symbol'], 'name': NAME_SPELLING.get(e['name'], e['name'])} for e in data]
    out = []
    for e in els:
        z = e['z']
        t = 0 if z <= 20 or e['sym'] in FAMOUS_ELEMENTS else 1 if z <= 56 else 2
        similar = [o['sym'] for o in els if o is not e and (o['sym'][0] == e['name'][0] or o['sym'][0] == e['sym'][0])]
        others = [o['sym'] for o in els if o is not e and o['sym'] not in similar]
        rng.shuffle(similar)
        rng.shuffle(others)
        out.append(('Science', t, f"What is the chemical symbol for {e['name'].lower()}?", e['sym'], (similar + others)[:3]))
        names = [o['name'] for o in els if o is not e and abs(o['z'] - z) <= 12]
        rng.shuffle(names)
        out.append(('Science', t, f"Which element has the chemical symbol {e['sym']}?", e['name'], names[:3]))
        if z <= 30:
            near = [o['name'] for o in els if 0 < abs(o['z'] - z) <= 4]
            rng.shuffle(near)
            out.append(('Science', 1 if z <= 10 else 2, f'Which element has atomic number {z}?', e['name'], near[:3]))
    return out


def roman(n):
    vals = [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'), (100, 'C'), (90, 'XC'), (50, 'L'), (40, 'XL'),
            (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]
    s = ''
    for v, r in vals:
        while n >= v:
            s += r
            n -= v
    return s


def numerals(rng):
    out = []
    nums = [4, 9, 12, 14, 19, 24, 29, 40, 44, 49, 50, 64, 90, 99, 100, 400, 500, 900, 1000, 1066, 1492, 1666, 1776,
            1815, 1914, 1945, 1969, 1984, 1999, 2000]
    for n in nums:
        t = 0 if n <= 20 else 1 if n <= 100 else 2
        near = sorted({m for m in (n - 1, n + 1, n + 10, n - 10, n + 5, n - 5, n * 2 if n < 600 else n - 100) if m > 0} - {n})
        rng.shuffle(near)
        out.append(('Maths', t, f'What number is {roman(n)} in Roman numerals?', f'{n}', [str(m) for m in near[:3]]))
        out.append(('Maths', t, f'How do you write {n} in Roman numerals?', roman(n), [roman(m) for m in near[:3]]))
    return out
