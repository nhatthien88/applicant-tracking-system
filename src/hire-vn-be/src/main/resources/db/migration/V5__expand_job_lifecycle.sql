ALTER TABLE jobs
    DROP CONSTRAINT ck_jobs_status;

ALTER TABLE jobs
    ADD CONSTRAINT ck_jobs_status
        CHECK (job_status IN ('DRAFT', 'OPEN', 'PAUSED', 'CLOSED'));

ALTER TABLE jobs
    ALTER COLUMN job_status SET DEFAULT 'DRAFT';
