import React from "react";
import { Check, HelpCircle, Lock, Calendar, Clock, Timer, AlertCircle } from "lucide-react";
import { Match, Bet, Team } from "../types";
import TeamFlag from "./TeamFlag";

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

interface KnockoutBracketProps {
  matches: Match[];
  userBets: Bet[];
  teams: Team[];
  nowMs: number;
  onOpenBet: (match: Match) => void;
}

export default function KnockoutBracket({ matches, userBets, teams: _teams, nowMs, onOpenBet }: KnockoutBracketProps) {
  const allR32 = matches
    .filter(m => m.stage === "r32")
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));

  const finishedMatches = allR32.filter(m => m.finished);
  const upcomingMatches = allR32.filter(m => !m.finished);

  const isPending = (teamName: string) =>
    teamName.startsWith("Pendente") || teamName.startsWith("Vencedor") || teamName.startsWith("Perdedor");

  const renderCard = (match: Match) => {
    const userBet = userBets.find(b => b.matchId === match.id);
    const status = getMatchStatus(match, nowMs);
    const isLocked = status === "locked" || status === "finished";
    const matchStartMs = match.time
      ? new Date(`${match.date}T${match.time}:00-03:00`).getTime()
      : 0;
    const remainingMs = GRACE_MS - (nowMs - matchStartMs);
    const countdown = status === "grace" ? formatCountdown(remainingMs) : "";
    const isUrgent = status === "grace" && remainingMs < 3 * 60 * 1000;
    const homePending = isPending(match.homeTeam);
    const awayPending = isPending(match.awayTeam);
    const homeIsWinner = match.finished && match.winner === "home";
    const awayIsWinner = match.finished && match.winner === "away";

    return (
      <div
        key={match.id}
        onClick={() => !isLocked && !homePending && !awayPending && onOpenBet(match)}
        className={`glass-panel rounded-2xl border p-4 transition-all flex flex-col gap-3 relative overflow-hidden ${
          status === "finished"
            ? "border-slate-800/60 opacity-90"
            : status === "locked"
              ? "border-slate-800/80 opacity-80"
              : status === "grace"
                ? isUrgent
                  ? "border-rose-500/50 bg-rose-500/5 cursor-pointer"
                  : "border-amber-500/40 bg-amber-500/5 cursor-pointer"
                : "border-slate-700 hover:border-amber-500/40 active:scale-98 cursor-pointer"
        }`}
      >
        {/* Meta: data + horário */}
        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
          <Calendar className="w-3 h-3 text-amber-400" />
          <span>{match.date.split("-").reverse().join("/")}</span>
          {match.time && (
            <>
              <Clock className="w-3 h-3 text-slate-500" />
              <span>{match.time}</span>
            </>
          )}
        </div>

        {/* Confronto principal — bandeiras grandes */}
        <div className="flex items-center justify-between gap-2">
          {/* Time da casa */}
          <div
            className={`flex-1 flex flex-col items-center gap-2 py-2 rounded-xl transition-all ${
              homeIsWinner
                ? "bg-emerald-500/10 border border-emerald-500/30"
                : match.finished && !homeIsWinner
                  ? "opacity-40"
                  : ""
            }`}
          >
            {homePending ? (
              <div className="w-14 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
                <span className="text-slate-500 text-[8px] font-mono text-center leading-tight px-1">
                  A definir
                </span>
              </div>
            ) : (
              <TeamFlag
                teamName={match.homeTeam}
                className="w-14 h-10 object-cover rounded-lg shadow-lg border border-slate-700/50"
              />
            )}
            <span
              className={`text-[11px] font-black text-center leading-tight max-w-[90px] ${
                homePending
                  ? "text-slate-500 italic font-normal text-[10px]"
                  : homeIsWinner
                    ? "text-emerald-400"
                    : "text-white"
              }`}
            >
              {homePending
                ? match.homeTeam.replace(/^Pendente \(/, "").replace(/\)$/, "")
                : match.homeTeam}
            </span>
            {homeIsWinner && (
              <span className="text-[9px] font-black text-emerald-400 uppercase tracking-wider flex items-center gap-0.5">
                <Check className="w-2.5 h-2.5" /> Avançou
              </span>
            )}
          </div>

          {/* Placar / VS central */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            {match.finished ? (
              <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 font-mono text-base font-black text-emerald-400 flex items-center gap-1.5 select-none">
                <span>{match.homeScore}</span>
                <span className="text-slate-600 font-normal text-sm">:</span>
                <span>{match.awayScore}</span>
              </div>
            ) : match.isLive ? (
              <div className="flex flex-col items-center gap-0.5">
                <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-red-500/40 font-mono text-base font-black text-amber-400 flex items-center gap-1.5">
                  <span>{match.homeScore ?? 0}</span>
                  <span className="text-slate-600 font-normal text-sm">:</span>
                  <span>{match.awayScore ?? 0}</span>
                </div>
                <span className="flex items-center gap-0.5 text-[8px] text-red-400 font-mono font-black">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping inline-block" />
                  AO VIVO
                </span>
              </div>
            ) : (
              <span className="text-sm font-black text-slate-500 tracking-widest">×</span>
            )}
          </div>

          {/* Time visitante */}
          <div
            className={`flex-1 flex flex-col items-center gap-2 py-2 rounded-xl transition-all ${
              awayIsWinner
                ? "bg-emerald-500/10 border border-emerald-500/30"
                : match.finished && !awayIsWinner
                  ? "opacity-40"
                  : ""
            }`}
          >
            {awayPending ? (
              <div className="w-14 h-10 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
                <span className="text-slate-500 text-[8px] font-mono text-center leading-tight px-1">
                  A definir
                </span>
              </div>
            ) : (
              <TeamFlag
                teamName={match.awayTeam}
                className="w-14 h-10 object-cover rounded-lg shadow-lg border border-slate-700/50"
              />
            )}
            <span
              className={`text-[11px] font-black text-center leading-tight max-w-[90px] ${
                awayPending
                  ? "text-slate-500 italic font-normal text-[10px]"
                  : awayIsWinner
                    ? "text-emerald-400"
                    : "text-white"
              }`}
            >
              {awayPending
                ? match.awayTeam.replace(/^Pendente \(/, "").replace(/\)$/, "")
                : match.awayTeam}
            </span>
            {awayIsWinner && (
              <span className="text-[9px] font-black text-emerald-400 uppercase tracking-wider flex items-center gap-0.5">
                <Check className="w-2.5 h-2.5" /> Avançou
              </span>
            )}
          </div>
        </div>

        {/* Rodapé: status do palpite */}
        {status === "grace" && !userBet && (
          <div
            className={`border-t pt-2 flex items-center justify-between ${
              isUrgent ? "border-rose-500/30" : "border-amber-500/20"
            }`}
          >
            <span
              className={`flex items-center gap-1.5 font-bold text-[11px] ${
                isUrgent ? "text-rose-400 animate-pulse" : "text-amber-400"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Toque para palpitar!
            </span>
            <span
              className={`flex items-center gap-1 font-black font-mono text-sm tabular-nums ${
                isUrgent ? "text-rose-400" : "text-amber-400"
              }`}
            >
              <Timer className="w-3.5 h-3.5 shrink-0" />
              {countdown}
            </span>
          </div>
        )}
        {status === "grace" && userBet && (
          <div className="border-t border-amber-500/20 pt-2 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5">
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 font-semibold">Palpite registrado</span>
            </div>
            <span
              className={`flex items-center gap-1 font-black font-mono text-sm tabular-nums ${
                isUrgent ? "text-rose-400 animate-pulse" : "text-amber-400"
              }`}
            >
              <Timer className="w-3.5 h-3.5 shrink-0" />
              {countdown}
            </span>
          </div>
        )}
        {status === "locked" && (
          <div className="border-t border-slate-800/60 pt-2 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-slate-500 font-bold text-[11px]">Palpites encerrados</span>
          </div>
        )}
        {status === "upcoming" && !userBet && !homePending && !awayPending && (
          <div className="border-t border-slate-800/60 pt-2">
            <span className="text-amber-500 flex items-center gap-1 font-semibold animate-pulse text-[11px]">
              <HelpCircle className="w-3.5 h-3.5" />
              Toque para definir seu palpite
            </span>
          </div>
        )}
        {status === "upcoming" && userBet && (
          <div className="border-t border-slate-800/60 pt-2 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5">
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-400 font-semibold">Palpite registrado</span>
            </div>
            <span className="text-slate-500 font-mono text-[10px]">
              {userBet.winner === "home"
                ? match.homeTeam
                : userBet.winner === "away"
                  ? match.awayTeam
                  : "Empate"}
              {userBet.homeScore !== undefined
                ? ` · ${userBet.homeScore}x${userBet.awayScore}`
                : ""}
            </span>
          </div>
        )}
        {status === "finished" && userBet && (
          <div className="border-t border-slate-800/60 pt-2 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1.5">
              {userBet.pointsEarned != null && userBet.pointsEarned > 0
                ? <Check className="w-3 h-3 text-emerald-400" />
                : <AlertCircle className="w-3 h-3 text-slate-500" />}
              <span className={userBet.pointsEarned != null && userBet.pointsEarned > 0 ? "text-emerald-400 font-semibold" : "text-slate-500 font-semibold"}>
                {userBet.winner === "home"
                  ? match.homeTeam
                  : userBet.winner === "away"
                    ? match.awayTeam
                    : "Empate"}
                {userBet.homeScore !== undefined ? ` · ${userBet.homeScore}x${userBet.awayScore}` : ""}
              </span>
            </div>
            {userBet.pointsEarned != null ? (
              userBet.pointsEarned === 100 ? (
                <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-extrabold px-2 py-0.5 rounded border border-emerald-500/20">
                  +100 pts ⭐
                </span>
              ) : userBet.pointsEarned === 50 ? (
                <span className="bg-emerald-500/5 text-emerald-400/80 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-500/10">
                  +50 pts
                </span>
              ) : (
                <span className="bg-slate-900 text-slate-600 text-[10px] font-mono px-2 py-0.5 rounded">
                  0 pts
                </span>
              )
            ) : null}
          </div>
        )}
        {status === "finished" && !userBet && (
          <div className="border-t border-slate-800/60 pt-2 flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-slate-600 font-bold text-[11px]">Sem palpite neste jogo</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Resultados — jogos finalizados */}
      {finishedMatches.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Check className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wide">
              Resultados — 16 Avos
            </span>
            <span className="ml-auto text-[10px] text-slate-500 font-mono">
              {finishedMatches.length} jogo{finishedMatches.length !== 1 ? "s" : ""}
            </span>
          </div>
          {finishedMatches.map(m => renderCard(m))}
        </div>
      )}

      {/* Próximos confrontos */}
      {upcomingMatches.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <span className="w-4 h-4 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-[9px] font-black text-amber-400">
              {upcomingMatches.length}
            </span>
            <span className="text-xs font-extrabold uppercase tracking-wide text-amber-400">
              Próximos · 16 Avos
            </span>
          </div>
          {upcomingMatches.map(m => renderCard(m))}
        </div>
      )}

      {allR32.length === 0 && (
        <div className="text-center py-10 text-slate-500 text-xs font-mono border border-dashed border-slate-800 rounded-xl">
          Nenhum jogo do mata-mata disponível ainda
        </div>
      )}
    </div>
  );
}
