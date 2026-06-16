-- -------------------------------------------------------------
-- SCRIPT DE CRIAÇÃO DAS TABELAS - BOLÃO COPA DO MUNDO 2026
-- -------------------------------------------------------------

-- NOTA: O aplicativo já executa este script automaticamente na
-- primeira inicialização se as tabelas não existirem. Mas caso
-- prefira fazer manualmente pelo phpMyAdmin, use os comandos abaixo:

CREATE TABLE IF NOT EXISTS `teams` (
  `id` VARCHAR(10) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `code` VARCHAR(10) NULL,
  `flag` VARCHAR(20) NULL,
  `group_char` VARCHAR(2) NULL,
  `fifaRanking` INT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `matches` (
  `id` VARCHAR(50) NOT NULL,
  `homeTeam` VARCHAR(100) NOT NULL,
  `awayTeam` VARCHAR(100) NOT NULL,
  `homeScore` INT NULL,
  `awayScore` INT NULL,
  `date` VARCHAR(20) NULL,
  `group_char` VARCHAR(10) NULL,
  `stage` VARCHAR(30) NOT NULL,
  `finished` TINYINT(1) DEFAULT 0,
  `winner` VARCHAR(10) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(50) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `points` INT DEFAULT 0,
  `exactScores` INT DEFAULT 0,
  `correctWinners` INT DEFAULT 0,
  `pixConfirmed` TINYINT(1) DEFAULT 0,
  `emailSent` TINYINT(1) DEFAULT 0,
  `isAdmin` TINYINT(1) DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_phone_unique` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `bets` (
  `id` VARCHAR(100) NOT NULL,
  `userId` VARCHAR(50) NOT NULL,
  `matchId` VARCHAR(50) NOT NULL,
  `winner` VARCHAR(10) NULL,
  `homeScore` INT NULL,
  `awayScore` INT NULL,
  `pointsEarned` INT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_bets_userId` (`userId`),
  KEY `idx_bets_matchId` (`matchId`),
  CONSTRAINT `fk_bets_user` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_bets_match` FOREIGN KEY (`matchId`) REFERENCES `matches` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `email_logs` (
  `id` VARCHAR(50) NOT NULL,
  `to_email` VARCHAR(150) NOT NULL,
  `subject` VARCHAR(255) NULL,
  `content` TEXT NULL,
  `sentAt` VARCHAR(50) NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
