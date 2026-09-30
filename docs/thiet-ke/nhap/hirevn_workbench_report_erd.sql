-- Hire VN - MySQL Workbench EER visualization script
-- Generated from the PostgreSQL schema exported from pgAdmin4.
-- IMPORTANT: for ERD reverse engineering only; the real database remains PostgreSQL + pgvector.
-- JSONB -> JSON; pgvector VECTOR(768) -> TEXT with a comment.
-- PostgreSQL-specific functions, triggers, partial indexes and CHECK expressions are intentionally omitted.

CREATE SCHEMA IF NOT EXISTS `hire_vn_erd` DEFAULT CHARACTER SET utf8mb4;
USE `hire_vn_erd`;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `user_profiles`;
DROP TABLE IF EXISTS `resumes`;
DROP TABLE IF EXISTS `resume_parse_jobs`;
DROP TABLE IF EXISTS `parsed_resumes`;
DROP TABLE IF EXISTS `parsed_resume_embeddings`;
DROP TABLE IF EXISTS `matching_recalculation_jobs`;
DROP TABLE IF EXISTS `jobs`;
DROP TABLE IF EXISTS `job_matching_configs`;
DROP TABLE IF EXISTS `job_embeddings`;
DROP TABLE IF EXISTS `audit_logs`;
DROP TABLE IF EXISTS `applications`;
DROP TABLE IF EXISTS `application_status_histories`;
DROP TABLE IF EXISTS `application_match_results`;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE `application_match_results` (
  `application_id` BIGINT NOT NULL,
  `overall_score` DECIMAL(5,2) NOT NULL,
  `skills_score` DECIMAL(5,2) NOT NULL,
  `experience_score` DECIMAL(5,2) NOT NULL,
  `education_score` DECIMAL(5,2) NOT NULL,
  `match_category` VARCHAR(20) NOT NULL,
  `matched_skills` JSON NOT NULL,
  `missing_skills` JSON NOT NULL,
  `explanation` JSON NOT NULL,
  `source_hash` VARCHAR(64) NOT NULL,
  `config_version` BIGINT NOT NULL,
  `calculated_at` DATETIME NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  PRIMARY KEY (`application_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `application_status_histories` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `application_id` BIGINT NOT NULL,
  `from_status` VARCHAR(20) NOT NULL,
  `to_status` VARCHAR(20) NOT NULL,
  `changed_by` BIGINT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `applications` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `candidate_id` BIGINT NOT NULL,
  `job_id` BIGINT NOT NULL,
  `resume_id` BIGINT NOT NULL,
  `status` VARCHAR(20) DEFAULT 'PENDING' NOT NULL,
  `version` BIGINT DEFAULT 0 NOT NULL,
  `reviewed_by` BIGINT,
  `reviewed_at` DATETIME,
  PRIMARY KEY (`id`),
  CONSTRAINT `uc_applications_job_candidate` UNIQUE (`job_id`, `candidate_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `audit_logs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `actor_id` BIGINT,
  `actor_type` VARCHAR(20) NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(50) NOT NULL,
  `entity_id` BIGINT NOT NULL,
  `before_state` JSON,
  `after_state` JSON,
  `metadata` JSON NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `job_embeddings` (
  `job_id` BIGINT NOT NULL,
  `content_hash` VARCHAR(64) NOT NULL,
  `provider` VARCHAR(50) NOT NULL,
  `model` VARCHAR(100) NOT NULL,
  `dimensions` INT NOT NULL,
  `embedding` TEXT NOT NULL COMMENT 'PostgreSQL pgvector VECTOR(768)',
  `embedded_at` DATETIME NOT NULL,
  PRIMARY KEY (`job_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `job_matching_configs` (
  `job_id` BIGINT NOT NULL,
  `skills_weight` DECIMAL(5,2) DEFAULT 50.00 NOT NULL,
  `experience_weight` DECIMAL(5,2) DEFAULT 35.00 NOT NULL,
  `education_weight` DECIMAL(5,2) DEFAULT 15.00 NOT NULL,
  `strong_threshold` DECIMAL(5,2) DEFAULT 70.00 NOT NULL,
  `potential_threshold` DECIMAL(5,2) DEFAULT 50.00 NOT NULL,
  `version` BIGINT DEFAULT 0 NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  PRIMARY KEY (`job_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `jobs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `hr_id` BIGINT NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` text,
  `requirements` text,
  `benefits` text,
  `location` VARCHAR(255),
  `deadline` date,
  `job_status` VARCHAR(20) DEFAULT 'DRAFT' NOT NULL,
  `version` BIGINT DEFAULT 0 NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `matching_recalculation_jobs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `job_id` BIGINT NOT NULL,
  `requested_by` BIGINT NOT NULL,
  `job_status` VARCHAR(20) DEFAULT 'QUEUED' NOT NULL,
  `eligible_application_count` INT,
  `recalculated_count` INT,
  `started_at` DATETIME,
  `completed_at` DATETIME,
  `error_code` VARCHAR(100),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `parsed_resume_embeddings` (
  `parsed_resume_id` BIGINT NOT NULL,
  `content_hash` VARCHAR(64) NOT NULL,
  `provider` VARCHAR(50) NOT NULL,
  `model` VARCHAR(100) NOT NULL,
  `dimensions` INT NOT NULL,
  `embedding` TEXT NOT NULL COMMENT 'PostgreSQL pgvector VECTOR(768)',
  `embedded_at` DATETIME NOT NULL,
  PRIMARY KEY (`parsed_resume_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `parsed_resumes` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `resume_id` BIGINT NOT NULL,
  `full_name` VARCHAR(255),
  `email` VARCHAR(255),
  `phone_number` VARCHAR(20),
  `summary` text,
  `skills` JSON,
  `experiences` JSON,
  `educations` JSON,
  `raw_text` text NOT NULL,
  `review_status` VARCHAR(20) DEFAULT 'PENDING_REVIEW' NOT NULL,
  `reviewed_by` BIGINT,
  `reviewed_at` DATETIME,
  `extraction_result` JSON,
  `extraction_provider` VARCHAR(50),
  `extraction_model` VARCHAR(100),
  `prompt_version` VARCHAR(64),
  `extracted_at` DATETIME,
  `version` BIGINT DEFAULT 0 NOT NULL,
  `source_parse_job_id` BIGINT,
  PRIMARY KEY (`id`),
  CONSTRAINT `uc_parsed_resumes_resume` UNIQUE (`resume_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `resume_parse_jobs` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `resume_id` BIGINT NOT NULL,
  `requested_by` BIGINT,
  `attempt_number` INT NOT NULL,
  `job_status` VARCHAR(20) DEFAULT 'QUEUED' NOT NULL,
  `ai_provider` VARCHAR(50) NOT NULL,
  `ai_model` VARCHAR(100) NOT NULL,
  `prompt_version` VARCHAR(64) NOT NULL,
  `provider_request_id` VARCHAR(255),
  `input_tokens` INT,
  `output_tokens` INT,
  `total_tokens` INT,
  `started_at` DATETIME,
  `completed_at` DATETIME,
  `error_code` VARCHAR(100),
  PRIMARY KEY (`id`),
  CONSTRAINT `uc_resume_parse_jobs_id_resume` UNIQUE (`id`, `resume_id`),
  CONSTRAINT `uc_resume_parse_jobs_resume_attempt` UNIQUE (`resume_id`, `attempt_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `resumes` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `candidate_id` BIGINT NOT NULL,
  `file_path` VARCHAR(255) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `file_type` VARCHAR(20) NOT NULL,
  `file_size` BIGINT NOT NULL,
  `parsing_status` VARCHAR(20) DEFAULT 'PENDING' NOT NULL,
  `parsing_error` text,
  `deleted_at` DATETIME,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `user_profiles` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `user_id` BIGINT NOT NULL,
  `full_name` VARCHAR(255),
  `phone_number` VARCHAR(255),
  `location` VARCHAR(255),
  `personal_link` VARCHAR(255),
  PRIMARY KEY (`id`),
  CONSTRAINT `uc_user_profiles_user` UNIQUE (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `users` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
  `email` VARCHAR(255) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(20) NOT NULL,
  `is_active` BOOLEAN DEFAULT true NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `uc_users_email` UNIQUE (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE `application_match_results` ADD CONSTRAINT `fk_application_match_results_on_application` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE CASCADE;
ALTER TABLE `application_status_histories` ADD CONSTRAINT `fk_application_status_histories_on_application` FOREIGN KEY (`application_id`) REFERENCES `applications` (`id`) ON DELETE RESTRICT;
ALTER TABLE `application_status_histories` ADD CONSTRAINT `fk_application_status_histories_on_changed_by` FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT;
ALTER TABLE `applications` ADD CONSTRAINT `fk_applications_on_candidate` FOREIGN KEY (`candidate_id`) REFERENCES `users` (`id`);
ALTER TABLE `applications` ADD CONSTRAINT `fk_applications_on_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`);
ALTER TABLE `applications` ADD CONSTRAINT `fk_applications_on_resume` FOREIGN KEY (`resume_id`) REFERENCES `resumes` (`id`);
ALTER TABLE `applications` ADD CONSTRAINT `fk_applications_on_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`);
ALTER TABLE `audit_logs` ADD CONSTRAINT `fk_audit_logs_on_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT;
ALTER TABLE `job_embeddings` ADD CONSTRAINT `fk_job_embeddings_on_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`) ON DELETE CASCADE;
ALTER TABLE `job_matching_configs` ADD CONSTRAINT `fk_job_matching_configs_on_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`) ON DELETE CASCADE;
ALTER TABLE `jobs` ADD CONSTRAINT `fk_jobs_on_hr` FOREIGN KEY (`hr_id`) REFERENCES `users` (`id`);
ALTER TABLE `matching_recalculation_jobs` ADD CONSTRAINT `fk_matching_recalculation_jobs_job` FOREIGN KEY (`job_id`) REFERENCES `jobs` (`id`) ON DELETE CASCADE;
ALTER TABLE `matching_recalculation_jobs` ADD CONSTRAINT `fk_matching_recalculation_jobs_requested_by` FOREIGN KEY (`requested_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT;
ALTER TABLE `parsed_resume_embeddings` ADD CONSTRAINT `fk_parsed_resume_embeddings_on_parsed_resume` FOREIGN KEY (`parsed_resume_id`) REFERENCES `parsed_resumes` (`id`) ON DELETE CASCADE;
ALTER TABLE `parsed_resumes` ADD CONSTRAINT `fk_parsed_resumes_on_resume` FOREIGN KEY (`resume_id`) REFERENCES `resumes` (`id`);
ALTER TABLE `parsed_resumes` ADD CONSTRAINT `fk_parsed_resumes_on_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`);
ALTER TABLE `parsed_resumes` ADD CONSTRAINT `fk_parsed_resumes_on_source_parse_job` FOREIGN KEY (`source_parse_job_id`, `resume_id`) REFERENCES `resume_parse_jobs` (`id`, `resume_id`) ON DELETE RESTRICT;
ALTER TABLE `resume_parse_jobs` ADD CONSTRAINT `fk_resume_parse_jobs_on_requested_by` FOREIGN KEY (`requested_by`) REFERENCES `users` (`id`) ON DELETE RESTRICT;
ALTER TABLE `resume_parse_jobs` ADD CONSTRAINT `fk_resume_parse_jobs_on_resume` FOREIGN KEY (`resume_id`) REFERENCES `resumes` (`id`) ON DELETE RESTRICT;
ALTER TABLE `resumes` ADD CONSTRAINT `fk_resumes_on_candidate` FOREIGN KEY (`candidate_id`) REFERENCES `users` (`id`);
ALTER TABLE `user_profiles` ADD CONSTRAINT `fk_user_profiles_on_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);
