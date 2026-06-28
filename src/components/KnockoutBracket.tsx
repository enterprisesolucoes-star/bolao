import React, { useState } from "react";
import { Check, HelpCircle, Lock, Calendar, Clock, Timer, Trophy, AlertCircle } from "lucide-react";
import { Match, Bet, Team } from "../types";
import TeamFlag from "./TeamFlag";

type KnockoutStage = "r32" | "r16" | "qf" | "sf" | "final" | "third_place";

const STAGE_LABELS: Record<KnockoutStage, string> = {
  r32: "16 Avos",
  r16: "Oitavas",
  qf: "Quartas",
  sf: "Semifinal",
  final: "Final",
  third_place: "3º Lugar",
};

const STAGE_ORDER: KnockoutStage[] = ["r32", "r16", "qf", "sf", "final", "third_place"];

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
  const defaultStage = (): KnockoutStage => {
    for (const stage of STAGE_ORDER) {
      const stageMatches = matches.filter(m => m.stage === stage);
      if (stageMatches.some(m => !m.finished)) return stage;
    }
    return "final";
  };

  const [activeStage, setActiveStage] = useState<KnockoutStage>(defaultStage);

  const stageMatches = matches
    .filter(m => m.stage === activeStage)
    .sort((a, b) => a.date.localeCompare(b.date));

  const isPending = (teamName: string) =>
    teamName.startsWith("Pendente") || teamName.startsWith("Vencedor") || teamName.startsWith("Perdedor");

  return (
    <div className="space-y-4">
      {/* Pills de navegação por fase */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 flex-nowrap scrollbar-none">
        {STAGE_ORDER.map(stage => {
          // Só exibe a fase se houver pelo menos um jogo com times reais definidos
          const stageMatchList = matches.filter(m => m.stage === stage);
          const hasRealMatch = stageMatchList.some(m => !isPending(m.homeTeam) && !isPending(m.awayTeam));
          if (!hasRealMatch) return null;
          const hasOpen = stageMatchList.some(m => !m.finished);
          return (
            <button
              key={stage}
              onClick={() => setActiveStage(stage)}
              className={`shrink-0 px-3.5 py-1.5 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer flex items-center gap-1 ${
                activeStage === stage
                  ? "bg-amber-500 text-slate-950 font-black shadow"
                  : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600"
              }`}
            >
              {stage === "final" && <Trophy className="w-3 h-3" />}
              {STAGE_LABELS[stage]}
              {hasOpen && activeStage !== stage && (
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400 inline-block" />
              )}
            </button>
          );
        })}
      </div>

      {/* Título da fase */}
      <div className="flex items-center gap-2 px-1">
        {activeStage === "final" ? (
          <Trophy className="w-4 h-4 text-yellow-500" />
        ) : (
          <span className="w-4 h-4 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-[9px] font-black text-amber-400">
            {stageMatches.length}
          </span>
        )}
        <span className="text-xs font-extrabold uppercase tracking-wide text-amber-400">
          {STAGE_LABELS[activeStage]}
          {activeStage === "final"
            ? " — Grande Decisão"
            : ` · ${stageMatches.length} confronto${stageMatches.length !== 1 ? "s" : ""}`}
        </span>
      </div>

      {/* Cards de confronto */}
      <div className="space-y-3">
        {stageMatches.map(match => {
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
                activeStage === "final"
                  ? "border-yellow-500/30 bg-yellow-500/3"
                  : status === "finished"
                    ? "border-slate-800/80 opacity-75"
                    : status === "locked"
                      ? "border-slate-800/80 opacity-80"
                      : status === "grace"
                        ? isUrgent
                          ? "border-rose-500/50 bg-rose-500/5 cursor-pointer"
                          : "border-amber-500/40 bg-amber-500/5 cursor-pointer"
                        : "border-slate-700 hover:border-amber-500/40 active:scale-98 cursor-pointer"
              }`}
            >
              {/* Meta: data + fase */}
              <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
                <span className="flex items-center gap-2">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-amber-400" />
                    {match.date.split("-").reverse().join("/")}
                  </span>
                  {match.time && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      {match.time}
                    </span>
                  )}
                </span>
                <span
                  className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wide ${
                    activeStage === "final"
                      ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
                      : "bg-amber-500/10 text-amber-500 border-amber-500/30"
                  }`}
                >
                  {STAGE_LABELS[activeStage]}
                </span>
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
                  {activeStage === "final" && !match.finished && (
                    <Trophy className="w-4 h-4 text-yellow-500/50 mt-1" />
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
              {status === "finished" && !userBet && (
                <div className="border-t border-slate-800/60 pt-2 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-slate-600" />
                  <span className="text-slate-600 font-bold text-[11px]">Sem palpite neste jogo</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
