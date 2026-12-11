-- Account foundation, not deployed. MySQL 8 / MariaDB compatibility must be tested on actual host.
-- Private database only; no credentials or real data in Git.
CREATE TABLE academy_users (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 first_name VARCHAR(80) NOT NULL,
 last_name VARCHAR(80) NOT NULL,
 phone_e164 VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
 phone_verified_at DATETIME NOT NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 disabled_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Short-lived verification challenge; keyed MAC with server-only key, never plain code.
CREATE TABLE academy_phone_challenges (
 challenge_id BINARY(16) NOT NULL PRIMARY KEY,
 phone_e164 VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 code_mac BINARY(32) NOT NULL,
 purpose ENUM('register','login','reauth') NOT NULL,
 expires_at DATETIME NOT NULL,
 failed_attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
 consumed_at DATETIME NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX (phone_e164, created_at),
 INDEX (expires_at)
) ENGINE=InnoDB;
CREATE TABLE academy_lessons (
 id VARCHAR(64) CHARACTER SET ascii NOT NULL PRIMARY KEY,
 course_id VARCHAR(64) CHARACTER SET ascii NOT NULL,
 revision INT UNSIGNED NOT NULL,
 question_count SMALLINT UNSIGNED NOT NULL,
 published BOOLEAN NOT NULL DEFAULT FALSE
) ENGINE=InnoDB;
CREATE TABLE academy_progress (
 user_id BIGINT UNSIGNED NOT NULL,
 lesson_id VARCHAR(64) CHARACTER SET ascii NOT NULL,
 revision INT UNSIGNED NOT NULL,
 best_correct SMALLINT UNSIGNED NOT NULL DEFAULT 0,
 attempts INT UNSIGNED NOT NULL DEFAULT 0,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 PRIMARY KEY(user_id, lesson_id, revision),
 FOREIGN KEY(user_id) REFERENCES academy_users(id) ON DELETE CASCADE,
 FOREIGN KEY(lesson_id) REFERENCES academy_lessons(id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE academy_notice_consent (
 user_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
 opted_in BOOLEAN NOT NULL DEFAULT FALSE,
 consent_version VARCHAR(24) NOT NULL,
 changed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY(user_id) REFERENCES academy_users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
-- Server-side authentication and grading only after security review. No public ranking or inference of beliefs.
