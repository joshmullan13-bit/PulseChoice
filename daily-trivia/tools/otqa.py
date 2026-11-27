"""Load, clean, filter and grade questions from OpenTriviaQA (CC BY-SA 4.0).

https://github.com/uberspot/OpenTriviaQA
Each kept question becomes (category, tier, question, correct, wrong1, wrong2, wrong3).
Tier is estimated from how common the words in the answer and question are.
"""
import json
import os
import re
import statistics

# Source file -> category shown in the app. Files not listed are skipped
# (celebrity gossip and brain teasers don't fit a general-knowledge quiz).
CATEGORY_MAP = {
    'animals': 'Nature', 'geography': 'Geography', 'history': 'History',
    'science-technology': 'Science', 'general': 'General', 'world': 'World',
    'literature': 'Literature', 'humanities': 'Culture', 'sports': 'Sport',
    'movies': 'Movies', 'music': 'Music', 'television': 'TV', 'for-kids': 'General',
    'people': 'People', 'hobbies': 'Hobbies', 'religion-faith': 'Religion',
    'video-games': 'Gaming', 'entertainment': 'Entertainment',
    'newest': 'General', 'rated': 'General',
}
# Upper limits so pop culture doesn't swamp the bank.
CATEGORY_CAP = {'General': 2600, 'World': 1700, 'Science': 1100, 'Movies': 850, 'Music': 850, 'TV': 550,
                'Sport': 650, 'People': 350, 'Hobbies': 300, 'Entertainment': 150, 'Gaming': 250, 'Religion': 220}

TIME_SENSITIVE = re.compile(
    r"\b(current(ly)?|now|today|nowadays|recent(ly)?|latest|this year|last year|this season|next year|"
    r"so far|to date|as of|at present|presently|still|reigning|incumbent|newest|upcoming|will be|"
    r"most recent|holds? the record|world record|record for|highest[- ]grossing|best[- ]selling|"
    r"top[- ]selling|richest|living|alive|years? old|this decade|this century|in recent)\b", re.I)
WHO_IS_ROLE = re.compile(r"\bwho is the (current |new )?(president|prime minister|ceo|coach|manager|champion|"
                         r"leader|king|queen|chancellor|governor|mayor|host|chairman)\b", re.I)
VISUAL = re.compile(r"\b(picture|pictured|shown|image|photo|clip|video above|below|sound clip|listen)\b", re.I)
META_OPTIONS = re.compile(r"^(all|none|both|neither) (of )?(these|the above|them)?\.?$|^(both|neither|all|none)\.?$"
                          r"|^[a-d] (and|&) [a-d]$|^all of the|^none of the", re.I)
SELF_REFERENCE = re.compile(r"\b(this quiz|in this quiz|the previous question|question \d|my )\b", re.I)
BLOCK = re.compile(r"\b(sex|sexual|porn|rape|nude|naked|drug dealer|suicide|nazi salute|slur|playboy|"
                   r"stripper|prostitut\w*|genital\w*|erotic|kill(ed)? (him|her)self)\b", re.I)


def parse(path):
    out, cur = [], None
    with open(path, encoding='utf-8', errors='replace') as f:
        for line in f:
            line = line.rstrip('\n')
            if line.startswith('#Q '):
                if cur:
                    out.append(cur)
                cur = {'q': line[3:].strip(), 'a': None, 'opts': []}
            elif cur is not None and line.startswith('^ '):
                cur['a'] = line[2:].strip()
            elif cur is not None and re.match(r'^[A-H] ', line):
                cur['opts'].append(line[2:].strip())
            elif cur is not None and line.strip() and not cur['opts'] and cur['a'] is None:
                cur['q'] += ' ' + line.strip()
    if cur:
        out.append(cur)
    return out


def load_vocab(wordlist_dir):
    """word -> commonness tier (1 = most common ... 8 = rare) from SCOWL frequency lists."""
    tiers = {}
    for rank, size in enumerate([10, 20, 35, 40, 50, 55, 60, 70], start=1):
        for variant in ('english', 'american'):
            p = os.path.join(wordlist_dir, f'{variant}-words-{size}.json')
            for w in json.load(open(p)):
                tiers.setdefault(w.lower(), rank)
    return tiers


