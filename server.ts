import "dotenv/config";
import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { Team, Match, Bet, User } from "./src/types";
import nodemailer from "nodemailer";
import { isMySQLActive, initMySQLAndSync, asyncSaveUser, asyncSaveBet, asyncSaveMatch, asyncSaveEmailLog, deleteUserFromMySQL } from "./src/mysql_db";

// Caminho do banco persistido localmente em arquivo para não perder as simulações
const DB_FILE = path.join(process.cwd(), "server_db.json");

// Lista estática de Seleções Qualificadas para a Copa 2026 (48 seleções)
const INITIAL_TEAMS: Team[] = [
  // Grupo A
  { id: "CAN", name: "Canadá", code: "CA", flag: "🇨🇦", group: "A", fifaRanking: 40 },
  { id: "COL", name: "Colômbia", code: "CO", flag: "🇨🇴", group: "A", fifaRanking: 12 },
  { id: "AUT", name: "Áustria", code: "AT", flag: "🇦🇹", group: "A", fifaRanking: 22 },
  { id: "AUS", name: "Austrália", code: "AU", flag: "🇦🇺", group: "A", fifaRanking: 24 },
  
  // Grupo B
  { id: "USA", name: "Estados Unidos", code: "US", flag: "🇺🇸", group: "B", fifaRanking: 16 },
  { id: "ITA", name: "Itália", code: "IT", flag: "🇮🇹", group: "B", fifaRanking: 10 },
  { id: "CMR", name: "Camarões", code: "CM", flag: "🇨🇲", group: "B", fifaRanking: 51 },
  { id: "IRQ", name: "Iraque", code: "IQ", flag: "🇮🇶", group: "B", fifaRanking: 58 },

  // Grupo C
  { id: "MEX", name: "México", code: "MX", flag: "🇲🇽", group: "C", fifaRanking: 15 },
  { id: "POR", name: "Portugal", code: "PT", flag: "🇵🇹", group: "C", fifaRanking: 7 },
  { id: "SEN", name: "Senegal", code: "SN", flag: "🇸🇳", group: "C", fifaRanking: 18 },
  { id: "UZB", name: "Uzbequistão", code: "UZ", flag: "🇺🇿", group: "C", fifaRanking: 64 },

  // Grupo D
  { id: "BRA", name: "Brasil", code: "BR", flag: "🇧🇷", group: "D", fifaRanking: 5 },
  { id: "POL", name: "Polônia", code: "PL", flag: "🇵🇱", group: "D", fifaRanking: 28 },
  { id: "ALG", name: "Argélia", code: "DZ", flag: "🇩🇿", group: "D", fifaRanking: 43 },
  { id: "HON", name: "Honduras", code: "HN", flag: "🇭🇳", group: "D", fifaRanking: 78 },

  // Grupo E
  { id: "ARG", name: "Argentina", code: "AR", flag: "🇦🇷", group: "E", fifaRanking: 1 },
  { id: "SWE", name: "Suécia", code: "SE", flag: "🇸🇪", group: "E", fifaRanking: 25 },
  { id: "EGY", name: "Egito", code: "EG", flag: "🇪🇬", group: "E", fifaRanking: 36 },
  { id: "KSA", name: "Arábia Saudita", code: "SA", flag: "🇸🇦", group: "E", fifaRanking: 53 },

  // Grupo F
  { id: "FRA", name: "França", code: "FR", flag: "🇫🇷", group: "F", fifaRanking: 2 },
  { id: "URU", name: "Uruguai", code: "UY", flag: "🇺🇾", group: "F", fifaRanking: 11 },
  { id: "NGA", name: "Nigéria", code: "NG", flag: "🇳🇬", group: "F", fifaRanking: 30 },
  { id: "JAM", name: "Jamaica", code: "JM", flag: "🇯🇲", group: "F", fifaRanking: 55 },

  // Grupo G
  { id: "ESP", name: "Espanha", code: "ES", flag: "🇪🇸", group: "G", fifaRanking: 3 },
  { id: "ECU", name: "Equador", code: "EC", flag: "🇪🇨", group: "G", fifaRanking: 31 },
  { id: "TUN", name: "Tunísia", code: "TN", flag: "🇹🇳", group: "G", fifaRanking: 41 },
  { id: "CRC", name: "Costa Rica", code: "CR", flag: "🇨🇷", group: "G", fifaRanking: 52 },

  // Grupo H
  { id: "ENG", name: "Inglaterra", code: "GB", flag: "🏴󠁧󠁢󠁥󠁮󠁧󠁿", group: "H", fifaRanking: 4 },
  { id: "CHI", name: "Chile", code: "CL", flag: "🇨🇱", group: "H", fifaRanking: 42 },
  { id: "GHA", name: "Gana", code: "GH", flag: "🇬🇭", group: "H", fifaRanking: 60 },
  { id: "PAN", name: "Panamá", code: "PA", flag: "🇵🇦", group: "H", fifaRanking: 45 },

  // Grupo I
  { id: "BEL", name: "Bélgica", code: "BE", flag: "🇧🇪", group: "I", fifaRanking: 8 },
  { id: "PER", name: "Peru", code: "PE", flag: "🇵🇪", group: "I", fifaRanking: 32 },
  { id: "CIV", name: "Costa do Marfim", code: "CI", flag: "🇨🇮", group: "I", fifaRanking: 38 },
  { id: "IRN", name: "Irã", code: "IR", flag: "🇮🇷", group: "I", fifaRanking: 20 },

  // Grupo J
  { id: "GER", name: "Alemanha", code: "DE", flag: "🇩🇪", group: "J", fifaRanking: 9 },
  { id: "SUI", name: "Suíça", code: "CH", flag: "🇨🇭", group: "J", fifaRanking: 19 },
  { id: "RSA", name: "África do Sul", code: "ZA", flag: "🇿🇦", group: "J", fifaRanking: 59 },
  { id: "NZL", name: "Nova Zelândia", code: "NZ", flag: "🇳🇿", group: "J", fifaRanking: 74 },

  // Grupo K
  { id: "NED", name: "Holanda", code: "NL", flag: "🇳🇱", group: "K", fifaRanking: 6 },
  { id: "DEN", name: "Dinamarca", code: "DK", flag: "🇩🇰", group: "K", fifaRanking: 21 },
  { id: "UKR", name: "Ucrânia", code: "UA", flag: "🇺🇦", group: "K", fifaRanking: 26 },
  { id: "TUR", name: "Turquia", code: "TR", flag: "🇹🇷", group: "K", fifaRanking: 35 },

  // Grupo L
  { id: "CRO", name: "Croácia", code: "HR", flag: "🇭🇷", group: "L", fifaRanking: 13 },
  { id: "MAR", name: "Marrocos", code: "MA", flag: "🇲🇦", group: "L", fifaRanking: 14 },
  { id: "KOR", name: "Coreia do Sul", code: "KR", flag: "🇰🇷", group: "L", fifaRanking: 23 },
  { id: "PAR", name: "Paraguai", code: "PY", flag: "🇵🇾", group: "L", fifaRanking: 56 }
];

