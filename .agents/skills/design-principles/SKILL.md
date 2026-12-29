---
name: design-principles
description: Create, apply and revise the project's durable decision-making principles in docs/PRINCIPLES.md. Use when choosing between approaches, reviewing a design, when the user overrides a decision, or asks to record a rule, even if they don't say "principle".
---
# Design principles
Principles let an agent decide the way the owner would. `docs/PRINCIPLES.md` is the source of truth.

## Bootstrap (no file yet)
1. Read the README, architecture docs, main modules and recent history.
2. Draft 5-8 principles. Cite evidence for each; invent nothing.
3. Ask the owner about real tradeoffs the code cannot answer. Save everything as `proposed`.

## Entry format
    ## P1. <rule in one sentence>
    - Why:
    - Cost: what we give up
    - Source: file, commit or owner statement
    - Status: proposed | accepted | retired

A rule with no cost ("write good code") decides nothing: rewrite or drop it.

## Apply
- Name the principles that affected your choice.
- Only `accepted` entries justify acting without asking.
- If accepted principles conflict, or none covers an expensive or irreversible choice, ask the owner.

## Revise
When the owner overrides you, propose a new or changed entry. Only the owner accepts or retires entries.
