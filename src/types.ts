export interface Team {
  id: string;
  name: string;
  code: string;
  flag: string; // Emoji bander ou URL da bandeira elegante
  group: string; // A - L
  fifaRanking: number;
}

export interface Match {
  id: string;
  homeTeam: string; // Team ID ou nome para simplificar
  awayTeam: string; // Team ID ou nome para simplificar
  homeScore?: number;
  awayScore?: number;
  date: string; // ex: '2026-06-14'
  time?: string; // ex: '18:00'
  group?: string; // se for fase de grupos
  stage: 'group' | 'r32' | 'r16' | 'qf' | 'sf' | 'final' | 'third_place';
  finished: boolean;
  isLive?: boolean; // true quando o jogo está em andamento com placar ao vivo
  winner?: string; // 'home' | 'away' | 'draw' (note: r32+ can't draw, winner is home or away)
  consensus?: {
    homePercent: number;
    drawPercent: number;
    awayPercent: number;
    total: number;
  };
}

export interface Bet {
  id: string;
  userId: string;
  matchId: string;
  winner: 'home' | 'away' | 'draw'; // vencedor escolhido (OBRIGATÓRIO)
  homeScore?: number; // placar previsto (OPCIONAL)
  awayScore?: number; // placar previsto (OPCIONAL)
  pointsEarned?: number; // calculado após jogo finalizado (50 ou 100 ou 0)
}

export interface User {
  id: string;
  name: string;
  phone: string;
  accessCode?: string; // código de 4 dígitos para login
  points: number;
  pixConfirmed: boolean;
  emailSent: boolean;
  isAdmin?: boolean;
  exactScores?: number;
  correctWinners?: number;
  championPick?: string; // team id escolhido como campeão
}

export interface DashboardStats {
  participantsCount: number;
  teamsCount: number;
  averagePoints: number;
}
