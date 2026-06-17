import { useState, useEffect } from "react";
import { X, Target, Trophy } from "lucide-react";
import TeamFlag from "./TeamFlag";

interface BetSummaryEntry {
  matchId: string;
  date: string;
  stage: string;
  group?: string;
  homeTeam: string;
  awayTeam: string;
  homeFlag: string;
  awayFlag: string;
  homeScore?: number;
  awayScore?: number;
  matchWinner?: string;
  betWinner: string;
  betHomeScore?: number;
  betAwayScore?: number;
  pointsEarned: number;
}

interface UserBetsModalProps {
  userId: string;
  userName: string;
  userPoints: number;
  onClose: () => void;
}

const STAGE_LABELS: Record<string, string> = {
  group: "Fase de Grupos",
  r32: "Oitavas de Final",
  r16: "Oitavas de Final",
  qf: "Quartas de Final",
  sf: "Semifinal",
  final: "Final",
  third_place: "3º Lugar",
};

function winnerLabel(winner: string, homeTeam: string, awayTeam: string) {
  if (winner === "home") return homeTeam;
  if (winner === "away") return awayTeam;
  return "Empate";
}

export default function UserBetsModal({ userId, userName, userPoints, onClose }: UserBetsModalProps) {
  const [bets, setBets] = useState<BetSummaryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/users/${userId}/bets-summary`)
      .then(r => r.json())
      .then(data => setBets(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [userId]);

  const totalScored = bets.filter(b => b.pointsEarned > 0).length;
  const exactScores = bets.filter(b => b.pointsEarned >= 100).length;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="mt-auto max-h-[90vh] bg-[#0b0f19] rounded-t-2xl border-t border-slate-800 flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 shrink-0">
          <div>
            <p className="text-sm font-black text-white">{userName}</p>
            <p className="text-[10px] font-mono text-emerald-400">{userPoints} pts · {totalScored} acertos · {exactScores} placares exatos</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 p-3 space-y-2">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <span className="w-7 h-7 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mb-2" />
              <p className="text-xs text-slate-500 font-mono">Carregando palpites...</p>
            </div>
          ) : bets.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-10">Nenhum palpite registrado ainda.</p>
          ) : (
            bets.map(bet => {
              const isExact = bet.pointsEarned >= 100;
              const isWinner = bet.pointsEarned >= 50 && !isExact;
              const scored = bet.pointsEarned > 0;

              return (
                <div
                  key={bet.matchId}
                  className={`rounded-xl border p-3 transition-all ${
                    isExact
                      ? "bg-emerald-950/30 border-emerald-500/40"
                      : isWinner
                      ? "bg-blue-950/20 border-blue-500/30"
                      : "bg-slate-900/30 border-slate-800/50 opacity-60"
                  }`}
                >
                  {/* Stage tag */}
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-mono uppercase text-slate-500">
                      {bet.group ? `Grupo ${bet.group}` : STAGE_LABELS[bet.stage] ?? bet.stage}
                      {" · "}{bet.date}
                    </span>
                    {scored ? (
                      <span className={`text-[10px] font-black font-mono flex items-center gap-1 ${isExact ? "text-emerald-400" : "text-blue-400"}`}>
                        {isExact ? <Target className="w-3 h-3" /> : <Trophy className="w-3 h-3" />}
                        +{bet.pointsEarned} pts
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono text-slate-600">— 0 pts</span>
                    )}
                  </div>

                  {/* Match result */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-white min-w-0 flex-1">
                      <TeamFlag teamName={bet.homeTeam} className="w-6 h-4 object-cover rounded-sm shadow-sm inline-block shrink-0" />
                      <span className="truncate">{bet.homeTeam}</span>
                    </span>

                    <div className="text-center shrink-0 space-y-0.5">
                      <div className="text-sm font-black text-white font-mono">
                        {bet.homeScore ?? "?"} – {bet.awayScore ?? "?"}
                      </div>
                      <div className={`text-[9px] font-mono ${scored ? (isExact ? "text-emerald-400" : "text-blue-400") : "text-slate-600"}`}>
                        {bet.betHomeScore !== undefined && bet.betAwayScore !== undefined
                          ? `Palpite: ${bet.betHomeScore}–${bet.betAwayScore}`
                          : `Palpite: ${winnerLabel(bet.betWinner, bet.homeTeam, bet.awayTeam)}`}
                      </div>
                    </div>

                    <span className="flex items-center gap-1.5 text-xs font-bold text-white min-w-0 flex-1 justify-end">
                      <span className="truncate text-right">{bet.awayTeam}</span>
                      <TeamFlag teamName={bet.awayTeam} className="w-6 h-4 object-cover rounded-sm shadow-sm inline-block shrink-0" />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
