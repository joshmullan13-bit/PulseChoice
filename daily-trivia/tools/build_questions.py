#!/usr/bin/env python3
"""Build daily-trivia/questions.js: the full question bank plus a two-year daily schedule.

Sources (see README "Question sources and licences"):
  1. curated_questions.js  - hand-written questions
  2. authored.py           - hand-checked fact tables (authors, landmarks, capitals, ...)
  3. generated.py          - questions generated from country and element data
  4. OpenTriviaQA          - community questions (CC BY-SA 4.0), filtered and graded in otqa.py

Usage:
  python3 tools/build_questions.py --otqa <OpenTriviaQA checkout> --words <wordlist-english package dir>
      --countries <world-countries countries.json> --elements <periodic-table data.json>
"""
import argparse
import json
import os
import random
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
import authored  # noqa: E402
import generated  # noqa: E402
import otqa  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'questions.js')
DAYS = 730
# Small categories are folded into bigger ones so every category has enough questions to play.
MERGE = {'Human body': 'Science', 'Tech': 'Science', 'Entertainment': 'TV', 'Space': 'Science & Space',
         'Science': 'Science & Space', 'Capitals': 'Capitals', 'Religion': 'Mythology & Religion',
         'Mythology': 'Mythology & Religion'}


def merge_cat(c):
    c = MERGE.get(c, c)
    return MERGE.get(c, c)


def load_curated():
    text = open(os.path.join(HERE, 'curated_questions.js'), encoding='utf-8').read()
    js = re.sub(r'^.*?window\.QUESTIONS\s*=\s*', '', text, flags=re.S).rstrip().rstrip(';')
    js = re.sub(r'(\n\s*)(easy|medium|hard):', r'\1"\2":', js)
    data = json.loads(re.sub(r',(\s*[\]}])', r'\1', js))
    out = []
    for tier, key in enumerate(('easy', 'medium', 'hard')):
        for cat, q, a, *wrong in data[key]:
            out.append((cat, tier, q, a, wrong, 1, 0))
    return out


def from_tables(rng):
    out = []
    for t in authored.SETS:
        answers = []
        for _, a, _ in t['rows']:
            if a not in answers:
                answers.append(a)
        pool = t['pool'] or answers
        for subject, a, tier in t['rows']:
            options = [p for p in pool if p != a]
            if all(re.fullmatch(r'\d+', p) for p in options + [a]):
                options.sort(key=lambda p: abs(int(p) - int(a)))  # numbers: nearby values are better decoys
                wrong = options[:3]
            else:
                wrong = rng.sample(options, 3)
            out.append((t['cat'], tier, t['template'].format(subject), a, wrong, 1, 0))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--otqa', required=True)
    ap.add_argument('--words', required=True)
    ap.add_argument('--countries', required=True)
    ap.add_argument('--elements', required=True)
    args = ap.parse_args()
    rng = random.Random(20261127)

    items = load_curated() + from_tables(rng)
    items += [(c, t, q, a, w, 1, 0) for c, t, q, a, w in generated.countries(json.load(open(args.countries)), rng)]
    items += [(c, t, q, a, w, 1, 0) for c, t, q, a, w in generated.elements(json.load(open(args.elements)), rng)]
    items += [(c, t, q, a, w, 1, 0) for c, t, q, a, w in generated.numerals(rng)]
    community, stats = otqa.load(args.otqa, args.words)
    items += [(k['cat'], k['tier'], k['q'], k['a'], k['wrong'], 0, k['score']) for k in community]

    # Clean up and de-duplicate.
    bank, scores, seen = [], [], set()
    for cat, tier, q, a, wrong, verified, score in items:
        wrong = [w for w in dict.fromkeys(wrong) if w and w != a][:3]
        if len(wrong) < 3:
            continue
        key = re.sub(r'[^a-z0-9]', '', q.lower()) if 'flag is this' not in q else q
        if key in seen:
            continue
        seen.add(key)
        bank.append([merge_cat(cat), tier, verified, q, a] + wrong)
        scores.append(score)

    cats = sorted({b[0] for b in bank})
    cat_index = {c: i for i, c in enumerate(cats)}

    # Daily schedule: everyone plays the same ten, so it leans on checked questions (hand-written, fact
    # tables, generated from data): 3 easy, 3 medium + 1 community, 2 hard + 1 community. Community picks
    # come from general-interest categories and the more approachable half of each tier.
    # No category appears twice in one day.
    broad = {'Science & Space', 'Nature', 'History', 'Geography', 'Literature', 'Culture', 'Mythology & Religion',
             'World', 'General', 'Sport', 'Movies', 'Music', 'Art', 'Food'}

    def approachable(tier):
        idx = [i for i, b in enumerate(bank) if b[1] == tier and not b[2] and b[0] in broad]
        idx.sort(key=lambda i: scores[i])
        return idx[:len(idx) // 2]
    pools = {
        'E': [i for i, b in enumerate(bank) if b[1] == 0],
        'Mv': [i for i, b in enumerate(bank) if b[1] == 1 and b[2]],
        'Mc': approachable(1),
        'Hv': [i for i, b in enumerate(bank) if b[1] == 2 and b[2]],
        'Hc': approachable(2),
    }
    plan = [('E', 3), ('Mv', 3), ('Mc', 1), ('Hv', 2), ('Hc', 1)]
    queues = {k: [] for k in pools}

    def take(kind, used_cats, used_ids):
        q = queues[kind]
        for attempt in range(2):
            for j, idx in enumerate(q):
                if bank[idx][0] not in used_cats and idx not in used_ids:
                    return q.pop(j)
            # Refill with a fresh shuffle when the queue runs dry or nothing fits.
            fresh = pools[kind][:]
            rng.shuffle(fresh)
            q.extend(fresh)
        return q.pop(0)

    daily = []
    for _ in range(DAYS):
        used_cats, chosen = set(), []
        for kind, n in plan:
            for _ in range(n):
                idx = take(kind, used_cats, set(chosen))
                chosen.append(idx)
                used_cats.add(bank[idx][0])
        daily.append(chosen)

    # Write compactly: categories as indexes.
    rows = [[cat_index[b[0]], b[1], b[2]] + b[3:] for b in bank]
    header = ('// Generated by tools/build_questions.py - do not edit by hand.\n'
              '// Community questions from OpenTriviaQA (CC BY-SA 4.0); country data from mledoze/countries (ODbL).\n'
              '// Row: [category index, tier 0-2, checked 1/0, question, correct, wrong, wrong, wrong]\n')
    body = json.dumps({'cats': cats, 'q': rows, 'daily': daily}, ensure_ascii=False, separators=(',', ':'))
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(header + 'window.QBANK=' + body + ';\n')

    from collections import Counter
    print('questions:', len(bank), '| checked:', sum(b[2] for b in bank), '| community:', sum(1 - b[2] for b in bank))
    print('by tier:', dict(Counter(b[1] for b in bank)))
    print('pools:', {k: len(v) for k, v in pools.items()})
    print('categories:', dict(Counter(b[0] for b in bank).most_common()))
    print('community filter:', stats)
    print('size: %.1f MB' % (os.path.getsize(OUT) / 1e6))


if __name__ == '__main__':
    main()
