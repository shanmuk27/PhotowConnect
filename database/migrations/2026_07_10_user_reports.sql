CREATE TABLE IF NOT EXISTS user_reports (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    reporter_user_id INT UNSIGNED NOT NULL,
    reporter_role ENUM('client','taker','user') NOT NULL,
    reporter_id INT UNSIGNED NOT NULL,
    target_role ENUM('client','taker') NOT NULL,
    target_id INT UNSIGNED NOT NULL,
    reason VARCHAR(500) NOT NULL,
    details TEXT DEFAULT NULL,
    context_type VARCHAR(40) DEFAULT NULL,
    context_id INT UNSIGNED DEFAULT NULL,
    status ENUM('open','reviewing','resolved','dismissed') NOT NULL DEFAULT 'open',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_reports_target(target_role, target_id, status, created_at),
    INDEX idx_user_reports_reporter(reporter_user_id, created_at),
    INDEX idx_user_reports_status(status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
