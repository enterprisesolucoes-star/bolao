import React, { useState, useEffect } from "react";
import { Award, ShieldAlert, Trophy } from "lucide-react";
import { User } from "../types";
import UserBetsModal from "./UserBetsModal";

interface RankingProps {
  currentUser: User;
  refreshTrigger: number;
}

export default function Ranking({ currentUser, refreshTrigger }: RankingProps) {
  const [loading, setLoading] = useState(true);
  const [participants, setParticipants] = useState<(User & { rank: number })[]>([]);
  const [participantsCount, setParticipantsCount] = useState(0);
  const [selectedPlayer, setSelectedPlayer] = useState<(User & { rank: number }) | null>(null);

  const fetchData = async () => {
    try {
      const dashRes = await fetch("/api/dashboard");
      if (dashRes.ok) {
        const d = await dashRes.json();
        setParticipantsCount(d.participantsCount || 0);
        let allRank: User[] = [...d.topPlayers];
        const idx = allRank.findIndex(u => u.id === currentUser.id);
        if (idx === -1) allRank.push(currentUser);
        else allRank[idx] = currentUser;
        // Remove admin e ordena por pontos
        allRank = allRank.filter(u => !u.isAdmin);
        allRank.sort((a, b) => b.points - a.points);
        // Atribui posição real a cada jogador
        const ranked = allRank.map((u, i) => ({ ...u, rank: i }));
        // Top 10, mais o usuário logado se estiver fora
        const top10 = ranked.slice(0, 10);
        const meInTop = top10.some(u => u.id === currentUser.id);
        if (!meInTop && !currentUser.isAdmin) {
          const meEntry = ranked.find(u => u.id === currentUser.id);
          if (meEntry) top10.push(meEntry);
        }
        setParticipants(top10);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [refreshTrigger, currentUser]);

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 pb-20">

      <div className="flex items-center gap-2 px-1">
        <Award className="w-4 h-4 text-yellow-400" />
        <h3 className="text-sm font-extrabold text-white uppercase tracking-wide">Top 10</h3>
        <span className="ml-auto text-[11px] text-slate-400 font-mono">{participantsCount} participante{participantsCount !== 1 ? "s" : ""}</span>
      </div>

      {/* Premiação */}
      {participantsCount > 0 && (() => {
        const pool = participantsCount * 50;
        const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });
        return (
          <div className="bg-slate-950/60 border border-yellow-500/20 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-500" />
                <span className="text-xs font-extrabold text-yellow-400 uppercase tracking-wide">Premiação</span>
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-yellow-400 font-mono leading-none">{fmt(pool)}</div>
                <div className="text-[9px] text-slate-500 font-mono">{participantsCount} × R$ 50,00</div>
              </div>
            </div>
            <div className="flex justify-between text-center gap-2">
              <div className="flex-1 bg-yellow-500/10 border border-yellow-500/20 rounded-lg py-2 px-1">
                <div className="text-lg">🥇</div>
                <div className="text-sm font-black text-yellow-400 font-mono leading-tight">{fmt(pool * 0.70)}</div>
                <div className="text-[9px] text-slate-400 font-mono mt-0.5">1º · 70%</div>
              </div>
              <div className="flex-1 bg-slate-800/40 border border-slate-700/40 rounded-lg py-2 px-1">
                <div className="text-lg">🥈</div>
                <div className="text-sm font-black text-slate-300 font-mono leading-tight">{fmt(pool * 0.20)}</div>
                <div className="text-[9px] text-slate-400 font-mono mt-0.5">2º · 20%</div>
              </div>
              <div className="flex-1 bg-amber-700/10 border border-amber-700/20 rounded-lg py-2 px-1">
                <div className="text-lg">🥉</div>
                <div className="text-sm font-black text-amber-600 font-mono leading-tight">{fmt(pool * 0.10)}</div>
                <div className="text-[9px] text-slate-400 font-mono mt-0.5">3º · 10%</div>
              </div>
            </div>
          </div>
        );
      })()}

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12">
          <span className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mb-2" />
          <p className="text-xs text-slate-500 font-mono">Buscando classificações...</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
          {participants.map((player, idx) => {
            const isMe = player.id === currentUser.id;
            const isPending = !player.pixConfirmed;
            const position = player.rank;
            // separador antes do usuário quando ele está fora do top 10
            const showSeparator = idx === 10 && position > 9;

            return (
              <React.Fragment key={player.id}>
              {showSeparator && (
                <div className="flex items-center gap-2 py-1">
                  <div className="flex-1 border-t border-dashed border-slate-700" />
                  <span className="text-[10px] text-slate-500 font-mono">sua posição</span>
                  <div className="flex-1 border-t border-dashed border-slate-700" />
                </div>
              )}
              <div
                key={player.id}
                onClick={() => setSelectedPlayer(player)}
                className={`relative p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer active:scale-[0.98] ${isMe ? "bg-emerald-950/20 border-emerald-500 hover:bg-emerald-950/30" : "bg-slate-900/40 border-slate-800 hover:bg-slate-800/40"}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-black shrink-0 ${
                    position === 0 ? "bg-yellow-500 text-slate-950" :
                    position === 1 ? "bg-slate-300 text-slate-900" :
                    position === 2 ? "bg-amber-600 text-white" :
                    "bg-slate-800 text-slate-400"
                  }`}>
                    {position === 0 ? "🥇" : position === 1 ? "🥈" : position === 2 ? "🥉" : position + 1}
                  </div>

                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-sm font-bold ${isMe ? "text-emerald-400" : "text-white"}`}>
                        {player.name}
                      </span>
                      {isMe && (
                        <span className="bg-emerald-500/10 text-emerald-400 text-[9px] px-1.5 rounded font-bold border border-emerald-500/20">VOCÊ</span>
                      )}
                      {player.isAdmin && (
                        <span className="bg-slate-800 text-slate-400 text-[9px] px-1.5 rounded font-mono">ADMIN</span>
                      )}
                    </div>
                    {!player.isAdmin && (
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        {isPending ? (
                          <span className="text-amber-500 flex items-center gap-0.5">
                            <ShieldAlert className="w-3 h-3" /> Pendente
                          </span>
                        ) : (
                          <span className="text-emerald-400">Ativo</span>
                        )}
                        <span className="font-mono text-slate-600">
                          •••• {player.phone.replace(/\D/g, "").slice(-4)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right flex flex-col items-end gap-0.5">
                  <div className="text-lg font-black text-slate-100 font-mono leading-none">
                    {player.points}
                    <span className="text-[10px] text-slate-500 font-normal ml-0.5">pts</span>
                  </div>
                  {(player.exactScores !== undefined || player.correctWinners !== undefined) && (
                    <div className="text-[9px] font-mono flex gap-1.5 mt-0.5">
                      <span className="bg-emerald-500/10 text-emerald-400 px-1 py-0.5 rounded">🎯 {player.exactScores || 0}</span>
                      <span className="bg-slate-800 text-slate-400 px-1 py-0.5 rounded">⚽ {player.correctWinners || 0}</span>
                    </div>
                  )}
                </div>
              </div>
              </React.Fragment>
            );
          })}
        </div>
      )}

      {selectedPlayer && (
        <UserBetsModal
          userId={selectedPlayer.id}
          userName={selectedPlayer.name}
          userPoints={selectedPlayer.points}
          onClose={() => setSelectedPlayer(null)}
        />
      )}
    </div>
  );
}
