-- Account foundation, not deployed. MySQL 8 / MariaDB compatibility must be tested on actual host.
-- Private database only; no credentials or real data in Git.
CREATE TABLE academy_users (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 username VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL UNIQUE,
 display_name VARCHAR(80) NOT NULL,
 password_hash VARCHAR(255) NOT NULL,
 email VARCHAR(254) NULL UNIQUE,
 email_verified_at DATETIME NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 disabled_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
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