// Partidas Iniciais (Grupo + mata-mata)
const INITIAL_MATCHES: Match[] = [
  // Jogos que já aconteceram (Estamos em 14 de Junho de 2026)
  { id: "m1", homeTeam: "Canadá", awayTeam: "Colômbia", homeScore: 1, awayScore: 2, date: "2026-06-11", group: "A", stage: "group", finished: true, winner: "away" },
  { id: "m2", homeTeam: "Áustria", awayTeam: "Austrália", homeScore: 2, awayScore: 0, date: "2026-06-11", group: "A", stage: "group", finished: true, winner: "home" },
  { id: "m3", homeTeam: "Estados Unidos", awayTeam: "Itália", homeScore: 1, awayScore: 1, date: "2026-06-12", group: "B", stage: "group", finished: true, winner: "draw" },
  { id: "m4", homeTeam: "Camarões", awayTeam: "Iraque", homeScore: 3, awayScore: 1, date: "2026-06-12", group: "B", stage: "group", finished: true, winner: "home" },
  { id: "m5", homeTeam: "México", awayTeam: "Portugal", homeScore: 0, awayScore: 2, date: "2026-06-13", group: "C", stage: "group", finished: true, winner: "away" },
  { id: "m6", homeTeam: "Senegal", awayTeam: "Uzbequistão", homeScore: 1, awayScore: 0, date: "2026-06-13", group: "C", stage: "group", finished: true, winner: "home" },
  { id: "m7", homeTeam: "Brasil", awayTeam: "Polônia", homeScore: 3, awayScore: 1, date: "2026-06-13", group: "D", stage: "group", finished: true, winner: "home" },
  
  // Jogos de Hoje (14 de Junho de 2026)
  { id: "m8", homeTeam: "França", awayTeam: "Uruguai", date: "2026-06-14", group: "F", stage: "group", finished: false },
  { id: "m9", homeTeam: "Argentina", awayTeam: "Suécia", date: "2026-06-14", group: "E", stage: "group", finished: false },
  { id: "m10", homeTeam: "Espanha", awayTeam: "Equador", date: "2026-06-14", group: "G", stage: "group", finished: false },

  // Jogos futuros (Rodadas da Fase de Grupos)
  { id: "m11", homeTeam: "Inglaterra", awayTeam: "Chile", date: "2026-06-15", group: "H", stage: "group", finished: false },
  { id: "m12", homeTeam: "Bélgica", awayTeam: "Peru", date: "2026-06-15", group: "I", stage: "group", finished: false },
  { id: "m13", homeTeam: "Alemanha", awayTeam: "Suíça", date: "2026-06-16", group: "J", stage: "group", finished: false },
  { id: "m14", homeTeam: "Holanda", awayTeam: "Dinamarca", date: "2026-06-16", group: "K", stage: "group", finished: false },
  { id: "m15", homeTeam: "Croácia", awayTeam: "Marrocos", date: "2026-06-17", group: "L", stage: "group", finished: false },
  
  // Rodada 2
  { id: "m16", homeTeam: "Canadá", awayTeam: "Áustria", date: "2026-06-18", group: "A", stage: "group", finished: false },
  { id: "m17", homeTeam: "Colômbia", awayTeam: "Austrália", date: "2026-06-18", group: "A", stage: "group", finished: false },
  { id: "m18", homeTeam: "Estados Unidos", awayTeam: "Camarões", date: "2026-06-19", group: "B", stage: "group", finished: false },
  { id: "m19", homeTeam: "Brasil", awayTeam: "Argélia", date: "2026-06-20", group: "D", stage: "group", finished: false },
  { id: "m20", homeTeam: "Alemanha", awayTeam: "Nova Zelândia", date: "2026-06-21", group: "J", stage: "group", finished: false },

  // 16-Avos de Final — 16 jogos (calendário oficial Copa 2026)
  // 28/Jun — RESULTADO REAL: Canadá 1×0 África do Sul
  { id: "ko_r32_1",  homeTeam: "África do Sul",           awayTeam: "Canadá",                     date: "2026-06-28", time: "16:00", stage: "r32", finished: true,  homeScore: 0, awayScore: 1, winner: "away" },
  // 29/Jun — RESULTADOS REAIS
  { id: "ko_r32_2",  homeTeam: "Brasil",                  awayTeam: "Japão",                      date: "2026-06-29", time: "14:00", stage: "r32", finished: true,  homeScore: 2, awayScore: 1, winner: "home" },
  { id: "ko_r32_3",  homeTeam: "Alemanha",                awayTeam: "Paraguai",                   date: "2026-06-29", time: "17:30", stage: "r32", finished: true,  homeScore: 1, awayScore: 1, winner: "away" }, // Paraguai vence 4-3 nos pênaltis
  { id: "ko_r32_4",  homeTeam: "Holanda",                 awayTeam: "Marrocos",                   date: "2026-06-29", time: "22:00", stage: "r32", finished: true,  homeScore: 1, awayScore: 1, winner: "away" }, // Marrocos vence 3-2 nos pênaltis
  // 30/Jun — RESULTADOS REAIS
  { id: "ko_r32_5",  homeTeam: "Costa do Marfim",         awayTeam: "Noruega",                    date: "2026-06-30", time: "14:00", stage: "r32", finished: true,  homeScore: 1, awayScore: 2, winner: "away" },
  { id: "ko_r32_6",  homeTeam: "França",                  awayTeam: "Suécia",                     date: "2026-06-30", time: "18:00", stage: "r32", finished: true,  homeScore: 3, awayScore: 0, winner: "home" },
  { id: "ko_r32_7",  homeTeam: "México",                  awayTeam: "Equador",                    date: "2026-06-30", time: "22:00", stage: "r32", finished: false },
  // 1/Jul
  { id: "ko_r32_8",  homeTeam: "Inglaterra",              awayTeam: "RD Congo",                   date: "2026-07-01", time: "13:00", stage: "r32", finished: false },
  { id: "ko_r32_9",  homeTeam: "Bélgica",                 awayTeam: "Senegal",                    date: "2026-07-01", time: "17:00", stage: "r32", finished: false },
  { id: "ko_r32_10", homeTeam: "Estados Unidos",          awayTeam: "Bósnia e Herzegovina",       date: "2026-07-01", time: "21:00", stage: "r32", finished: false },
  // 2/Jul
  { id: "ko_r32_11", homeTeam: "Espanha",                 awayTeam: "Áustria",                    date: "2026-07-02", time: "16:00", stage: "r32", finished: false },
  { id: "ko_r32_12", homeTeam: "Portugal",                awayTeam: "Croácia",                    date: "2026-07-02", time: "20:00", stage: "r32", finished: false },
  // 3/Jul
  { id: "ko_r32_13", homeTeam: "Suíça",                   awayTeam: "Argélia",                    date: "2026-07-03", time: "00:00", stage: "r32", finished: false },
  { id: "ko_r32_14", homeTeam: "Austrália",               awayTeam: "Egito",                      date: "2026-07-03", time: "15:00", stage: "r32", finished: false },
  { id: "ko_r32_15", homeTeam: "Argentina",               awayTeam: "Cabo Verde",                 date: "2026-07-03", time: "19:00", stage: "r32", finished: false },
  { id: "ko_r32_16", homeTeam: "Colômbia",                awayTeam: "Gana",                       date: "2026-07-03", time: "22:30", stage: "r32", finished: false },

  // Oitavas de Final — 8 jogos
  { id: "ko_r16_1", homeTeam: "Vencedor 32-1", awayTeam: "Vencedor 32-2",   date: "2026-07-04", time: "16:00", stage: "r16", finished: false },
  { id: "ko_r16_2", homeTeam: "Vencedor 32-3", awayTeam: "Vencedor 32-4",   date: "2026-07-04", time: "20:00", stage: "r16", finished: false },
  { id: "ko_r16_3", homeTeam: "Vencedor 32-5", awayTeam: "Vencedor 32-6",   date: "2026-07-05", time: "16:00", stage: "r16", finished: false },
  { id: "ko_r16_4", homeTeam: "Vencedor 32-7", awayTeam: "Vencedor 32-8",   date: "2026-07-05", time: "20:00", stage: "r16", finished: false },
  { id: "ko_r16_5", homeTeam: "Vencedor 32-9", awayTeam: "Vencedor 32-10",  date: "2026-07-06", time: "16:00", stage: "r16", finished: false },
  { id: "ko_r16_6", homeTeam: "Vencedor 32-11", awayTeam: "Vencedor 32-12", date: "2026-07-06", time: "20:00", stage: "r16", finished: false },
  { id: "ko_r16_7", homeTeam: "Vencedor 32-13", awayTeam: "Vencedor 32-14", date: "2026-07-07", time: "16:00", stage: "r16", finished: false },
  { id: "ko_r16_8", homeTeam: "Vencedor 32-15", awayTeam: "Vencedor 32-16", date: "2026-07-07", time: "20:00", stage: "r16", finished: false },

  // Quartas de Final — 4 jogos
  { id: "ko_qf_1", homeTeam: "Vencedor Oitavas 1", awayTeam: "Vencedor Oitavas 2", date: "2026-07-09", time: "16:00", stage: "qf", finished: false },
  { id: "ko_qf_2", homeTeam: "Vencedor Oitavas 3", awayTeam: "Vencedor Oitavas 4", date: "2026-07-09", time: "20:00", stage: "qf", finished: false },
  { id: "ko_qf_3", homeTeam: "Vencedor Oitavas 5", awayTeam: "Vencedor Oitavas 6", date: "2026-07-10", time: "20:00", stage: "qf", finished: false },
  { id: "ko_qf_4", homeTeam: "Vencedor Oitavas 7", awayTeam: "Vencedor Oitavas 8", date: "2026-07-11", time: "20:00", stage: "qf", finished: false },

  // Semifinais — 2 jogos
  { id: "ko_sf_1", homeTeam: "Vencedor Quartas 1", awayTeam: "Vencedor Quartas 2", date: "2026-07-14", time: "21:00", stage: "sf", finished: false },
  { id: "ko_sf_2", homeTeam: "Vencedor Quartas 3", awayTeam: "Vencedor Quartas 4", date: "2026-07-15", time: "21:00", stage: "sf", finished: false },

  // Disputa de 3º Lugar
  { id: "ko_third_place", homeTeam: "Perdedor Semifinal 1", awayTeam: "Perdedor Semifinal 2", date: "2026-07-18", time: "17:00", stage: "third_place", finished: false },

  // Grande Final
  { id: "ko_final", homeTeam: "Vencedor Semifinal 1", awayTeam: "Vencedor Semifinal 2", date: "2026-07-19", time: "17:00", stage: "final", finished: false }
];

// Clientes simulados com pontuação para tornar o painel realístico
const INITIAL_USERS: User[] = [
  { id: "u_admin_real", name: "Heliomar Alves (Admin)", phone: "64981770400", points: 500, pixConfirmed: true, emailSent: true, isAdmin: true },
  { id: "u_heliomar", name: "Heliomar Alves", phone: "37999999999", points: 450, pixConfirmed: true, emailSent: true, isAdmin: true },
  { id: "u_gabriel", name: "Gabriel Silva", phone: "11988887777", points: 400, pixConfirmed: true, emailSent: true },
  { id: "u_juliana", name: "Juliana Santos", phone: "21977776666", points: 300, pixConfirmed: true, emailSent: true },
  { id: "u_marcos", name: "Marcos Oliveira", phone: "31966665555", points: 250, pixConfirmed: true, emailSent: true },
  { id: "u_ana", name: "Ana Beatriz", phone: "81955554444", points: 200, pixConfirmed: true, emailSent: true },
  { id: "u_rodrigo", name: "Rodrigo Costa", phone: "19944443333", points: 150, pixConfirmed: true, emailSent: true },
  { id: "u_patricia", name: "Patrícia Lima", phone: "41933332222", points: 100, pixConfirmed: true, emailSent: true },
  { id: "u_lucas", name: "Lucas Rocha", phone: "51922221111", points: 50, pixConfirmed: false, emailSent: false },
  { id: "u_carla", name: "Carla Mendes", phone: "27911110000", points: 0, pixConfirmed: false, emailSent: false }
];

