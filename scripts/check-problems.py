#!/usr/bin/env python3
"""Check every judge link in docs/ against the judges' real problem lists.

Prints one line per bad link (missing problem, or a link title that doesn't
match the real name) and exits 1 if any were found.

    python3 scripts/check-problems.py
"""
import html
import json
import pathlib
import re
import sys
import urllib.request

DOCS = pathlib.Path(__file__).resolve().parent.parent / "docs"
UA = {"User-Agent": "bibliotheca-link-check"}


def get(url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, headers={**UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode()


def norm(s):
    return re.sub(r"[^a-z0-9]", "", html.unescape(s).lower())


def similar(shown, real):
    """The link text may abbreviate; require the real name's words to mostly appear."""
    a, b = norm(shown), norm(real)
    if not a or not b:
        return True
    if b in a or a in b:
        return True
    words = [w for w in re.findall(r"[a-z0-9]+", real.lower()) if len(w) > 2]
    hits = sum(1 for w in words if w in html.unescape(shown).lower())
    return not words or hits / len(words) >= 0.5


links = []  # (file, url, text, in_table): titles are only checked in problem tables
for f in sorted(DOCS.rglob("*.html")):
    for td, url, text in re.findall(r'(<td>)?<a href="(https://(?:leetcode\.com/problems|codeforces\.com/(?:problemset/problem|contest)|atcoder\.jp/contests/[^"]+/tasks|cses\.fi/problemset/task)[^"]*)">(.*?)</a>', f.read_text()):
        links.append((f.relative_to(DOCS), url, re.sub(r"<[^>]+>", "", text), bool(td)))
print(f"{len(links)} judge links in {len({l[0] for l in links})} pages", file=sys.stderr)

bad = []
need = lambda host: any(host in u for _, u, _, _ in links)

cf = {}
if need("codeforces.com"):
    for p in json.loads(get("https://codeforces.com/api/problemset.problems"))["result"]["problems"]:
        cf[(str(p["contestId"]), p["index"])] = p["name"]

ac = {}
if need("atcoder.jp"):
    titles = {p["id"]: p["title"] for p in json.loads(get("https://kenkoooo.com/atcoder/resources/problems.json", headers={"Accept-Encoding": "identity"}))}
    for cp in json.loads(get("https://kenkoooo.com/atcoder/resources/contest-problem.json")):
        ac[(cp["contest_id"], cp["problem_id"])] = titles.get(cp["problem_id"], "")

cses = {}
if need("cses.fi"):
    for tid, name in re.findall(r'href="/problemset/task/(\d+)/?">([^<]+)</a>', get("https://cses.fi/problemset/")):
        cses[tid] = name

lc_cache = {}


def leetcode(slug):
    if slug not in lc_cache:
        q = {"query": "query q($s:String!){question(titleSlug:$s){questionFrontendId title}}", "variables": {"s": slug}}
        try:
            r = json.loads(get("https://leetcode.com/graphql", json.dumps(q).encode(), {"Content-Type": "application/json", "Referer": "https://leetcode.com"}))
            lc_cache[slug] = (r.get("data") or {}).get("question")
        except Exception as e:  # network trouble is not a bad link
            lc_cache[slug] = {"error": str(e)}
    return lc_cache[slug]


for f, url, text, in_table in links:
    if not in_table:
        similar_ = lambda a, b: True
    else:
        similar_ = similar
    if m := re.match(r"https://leetcode\.com/problems/([\w-]+)/?$", url):
        q = leetcode(m[1])
        if q is None:
            bad.append((f, url, text, "no such LeetCode problem"))
        elif "error" in q:
            print(f"warn: could not check {url}: {q['error']}", file=sys.stderr)
        else:
            num = re.match(r"\s*(\d+)\.", text)
            if (num or re.fullmatch(r"\s*(\d+)\s*", text)) and (num or re.match(r"\s*(\d+)", text))[1] != q["questionFrontendId"]:
                bad.append((f, url, text, f"real number is {q['questionFrontendId']}. {q['title']}"))
            elif not similar_(text, q["title"]):
                bad.append((f, url, text, f"real title is {q['questionFrontendId']}. {q['title']}"))
    elif m := re.match(r"https://codeforces\.com/(?:problemset/problem|contest)/(\d+)/(?:problem/)?(\w+)/?$", url):
        name = cf.get((m[1], m[2]))
        if name is None:
            bad.append((f, url, text, "no such Codeforces problem"))
        elif not similar_(text, name):
            bad.append((f, url, text, f"real name is {m[1]}{m[2]}. {name}"))
    elif m := re.match(r"https://atcoder\.jp/contests/([\w-]+)/tasks/([\w-]+)/?$", url):
        name = ac.get((m[1], m[2]))
        if name is None:
            bad.append((f, url, text, "no such AtCoder task in that contest"))
        elif not similar_(text, re.sub(r"^[A-Z]\d*\.\s*", "", name)):
            bad.append((f, url, text, f"real title is {name}"))
    elif m := re.match(r"https://cses\.fi/problemset/task/(\d+)/?$", url):
        name = cses.get(m[1])
        if name is None:
            bad.append((f, url, text, "no such CSES task"))
        elif not similar_(text, name):
            bad.append((f, url, text, f"real name is {name}"))

for f, url, text, why in bad:
    print(f"{f}: {text!r} {url} — {why}")
print(f"{len(bad)} bad of {len(links)}", file=sys.stderr)
sys.exit(1 if bad else 0)
