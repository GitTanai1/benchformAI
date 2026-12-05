create table technical_questions (
  id uuid primary key, company_id uuid not null references companies,
  title varchar(180) not null, skill varchar(100) not null, difficulty varchar(20) not null,
  archived boolean not null default false, version bigint not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index idx_technical_questions_company_active on technical_questions(company_id, archived, updated_at desc);
create table technical_question_versions (
  id uuid primary key, question_id uuid not null references technical_questions on delete cascade,
  version_number integer not null, question_type varchar(30) not null, prompt text not null,
  options_json text not null default '[]', correct_options_json text not null default '[]',
  created_at timestamptz not null default now(), unique(question_id, version_number)
);
create index idx_technical_question_versions_question on technical_question_versions(question_id, version_number desc);
