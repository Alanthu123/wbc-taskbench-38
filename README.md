# WBC-TaskBench-38 · Benchmark Videos

A static video showcase for language-to-motion evaluation on Unitree G1.

- 38 tasks in emotional expression, social interaction, motor skills and prescribed actions.
- GPT and Claude motion planning with four whole-body controllers.
- Five fixed initial conditions per executable task.
- Paired playback, task search, category filters, scores and protocol notes.

## Reading the results

The GPT historical baseline covers 38 tasks. The Claude evaluation produced valid references for 23 tasks; 15 generation failures remain visible as N/A. Shared-task mean scores use the same 23 tasks for both planners. This is a simulation benchmark and a historical comparison; generation prompts and repair budgets differ between the two planners.

Each video contains four controllers in rear and side views. The displayed video corresponds to one initial condition; task scores average five conditions. Replays use recorded simulation states, without new policy inference or physical simulation. A common reference-following camera is used for translating motor tasks; a robot that deviates substantially may leave the frame. No motion is invented after recorded early termination.

## Files

`index.html`, `style.css` and `app.js` implement the interface without external dependencies. `data/benchmark.json` contains curated task and score data; `data/scores.csv` provides a tabular export. The public data excludes credentials, API endpoints, billing information, local paths and raw API requests.

For detailed scoring and provenance notes, see [the protocol](data/protocol.md).

## Hosting

Serve this directory with a static HTTP server, or enable GitHub Pages using the `main` branch and the repository root. All links are relative and work beneath a project Pages URL.

The original pretrained model assets are not distributed with this website. The videos show simulated benchmark executions. Game and gesture names identify evaluation tasks and do not imply endorsement or affiliation.