NAME_COUNTS = {}


def count_names(items):
    """How often each capitalised word appears across the whole source, used by the apostrophe fix."""
    for it in items:
        for t in re.findall(r"\b[A-Z][a-z]+\b", ' '.join([it['q'], it['a'] or ''] + it['opts'])):
            NAME_COUNTS[t] = NAME_COUNTS.get(t, 0) + 1


def fix_text(s, vocab):
    s = s.replace('﻿', '').replace('`', "'")
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'\s+([?.,!;:])', r'\1', s)
    s = re.sub(r'\(\s+', '(', s)
    s = re.sub(r'\s+\)', ')', s)

    # The source lost its apostrophes: "Disneys movie", "Napoleons suit". Put them back only in the
    # clearest cases: a capitalised word ending in s, followed by a lowercase noun, where the stem is a
    # name seen often on its own. Plurals ("the Greeks", "Martians", "the Mets won") are left alone.
    def poss(m):
        prev, w, nxt = m.group(1), m.group(2), m.group(3)
        stem = w[:-1]
        if (len(w) < 4 or w.lower() in vocab or prev.strip().lower() == 'the' or stem.endswith(('an', 'ese', 'er'))
                or nxt.lower() in VERBS or NAME_COUNTS.get(stem, 0) < 3
                or NAME_COUNTS.get(stem, 0) < NAME_COUNTS.get(w, 0)):
            return m.group(0)
        return f"{prev}{stem}'s {nxt}"
    s = re.sub(r"(\b\w+ |^)([A-Z][a-z]+s) ([a-z]+)\b", poss, s)
    for a, b in (("dont", "don't"), ("doesnt", "doesn't"), ("didnt", "didn't"), ("isnt", "isn't"),
                 ("wasnt", "wasn't"), ("cant", "can't"), ("wont", "won't"), ("whos", "who's"),
                 ("thats", "that's"), ("whats", "what's"), ("Whats", "What's"), ("theyre", "they're"), ("Theyre", "They're"), ("youre", "you're"), ("worlds largest", "world's largest"),
                 ("worlds tallest", "world's tallest"), ("worlds longest", "world's longest"),
                 ("worlds first", "world's first"), ("worlds highest", "world's highest"),
                 ("worlds most", "world's most"), ("worlds oldest", "world's oldest"),
                 ("worlds smallest", "world's smallest"), ("worlds deepest", "world's deepest"),
                 ("countrys", "country's"), ("earths", "Earth's"), ("Earths", "Earth's"),
                 ("childrens", "children's"), ("womens", "women's"), ("mens", "men's")):
        s = re.sub(r'\b' + re.escape(a) + r'\b', b, s)
    s = re.sub(r'\b[Ww]hich of the following\b', lambda m: m.group(0)[0] + 'hich of these', s)
    if s and s[0].islower():
        s = s[0].upper() + s[1:]
    return s


VERBS = set("""are were have had do did does can could will would was is be been become became celebrate celebrated
win won play played use used make made live lived eat ate call called believe believed fight fought sing sang
say said get got go went take took give gave come came see saw know knew think thought run ran lose lost build
built invent invented travel traveled worship worshipped wear wore beat defeated first last and or of in on at to
from for with by""".split())


TOKEN = re.compile(r"[A-Za-z][A-Za-z'\-]*|\d+")


def rarity(text, vocab):
    scores = []
    for t in TOKEN.findall(text):
        if t.isdigit():
            scores.append(5.5)
            continue
        low = t.lower().strip("'").replace("'s", '')
        if low in STOP:
            continue
        if low in vocab:
            scores.append(vocab[low])
        elif t[0].isupper():
            scores.append(7.0)   # unknown proper noun
        else:
            scores.append(9.0)   # unknown word
    return scores