// Apostas simuladas para alimentar o algoritmo de ranking de apostas para os primeiros 7 jogos terminados
const generateMockBets = (users: User[]): Bet[] => {
  const bets: Bet[] = [];
  const finishedMatchIds = ["m1", "m2", "m3", "m4", "m5", "m6", "m7"];
  
  users.forEach(user => {
    // Adiciona palpites para os jogos finalizados
    finishedMatchIds.forEach((mId, index) => {
      // Simular palpites variados
      let vote: 'home' | 'away' | 'draw' = 'home';
      let hS = 2;
      let aS = 1;

      if (mId === "m1") { vote = 'away'; hS = 1; aS = 2; } // Acertou tudo
      else if (mId === "m2") { vote = 'home'; hS = 2; aS = 0; } // Acertou tudo
      else if (mId === "m3") { vote = 'draw'; hS = 1; aS = 1; } // Acertou tudo
      else if (mId === "m4") { vote = 'home'; hS = 2; aS = 1; } // Acertou vencedor apenas
      else if (mId === "m5") { vote = 'away'; hS = 0; aS = 2; } // Acertou tudo
      else if (mId === "m6") { vote = 'home'; hS = 1; aS = 0; } // Acertou tudo
      else if (mId === "m7") { vote = 'home'; hS = 3; aS = 1; } // Acertou tudo

      // Variabilidade de erros
      if (user.points < 150 && index % 2 === 0) {
        vote = 'away';
        hS = 0;
        aS = 3;
      }

      bets.push({
        id: `b_${user.id}_${mId}`,
        userId: user.id,
        matchId: mId,
        winner: vote,
        homeScore: hS,
        awayScore: aS,
        pointsEarned: 0 // Será calculado na inicialização
      });
    });

    // Adiciona palpites para os jogos de hoje
    ["m8", "m9", "m10"].forEach(mId => {
      bets.push({
        id: `b_${user.id}_${mId}`,
        userId: user.id,
        matchId: mId,
        winner: user.id === "u_heliomar" ? "home" : (Math.random() > 0.5 ? "home" : "away"),
        homeScore: Math.floor(Math.random() * 3),
        awayScore: Math.floor(Math.random() * 3)
      });
    });
  });

  return bets;
};

// Log de emails fictícios enviados para heliomaralves@msn.com
interface EmailLog {
  id: string;
  to: string;
  subject: string;
  content: string;
  sentAt: string;
}

// Estrutura do BD na memória que lê ou escreve para o DB_FILE
let db: {
  teams: Team[];
  matches: Match[];
  users: User[];
  bets: Bet[];
  emailLogs: EmailLog[];
} = {
  teams: INITIAL_TEAMS,
  matches: INITIAL_MATCHES,
  users: INITIAL_USERS,
  bets: [],
  emailLogs: []
};

// Inicializa ou Carrega do Arquivo JSON
function loadDatabase() {
  if (fs.existsSync(DB_FILE)) {
    try {
      const fileData = fs.readFileSync(DB_FILE, "utf-8");
      db = JSON.parse(fileData);
      console.log("Banco de dados carregado com sucesso do disco.");
    } catch (e) {
      console.error("Erro ao ler banco de dados do disco. Recriando...", e);
      initDatabase();
    }
  } else {
    initDatabase();
  }
}

function initDatabase() {
  db.teams = INITIAL_TEAMS;
  db.matches = INITIAL_MATCHES;
  db.users = INITIAL_USERS;
  db.bets = generateMockBets(INITIAL_USERS);
  db.emailLogs = [
    {
      id: "e_init",
      to: "heliomaralves@msn.com",
      subject: "Boas-vindas ao Sistema de Bolão 2026 Admin",
      content: "Olá Heliomar,\n\nO sistema do Bolão da Copa de 2026 foi iniciado e está em pleno funcionamento.\nPix cadastrado: heliomaralves@msn.com.\n\nAbraços,\nEquipe Copa 2026",
      sentAt: new Date().toLocaleString("pt-BR")
    }
  ];
  recalculateAllScores();
  saveDatabase();
}

function saveDatabase() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    
    // Se o MySQL estiver configurado e ativo, sincroniza os dados inseridos/modificados
    if (isMySQLActive()) {
      db.users.forEach(u => {
        asyncSaveUser(u);
      });
      db.bets.forEach(b => {
        asyncSaveBet(b);
      });
      db.matches.forEach(m => {
        asyncSaveMatch(m);
      });
      db.emailLogs.forEach(e => {
        asyncSaveEmailLog(e);
      });
    }
  } catch (e) {
    console.error("Erro ao gravar banco de dados no disco:", e);
  }
}

// Lógica de cálculo de pontos de palpites de forma robusta
function recalculateAllScores() {
  // Limpar pontos e estatísticas adicionais de todos
  db.users.forEach(u => {
    u.points = 0;
    u.exactScores = 0;
    u.correctWinners = 0;
  });

  db.bets.forEach(bet => {
    const match = db.matches.find(m => m.id === bet.matchId);
    if (!match || !match.finished) {
      bet.pointsEarned = undefined;
      return;
    }

    const isWinnerCorrect = bet.winner === match.winner;
    const isExactScore = bet.homeScore === match.homeScore && bet.awayScore === match.awayScore;

    // Jogo decidido nos pênaltis: placar empatado na prorrogação + winner ≠ "draw"
    // Neste caso, acertar o placar exato (empate no tempo normal) vale 100 pts,
    // independentemente de quem o apostador elegeu como vencedor da disputa.
    const isPenaltyDecided = match.stage !== "group" &&
      match.homeScore === match.awayScore &&
      (match.winner === "home" || match.winner === "away");

    if (isPenaltyDecided) {
      if (isExactScore) {
        bet.pointsEarned = 100;
      } else if (isWinnerCorrect) {
        bet.pointsEarned = 50;
      } else {
        bet.pointsEarned = 0;
      }
    } else if (isWinnerCorrect) {
      bet.pointsEarned = isExactScore ? 100 : 50;
    } else {
      bet.pointsEarned = 0;
    }

    // Adiciona pontos ao usuário correspondente
    const user = db.users.find(u => u.id === bet.userId);
    if (user) {
      user.points += (bet.pointsEarned || 0);
      if (bet.pointsEarned === 100) {
        user.exactScores = (user.exactScores || 0) + 1;
      } else if (bet.pointsEarned === 50) {
        user.correctWinners = (user.correctWinners || 0) + 1;
      }
    }
  });

  // Bônus de 300 pontos para quem acertou a seleção campeã da Copa
  const finalMatch = db.matches.find(m => m.stage === "final" && m.finished && m.winner && m.winner !== "draw");
  if (finalMatch) {
    const championName = finalMatch.winner === "home" ? finalMatch.homeTeam : finalMatch.awayTeam;
    const championTeam = db.teams.find(t => t.name === championName);
    if (championTeam) {
      db.users.forEach(u => {
        if (u.championPick === championTeam.id) {
          u.points += 300;
        }
      });
    }
  }

  // Ordena os usuários de forma mais justa usando critérios de desempate oficiais:
  // 1. Total de Pontos (Descendente)
  // 2. Número de Placares Exatos / Cravadas (Descendente)
  // 3. Número de Vitórias / Acertos de Vencedor simples (Descendente)
  db.users.sort((a, b) => {
    if (b.points !== a.points) {
      return b.points - a.points;
    }
    const exactA = a.exactScores || 0;
    const exactB = b.exactScores || 0;
    if (exactB !== exactA) {
      return exactB - exactA;
    }
    const winA = a.correctWinners || 0;
    const winB = b.correctWinners || 0;
    return winB - winA;
  });
}

// Gera um código de 4 dígitos único entre todos os usuários
function generateUniqueAccessCode(): string {
  const usedCodes = new Set(db.users.map(u => u.accessCode).filter(Boolean));
  let code: string;
  do {
    code = Math.floor(1000 + Math.random() * 9000).toString();
  } while (usedCodes.has(code));
  return code;
}

// Garantir que todos os usuários têm código de acesso (migração automática)
function ensureAccessCodes() {
  let changed = false;
  for (const user of db.users) {
    if (!user.accessCode) {
      user.accessCode = generateUniqueAccessCode();
      changed = true;
    }
  }
  if (changed) saveDatabase();
}

// Carregar database
loadDatabase();

