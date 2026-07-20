import { X, Trophy } from "lucide-react";
import TeamFlag from "./TeamFlag";

interface WinnerEntry {
  id: string;
  name: string;
  points: number;
}

interface ChampionTeam {
  name: string;
  code?: string;
}

interface WinnersModalProps {
  winners: WinnerEntry[];
  champion?: ChampionTeam;
  onClose: () => void;
}

const MEDALS = ["🥇", "🥈", "🥉"];
const PLACE_STYLES = [
  "bg-yellow-500/10 border-yellow-500/40",
  "bg-slate-400/10 border-slate-400/30",
  "bg-orange-600/10 border-orange-600/30",
];

export default function WinnersModal({ winners, champion, onClose }: WinnersModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#0b0f19] rounded-2xl border border-slate-800 overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative px-5 pt-6 pb-4 text-center border-b border-slate-800">
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="w-12 h-12 rounded-full bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center mx-auto mb-2">
            <Trophy className="w-6 h-6 text-yellow-500" />
          </div>
          <h2 className="text-base font-black text-white">Copa 2026 Encerrada!</h2>
          {champion && (
            <p className="text-xs text-slate-400 mt-1 flex items-center justify-center gap-1.5">
              Campeã: <TeamFlag teamName={champion.name} teamCode={champion.code} className="w-5 h-3.5 object-cover rounded-sm" />
              <span className="font-bold text-slate-200">{champion.name}</span>
            </p>
          )}
          <p className="text-[10px] text-slate-500 mt-1">Confira os 3 grandes vencedores do bolão</p>
        </div>

        {/* Winners */}
        <div className="p-4 space-y-2.5">
          {winners.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-6">Ranking ainda não disponível.</p>
          ) : (
            winners.map((w, i) => (
              <div
                key={w.id}
                className={`flex items-center gap-3 p-3 rounded-xl border ${PLACE_STYLES[i] ?? "bg-slate-900/50 border-slate-800"}`}
              >
                <span className="text-2xl leading-none">{MEDALS[i] ?? "🏅"}</span>
                <span className="flex-1 text-sm font-bold text-slate-100 truncate">{w.name}</span>
                <span className="text-sm font-black text-emerald-400 font-mono">{w.points} pts</span>
              </div>
            ))
          )}
        </div>

        <div className="px-4 pb-5">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl font-black text-xs uppercase tracking-wide bg-emerald-500 hover:bg-emerald-400 active:scale-98 transition-all text-slate-950 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
