# The six-month plan (source of truth for docs/plan.html and the course pages)

Start: Monday 4 January 2027. End: Sunday 4 July 2027. 26 weeks, ~28 hours a week.
Everything runs in parallel; the phases only shift the weight between tracks.

Goal at week 26: write Go and Python fluently from a blank file without AI; solve LeetCode
mediums in under 30 minutes; reach roughly AtCoder 1000+ (green) and Codeforces 1400 (specialist);
have five public projects written by hand, each with a README explaining the design; be
able to explain how an LLM is trained and how an agent runtime works, down to the code.

**Expert tracks:** DSA, Go, backend & distributed systems, AI/ML, LLMs & agents.
**Intermediate tracks:** Python data science, security, networking.

## Weekly rhythm (~28 h)

| When | What | Hours |
|---|---|---|
| Mon–Fri, first block | DSA: one lesson section + 2–3 problems | 1.5 h × 5 |
| Mon–Fri, second block | the phase's main track (Go → backend → systems → LLMs/agents) | 2 h × 5 |
| Saturday | AtCoder Beginner Contest (live, 17:30 IST), then upsolve 2 problems | 3.5 h |
| Saturday or Sunday | Codeforces Div 2 or 3 if one is scheduled; otherwise CSES | 2 h |
| Sunday | Build day: the phase's hand-written project | 3 h |
| Sunday evening | Review: weekly journal entry, spaced-repetition recall, plan next week | 0.5 h |

The secondary track (Python/ML/math, networking, security, data science) takes 2–3 of the
weekday second blocks, per the phase table.

## Phases

| Weeks | Phase | DSA lessons | Main track | Secondary track | Build (by hand) |
|---|---|---|---|---|---|
| 1–4 | **Foundations** | 00–04 | Go basics: Tour of Go, *Learning Go* ch. 1–7, Go by Example | Python basics refresh (*Python Crash Course* pt 1, or the official tutorial) | CLI tools: wc, grep-lite, a todo CLI with a JSON file |
| 5–8 | **Patterns** | 05–10 | Go deep: interfaces, errors, generics, testing, concurrency (*Learning Go* ch. 8–16, *Concurrency in Go* ch. 1–4) | Math for ML: 3Blue1Brown *Essence of Linear Algebra* and *Calculus* | Concurrent web crawler; an in-memory key–value server over TCP |
| 9–12 | **Backend** | 11–17 | *Let's Go* (Alex Edwards) cover to cover, SQL and PostgreSQL, HTTP, auth, Docker | *Fluent Python* pt I–II; networking: *Computer Networking: A Top-Down Approach* ch. 1–3 and Beej's Guide | A real REST service: auth, Postgres, migrations, tests, Docker |
| 13–17 | **Systems** | 18–24 | *DDIA* (2nd ed.) ch. 1–9; MIT 6.5840 labs 1–3 (MapReduce, KV server, Raft) in Go; Fly.io Gossip Glomers | ML foundations: Karpathy *Neural Networks: Zero to Hero* 1–3; Andrew Ng *Machine Learning Specialization* course 1 | Raft-backed key–value store (6.5840); micrograd in Python, then ported to Go |
| 18–23 | **LLMs & agents** | 25–31 | Karpathy *Let's build GPT* and nanoGPT; Raschka *Build a Large Language Model (From Scratch)*; Anthropic *Building effective agents*; the MCP spec | Security: PortSwigger Web Security Academy (core labs); data science: pandas, statistics, a Kaggle notebook | An agent runtime in Go (raw HTTP, tools, retries, durable steps); a tiny GPT trained in PyTorch |
| 24–26 | **Proof** | 32 + review | System design practice; mock interviews; write-ups | Python data project polish | An LLM gateway in Go (routing, rate limits, caching, cost tracking); portfolio site and READMEs |

## Rules

1. **AI off while learning.** No assistant, no Copilot, no autocomplete beyond gopls. Use AI
   only after solving, to compare approaches, and log that you did.
2. **Blank-file reps.** Every data structure and every algorithm gets written from memory at
   least twice, on different days.
3. **30–45 minutes of honest struggle** before any hint. A solution read is a solution owed:
   redo it from scratch 2 days later.
4. **Contests are not optional.** Ratings are measurable proof; upsolving is where you learn.
5. **Ship weekly.** Something hand-written is pushed to GitHub every Sunday.

## Course pages (docs/courses/<slug>.html)

go · backend · systems · python · ml · llms · agents · data-science · security · networking
