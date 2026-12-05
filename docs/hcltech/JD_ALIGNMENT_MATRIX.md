# HCLTech Engineering Alignment

| Competency | Benchform implementation | Verification |
|---|---|---|
| Modern Java, OOP, generics, streams and lambdas | `DeterministicAssessmentEvaluator`, immutable scoring records, `AssessmentLifecycleService` | `DeterministicAssessmentEvaluatorTest` |
| Concurrency and resilient processing | Bounded `benchformEvaluationExecutor`, PostgreSQL job lease/retry state in `EvaluationJob` | Compilation and scorer tests |
| Spring Core, Boot, MVC and security | Lifecycle services/controllers, role routes in `SecurityConfig`, company ownership checks | `AssessmentServiceTest` (36 tests) |
| JPA, Hibernate, SQL and ACID | Flyway V18; transactional submission, job and result persistence | Migration supplied; database run needs PostgreSQL credentials |
| React and TypeScript | Existing protected recruiter/candidate workspaces and question-bank integration | `npm run build` |
| Secure coding | Company-scoped versions, candidate ownership, deadlines and duplicate-job uniqueness; no JVM or shell code execution | lifecycle service review and tests |
| SOLID and patterns | Provider-independent scorer and repository/service/controller boundaries | source review |
| Responsible AI | Objective grading is deterministic; descriptive and code answers require human review | scorer test |

`TEST_DATABASE_URL`, `TEST_DATABASE_USERNAME` and `TEST_DATABASE_PASSWORD` support an independently provisioned PostgreSQL integration target when Docker is unavailable.
