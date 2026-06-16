import mysql from "mysql2/promise";
import { Team, Match, Bet, User } from "./types";

interface EmailLog {
  id: string;
  to: string;
  subject: string;
  content: string;
  sentAt: string;
}

let pool: mysql.Pool | null = null;
let useMySQL = false;

// Tenta configurar a conexão apenas se envs básicas do MySQL estiverem presentes
const host = process.env.MYSQL_HOST || process.env.DB_HOST;
const user = process.env.MYSQL_USER || process.env.DB_USER;
const password = process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD;
const database = process.env.MYSQL_DATABASE || process.env.DB_DATABASE || process.env.DB_NAME;
const port = parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306", 10);

if (host && user && database) {
  try {
    pool = mysql.createPool({
      host,
      user,
      password,
      database,
      port,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    useMySQL = true;
    console.log("MySQL: Pool de conexões configurado para " + host);
  } catch (err) {
    console.error("MySQL: Falha ao inicializar o Pool de conexões:", err);
  }
} else {
  console.log("MySQL: Variáveis de conexão ausentes. Executando em modo Arquivo JSON local.");
}

export function isMySQLActive(): boolean {
  return useMySQL && pool !== null;
}

// Inicializa tabelas e sincroniza os dados
export async function initMySQLAndSync(localDb: {
  teams: Team[];
  matches: Match[];
  users: User[];
  bets: Bet[];
  emailLogs: EmailLog[];
}) {
  if (!pool) return;

  try {
    // 1. Criar Tabelas se não existirem
    console.log("MySQL: Verificando integridade das tabelas...");
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS teams (
        id VARCHAR(10) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        code VARCHAR(10),
        flag VARCHAR(20),
        group_char VARCHAR(2),
        fifaRanking INT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS matches (
        id VARCHAR(50) PRIMARY KEY,
        homeTeam VARCHAR(100) NOT NULL,
        awayTeam VARCHAR(100) NOT NULL,
        homeScore INT NULL,
        awayScore INT NULL,
        date VARCHAR(20),
        group_char VARCHAR(10),
        stage VARCHAR(30) NOT NULL,
        finished TINYINT(1) DEFAULT 0,
        winner VARCHAR(10) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(50) PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        phone VARCHAR(20) UNIQUE NOT NULL,
        points INT DEFAULT 0,
        exactScores INT DEFAULT 0,
        correctWinners INT DEFAULT 0,
        pixConfirmed TINYINT(1) DEFAULT 0,
        emailSent TINYINT(1) DEFAULT 0,
        isAdmin TINYINT(1) DEFAULT 0,
        championPick VARCHAR(20) NULL DEFAULT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    // Adiciona coluna para bancos existentes que ainda não têm championPick (ignora se já existir)
    await pool.query(
      "ALTER TABLE users ADD COLUMN championPick VARCHAR(20) NULL DEFAULT NULL"
    ).catch(() => {});

    await pool.query(`
      CREATE TABLE IF NOT EXISTS bets (
        id VARCHAR(100) PRIMARY KEY,
        userId VARCHAR(50) NOT NULL,
        matchId VARCHAR(50) NOT NULL,
        winner VARCHAR(10),
        homeScore INT,
        awayScore INT,
        pointsEarned INT NULL,
        INDEX (userId),
        INDEX (matchId),
        FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (matchId) REFERENCES matches(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS email_logs (
        id VARCHAR(50) PRIMARY KEY,
        to_email VARCHAR(150) NOT NULL,
        subject VARCHAR(255),
        content TEXT,
        sentAt VARCHAR(50)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 2. Seeding Se Necessário (Se a tabela de times estiver vazia)
    const [teamRows]: any = await pool.query("SELECT COUNT(*) as count FROM teams");
    const count = teamRows[0]?.count || 0;

    if (count === 0) {
      console.log("MySQL: Banco de dados parece vazio. Realizando seeding inicial...");

      // Inserir Seleções
      for (const t of localDb.teams) {
        await pool.query(
          "INSERT INTO teams (id, name, code, flag, group_char, fifaRanking) VALUES (?, ?, ?, ?, ?, ?)",
          [t.id, t.name, t.code, t.flag, t.group, t.fifaRanking]
        );
      }

      // Inserir Partidas
      for (const m of localDb.matches) {
        await pool.query(
          "INSERT INTO matches (id, homeTeam, awayTeam, homeScore, awayScore, date, group_char, stage, finished, winner) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
          [m.id, m.homeTeam, m.awayTeam, m.homeScore ?? null, m.awayScore ?? null, m.date, m.group ?? null, m.stage, m.finished ? 1 : 0, m.winner ?? null]
        );
      }

      // Inserir Usuários Iniciais
      for (const u of localDb.users) {
        await pool.query(
          "INSERT INTO users (id, name, phone, points, exactScores, correctWinners, pixConfirmed, emailSent, isAdmin) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          [u.id, u.name, u.phone, u.points, u.exactScores ?? 0, u.correctWinners ?? 0, u.pixConfirmed ? 1 : 0, u.emailSent ? 1 : 0, u.isAdmin ? 1 : 0]
        );
      }

      // Inserir Palpites Iniciais
      for (const b of localDb.bets) {
        await pool.query(
          "INSERT INTO bets (id, userId, matchId, winner, homeScore, awayScore, pointsEarned) VALUES (?, ?, ?, ?, ?, ?, ?)",
          [b.id, b.userId, b.matchId, b.winner, b.homeScore, b.awayScore, b.pointsEarned ?? null]
        );
      }

      // Inserir log inicial
      for (const e of localDb.emailLogs) {
        await pool.query(
          "INSERT INTO email_logs (id, to_email, subject, content, sentAt) VALUES (?, ?, ?, ?, ?)",
          [e.id, e.to, e.subject, e.content, e.sentAt]
        );
      }

      console.log("MySQL: Seeding concluído.");
    } else {
      console.log("MySQL: Sincronizando dados existentes do MySQL para a memória...");
      
      // Carregar os dados reais do MySQL para o banco em memória
      const [teams]: any = await pool.query("SELECT * FROM teams");
      localDb.teams = teams.map((t: any) => ({
        id: t.id,
        name: t.name,
        code: t.code,
        flag: t.flag,
        group: t.group_char,
        fifaRanking: t.fifaRanking
      }));

      const [matches]: any = await pool.query("SELECT * FROM matches");
      localDb.matches = matches.map((m: any) => ({
        id: m.id,
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        homeScore: m.homeScore !== null ? m.homeScore : undefined,
        awayScore: m.awayScore !== null ? m.awayScore : undefined,
        date: m.date,
        time: m.time !== null ? m.time : undefined,
        group: m.group_char !== null ? m.group_char : undefined,
        stage: m.stage,
        finished: m.finished === 1,
        winner: m.winner !== null ? m.winner : undefined
      }));

      // Garante que a coluna accessCode existe antes de ler
      await pool.query("ALTER TABLE users ADD COLUMN accessCode VARCHAR(4) NULL DEFAULT NULL").catch(() => {});

      const [users]: any = await pool.query("SELECT * FROM users");
      localDb.users = users.map((u: any) => ({
        id: u.id,
        name: u.name,
        phone: u.phone,
        accessCode: u.accessCode || undefined,
        points: u.points,
        exactScores: u.exactScores,
        correctWinners: u.correctWinners,
        pixConfirmed: u.pixConfirmed === 1,
        emailSent: u.emailSent === 1,
        isAdmin: u.isAdmin === 1,
        championPick: u.championPick || undefined
      }));

      const [bets]: any = await pool.query("SELECT * FROM bets");
      localDb.bets = bets.map((b: any) => ({
        id: b.id,
        userId: b.userId,
        matchId: b.matchId,
        winner: b.winner,
        homeScore: b.homeScore,
        awayScore: b.awayScore,
        pointsEarned: b.pointsEarned !== null ? b.pointsEarned : undefined
      }));

      const [emailLogs]: any = await pool.query("SELECT * FROM email_logs");
      localDb.emailLogs = emailLogs.map((e: any) => ({
        id: e.id,
        to: e.to_email,
        subject: e.subject,
        content: e.content,
        sentAt: e.sentAt
      }));

      console.log(`MySQL: Sincronização concluída (${localDb.users.length} usuários, ${localDb.bets.length} palpites).`);
    }

  } catch (err) {
    console.error("MySQL: Erro durante inicialização e sincronização:", err);
    useMySQL = false; // Desativa se deu erro sério
  }
}

// Funções de escrita assíncronas para MySQL
export async function asyncSaveUser(u: User) {
  if (!pool || !useMySQL) return;
  try {
    await pool.query(
      `INSERT INTO users (id, name, phone, accessCode, points, exactScores, correctWinners, pixConfirmed, emailSent, isAdmin, championPick)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name=VALUES(name), phone=VALUES(phone), accessCode=VALUES(accessCode), points=VALUES(points),
         exactScores=VALUES(exactScores), correctWinners=VALUES(correctWinners),
         pixConfirmed=VALUES(pixConfirmed), emailSent=VALUES(emailSent), isAdmin=VALUES(isAdmin),
         championPick=VALUES(championPick)`,
      [u.id, u.name, u.phone, u.accessCode ?? null, u.points, u.exactScores ?? 0, u.correctWinners ?? 0, u.pixConfirmed ? 1 : 0, u.emailSent ? 1 : 0, u.isAdmin ? 1 : 0, u.championPick ?? null]
    );
  } catch (e) {
    console.error("MySQL: Erro ao salvar usuário:", e);
  }
}

export async function asyncSaveBet(b: Bet) {
  if (!pool || !useMySQL) return;
  try {
    await pool.query(
      `INSERT INTO bets (id, userId, matchId, winner, homeScore, awayScore, pointsEarned) 
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE 
         winner=VALUES(winner), homeScore=VALUES(homeScore), awayScore=VALUES(awayScore), pointsEarned=VALUES(pointsEarned)`,
      [b.id, b.userId, b.matchId, b.winner, b.homeScore ?? null, b.awayScore ?? null, b.pointsEarned ?? null]
    );
  } catch (e) {
    console.error("MySQL: Erro ao salvar palpite:", e);
  }
}

export async function asyncSaveMatch(m: Match) {
  if (!pool || !useMySQL) return;
  try {
    await pool.query(
      `INSERT INTO matches (id, homeTeam, awayTeam, homeScore, awayScore, date, group_char, stage, finished, winner) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE 
         homeScore=VALUES(homeScore), awayScore=VALUES(awayScore), finished=VALUES(finished), winner=VALUES(winner),
         homeTeam=VALUES(homeTeam), awayTeam=VALUES(awayTeam), date=VALUES(date), stage=VALUES(stage)`,
      [m.id, m.homeTeam, m.awayTeam, m.homeScore ?? null, m.awayScore ?? null, m.date, m.group ?? null, m.stage, m.finished ? 1 : 0, m.winner ?? null]
    );
  } catch (e) {
    console.error("MySQL: Erro ao salvar partida:", e);
  }
}

export async function deleteUserFromMySQL(userId: string): Promise<void> {
  if (!pool || !useMySQL) return;
  // Bets have ON DELETE CASCADE, but we delete explicitly for safety
  await pool.query("DELETE FROM bets WHERE userId = ?", [userId]);
  await pool.query("DELETE FROM users WHERE id = ?", [userId]);
}

export async function asyncSaveEmailLog(e: EmailLog) {
  if (!pool || !useMySQL) return;
  try {
    await pool.query(
      `INSERT INTO email_logs (id, to_email, subject, content, sentAt) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE to_email=VALUES(to_email), subject=VALUES(subject), content=VALUES(content), sentAt=VALUES(sentAt)`,
      [e.id, e.to, e.subject, e.content, e.sentAt]
    );
  } catch (err) {
    console.error("MySQL: Erro ao salvar email log:", err);
  }
}
