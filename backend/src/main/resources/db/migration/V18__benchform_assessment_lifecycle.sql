alter table assessments add column duration_minutes integer not null default 60;
alter table assessments add column instructions text;
alter table assessments add column published_at timestamptz;
update assessments set published_at = criado_em where status = 'ATIVO' and published_at is null;
alter table assessment_questions add column question_version_id uuid references technical_question_versions;
alter table assessment_questions add column weight numeric(8,2) not null default 1.00;
alter table assessment_questions add column requires_human_review boolean not null default false;

create table assessment_submissions (
  id uuid primary key,
  assessment_id uuid not null references assessments,
  interview_id uuid not null unique references interviews,
  candidate_id uuid not null references users,
  status varchar(24) not null,
  started_at timestamptz not null,
  deadline_at timestamptz not null,
  submitted_at timestamptz,
  version bigint not null default 0
);
create index idx_assessment_submissions_assessment on assessment_submissions(assessment_id, status);

create table assessment_submission_answers (
  id uuid primary key,
  submission_id uuid not null references assessment_submissions on delete cascade,
  assessment_question_id uuid not null references assessment_questions,
  selected_options_json text not null default '[]',
  response_text text,
  code_answer text,
  saved_at timestamptz not null,
  unique(submission_id, assessment_question_id)
);

create table assessment_evaluation_jobs (
  id uuid primary key,
  submission_id uuid not null unique references assessment_submissions on delete cascade,
  status varchar(24) not null,
  attempts integer not null default 0,
  lease_until timestamptz,
  last_error text,
  created_at timestamptz not null,
  completed_at timestamptz
);
create index idx_assessment_evaluation_jobs_ready on assessment_evaluation_jobs(status, lease_until, created_at);

create table assessment_evaluation_results (
  id uuid primary key,
  submission_id uuid not null unique references assessment_submissions on delete cascade,
  earned_points numeric(10,2) not null,
  possible_points numeric(10,2) not null,
  percentage numeric(6,2) not null,
  human_review_required boolean not null,
  completed_at timestamptz not null
);

create table assessment_evaluation_evidence (
  id uuid primary key,
  result_id uuid not null references assessment_evaluation_results on delete cascade,
  question_version_id uuid not null references technical_question_versions,
  earned_points numeric(10,2) not null,
  possible_points numeric(10,2) not null,
  rationale text not null
);

create table assessment_reviews (
  id uuid primary key,
  submission_id uuid not null unique references assessment_submissions on delete cascade,
  reviewer_id uuid not null references users,
  comments text not null,
  completed_at timestamptz not null
);