STOP = set('the a an of in on at to and or for by with from is was are were be been which what who whom whose '
           'when where why how this that these those it its as into than then there their they he she his her '
           'did do does has have had not name called known one'.split())


def difficulty_score(q, a, vocab):
    ar = sorted(rarity(a, vocab), reverse=True)[:2] or [5]
    qr = sorted(rarity(q, vocab), reverse=True)[:3] or [5]
    return 0.6 * statistics.mean(ar) + 0.4 * statistics.mean(qr) + min(len(q), 200) / 200


def load(repo_dir, wordlist_dir):
    vocab = load_vocab(wordlist_dir)
    kept, seen = [], set()
    stats = {'total': 0}
    parsed = {f: parse(os.path.join(repo_dir, 'categories', f)) for f in CATEGORY_MAP}
    for items in parsed.values():
        count_names(items)
    for fname, cat in CATEGORY_MAP.items():
        for item in parsed[fname]:
            stats['total'] += 1
            q, a, opts = item['q'], item['a'], item['opts']

            def drop(reason):
                stats[reason] = stats.get(reason, 0) + 1
            if not a or len(opts) != 4:
                drop('not 4 options'); continue
            if '�' in q + a + ''.join(opts):
                drop('bad encoding'); continue
            q = fix_text(q, vocab)
            a = fix_text(a, vocab)
            opts = [fix_text(o, vocab) for o in opts]
            if a not in opts:
                drop('answer missing'); continue
            low_opts = [o.lower().strip(' .') for o in opts]
            if len(set(low_opts)) != 4 or any(not o for o in low_opts):
                drop('duplicate options'); continue
            if any(META_OPTIONS.search(o) for o in low_opts):
                drop('all/none of these'); continue
            if not (20 <= len(q) <= 170) or any(len(o) > 40 for o in opts):
                drop('too long'); continue
            if not re.search(r'[?.!)"]$', q):
                first = q.split()[0].lower()
                q = q.rstrip(':;,') + ('?' if first in ('which', 'what', 'who', 'how', 'where', 'when', 'why',
                                                        'in', 'on', 'is', 'are', 'was', 'were', 'do', 'does', 'did') else '.')
            if TIME_SENSITIVE.search(q) or WHO_IS_ROLE.search(q):
                drop('time-sensitive'); continue
            if VISUAL.search(q) or SELF_REFERENCE.search(q):
                drop('needs a picture'); continue
            if BLOCK.search(q + ' ' + ' '.join(opts)):
                drop('unsuitable'); continue
            if re.fullmatch(r'[\d,]*\.\d+%?', a.replace(' ', '')):
                drop('sports stat'); continue
            if len(a) > 3 and a.lower() in q.lower():
                drop('answer in question'); continue
            key = re.sub(r'[^a-z0-9]', '', q.lower())
            if key in seen:
                drop('duplicate'); continue
            seen.add(key)
            wrong = [o for o in opts if o != a]
            kept.append({'cat': cat, 'q': q, 'a': a, 'wrong': wrong,
                         'score': difficulty_score(q, a, vocab), 'kids': fname == 'for-kids'})

    # Drop the most obscure half, then cap per category, keeping the most approachable.
    kept.sort(key=lambda x: x['score'])
    cut = kept[int(len(kept) * 0.50)]['score']
    stats['too obscure'] = sum(1 for k in kept if k['score'] > cut)
    kept = [k for k in kept if k['score'] <= cut]
    by_cat = {}
    for k in kept:
        by_cat.setdefault(k['cat'], []).append(k)
    final = []
    for cat, items in by_cat.items():
        final += items[:CATEGORY_CAP.get(cat, 10**9)]

    # The word-frequency estimate is too rough to call anything "easy" with confidence, so community
    # questions are medium or hard. (The source's "for-kids" set is children's TV and book trivia,
    # which isn't easy for adults, so it is graded like the rest.)
    scores = sorted(k['score'] for k in final)
    mid = scores[len(scores) // 2]
    for k in final:
        k['tier'] = 1 if k['score'] <= mid else 2
    stats['kept'] = len(final)
    return final, stats
