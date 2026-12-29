---
name: project-goals
description: Define and check measurable success criteria for the project and each subsystem in docs/GOALS.md. Use when starting a project or subsystem, prioritizing work, claiming something is done or improved, or when the user asks how to measure success.
---
# Project goals
`docs/GOALS.md` says how we know the work succeeded.

## Define
1. Ask the owner who the project is for and what outcome matters most.
2. List the subsystems. Give the project and each subsystem 1-3 goals.
3. Run the measurement to get the current value. If it cannot be run, write `unknown` and the step needed to measure it. Never guess a number.

## Entry format
    ## G1. <outcome> (project or subsystem)
    - Measure:
    - How to measure: command or procedure
    - Now: value and date
    - Target: owner-approved
    - Guardrail: what must not get worse
    - Serves: parent goal
    - Status: proposed | accepted

## Use
- Before work: name the goal it serves. If none, say so and ask.
- After work: report before, after and guardrail, measured the same way.
- Never weaken a target or change a measure to make a result pass. Propose the change to the owner.
