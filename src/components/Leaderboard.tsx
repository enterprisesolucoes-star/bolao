import React, { useState, useEffect } from "react";
import { Clock, Trophy, Target, CheckCircle2, AlertCircle, Zap, Youtube, ExternalLink, Timer, BarChart2 } from "lucide-react";
import { User, Match, Bet } from "../types";
import TeamFlag from "./TeamFlag";

interface DashboardProps {
  currentUser: User;
  refreshTrigger: number;
  onBetMatch?: (match: Match) => void;
}

const GRACE_MS = 10 * 60 * 1000;

function getMatchStatus(match: Match, nowMs: number): "upcoming" | "grace" | "locked" | "finished" {
  if (match.finished) return "finished";
  if (!match.time) return "upcoming";
  const matchStartMs = new Date(`${match.date}T${match.time}:00-03:00`).getTime();
  const elapsed = nowMs - matchStartMs;
  if (elapsed < 0) return "upcoming";
  if (elapsed < GRACE_MS) return "grace";
  return "locked";
}

function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function Leaderboard({ currentUser, refreshTrigger, onBetMatch }: DashboardProps) {
  const [todayMatches, setTodayMatches] = useState<Match[]>([]);
  const [userBets, setUserBets] = useState<Bet[]>([]);
  const [participantsCount, setParticipantsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState(Date.now());
  const [hasLive, setHasLive] = useState(false);

  // Estatísticas da Copa
  const [totalGames, setTotalGames] = useState(0);
  const [avgGoals, setAvgGoals] = useState("0.0");

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const fetchData = async () => {
    try {
      const [matchRes, dashRes, betRes] = await Promise.all([
        fetch("/api/matches"),
        fetch("/api/dashboard"),
        fetch(`/api/bets/${currentUser.id}`)
      ]);

      if (matchRes.ok) {
        const allMatches: Match[] = await matchRes.json();
        const nowBRT = new Date(Date.now() - 3 * 60 * 60 * 1000);
        const todayBRT = nowBRT.toISOString().slice(0, 10);
        const todays = allMatches
          .filter(m => m.date === todayBRT)
          .sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
        setTodayMatches(todays);
        setHasLive(todays.some(m => m.isLive));

        // Estatísticas com jogos finalizados
        const finished = allMatches.filter(m => m.finished && m.homeScore != null && m.awayScore != null);
        const totalGoals = finished.reduce((acc, m) => acc + (m.homeScore ?? 0) + (m.awayScore ?? 0), 0);
        setTotalGames(finished.length);
        setAvgGoals(finished.length > 0 ? (totalGoals / finished.length).toFixed(1) : "0.0");

      }

      if (dashRes.ok) {
        const d = await dashRes.json();
        setParticipantsCount(d.participantsCount || 0);
      }

      if (betRes.ok) {
        setUserBets(await betRes.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [refreshTrigger]);

  // Polling a cada 60s quando há jogo ao vivo
  useEffect(() => {
    if (!hasLive) return;
    const id = setInterval(fetchData, 60 * 1000);
    return () => clearInterval(id);
  }, [hasLive]);

  const hasBet = (matchId: string) => userBets.some(b => b.matchId === matchId);

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 pb-20">

      {/* Boas vindas */}
      <div className="text-center pt-1">
        <h2 className="text-base font-black text-white tracking-tight">Dashboard</h2>
        <p className="text-[10px] text-slate-400 font-mono">{participantsCount} participante{participantsCount !== 1 ? "s" : ""} no bolão</p>
      </div>

      {/* Banner CazeTV */}
      <a 
        href="https://www.youtube.com/@CazeTV" 
        target="_blank" 
        rel="noopener noreferrer"
        className="bg-red-600/10 border border-red-500/30 rounded-xl p-3 flex items-center justify-between group hover:bg-red-600/20 transition-all cursor-pointer no-underline"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-red-600 flex items-center justify-center shadow-[0_0_15px_rgba(220,38,38,0.5)] group-hover:scale-110 transition-transform">
            <Youtube className="w-6 h-6 text-white fill-current" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-black text-white leading-tight">Assista na CazeTV</h3>
            <p className="text-[10px] text-slate-400 font-mono">Transmissão oficial ao vivo no YouTube</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="bg-red-600 px-2 py-0.5 rounded text-[9px] font-black text-white uppercase tracking-tighter animate-pulse">
            Live
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-slate-500 group-hover:text-white transition-colors" />
        </div>
      </a>

      {/* Card de Estatísticas da Copa */}
      {totalGames > 0 && (
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-extrabold text-cyan-400 uppercase tracking-wide">Estatísticas da Copa</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-900/60 rounded-xl p-2.5 text-center border border-slate-800">
              <p className="text-xl font-black text-white">{totalGames}</p>
              <p className="text-[9px] text-slate-500 font-mono uppercase leading-tight mt-0.5">Jogos<br/>Realizados</p>
            </div>
            <div className="bg-slate-900/60 rounded-xl p-2.5 text-center border border-slate-800">
              <p className="text-xl font-black text-emerald-400">{avgGoals}</p>
              <p className="text-[9px] text-slate-500 font-mono uppercase leading-tight mt-0.5">Média de<br/>Gols/Jogo</p>
            </div>
          </div>
        </div>
      )}

      {/* Jogos de Hoje */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 px-1">
          <Clock className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-extrabold text-white uppercase tracking-wide">Jogos de Hoje</span>
          {!loading && (
            <span className="ml-auto text-[10px] text-slate-400 font-mono">
              {todayMatches.length > 0 ? `${todayMatches.length} partida${todayMatches.length > 1 ? "s" : ""}` : "Nenhum jogo hoje"}
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-6">
            <span className="w-5 h-5 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : todayMatches.length === 0 ? (
          <div className="bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-5 text-center">
            <p className="text-xs text-slate-500 font-mono">Sem jogos programados para hoje</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayMatches.map(m => {
              const status = getMatchStatus(m, nowMs);
              const betPlaced = hasBet(m.id);
              const canBet = (currentUser.pixConfirmed || currentUser.isAdmin) && (status === "upcoming" || status === "grace") && !betPlaced;
              const betDone = (currentUser.pixConfirmed || currentUser.isAdmin) && betPlaced;

              const matchStartMs = m.time ? new Date(`${m.date}T${m.time}:00-03:00`).getTime() : 0;
              const remainingMs = GRACE_MS - (nowMs - matchStartMs);
              const countdown = status === "grace" ? formatCountdown(remainingMs) : "";
              const isUrgent = status === "grace" && remainingMs < 3 * 60 * 1000;

              return (
                <div key={m.id} className={`rounded-xl border overflow-hidden ${
                  status === "grace" ? (isUrgent ? "border-rose-500/40 bg-rose-500/5" : "border-amber-500/40 bg-amber-500/5") :
                  "border-slate-800 bg-slate-900/70"
                }`}>
                  {/* Status badge */}
                  <div className="flex items-center justify-between px-3 pt-2 pb-1">
                    {m.group && <span className="text-[9px] font-mono text-slate-500 uppercase">Grupo {m.group}</span>}
                    <span className="ml-auto flex items-center gap-2">
                      {status === "grace" && (
                        <span className={`flex items-center gap-1 font-black font-mono text-[11px] tabular-nums ${isUrgent ? "text-rose-400" : "text-amber-400"}`}>
                          <Timer className="w-3 h-3 shrink-0" />
                          {countdown}
                        </span>
                      )}
                      {(status === "grace" || status === "locked") && !m.isLive && (
                        <span className="flex items-center gap-1 text-[10px] font-black text-amber-400 font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping inline-block" />
                          Em andamento
                        </span>
                      )}
                      {m.isLive && (
                        <span className="flex items-center gap-1 text-[10px] font-black text-red-400 font-mono">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping inline-block" />
                          Ao Vivo
                        </span>
                      )}
                      {status === "finished" && (
                        <span className="text-[10px] font-bold text-slate-400 font-mono">Encerrado</span>
                      )}
                      {status === "upcoming" && m.time && (
                        <span className="text-[10px] font-bold text-emerald-400 font-mono">{m.time} BRT</span>
                      )}
                    </span>
                  </div>

                  {/* Confronto */}
                  <div className="flex items-center gap-2 px-3 pb-2">
                    <div className="flex-1 flex flex-col items-end gap-1 min-w-0">
                      <TeamFlag teamName={m.homeTeam} className="w-9 h-6 object-cover rounded shadow border border-slate-700" />
                      <span className="text-[11px] font-bold text-slate-200 text-right leading-tight">{m.homeTeam}</span>
                    </div>

                    <div className="shrink-0 min-w-[52px] text-center">
                      {(status === "finished" || m.isLive) ? (
                        <div className="flex flex-col items-center gap-0.5">
                          <div>
                            <span className={`text-xl font-black font-mono ${m.isLive ? "text-amber-400" : "text-white"}`}>{m.homeScore ?? "0"}</span>
                            <span className="text-slate-500 font-mono mx-0.5">×</span>
                            <span className={`text-xl font-black font-mono ${m.isLive ? "text-amber-400" : "text-white"}`}>{m.awayScore ?? "0"}</span>
                          </div>
                          {m.isLive && (
                            <span className="flex items-center gap-1 text-[8px] font-black text-red-400 uppercase tracking-wider">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping inline-block" />
                              Ao Vivo
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500 font-mono font-bold">VS</span>
                      )}
                    </div>

                    <div className="flex-1 flex flex-col items-start gap-1 min-w-0">
                      <TeamFlag teamName={m.awayTeam} className="w-9 h-6 object-cover rounded shadow border border-slate-700" />
                      <span className="text-[11px] font-bold text-slate-200 text-left leading-tight">{m.awayTeam}</span>
                    </div>
                  </div>

                  {/* Ação de palpite */}
                  {(currentUser.pixConfirmed || currentUser.isAdmin) && (
                    <div className="border-t border-slate-800/60 px-3 py-2">
                      {status === "locked" && (
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span className="text-[11px] font-bold">Palpites encerrados</span>
                        </div>
                      )}
                      {status === "finished" && (
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <span className="text-[11px] font-mono">Jogo encerrado</span>
                        </div>
                      )}
                      {(status === "upcoming" || status === "grace") && betDone && (
                        <div className="flex items-center gap-1.5 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span className="text-[11px] font-bold">Palpite enviado</span>
                        </div>
                      )}
                      {canBet && (
                        <button
                          onClick={() => onBetMatch?.(m)}
                          className={`w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg active:scale-98 transition-all text-[11px] font-black cursor-pointer ${
                            isUrgent ? "bg-rose-500 hover:bg-rose-400 text-white animate-pulse" :
                            status === "grace" ? "bg-amber-500 hover:bg-amber-400 text-slate-950" :
                            "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                          }`}
                        >
                          <Zap className="w-3.5 h-3.5" />
                          {status === "grace" ? `Palpitar agora! ${countdown}` : "Fazer Palpite"}
                        </button>
                      )}
                      {!currentUser.pixConfirmed && !currentUser.isAdmin && (status === "upcoming" || status === "grace") && (
                        <span className="text-[11px] text-amber-500 font-mono">🔒 Ative seu Pix para palpitar</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Regras de Premiação */}
      <div className="bg-slate-950/60 border border-yellow-500/20 rounded-xl p-3.5 space-y-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-yellow-500" />
          <span className="text-xs font-extrabold text-yellow-400 uppercase tracking-wide">Regras de Premiação</span>
        </div>
        <div className="flex justify-between text-center">
          <div className="flex-1 border-r border-slate-800 pr-2">
            <div className="text-xl">🥇</div>
            <div className="text-base font-black text-white">70%</div>
            <div className="text-[9px] text-slate-400 font-mono">1º LUGAR</div>
          </div>
          <div className="flex-1 border-r border-slate-800 px-2">
            <div className="text-xl">🥈</div>
            <div className="text-base font-black text-white">20%</div>
            <div className="text-[9px] text-slate-400 font-mono">2º LUGAR</div>
          </div>
          <div className="flex-1 pl-2">
            <div className="text-xl">🥉</div>
            <div className="text-base font-black text-white">10%</div>
            <div className="text-[9px] text-slate-400 font-mono">3º LUGAR</div>
          </div>
        </div>
      </div>

      {/* Regras de Pontuação */}
      <div className="bg-slate-950/60 border border-emerald-500/20 rounded-xl p-3.5 space-y-3">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-extrabold text-emerald-400 uppercase tracking-wide">Regras de Pontuação</span>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between bg-slate-900/60 rounded-lg px-3 py-2">
            <span className="text-xs text-slate-300">🏆 Acertar Seleção Campeã</span>
            <span className="text-sm font-black text-yellow-400 font-mono">300 pts</span>
          </div>
          <div className="flex items-center justify-between bg-slate-900/60 rounded-lg px-3 py-2">
            <span className="text-xs text-slate-300">🎯 Acertar Vencedor + Placar</span>
            <span className="text-sm font-black text-emerald-400 font-mono">100 pts</span>
          </div>
          <div className="flex items-center justify-between bg-slate-900/60 rounded-lg px-3 py-2">
            <span className="text-xs text-slate-300">⚽ Acertar Vencedor</span>
            <span className="text-sm font-black text-emerald-400 font-mono">50 pts</span>
          </div>
        </div>
      </div>
    </div>
  );
}
