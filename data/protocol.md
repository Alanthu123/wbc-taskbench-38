# Evaluation protocol

Compare language-generated motion execution across 38 tasks, four whole-body controllers, and a shared Unitree G1 simulation.

**Historical baseline comparison · Simulation Benchmark**

| Category | Tasks | Points out of 100 |
|---|---:|---|
|Emotional Expression|6|Visual semantics (VLM) 60 · Tracking (MPJPE) (Rules) 25 · Physical performance (Rules) 15|
|Social Interaction|8|Visual semantics (VLM) 40 · Tracking (MPJPE) (Rules) 45 · Physical performance (Rules) 15|
|Motor Skills|10|Task metrics (Rules) 85 · Physical performance (Rules) 15|
|Prescribed Actions|14|Pose accuracy (Rules) 60 · Phase order (Rules) 20 · Similarity (Model) 10 · Visual semantics (VLM) 10|

VLM: visual semantics judged through the GPT API. Rules: local formulas for tracking, physical performance, task metrics, pose accuracy and phase order. Model: STGCN++ feature similarity.

Task scores are the mean and sample standard deviation across five fixed initial conditions. Full-set means require all 38 tasks. Shared-subset means use the same scorable tasks for both planners and report coverage.

Five fixed matched initial conditions measure sensitivity to initialization; they are not independent training seeds or repeated language-generation samples.

N/A denotes unavailable reference or scoring evidence. It is not zero.

No reference passed validation within the generation budget. Controller execution was not attempted; scores are N/A.

An observed hard physical failure sets that episode total to zero.

Full-trajectory world-coordinate MPJPE: full credit at or below 0.01 m, zero credit at or above 0.20 m, and linear interpolation between these thresholds.

Each planner supplies its own reference. Accurate tracking alone does not establish semantic task success.

Complete execution and joint-limit compliance within 0.02 rad are required. The 15 points then combine support-foot slip (7) and normalized torque load (8). Failure of this gate only removes physical points; a hard physical failure removes the whole episode score.

STGCN++ provides auxiliary feature similarity to reference motions; it is not a validated classifier for these prescribed-action categories.

The Chinese instruction is the executed task contract. English text is a display translation.

## Historical comparison limits

- Task instructions, durations, G1 asset, WBC models, and numerical scoring rules are matched. Historical generation prompts, output schemas, and code versions differ.
- Repair budgets differ. Historical GPT E6, M1, and M3 retain 6, 7, and 5 attempt records; Claude permits at most four returned generation requests. Reference availability is not an equal-budget generation-success comparison.
- Historical R3/R8 visual judging used low reasoning effort and an output-token limit of 1800; the new evaluation used medium and 4096. Historical E1 camera wording was corrected in the new evaluation.
- M2 follows a documented engineering correction. The corrected record is authoritative; original configuration-error records were not selected by score.
- Results describe the evaluated pipelines and do not isolate a causal effect of the language planner. Visual judgments and auxiliary similarity are automated proxy measures.

## Reading the videos

Four-controller comparison, with rear and right-side views per controller.
Each replay shows one selected initial condition. The displayed task mean summarizes all five conditions.
Playback is rendered from recorded simulation states. Rendering does not create new physical executions.
Compare videos at the same elapsed time, without time warping. Camera framing may differ across historical recordings; screen displacement is not a speed or distance measurement.
STOPPED panels or absent post-termination frames are missing execution evidence, not continued motion.

## Coverage

GPT: 38/38 tasks scored. Claude: 23/38 tasks scored. Shared scorable subset: 23/38 tasks.

Generation failures remain visible and are not converted into physical-failure scores. Full-38-task Claude means are unavailable whenever any task is unscored. No claim of statistical significance is made.

This public export contains selected scores, protocol descriptions and simulation replay links. It contains no raw model requests, local file paths, billing records or full manuscript.
