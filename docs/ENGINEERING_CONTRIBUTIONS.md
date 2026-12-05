# Benchform AI engineering contributions

## Attributed baseline

The initial Benchform AI commit contains the locally supplied EntrevistaAi
source, its MIT license, and this attribution record. No unavailable upstream
revision has been inferred.

## Original Benchform work

Changes identify relevant source files, tests, and verification results so
inherited behavior is distinguishable from new work.

## Deterministic assessment scoring

`backend/src/main/java/com/benchform/assessment/scoring/` introduces immutable
question-version scoring rules, candidate evidence, objective partial credit,
and explainable score evidence. Free-text and coding responses deliberately
remain pending human review or isolated execution; no model score can be the
sole hiring authority. `DeterministicAssessmentEvaluatorTest` verifies partial
credit and the human-review boundary.