// Injeta jogos novos e corrige dados do mata-mata na DB de produção
function mergeNewMatches() {
  let changed = false;

  // 1. Adiciona jogos que não existiam no banco
  const existingIds = new Set(db.matches.map(m => m.id));
  const toAdd = INITIAL_MATCHES.filter(m => !existingIds.has(m.id));
  if (toAdd.length > 0) {
    db.matches.push(...toAdd);
    console.log(`Migração: ${toAdd.length} novo(s) jogo(s) adicionado(s).`);
    changed = true;
  }

  // 2. Sincroniza TODOS os jogos do mata-mata com INITIAL_MATCHES
  for (const src of INITIAL_MATCHES) {
    if (src.stage === "group") continue;
    const dest = db.matches.find(m => m.id === src.id);
    if (!dest) continue;

    if (src.stage === "r32") {
      // Atualiza times, data e hora sempre
      dest.homeTeam = src.homeTeam;
      dest.awayTeam = src.awayTeam;
      dest.date = src.date;
      if (src.time) dest.time = src.time;
      if (src.finished && src.homeScore !== undefined && src.awayScore !== undefined) {
        // Aplica resultado real definido em INITIAL_MATCHES
        dest.finished = true;
        dest.homeScore = src.homeScore;
        dest.awayScore = src.awayScore;
        dest.winner = src.winner;
      } else if (!dest.finished) {
        // Só limpa se ainda não finalizado no banco
        dest.homeScore = undefined;
        dest.awayScore = undefined;
        dest.winner = undefined;
      }
      changed = true;
    } else {
      // r16, qf, sf, final, third_place: resetar nomes de times para placeholder
      // (a progressão do bracket pode ter propagado times errados)
      if (!dest.homeTeam.startsWith("Vencedor") && !dest.homeTeam.startsWith("Perdedor")) {
        dest.homeTeam = src.homeTeam;
        changed = true;
      }
      if (!dest.awayTeam.startsWith("Vencedor") && !dest.awayTeam.startsWith("Perdedor")) {
        dest.awayTeam = src.awayTeam;
        changed = true;
      }
    }
  }

  if (changed) {
    recalculateAllScores();
    saveDatabase();
  }
}
mergeNewMatches();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const BASE_PATH = process.env.BASE_PATH || "/bolao/";

  // Se o MySQL estiver ativo nas variáveis de ambiente, inicializa e sincroniza os dados
  await initMySQLAndSync(db);

  // Gera códigos de acesso APÓS sincronizar do MySQL (evita sobrescrever códigos existentes)
  ensureAccessCodes();

  // Após carregar do MySQL, persiste o estado real no JSON para manter consistência
  if (isMySQLActive()) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
    } catch (e) {
      console.error("Aviso: não foi possível gravar server_db.json após sync MySQL:", e);
    }
  }

  app.use(express.json());

  // API Endpoints
  app.get("/api/dashboard", (req, res) => {
    const topPlayers = db.users.slice(0, 15);

    const finalMatch = db.matches.find(m => m.stage === "final" && m.finished && m.winner && m.winner !== "draw");
    const championTeam = finalMatch
      ? db.teams.find(t => t.name === (finalMatch.winner === "home" ? finalMatch.homeTeam : finalMatch.awayTeam))
      : undefined;
    const winners = db.users.filter(u => !u.isAdmin).slice(0, 3);

    res.json({
      participantsCount: db.users.filter(u => !u.isAdmin).length,
      teamsCount: db.teams.length,
      topPlayers,
      fifaRanking: db.teams.slice().sort((a, b) => a.fifaRanking - b.fifaRanking).slice(0, 10),
      tournamentFinished: !!finalMatch,
      champion: championTeam,
      winners
    });
  });

  // Listar Seleções
  app.get("/api/teams", (req, res) => {
    res.json(db.teams);
  });

  // Listar Partidas com cálculo de Consenso Real de Palpites (Estatísticas de Escolhas)
  app.get("/api/matches", (req, res) => {
    const activeUserIds = new Set(
      db.users.filter(u => u.pixConfirmed || u.isAdmin).map(u => u.id)
    );

    const matchesWithConsensus = db.matches.map(m => {
      const matchBets = db.bets.filter(b => b.matchId === m.id && activeUserIds.has(b.userId));
      const totalBets = matchBets.length;
      
      let home = 0;
      let draw = 0;
      let away = 0;

      matchBets.forEach(b => {
        if (b.winner === "home") home++;
        else if (b.winner === "draw") draw++;
        else if (b.winner === "away") away++;
      });

      return {
        ...m,
        consensus: totalBets > 0 ? {
          homePercent: Math.round((home / totalBets) * 100),
          drawPercent: Math.round((draw / totalBets) * 100),
          awayPercent: Math.round((away / totalBets) * 100),
          total: totalBets
        } : undefined
      };
    });

    res.json(matchesWithConsensus);
  });

  // Listar Logs de Emails
  app.get("/api/email-logs", (req, res) => {
    res.json(db.emailLogs);
  });

  // Obter Palpites de um Usuário
  app.get("/api/bets/:userId", (req, res) => {
    const userBets = db.bets.filter(b => b.userId === req.params.userId);
    res.json(userBets);
  });

  // Resumo de palpites de um usuário para exibição no perfil do ranking
  app.get("/api/users/:userId/bets-summary", (req, res) => {
    const { userId } = req.params;
    const userBets = db.bets.filter(b => b.userId === userId);
    const result = userBets
      .map(bet => {
        const match = db.matches.find(m => m.id === bet.matchId);
        if (!match || !match.finished) return null;
        const homeTeam = db.teams.find(t => t.name === match.homeTeam);
        const awayTeam = db.teams.find(t => t.name === match.awayTeam);
        return {
          matchId: match.id,
          date: match.date,
          stage: match.stage,
          group: match.group,
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          homeFlag: homeTeam?.flag ?? "🏳️",
          awayFlag: awayTeam?.flag ?? "🏳️",
          homeScore: match.homeScore,
          awayScore: match.awayScore,
          matchWinner: match.winner,
          betWinner: bet.winner,
          betHomeScore: bet.homeScore,
          betAwayScore: bet.awayScore,
          pointsEarned: bet.pointsEarned ?? 0,
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => (b.date > a.date ? 1 : -1));
    res.json(result);
  });

  // Obter Palpites de todos os participantes para um jogo específico (Transparência Pública)
  app.get("/api/matches/:matchId/bets", (req, res) => {
    const { matchId } = req.params;
    const match = db.matches.find(m => m.id === matchId);
    if (!match) {
      return res.status(404).json({ error: "Partida não encontrada." });
    }

    // Filtrar apostas deste jogo
    const matchBets = db.bets.filter(b => b.matchId === matchId);
    
    // Enriquecer com nomes dos apostadores ativos
    const enrichedBets = matchBets.map(bet => {
      const user = db.users.find(u => u.id === bet.userId);
      return {
        id: bet.id,
        userId: bet.userId,
        userName: user ? user.name : "Participante",
        winner: bet.winner,
        homeScore: bet.homeScore,
        awayScore: bet.awayScore,
        pointsEarned: bet.pointsEarned,
        pixConfirmed: user ? (user.pixConfirmed || user.isAdmin) : false
      };
    }).filter(b => b.pixConfirmed); // apenas apostadores com pix confirmado

    res.json({
      matchFinished: match.finished,
      bets: enrichedBets
    });
  });

  // Cadastrar / Entrar por Telefone Único (Celular)
  app.post("/api/register", async (req, res) => {
    const { name, phone } = req.body;
    if (!name || !phone) {
      return res.status(400).json({ error: "Nome e Celular são obrigatórios!" });
    }

    // Limpar telefone
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      return res.status(400).json({ error: "Número de celular inválido." });
    }

    // Procura se já está cadastrado
    let user = db.users.find(u => u.phone.replace(/\D/g, "") === cleanPhone);
    if (user) {
      return res.status(400).json({ error: "Este número de celular já está cadastrado!" });
    }

    const isUserAdmin = cleanPhone === "64981770400";

    // Criar novo usuário
    user = {
      id: "u_" + Math.random().toString(36).substr(2, 9),
      name: name.trim(),
      phone: phone.trim(),
      accessCode: generateUniqueAccessCode(),
      points: 0,
      pixConfirmed: isUserAdmin ? true : false,
      emailSent: isUserAdmin ? true : false,
      isAdmin: isUserAdmin ? true : false
    };

    db.users.push(user);
    saveDatabase();
    asyncSaveUser(user);

    // Notificar admin sobre novo cadastro via e-mail
    if (!isUserAdmin) {
      const emailContent = `Olá Heliomar Alves,

Um novo participante se cadastrou no Bolão Copa 2026 e aguarda sua aprovação!

Nome: ${user.name}
Celular: ${user.phone}
Data/Hora: ${new Date().toLocaleString("pt-BR")}

O participante deve realizar o Pix de R$50,00 para a chave heliomaralves@msn.com.
Após o pagamento, acesse o painel administrativo para liberar o acesso.

Acesse: https://bolao.esolucoesia.com

Bolão Copa 2026`;

      const smtpHost = process.env.SMTP_HOST;
      const smtpPort = process.env.SMTP_PORT;
      const smtpUser = process.env.SMTP_USER;
      const smtpPass = process.env.SMTP_PASS;
      const smtpFrom = process.env.SMTP_FROM || smtpUser;

      if (smtpHost && smtpUser && smtpPass) {
        try {
          const transporter = nodemailer.createTransport({
            host: smtpHost,
            port: Number(smtpPort) || 587,
            secure: Number(smtpPort) === 465,
            auth: { user: smtpUser, pass: smtpPass }
          });
          await transporter.sendMail({
            from: smtpFrom,
            to: "heliomaralves@msn.com",
            subject: `[NOVO CADASTRO] ${user.name} - Bolão Copa 2026`,
            text: emailContent
          });
          console.log(`[Email] Notificação de novo cadastro enviada para heliomaralves@msn.com (${user.name})`);
        } catch (err: any) {
          console.error("[Email] Erro ao notificar admin sobre novo cadastro:", err?.message);
        }
      } else {
        console.warn("[Email] SMTP não configurado — notificação de novo cadastro não enviada.");
      }
    }

    res.json({ message: "Cadastro realizado com sucesso!", user });
  });

  // Login com código de acesso de 4 dígitos
  app.post("/api/login", (req, res) => {
    const { accessCode, deviceToken } = req.body;
    if (!accessCode) {
      return res.status(400).json({ error: "Código de acesso é obrigatório!" });
    }

    const code = String(accessCode).trim();
    const user = db.users.find(u => u.accessCode === code);

    if (!user) {
      return res.status(404).json({ error: "Código de acesso inválido! Verifique o código enviado via WhatsApp." });
    }

    // Garantir admin do sistema
    const cleanPhone = user.phone.replace(/\D/g, "");
    if (cleanPhone === "64981770400") {
      user.isAdmin = true;
      user.pixConfirmed = true;
      saveDatabase();
    }

    // Bloquear login de usuários não aprovados pelo admin
    if (!user.pixConfirmed && !user.isAdmin) {
      return res.status(403).json({ error: "Seu cadastro está pendente de aprovação. Realize o pagamento via Pix e aguarde a liberação pelo administrador." });
    }

    res.json({ message: "Login realizado com sucesso!", user });
  });

  // Registrar ou atualizar Aposta (Palpite)
  app.post("/api/bets", (req, res) => {
    const { userId, matchId, winner, homeScore, awayScore } = req.body;
    if (!userId || !matchId || !winner) {
      return res.status(400).json({ error: "Dados incompletos para aposta (Vencedor é obrigatório)!" });
    }

    const user = db.users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    // Verifica se a partida já aconteceu ou está trancada
    const match = db.matches.find(m => m.id === matchId);
    if (!match) {
      return res.status(404).json({ error: "Partida não encontrada." });
    }
    if (match.finished) {
      return res.status(400).json({ error: "Esta partida já foi finalizada! Não é possível palpitar." });
    }

    // Verifica se já existe aposta
    let bet = db.bets.find(b => b.userId === userId && b.matchId === matchId);
    if (bet) {
      bet.winner = winner;
      bet.homeScore = homeScore !== undefined && homeScore !== null ? Number(homeScore) : undefined;
      bet.awayScore = awayScore !== undefined && awayScore !== null ? Number(awayScore) : undefined;
    } else {
      bet = {
        id: `b_${userId}_${matchId}`,
        userId,
        matchId,
        winner,
        homeScore: homeScore !== undefined && homeScore !== null ? Number(homeScore) : undefined,
        awayScore: awayScore !== undefined && awayScore !== null ? Number(awayScore) : undefined
      };
      db.bets.push(bet);
    }

    saveDatabase();
    res.json({ message: "Palpite salvo com sucesso!", bet });
  });

  // Simular confirmação de PIX pelo Usuário e Envio de E-mail para Heliomar Alves
  app.post("/api/confirm-payment", async (req, res) => {
    const { userId, pixValue } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "Usuário inválido!" });
    }

    const user = db.users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado." });
    }

    // Simula a confirmação de Pix + email enviando
    user.pixConfirmed = true;
    user.emailSent = true;

    // Criar Log de email enviado para heliomaralves@msn.com
    const emailContent = `Olá Administrador Heliomar Alves,

Um novo participante acabou de confirmar o pagamento do Bolão da Copa do Mundo 2026!

DADOS DO CLIENTE:
-------------------------------------------
Nome: ${user.name}
Celular: ${user.phone}
Código ID: ${user.id}
Chave Pix Informada: heliomaralves@msn.com
Status do Pagamento: Confirmado pelo Cliente
Data/Hora: ${new Date().toLocaleString("pt-BR")}
-------------------------------------------

Verifique o extrato da sua conta bancária associada à chave Pix heliomaralves@msn.com para validação final.`;

    const newEmailLog: EmailLog = {
      id: "e_" + Math.random().toString(36).substr(2, 9),
      to: "heliomaralves@msn.com",
      subject: `[CONFIRMAÇÃO DE BOLÃO] - ${user.name}`,
      content: emailContent,
      sentAt: new Date().toLocaleString("pt-BR")
    };

    db.emailLogs.unshift(newEmailLog);

    // Tentar envio de e-mail real via SMTP
    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    const smtpFrom = process.env.SMTP_FROM || smtpUser;

    let realEmailSent = false;
    let smtpErrorMsg = "";

    if (smtpHost && smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: Number(smtpPort) || 587,
          secure: Number(smtpPort) === 465,
          auth: {
            user: smtpUser,
            pass: smtpPass
          }
        });

        await transporter.sendMail({
          from: smtpFrom,
          to: "heliomaralves@msn.com",
          subject: `[CONFIRMAÇÃO DE BOLÃO] - ${user.name}`,
          text: emailContent
        });
        realEmailSent = true;
      } catch (err: any) {
        console.error("Erro ao enviar e-mail real via SMTP:", err);
        smtpErrorMsg = err?.message || "Erro de conexão SMTP";
      }
    }

    saveDatabase();
    res.json({
      message: realEmailSent 
        ? "Pagamento confirmado! O e-mail real de notificação foi enviado com sucesso para heliomaralves@msn.com." 
        : `Pagamento registrado! (E-mail registrado no painel de logs.${smtpErrorMsg ? ` Alerta SMTP: ${smtpErrorMsg}` : ""})`,
      user,
      emailSent: true,
      realEmailSent
    });
  });

  // Consultar se o servidor possui SMTP configurado de forma real
  app.get("/api/smtp-status", (req, res) => {
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    res.json({
      hasSmtpConfigured: !(!smtpHost || !smtpUser),
      smtpHost: smtpHost || null,
      smtpUser: smtpUser || null
    });
  });

  // Painel de Operador de Placar (Administrador/Simulador)
  app.post("/api/simulate-match", (req, res) => {
    const { matchId, homeScore, awayScore } = req.body;
    if (matchId === undefined || homeScore === undefined || awayScore === undefined) {
      return res.status(400).json({ error: "Dados inválidos." });
    }

    const match = db.matches.find(m => m.id === matchId);
    if (!match) {
      return res.status(404).json({ error: "Partida não encontrada." });
    }

    const hs = Number(homeScore);
    const as = Number(awayScore);
    const manualWinner: string | undefined = req.body.winner;

    match.homeScore = hs;
    match.awayScore = as;
    match.finished = true;
    match.isLive = undefined;

    if (manualWinner && ["home","away","draw"].includes(manualWinner)) {
      match.winner = manualWinner;
    } else if (hs > as) {
      match.winner = "home";
    } else if (as > hs) {
      match.winner = "away";
    } else {
      match.winner = "draw";
    }

    // Propaga automaticamente o vencedor para a próxima fase do mata-mata
    if (match.id.startsWith("ko_")) {
      const winnerName = match.winner === "home" ? match.homeTeam : match.awayTeam;
      const loserName  = match.winner === "home" ? match.awayTeam : match.homeTeam;

      // Mapa completo: jogo atual → próximo jogo + slot (home/away)
      const BRACKET_MAP: Record<string, { nextId: string; slot: "homeTeam" | "awayTeam" }> = {
        // 32 Avos → Oitavas
        "ko_r32_1":  { nextId: "ko_r16_1", slot: "homeTeam" },
        "ko_r32_2":  { nextId: "ko_r16_1", slot: "awayTeam" },
        "ko_r32_3":  { nextId: "ko_r16_2", slot: "homeTeam" },
        "ko_r32_4":  { nextId: "ko_r16_2", slot: "awayTeam" },
        "ko_r32_5":  { nextId: "ko_r16_3", slot: "homeTeam" },
        "ko_r32_6":  { nextId: "ko_r16_3", slot: "awayTeam" },
        "ko_r32_7":  { nextId: "ko_r16_4", slot: "homeTeam" },
        "ko_r32_8":  { nextId: "ko_r16_4", slot: "awayTeam" },
        "ko_r32_9":  { nextId: "ko_r16_5", slot: "homeTeam" },
        "ko_r32_10": { nextId: "ko_r16_5", slot: "awayTeam" },
        "ko_r32_11": { nextId: "ko_r16_6", slot: "homeTeam" },
        "ko_r32_12": { nextId: "ko_r16_6", slot: "awayTeam" },
        "ko_r32_13": { nextId: "ko_r16_7", slot: "homeTeam" },
        "ko_r32_14": { nextId: "ko_r16_7", slot: "awayTeam" },
        "ko_r32_15": { nextId: "ko_r16_8", slot: "homeTeam" },
        "ko_r32_16": { nextId: "ko_r16_8", slot: "awayTeam" },
        // Oitavas → Quartas
        "ko_r16_1": { nextId: "ko_qf_1", slot: "homeTeam" },
        "ko_r16_2": { nextId: "ko_qf_1", slot: "awayTeam" },
        "ko_r16_3": { nextId: "ko_qf_2", slot: "homeTeam" },
        "ko_r16_4": { nextId: "ko_qf_2", slot: "awayTeam" },
        "ko_r16_5": { nextId: "ko_qf_3", slot: "homeTeam" },
        "ko_r16_6": { nextId: "ko_qf_3", slot: "awayTeam" },
        "ko_r16_7": { nextId: "ko_qf_4", slot: "homeTeam" },
        "ko_r16_8": { nextId: "ko_qf_4", slot: "awayTeam" },
        // Quartas → Semifinais
        "ko_qf_1": { nextId: "ko_sf_1", slot: "homeTeam" },
        "ko_qf_2": { nextId: "ko_sf_1", slot: "awayTeam" },
        "ko_qf_3": { nextId: "ko_sf_2", slot: "homeTeam" },
        "ko_qf_4": { nextId: "ko_sf_2", slot: "awayTeam" },
        // Semifinais → Final
        "ko_sf_1": { nextId: "ko_final", slot: "homeTeam" },
        "ko_sf_2": { nextId: "ko_final", slot: "awayTeam" },
      };

      const next = BRACKET_MAP[match.id];
      if (next) {
        const nextMatch = db.matches.find(m => m.id === next.nextId);
        if (nextMatch) nextMatch[next.slot] = winnerName;
      }

      // Perdedores das semifinais vão para a disputa de 3º lugar
      if (match.id === "ko_sf_1") {
        const tp = db.matches.find(m => m.id === "ko_third_place");
        if (tp) tp.homeTeam = loserName;
      } else if (match.id === "ko_sf_2") {
        const tp = db.matches.find(m => m.id === "ko_third_place");
        if (tp) tp.awayTeam = loserName;
      }
    }

    recalculateAllScores();
    saveDatabase();

    res.json({ message: "Placar atualizado e pontos recalculados!", match });
  });

  // Obter lista de usuários (para o painel de liberação do Admin)
  app.get("/api/admin/users", (req, res) => {
    res.json(db.users);
  });

  // WhatsApp: logs de envio
  app.get("/api/admin/whatsapp-logs", (_req, res) => {
    res.json(whatsappLogs);
  });

  // WhatsApp: status da instância
  app.get("/api/admin/whatsapp-status", async (_req, res) => {
    try {
      // connectionState dá o status ao vivo
      const stateRes = await fetch(`${EVOLUTION_URL}/instance/connectionState/${EVOLUTION_INSTANCE}`, {
        headers: { "apikey": EVOLUTION_KEY }
      });
      const stateData = await stateRes.json();
      const connected = stateData?.instance?.state === "open" || stateData?.state === "open";

      // fetchInstances dá perfil e foto
      let profileName = null, phone = null, profilePic = null;
      try {
        const listRes = await fetch(`${EVOLUTION_URL}/instance/fetchInstances`, {
          headers: { "apikey": EVOLUTION_KEY }
        });
        const list: any[] = await listRes.json();
        const inst = list.find((i: any) => i.name === EVOLUTION_INSTANCE);
        if (inst) {
          phone = inst.ownerJid ? inst.ownerJid.replace("@s.whatsapp.net", "") : null;
          profileName = inst.profileName || null;
          profilePic = inst.profilePicUrl || null;
        }
      } catch {}

      res.json({ connected, phone, profileName, profilePic });
    } catch (e) {
      res.status(500).json({ error: "Falha ao consultar Evolution API" });
    }
  });

  // WhatsApp: gerar QR code
  app.get("/api/admin/whatsapp-qrcode", async (_req, res) => {
    try {
      // 1. Verifica se já está conectado
      const stateRes = await fetch(`${EVOLUTION_URL}/instance/connectionState/${EVOLUTION_INSTANCE}`, {
        headers: { "apikey": EVOLUTION_KEY }
      });
      const stateData = await stateRes.json().catch(() => ({}));
      if (stateData?.instance?.state === "open" || stateData?.state === "open") {
        return res.json({ connected: true });
      }

      // 2. Se instância não existe, cria antes de conectar
      if (stateRes.status === 404) {
        const createRes = await fetch(`${EVOLUTION_URL}/instance/create`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "apikey": EVOLUTION_KEY },
          body: JSON.stringify({ instanceName: EVOLUTION_INSTANCE, integration: "WHATSAPP-BAILEYS", qrcode: false }),
        });
        if (!createRes.ok) {
          const err = await createRes.json().catch(() => ({}));
          const detail = err?.response?.message?.[0] ?? err?.message ?? "";
          if (!detail.toLowerCase().includes("already")) {
            return res.json({ qrcode: null, message: `Erro ao criar instância: ${detail}` });
          }
        }
      }

      // 3. Solicita QR code
      const r = await fetch(`${EVOLUTION_URL}/instance/connect/${EVOLUTION_INSTANCE}`, {
        headers: { "apikey": EVOLUTION_KEY }
      });
      if (!r.ok) {
        const err = await r.json().catch(() => ({}));
        return res.json({ qrcode: null, message: err?.message || "Erro ao conectar" });
      }
      const data = await r.json();
      const qrcode = data?.base64 ?? data?.qrcode?.base64 ?? data?.qrcode ?? null;
      if (qrcode) return res.json({ qrcode });
      res.json({ qrcode: null, message: data.message || "Sem QR code" });
    } catch (e) {
      res.status(500).json({ error: "Falha ao gerar QR code" });
    }
  });

  // WhatsApp: desconectar / logout
  app.post("/api/admin/whatsapp-logout", async (_req, res) => {
    try {
      await fetch(`${EVOLUTION_URL}/instance/logout/${EVOLUTION_INSTANCE}`, {
        method: "DELETE",
        headers: { "apikey": EVOLUTION_KEY }
      });
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ error: "Falha ao desconectar" });
    }
  });

  // WhatsApp: disparar notificação manualmente para um jogo (com template customizado)
  app.post("/api/admin/whatsapp-notify/:matchId", async (req, res) => {
    const match = db.matches.find(m => m.id === req.params.matchId);
    if (!match) return res.status(404).json({ error: "Jogo não encontrado." });
    if (match.finished) return res.status(400).json({ error: "Jogo já encerrado." });
    whatsappNotifiedMatches.delete(match.id);
    const customTemplate: string | undefined = req.body?.template;
    res.json({ message: `Notificação iniciada para ${match.homeTeam} x ${match.awayTeam}` });
    notifyMatchWhatsApp(match, customTemplate);
  });

  // Salvar escolha do campeão do usuário
  app.post("/api/user/champion", (req, res) => {
    const { phone, teamId } = req.body;
    if (!phone || !teamId) return res.status(400).json({ error: "phone e teamId são obrigatórios" });
    const rawPhone = String(phone).replace(/\D/g, "");
    const user = db.users.find(u => u.phone.replace(/\D/g, "") === rawPhone);
    if (!user) return res.status(404).json({ error: "Usuário não encontrado" });
    user.championPick = teamId;
    saveDatabase();
    asyncSaveUser(user);
    res.json({ championPick: teamId });
  });

  // Alternar confirmação do Pix de um Usuário (Aprovar o acesso)
  app.post("/api/admin/toggle-pix", (req, res) => {
    const { userId, confirmed } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "userId é obrigatório" });
    }

    const user = db.users.find(u => u.id === userId);
    if (!user) {
      return res.status(404).json({ error: "Usuário não encontrado" });
    }

    const wasConfirmed = user.pixConfirmed;
    user.pixConfirmed = !!confirmed;
    saveDatabase();

    // Envia WhatsApp com o código de acesso quando o admin libera o pagamento
    if (confirmed && !wasConfirmed && user.accessCode && user.phone) {
      const firstName = user.name.split(" ")[0];
      const msg =
        `⚽ *BOLÃO COPA 2026*\n\n` +
        `Olá ${firstName}! Seu acesso foi liberado! 🎉\n\n` +
        `Seu código de acesso é:\n\n` +
        `🔑 *${user.accessCode}*\n\n` +
        `Use este código de 4 dígitos para entrar no bolão:\n` +
        `👉 bolao.esolucoesia.com\n\n` +
        `_Não compartilhe este código com ninguém._`;
      sendWhatsAppText(user.phone, msg).catch(() => {});
    }

    res.json({ message: `Status Pix de ${user.name} atualizado com sucesso!`, user });
  });

  // Excluir usuário (admin) — aguarda MySQL antes de responder
  app.delete("/api/admin/users/:userId", async (req, res) => {
    const { userId } = req.params;
    const idx = db.users.findIndex(u => u.id === userId);
    if (idx === -1) return res.status(404).json({ error: "Usuário não encontrado" });
    if (db.users[idx].isAdmin) return res.status(400).json({ error: "Não é possível excluir o administrador." });

    // 1. Deleta do MySQL PRIMEIRO usando a função que tem acesso direto ao pool
    if (isMySQLActive()) {
      try {
        await deleteUserFromMySQL(userId);
      } catch (err) {
        console.error("Erro ao excluir usuário do MySQL:", err);
        return res.status(500).json({ error: "Erro ao excluir usuário do banco de dados." });
      }
    }

    // 2. Remove da memória e do arquivo JSON
    db.users.splice(idx, 1);
    db.bets = db.bets.filter(b => b.userId !== userId);
    saveDatabase();

    res.json({ message: "Usuário excluído com sucesso." });
  });

  // Enviar código de acesso via WhatsApp para todos os usuários com pix confirmado
  app.post("/api/admin/send-access-codes", async (_req, res) => {
    const targets = db.users.filter(u => !u.isAdmin && u.accessCode && u.phone && u.pixConfirmed);
    res.json({ message: `Iniciando envio para ${targets.length} participantes.`, total: targets.length });

    for (let i = 0; i < targets.length; i++) {
      const u = targets[i];
      const firstName = u.name.split(" ")[0];
      const msg =
        `⚽ *BOLÃO COPA 2026*\n\n` +
        `Olá ${firstName}! Aqui está seu código de acesso ao bolão:\n\n` +
        `🔑 *${u.accessCode}*\n\n` +
        `Use este código de 4 dígitos para entrar:\n` +
        `👉 bolao.esolucoesia.com\n\n` +
        `_Não compartilhe este código com ninguém._`;
      await sendWhatsAppText(u.phone, msg);
      if (i < targets.length - 1) {
        await new Promise(r => setTimeout(r, 8_000 + Math.random() * 7_000));
      }
    }
  });

  // Broadcast: envia mensagem customizada para todos os participantes ativos
  app.post("/api/admin/whatsapp-broadcast", async (req, res) => {
    const { message } = req.body;
    if (!message?.trim()) return res.status(400).json({ error: "Mensagem obrigatória." });

    const targets = db.users.filter(u => !u.isAdmin && u.phone && u.pixConfirmed);
    res.json({ message: `Broadcast iniciado para ${targets.length} participantes.`, total: targets.length });

    for (let i = 0; i < targets.length; i++) {
      const u = targets[i];
      const firstName = u.name.split(" ")[0];
      const msg = message.replace(/\{nome\}/gi, firstName).replace(/\{nome_completo\}/gi, u.name);
      await sendWhatsAppText(u.phone, msg);
      if (i < targets.length - 1) {
        await new Promise(r => setTimeout(r, 8_000 + Math.random() * 7_000));
      }
    }
  });

  // Recalcular pontuações manualmente (admin)
  app.post("/api/admin/recalculate", (_req, res) => {
    recalculateAllScores();
    saveDatabase();
    res.json({ message: "Pontuações recalculadas com sucesso!", users: db.users.map(u => ({ id: u.id, name: u.name, points: u.points, exactScores: u.exactScores, correctWinners: u.correctWinners })) });
  });

  // Resetar a simulação ao estado inicial limpo de testes
  app.post("/api/reset-simulation", (req, res) => {
    initDatabase();
    res.json({ message: "Simulação reiniciada para o modelo padrão com sucesso!", db });
  });

  // Vite middleware integrado
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    
    // Servir arquivos estáticos (JS/CSS com cache longo; index.html sem cache)
    app.use(BASE_PATH, express.static(distPath, {
      setHeaders(res, filePath) {
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        }
      }
    }));

    // Redirecionar /favicon.ico para o ícone do app
    app.get("/favicon.ico", (_req, res) => {
      res.sendFile(path.join(distPath, "icon-192.png"));
    });

    // Rota curinga para SPA dentro do BASE_PATH (excluindo assets)
    app.get(BASE_PATH + "*", (req, res) => {
      if (/\.(js|css|png|ico|svg|webp|woff2?|map|webmanifest)$/.test(req.path)) {
        return res.status(404).send("Not found");
      }
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(path.join(distPath, "index.html"));
    });

    // Redirecionar a raiz para o BASE_PATH se for diferente
    if (BASE_PATH !== "/") {
      app.get("/", (req, res) => {
        res.redirect(BASE_PATH);
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Bolão Copa 2026] Servidor Express rodando na porta ${PORT} (Base: ${BASE_PATH})`);
    syncScheduleFromESPN();
    // Atualiza resultados dos jogos recentes a cada 5 minutos
    setInterval(syncRecentMatches, 5 * 60 * 1000);
    // Atualiza placares ao vivo a cada 60 segundos
    setInterval(syncLiveScores, 60 * 1000);
    // Verifica jogos próximos a cada 60 segundos e dispara WhatsApp 30 min antes
    setInterval(checkUpcomingMatches, 60 * 1000);
  });
}

// Mapa de abreviações ESPN → nomes em português
const ESPN_PT: Record<string, string> = {
  MEX:"México", CZE:"República Tcheca", KOR:"Coreia do Sul", RSA:"África do Sul",
  CAN:"Canadá", BIH:"Bósnia-Herzegovina", SUI:"Suíça", QAT:"Catar",
  BRA:"Brasil", SCO:"Escócia", HAI:"Haiti", MAR:"Marrocos",
  PAR:"Paraguai", TUR:"Turquia", AUS:"Austrália", USA:"Estados Unidos",
  ECU:"Equador", GER:"Alemanha", CIV:"Costa do Marfim", CUW:"Curaçao",
  NED:"Holanda", SWE:"Suécia", JPN:"Japão", TUN:"Tunísia",
  BEL:"Bélgica", IRN:"Irã", EGY:"Egito", NZL:"Nova Zelândia",
  ESP:"Espanha", URU:"Uruguai", KSA:"Arábia Saudita", CPV:"Cabo Verde",
  NOR:"Noruega", FRA:"França", SEN:"Senegal", IRQ:"Iraque",
  ARG:"Argentina", AUT:"Áustria", ALG:"Argélia", JOR:"Jordânia",
  COL:"Colômbia", POR:"Portugal", UZB:"Uzbequistão", COD:"RD Congo",
  ENG:"Inglaterra", CRO:"Croácia", PAN:"Panamá", GHA:"Gana"
};

function getTeamName(abbr: string, display: string): string {
  return ESPN_PT[abbr] || display;
}

function inferStage(dateStr: string): Match["stage"] {
  const d = new Date(dateStr);
  const day = d.getTime();
  if (day <= new Date("2026-06-27T23:59Z").getTime()) return "group";
  if (day <= new Date("2026-07-02T23:59Z").getTime()) return "r32";
  if (day <= new Date("2026-07-07T23:59Z").getTime()) return "r16";
  if (day <= new Date("2026-07-11T23:59Z").getTime()) return "qf";
  if (day <= new Date("2026-07-15T23:59Z").getTime()) return "sf";
  if (day <= new Date("2026-07-18T23:59Z").getTime()) return "third_place";
  return "final";
}

// Atualiza placares ao vivo (jogos em andamento) — roda a cada 60s
async function syncLiveScores() {
  try {
    const now = new Date();
    const todayUTC = `${now.getUTCFullYear()}${(now.getUTCMonth()+1).toString().padStart(2,"0")}${now.getUTCDate().toString().padStart(2,"0")}`;
    const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard?dates=${todayUTC}`);
    if (!res.ok) return;
    const data: any = await res.json();
    let updated = 0;
    for (const ev of (data.events || [])) {
      const comp = ev.competitions?.[0];
      if (!comp) continue;
      const status = comp.status?.type?.name || "";
      const isLive = status === "STATUS_IN_PROGRESS" || status === "STATUS_HALFTIME";
      const finished = status === "STATUS_FINAL" || status === "STATUS_FULL_TIME";
      if (!isLive && !finished) continue;
      const home = comp.competitors?.find((c: any) => c.homeAway === "home");
      const away = comp.competitors?.find((c: any) => c.homeAway === "away");
      if (!home || !away) continue;
      const hScore = parseInt(home.score ?? "0");
      const aScore = parseInt(away.score ?? "0");
      const matchId = `espn_${ev.id}`;
      const match = db.matches.find(m => m.id === matchId);
      if (!match) continue;
      match.homeScore = hScore;
      match.awayScore = aScore;
      match.isLive = isLive ? true : undefined;
      if (finished && !match.finished) {
        match.finished = true;
        match.isLive = undefined;
        if (hScore > aScore) match.winner = "home";
        else if (aScore > hScore) match.winner = "away";
        else match.winner = "draw";
        recalculateAllScores();
        console.log(`[Live Sync] Jogo encerrado: ${match.homeTeam} ${hScore}x${aScore} ${match.awayTeam}`);
      }
      updated++;
    }
    if (updated > 0) saveDatabase();
  } catch (err) {
    console.error("[Live Sync] Erro:", err);
  }
}

