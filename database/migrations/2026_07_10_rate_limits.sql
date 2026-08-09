-- Migration: create rate_limits table used by OTP send/verify throttling
-- Run this on the production database.

CREATE TABLE IF NOT EXISTS rate_limits (
    id          INT UNSIGNED     AUTO_INCREMENT PRIMARY KEY,
    identifier  VARCHAR(255)     NOT NULL,
    action      VARCHAR(80)      NOT NULL,
    attempts    INT UNSIGNED     NOT NULL DEFAULT 1,
    first_attempt TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_attempt  TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_rate_limits_ident_action (identifier, action),
    INDEX idx_rate_limits_last_attempt (last_attempt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
