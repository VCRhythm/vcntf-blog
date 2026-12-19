---
title: "Feedback Loop of LLM-Driven Development, Part 2: Tuning the Slot Machine"
date: 2026-12-19
category: [Development]
excerpt: Three months and 22 bug loops later, the reward still comes on a variable schedule. I just stopped letting it set the odds.
draft: true
words: "1300"
---
In April I wrote [a short post](/posts/post2/) comparing LLM-driven development to the intermittent rewards every game designer knows. You pull the prompt, wait an unpredictable amount of time, and the reward comes. Sometimes it's a surprisingly good end-to-end product. Sometimes it's so unusable that fixing it costs more than building it yourself would have.

I don't pull the prompt by hand much anymore. I run what I call bug loops: one Claude Code session per project that wakes up on a timer, reads its jobs from files in the repo, takes a few, fixes them, writes down what it did and ships. Right now I have 22 of these lists across three machines: a Raspberry Pi that runs 12 of them around the clock, my desktop and a laptop. One of them is a bug loop that works on the bug loop itself.

That one keeps the best records, so most of the numbers below come from it. Since September 28 it has closed 2,264 jobs. On its busiest day, December 10, it closed 131. Its repo has 3,405 commits in three months.

The analogy held up. What changed is that I stopped acting like the player and started acting like the designer.

## The payout table

In a live game the reward schedule isn't a mystery. It's a table someone owns. Most of what a player earns is steady currency, small and predictable, enough to keep up with what the game asks of them. Big drops are rare on purpose. I spent seven years on Fortnite's product team, and the work was never about the jackpot. It was making sure the steady stuff kept showing up.

So I built my loops a payout table. Every job a loop closes gets a record: what the cause was, what changed, which tests ran, and a `verified:` line saying whether it was actually seen working. Across the 12 lists on the Pi in the 30 days before December 10, that table read:

- **2,020** fixes shipped and **785** questions answered
- **1,244** fixes seen working on a real run (72%)
- **381** fixes marked "partly" (22%)
- **97** fixes that didn't work (6%)

The steady currency is that 72%. A sort order on a dashboard, a missing button, a test that should have existed. Nobody posts these to Hacker News, and they're most of the value.

## The near miss

Slot machine designers figured out long ago that the most powerful outcome isn't the jackpot. It's the near miss: two cherries on the line and the third one just above it. It *feels* like almost winning, and it keeps you pulling.

In LLM development the near miss is the fix marked "partly." The tests pass, the diff reads well, the summary is confident, and nobody has watched it work. It was rendered in a headless browser but not on my phone. It ran against a fake brokerage, not a real one. It wasn't opened in Roblox Studio. About one in five of my loops' fixes land here, and they're the ones that pull me back to the keyboard at midnight to finish what the loop "almost" did.

The first thing I tuned was making the near miss visible instead of letting it blend in with the wins. The stats now split "partly" into two piles: no real run was possible here, and nobody tried. That split paid off right away. In mid-November the share of verified fixes on my stocks list fell from 83% to 53% in one week. My instinct was to tighten the rules. Instead the loop investigated and found the drop came from the work, not the fixer: that week's jobs were built against a fake brokerage bridge, and fixes that named a missing real run went from 4 to 16. A weaker fixer and a harder week produce the same headline number. Only the split tells them apart.

## Second opinions

The second change: every fix gets read by a different model before it's recorded. On the bug loop's own list, the reviewer raised a concern on about 4 in 10 of the fixes it read (406 of 1,047). Most concerns are small: a regular expression that matches one case too many, a test that checks for a phrase instead of a behavior, a report that says 20 where its own table says 19. The loop repairs it, the reviewer reads it again, and both reviews go in the record.

A side effect is that the loop writes its own guardrails. When I started it, the bug loop's test suite had 47 tests. On December 16 it ran 3,901.

Game companies were eventually made to publish their loot box odds. Nobody is making me publish mine, but the review lines and the verified share are exactly that: odds disclosure, for an audience of one.

## Chasing losses

My worst week shows what happens when nobody is watching the table.

On November 6 I approved a plan to let loops restart themselves with fresh context, as long as a "completion gate" could first prove the last run was really finished. Over the next five days the loop made 425 commits building that gate: journals, supervisors, recovery modules for interrupted runs, audits of the evidence from those recovery modules. Most of the records said `verified: yes`. Every spin paid out something that looked like progress, and every payout created a new edge case for the next spin to prove.

On November 11 I reverted all of it. 145 files and 53,492 lines deleted, back to the tree from November 6. Twelve open jobs were then closed as moot because the thing they were fixing no longer existed.

That's chasing losses. A gambler on a bad night doesn't feel like he's losing; each pull is justified by the last one. The loop wasn't broken. It was doing exactly what I'd asked, proving it was done, and proof is cheap to generate and expensive to read. The lesson stuck better than I expected. A month later I asked the loop whether the product should be more visionary, and when it ruled out two of its own ideas, the reason it gave was that they "add the kind of machinery the 11-11 rollback removed."

## Session limits

Responsible gaming tools exist because the machine never gets tired. Neither do loops. So in December I added the equivalent:

- **A spend cap:** each list has a daily token budget, and the loop stops itself when it hits it.
- **A memory of my rulings:** once I've answered a question, the answer goes in a file the loop reads before it asks again.
- **Questions with a recommendation:** the loop asks as A or B and says which it would pick. Since December 10 I've gone with its pick 14 times out of 16.
- **A separate list for things only I can do:** look at it on my phone, click through it on the dashboard, restart something on a machine the loop can't reach. Those wait for me instead of being guessed at.

That last list is where the real limit shows up. When I asked the loop about the product's direction, its answer started with this: "What lags is reliability and your time." At that point 189 checks were waiting across the fleet, and 25 steps only I could take. The loops can close a hundred jobs on a good day. I can't look at a hundred things a day.

## Who's the player now

The reward still comes on a variable schedule. A run still comes back surprisingly good or completely unusable, and I still can't tell which until it lands. What changed is that I can see the table: roughly 72% steady currency, 22% near misses I'll have to finish myself, 6% duds, and every so often, a 400-commit hole.

That's a game I'd ship. The steady currency covers what the game asks of me. The surprise drops are a bonus, not the reason I keep pulling. And when the machine starts paying out in paperwork, I've learned to stop and look before I pull again.