// Sincroniza apenas datas próximas (janela em dias) para updates periódicos
async function syncRecentMatches() {
  const now = new Date();
  const dates: string[] = [];
  for (let offset = -1; offset <= 2; offset++) {
    const d = new Date(now.getTime() + offset * 24 * 60 * 60 * 1000);
    dates.push(
      `${d.getUTCFullYear()}${(d.getUTCMonth()+1).toString().padStart(2,"0")}${d.getUTCDate().toString().padStart(2,"0")}`
    );
  }
  await syncScheduleFromESPN(dates);
}

async function syncScheduleFromESPN(onlyDates?: string[]) {
  try {
    const isFullSync = !onlyDates;
    if (isFullSync) console.log("[ESPN Sync] Iniciando sincronização com dados reais da Copa 2026...");

    // 1. Buscar grupos reais da ESPN
    const standRes = await fetch("https://site.api.espn.com/apis/v2/sports/soccer/fifa.world/standings?season=2026");
    const standData: any = standRes.ok ? await standRes.json() : {};
    const groupMap: Record<string, string> = {}; // abbr → grupo (A-L)
    (standData.children || []).forEach((g: any) => {
      const letter = (g.name || "").replace("Group ", "").trim();
      (g.standings?.entries || []).forEach((e: any) => {
        if (e.team?.abbreviation) groupMap[e.team.abbreviation] = letter;
      });
    });

    // 2. Buscar partidas — range completo no sync inicial, janela reduzida nos periódicos
    const dates: string[] = onlyDates ?? ([] as string[]);
    if (!onlyDates) {
      for (let d = 11; d <= 30; d++) dates.push(`202606${d.toString().padStart(2, "0")}`);
      for (let d = 1; d <= 19; d++) dates.push(`202607${d.toString().padStart(2, "0")}`);
    }

    const espnMatches: Match[] = [];

    for (const dateStr of dates) {
      try {
        const res = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard?dates=${dateStr}`);
        if (!res.ok) continue;
        const data: any = await res.json();
        for (const ev of (data.events || [])) {
          const comp = ev.competitions?.[0];
          if (!comp) continue;
          const home = comp.competitors?.find((c: any) => c.homeAway === "home");
          const away = comp.competitors?.find((c: any) => c.homeAway === "away");
          if (!home || !away) continue;

          const hAbbr = home.team?.abbreviation || "";
          const aAbbr = away.team?.abbreviation || "";
          const hName = getTeamName(hAbbr, home.team?.displayName || hAbbr);
          const aName = getTeamName(aAbbr, away.team?.displayName || aAbbr);

          // Converte para BRT (UTC-3)
          const dt = new Date(ev.date);
          const brt = new Date(dt.getTime() - 3 * 60 * 60 * 1000);
          const dateBRT = `${brt.getUTCFullYear()}-${(brt.getUTCMonth()+1).toString().padStart(2,"0")}-${brt.getUTCDate().toString().padStart(2,"0")}`;
          const timeBRT = `${brt.getUTCHours().toString().padStart(2,"0")}:${brt.getUTCMinutes().toString().padStart(2,"0")}`;

          const stage = inferStage(ev.date);
          const matchId = `espn_${ev.id}`;
          // Prefer live groupMap; fall back to previously stored group for this match
          const existingMatch = db.matches.find(m => m.id === matchId);
          const group = groupMap[hAbbr] || groupMap[aAbbr] || existingMatch?.group;
          const status = comp.status?.type?.name || "";
          const finished = status === "STATUS_FINAL" || status === "STATUS_FULL_TIME";
          const hScore = finished ? parseInt(home.score ?? "0") : undefined;
          const aScore = finished ? parseInt(away.score ?? "0") : undefined;
          let winner: string | undefined;
          if (finished && hScore !== undefined && aScore !== undefined) {
            if (hScore > aScore) winner = "home";
            else if (aScore > hScore) winner = "away";
            else {
              // Jogo empatado no tempo regulamentar — verificar pênaltis (knockout)
              const hShootout = parseInt(home.shootoutScore ?? "0");
              const aShootout = parseInt(away.shootoutScore ?? "0");
              if (hShootout > aShootout) winner = "home";
              else if (aShootout > hShootout) winner = "away";
              else winner = "draw"; // empate válido (fase de grupos)
            }
          }

          espnMatches.push({
            id: matchId,
            homeTeam: hName,
            awayTeam: aName,
            date: dateBRT,
            time: timeBRT,
            stage,
            group: group || undefined,
            finished,
            homeScore: hScore,
            awayScore: aScore,
            winner: winner as any
          });
        }
      } catch (_) {}
      await new Promise(r => setTimeout(r, 60));
    }

    if (espnMatches.length === 0) {
      console.log("[ESPN Sync] Nenhuma partida retornada pela ESPN.");
      return;
    }

    // 3. Sincronizar times reais da ESPN (48 seleções)
    const ISO_CODE: Record<string, string> = {
      MEX:"mx", CZE:"cz", KOR:"kr", RSA:"za",
      CAN:"ca", BIH:"ba", SUI:"ch", QAT:"qa",
      BRA:"br", SCO:"gb-sct", HAI:"ht", MAR:"ma",
      PAR:"py", TUR:"tr", AUS:"au", USA:"us",
      ECU:"ec", GER:"de", CIV:"ci", CUW:"cw",
      NED:"nl", SWE:"se", JPN:"jp", TUN:"tn",
      BEL:"be", IRN:"ir", EGY:"eg", NZL:"nz",
      ESP:"es", URU:"uy", KSA:"sa", CPV:"cv",
      NOR:"no", FRA:"fr", SEN:"sn", IRQ:"iq",
      ARG:"ar", AUT:"at", ALG:"dz", JOR:"jo",
      COL:"co", POR:"pt", UZB:"uz", COD:"cd",
      ENG:"gb-eng", CRO:"hr", PAN:"pa", GHA:"gh"
    };
    const FIFA_RANKING: Record<string, number> = {
      MEX:13,CZE:36,KOR:22,RSA:63,CAN:44,BIH:64,SUI:19,QAT:72,
      BRA:5,SCO:39,HAI:89,MAR:14,PAR:58,TUR:26,AUS:24,USA:16,
      ECU:40,GER:12,CIV:48,CUW:85,NED:7,SWE:25,JPN:15,TUN:32,
      BEL:3,IRN:21,EGY:52,NZL:95,ESP:6,URU:17,KSA:56,CPV:82,
      NOR:34,FRA:2,SEN:18,IRQ:75,ARG:1,AUT:29,ALG:33,JOR:87,
      COL:23,POR:8,UZB:70,COD:61,ENG:4,CRO:10,PAN:54,GHA:60
    };
    const espnTeams: Team[] = [];
    (standData.children || []).forEach((g: any) => {
      const letter = (g.name || "").replace("Group ", "").trim();
      (g.standings?.entries || []).forEach((e: any) => {
        const abbr: string = e.team?.abbreviation || "";
        const ptName = ESPN_PT[abbr] || e.team?.displayName || abbr;
        espnTeams.push({
          id: abbr.toLowerCase(),
          name: ptName,
          code: ISO_CODE[abbr] || abbr.toLowerCase(),
          flag: "",
          group: letter,
          fifaRanking: FIFA_RANKING[abbr] || 99
        });
      });
    });
    if (espnTeams.length > 0) {
      db.teams = espnTeams;
      if (isMySQLActive()) {
        const pool = (global as any).__mysqlPool;
        if (pool) {
          for (const t of espnTeams) {
            await pool.query(
              `INSERT INTO teams (id, name, code, flag, \`group\`, fifaRanking)
               VALUES (?,?,?,?,?,?)
               ON DUPLICATE KEY UPDATE name=VALUES(name), \`group\`=VALUES(\`group\`), fifaRanking=VALUES(fifaRanking)`,
              [t.id, t.name, t.code, t.flag, t.group, t.fifaRanking]
            ).catch(() => {});
          }
        }
      }
      console.log(`[ESPN Sync] ${espnTeams.length} seleções sincronizadas.`);
    }

    // 4. Substituir partidas no DB (preserva bets existentes)
    const existingBetMatchIds = new Set(db.bets.map(b => b.matchId));

    // Remove partidas sem bets associadas
    db.matches = db.matches.filter(m => existingBetMatchIds.has(m.id));

    // Adiciona/atualiza partidas da ESPN
    for (const em of espnMatches) {
      const idx = db.matches.findIndex(m => m.id === em.id);
      if (idx >= 0) {
        // Atualiza horário e grupo sempre
        db.matches[idx].time = em.time;
        if (em.group) db.matches[idx].group = em.group;
        // Só atualiza placar/resultado/status se ESPN confirmar finalizado
        // OU se o jogo ainda não estiver finalizado no banco — evita resetar correções manuais
        if (em.finished || !db.matches[idx].finished) {
          db.matches[idx].finished = em.finished;
          db.matches[idx].homeScore = em.homeScore;
          db.matches[idx].awayScore = em.awayScore;
          db.matches[idx].winner = em.winner;
          if (em.finished) db.matches[idx].isLive = undefined;
        }
      } else {
        db.matches.push(em);
      }
    }

    recalculateAllScores();
    saveDatabase();

    // 4. Atualizar no MySQL também
    if (isMySQLActive()) {
      const pool = (global as any).__mysqlPool;
      if (pool) {
        for (const em of espnMatches) {
          await pool.query(
            `INSERT INTO matches (id, homeTeam, awayTeam, homeScore, awayScore, date, time, group_char, stage, finished, winner)
             VALUES (?,?,?,?,?,?,?,?,?,?,?)
             ON DUPLICATE KEY UPDATE time=VALUES(time), finished=VALUES(finished),
             homeScore=VALUES(homeScore), awayScore=VALUES(awayScore), winner=VALUES(winner)`,
            [em.id, em.homeTeam, em.awayTeam, em.homeScore??null, em.awayScore??null,
             em.date, em.time??null, em.group??null, em.stage, em.finished?1:0, em.winner??null]
          ).catch(()=>{});
        }
      }
    }

    if (isFullSync)
      console.log(`[ESPN Sync] ${espnMatches.length} partidas sincronizadas com dados reais da Copa 2026.`);
    else
      console.log(`[ESPN Sync] Atualização periódica: ${espnMatches.filter(m => m.finished).length} jogos encerrados / ${espnMatches.length} verificados.`);
  } catch (err) {
    console.error("[ESPN Sync] Erro:", err);
  }
}

// ─── WhatsApp via Evolution API ───────────────────────────────────────────────
const EVOLUTION_URL      = process.env.EVOLUTION_API_URL      || "https://whatsapp-evolution-api.rhhcv5.easypanel.host";
const EVOLUTION_KEY      = process.env.EVOLUTION_API_KEY      || "429683C4C977415CAAFCCE10F7D57E11";
const EVOLUTION_INSTANCE = process.env.EVOLUTION_INSTANCE     || "ENTERPRISE";

// Guarda quais jogos já foram notificados (evita duplicatas entre restarts via persistência simples)
const whatsappNotifiedMatches = new Set<string>();

interface WhatsAppLog {
  matchId: string;
  matchLabel: string;
  sentAt: string;
  totalSent: number;
  totalFailed: number;
}
const whatsappLogs: WhatsAppLog[] = [];

async function sendWhatsAppText(phone: string, text: string): Promise<boolean> {
  const clean = phone.replace(/\D/g, "");
  const number = clean.startsWith("55") ? clean : `55${clean}`;
  try {
    const res = await fetch(`${EVOLUTION_URL}/message/sendText/${EVOLUTION_INSTANCE}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": EVOLUTION_KEY },
      body: JSON.stringify({ number, text })
    });
    return res.ok;
  } catch {
    return false;
  }
}

const DEFAULT_TEMPLATE =
  `⚽ *BOLÃO COPA 2026*\n\n` +
  `Olá {nome}! Daqui a 30 minutos começa:\n\n` +
  `🏆 *{jogo}*\n` +
  `📅 {data} às {hora} (horário de Brasília)\n\n` +
  `Já fez seu palpite? Corre lá! 🎯\n` +
  `👉 bolao.esolucoesia.com`;

async function notifyMatchWhatsApp(match: Match, template?: string) {
  const activeUsers = db.users.filter(u => u.pixConfirmed && !u.isAdmin && u.phone);
  if (activeUsers.length === 0) {
    console.log("[WhatsApp] Nenhum usuário ativo para notificar.");
    return;
  }

  const label = `${match.homeTeam} x ${match.awayTeam}`;
  const timeStr = match.time || "em breve";
  const dateStr = match.date ? match.date.split("-").reverse().join("/") : "";
  const tpl = template || DEFAULT_TEMPLATE;

  console.log(`[WhatsApp] Iniciando envio (${activeUsers.length} usuários): ${label}`);
  let sent = 0, failed = 0;

  for (let i = 0; i < activeUsers.length; i++) {
    const user = activeUsers[i];
    const firstName = user.name.split(" ")[0];

    const msg = tpl
      .replace(/\{nome\}/gi, firstName)
      .replace(/\{nome_completo\}/gi, user.name)
      .replace(/\{jogo\}/gi, label)
      .replace(/\{data\}/gi, dateStr)
      .replace(/\{hora\}/gi, timeStr);

    const ok = await sendWhatsAppText(user.phone, msg);
    ok ? sent++ : failed++;

    if (i < activeUsers.length - 1) {
      // Pausa obrigatória de 2 min a cada 50 mensagens (anti-ban)
      if ((i + 1) % 50 === 0) {
        console.log(`[WhatsApp] Pausa de segurança 2min após ${i + 1} mensagens...`);
        await new Promise(r => setTimeout(r, 120_000));
      } else {
        // Delay aleatório 8–25 segundos (simula comportamento humano)
        const delay = 8_000 + Math.random() * 17_000;
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }

  const log: WhatsAppLog = {
    matchId: match.id,
    matchLabel: label,
    sentAt: new Date().toLocaleString("pt-BR"),
    totalSent: sent,
    totalFailed: failed
  };
  whatsappLogs.unshift(log);
  if (whatsappLogs.length > 30) whatsappLogs.length = 30;

  console.log(`[WhatsApp] Concluído para ${label}: ${sent} enviados, ${failed} falhas.`);
}

// Verifica a cada minuto se algum jogo começa em ~30 min
async function checkUpcomingMatches() {
  // Usa UTC real — match.time é BRT, então usamos offset explícito -03:00 para converter corretamente
  const nowMs = Date.now();

  for (const match of db.matches) {
    if (match.finished) continue;
    if (whatsappNotifiedMatches.has(match.id)) continue;
    if (!match.time) continue;
    if (match.homeTeam.startsWith("Pendente") || match.homeTeam.startsWith("Vencedor")) continue;

    // Parse explícito com offset BRT para obter UTC correto independente do timezone do servidor
    const matchDt = new Date(`${match.date}T${match.time}:00-03:00`);
    const diffMin = (matchDt.getTime() - nowMs) / 60_000;

    // Janela 28–32 min (tolerância para não perder o disparo entre ticks de 1 min)
    if (diffMin >= 28 && diffMin <= 32) {
      whatsappNotifiedMatches.add(match.id);
      console.log(`[WhatsApp] Jogo em ~30min detectado: ${match.homeTeam} x ${match.awayTeam} (${match.time} BRT, diff=${diffMin.toFixed(1)}min)`);
      notifyMatchWhatsApp(match); // fire-and-forget
    }
  }
}

startServer();
