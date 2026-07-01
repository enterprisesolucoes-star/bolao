import React, { useState, useEffect, useRef } from "react";
import { Check, Calendar, Clock, HelpCircle, AlertCircle, Lock, Trophy, ListChecks, X, Timer } from "lucide-react";
import { User, Match, Bet, Team } from "../types";
import TeamFlag from "./TeamFlag";
import KnockoutBracket from "./KnockoutBracket";

interface BettingSheetProps {
  currentUser: User;
  onBetPlaced: () => void;
  onBackToDashboard?: () => void;
  autoOpenMatchId?: string;
}

const GRACE_MS = 10 * 60 * 1000; // 10 minutos de graça após o início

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

export default function BettingSheet({ currentUser, onBetPlaced, onBackToDashboard, autoOpenMatchId }: BettingSheetProps) {
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState<Match[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [userBets, setUserBets] = useState<Bet[]>([]);
  const [activeStage, setActiveStage] = useState<"group" | "knockout">("knockout");
  const [nowMs, setNowMs] = useState(Date.now());

  // Relógio reativo — atualiza a cada segundo para o countdown
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Estado para filtragem inteligente de grupos (Copa de 48 times possui 12 grupos!)
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>("TODOS");
  const matchListRef = useRef<HTMLDivElement>(null);

  // View "Meus Palpites"
  const [showMyPicks, setShowMyPicks] = useState(false);

  // Estados do modal de transparência coletiva de palpites
  const [transparencyMatch, setTransparencyMatch] = useState<Match | null>(null);
  const [transparencyBets, setTransparencyBets] = useState<any[]>([]);
  const [transparencyLoading, setTransparencyLoading] = useState(false);

  // Estado do modal de palpite individual
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [predictionWinner, setPredictionWinner] = useState<"home" | "away" | "draw" | "">("");
  const [predictionHomeScore, setPredictionHomeScore] = useState<string>("");
  const [predictionAwayScore, setPredictionAwayScore] = useState<string>("");
  const [errorText, setErrorText] = useState("");
  const [saveLoading, setSaveLoading] = useState(false);

  const handleOpenTransparency = async (e: React.MouseEvent, match: Match) => {
    e.stopPropagation(); // Previne abrir o modal de palpite
    setTransparencyMatch(match);
    setTransparencyLoading(true);
    setTransparencyBets([]);
    try {
      const res = await fetch(`/api/matches/${match.id}/bets`);
      if (res.ok) {
        const data = await res.json();
        setTransparencyBets(data.bets || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTransparencyLoading(false);
    }
  };

  const fetchMatchesAndBets = async () => {
    try {
      const matchRes = await fetch("/api/matches");
      if (matchRes.ok) {
        const mData = await matchRes.json();
        setMatches(mData);
      }

      const teamRes = await fetch("/api/teams");
      if (teamRes.ok) {
        const tData = await teamRes.json();
        setTeams(tData);
      }

      const betRes = await fetch(`/api/bets/${currentUser.id}`);
      if (betRes.ok) {
        const bData = await betRes.json();
        setUserBets(bData);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMatchesAndBets();
  }, [currentUser]);

  // Abre modal automaticamente se veio do Dashboard com jogo pré-selecionado
  const autoOpenedRef = React.useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!autoOpenMatchId || loading || autoOpenedRef.current === autoOpenMatchId) return;
    const match = matches.find(m => m.id === autoOpenMatchId);
    if (match && !match.finished) {
      autoOpenedRef.current = autoOpenMatchId;
      handleOpenBetModal(match);
    }
  }, [autoOpenMatchId, loading, matches]);

  const handleOpenBetModal = (match: Match) => {
    const st = getMatchStatus(match, Date.now());
    if (st !== "upcoming" && st !== "grace") return;
    setSelectedMatch(match);
    setErrorText("");

    // Procurar palpite existente
    const existingBet = userBets.find(b => b.matchId === match.id);
    if (existingBet) {
      setPredictionWinner(existingBet.winner);
      setPredictionHomeScore(existingBet.homeScore !== undefined ? String(existingBet.homeScore) : "");
      setPredictionAwayScore(existingBet.awayScore !== undefined ? String(existingBet.awayScore) : "");
    } else {
      setPredictionWinner("");
      setPredictionHomeScore("");
      setPredictionAwayScore("");
    }
  };

  const isKnockout = selectedMatch ? selectedMatch.stage !== "group" : false;

  // Auto-define vencedor pelo placar, exceto em mata-mata com empate (pênaltis)
  const updateWinnerByScore = (home: string, away: string) => {
    if (home !== "" && away !== "") {
      const h = Number(home);
      const a = Number(away);
      if (h > a) setPredictionWinner("home");
      else if (a > h) setPredictionWinner("away");
      else if (!isKnockout) setPredictionWinner("draw");
      // No mata-mata com empate no placar, o usuário escolhe quem vence nos pênaltis
    }
  };

  const handleHomeScoreChange = (val: string) => {
    // Apenas numeros
    const cleaned = val.replace(/\D/g, "");
    setPredictionHomeScore(cleaned);
    updateWinnerByScore(cleaned, predictionAwayScore);
  };

  const handleAwayScoreChange = (val: string) => {
    const cleaned = val.replace(/\D/g, "");
    setPredictionAwayScore(cleaned);
    updateWinnerByScore(predictionHomeScore, cleaned);
  };

  const handleSaveBet = async () => {
    if (!selectedMatch) return;

    if (!predictionWinner) {
      setErrorText("A seleção do Vencedor é obrigatória!");
      return;
    }

    // Valida consistência entre placar e vencedor selecionado
    if (predictionHomeScore !== "" && predictionAwayScore !== "") {
      const h = Number(predictionHomeScore);
      const a = Number(predictionAwayScore);
      const impliedWinner = h > a ? "home" : a > h ? "away" : "draw";
      const isTied = h === a;
      // No mata-mata com placar empatado, permitir qualquer vencedor (pênaltis)
      if (!isTied || !isKnockout) {
        if (impliedWinner !== predictionWinner) {
          const impliedName = impliedWinner === "home" ? selectedMatch.homeTeam : impliedWinner === "away" ? selectedMatch.awayTeam : "Empate";
          const selectedName = predictionWinner === "home" ? selectedMatch.homeTeam : predictionWinner === "away" ? selectedMatch.awayTeam : "Empate";
          setErrorText(`Placar ${h}x${a} indica vitória de ${impliedName}, mas você selecionou ${selectedName}. Corrija o placar ou o vencedor.`);
          return;
        }
      }
    }

    setSaveLoading(true);
    try {
      const body = {
        userId: currentUser.id,
        matchId: selectedMatch.id,
        winner: predictionWinner,
        homeScore: predictionHomeScore !== "" ? Number(predictionHomeScore) : undefined,
        awayScore: predictionAwayScore !== "" ? Number(predictionAwayScore) : undefined
      };

      const res = await fetch("/api/bets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      if (res.ok) {
        await fetchMatchesAndBets();
        onBetPlaced(); // recarregar rankings se necessário
        setSelectedMatch(null); // fechar modal
      } else {
        const err = await res.json();
        setErrorText(err.error || "Erro ao salvar palpite.");
      }
    } catch (e) {
      setErrorText("Erro de conexão com o servidor.");
    } finally {
      setSaveLoading(false);
    }
  };

  // Helper para obter os detalhes de equipe (flag) pelo nome da seleção
  const getFlag = (teamName: string) => {
    const found = teams.find(t => t.name === teamName);
    return found ? found.flag : "🏳️";
  };

  const stageLabel = (s: string) =>
    s === "r32" ? "Dezesseis-Avos" : s === "r16" ? "Oitavas" :
    s === "qf" ? "Quartas" : s === "sf" ? "Semifinal" : "FINAL";

  const renderMatchCard = (match: Match) => {
    const userBet = userBets.find(b => b.matchId === match.id);
    const status = getMatchStatus(match, nowMs);
    const isLocked = status === "locked" || status === "finished";

    // Countdown para período de graça
    const matchStartMs = match.time ? new Date(`${match.date}T${match.time}:00-03:00`).getTime() : 0;
    const remainingMs = GRACE_MS - (nowMs - matchStartMs);
    const countdown = status === "grace" ? formatCountdown(remainingMs) : "";
    // Urgência quando faltam menos de 3 minutos
    const isUrgent = status === "grace" && remainingMs < 3 * 60 * 1000;

    return (
      <div
        key={match.id}
        onClick={() => !isLocked && handleOpenBetModal(match)}
        className={`glass-panel rounded-xl border p-3.5 transition-all flex flex-col gap-3 relative overflow-hidden ${
          status === "finished" ? "border-slate-800/80 opacity-75" :
          status === "locked"   ? "border-slate-800/80 opacity-80" :
          status === "grace"    ? (isUrgent ? "border-rose-500/50 bg-rose-500/5 cursor-pointer" : "border-amber-500/40 bg-amber-500/5 cursor-pointer") :
          "border-slate-800 hover:border-slate-700 active:scale-98 cursor-pointer"
        }`}
      >
        {/* Linha 1: Meta-dados e Fase */}
        <div className="flex justify-between items-center text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3 text-emerald-400" />
              {match.date.split("-").reverse().join("/")}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-slate-500" />
              {match.time || "A definir"}
            </span>
          </span>
          {match.stage === "group" ? (
            <span className="bg-slate-800 px-2 py-0.5 rounded text-slate-300">Grupo {match.group}</span>
          ) : (
            <span className="bg-amber-500/10 text-amber-500 border border-amber-500/30 px-2 py-0.5 rounded">
              {stageLabel(match.stage)}
            </span>
          )}
        </div>

        {/* Linha 2: Jogo e Placar Real */}
        <div className="grid grid-cols-7 items-center justify-center">
          <div className="col-span-3 flex items-center justify-end gap-2 text-right">
            <span className="text-xs font-bold text-white truncate max-w-[100px]">{match.homeTeam}</span>
            <TeamFlag teamName={match.homeTeam} className="w-5 h-3.5 object-cover rounded-sm border border-slate-800/40" />
          </div>
          <div className="col-span-1 flex items-center justify-center">
            {match.finished ? (
              <div className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 font-mono text-xs font-black text-emerald-400 flex items-center gap-1 select-none">
                <span>{match.homeScore}</span>
                <span className="text-slate-600 font-normal">:</span>
                <span>{match.awayScore}</span>
              </div>
            ) : match.isLive ? (
              <div className="flex flex-col items-center gap-0.5">
                <div className="bg-slate-950 px-2 py-0.5 rounded border border-red-500/40 font-mono text-xs font-black text-amber-400 flex items-center gap-1 select-none">
                  <span>{match.homeScore ?? 0}</span>
                  <span className="text-slate-600 font-normal">:</span>
                  <span>{match.awayScore ?? 0}</span>
                </div>
                <span className="flex items-center gap-0.5 text-[8px] text-red-400 font-mono font-black leading-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping inline-block" />
                  AO VIVO
                </span>
              </div>
            ) : (status === "grace" || status === "locked") ? (
              <div className="flex flex-col items-center gap-0.5">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                <span className="text-[8px] text-amber-400 font-mono font-bold leading-none">EM CAMPO</span>
              </div>
            ) : (
              <span className="text-[10px] font-bold text-slate-500 uppercase">VS</span>
            )}
          </div>
          <div className="col-span-3 flex items-center justify-start gap-2 text-left">
            <TeamFlag teamName={match.awayTeam} className="w-5 h-3.5 object-cover rounded-sm border border-slate-800/40" />
            <span className="text-xs font-bold text-white truncate max-w-[100px]">{match.awayTeam}</span>
          </div>
        </div>

        {/* Consenso */}
        {match.consensus && (
          <div className="mt-1 bg-slate-950/30 p-2 rounded-lg border border-slate-900/60 text-[10px] space-y-1">
            <div className="flex justify-between text-slate-400 font-medium leading-none">
              <span className="font-mono text-slate-500 text-[9px] uppercase tracking-wider">Consenso Coletivo ({match.consensus.total} {match.consensus.total === 1 ? 'voto' : 'votos'}):</span>
              <div className="space-x-1.5 font-mono text-[9px]">
                <span className="text-emerald-400 font-semibold">Casa: {match.consensus.homePercent}%</span>
                <span className="text-slate-400">Empate: {match.consensus.drawPercent}%</span>
                <span className="text-amber-500 font-semibold">Fora: {match.consensus.awayPercent}%</span>
              </div>
            </div>
            <div className="h-1.5 w-full bg-slate-900 rounded-full flex overflow-hidden">
              <div style={{ width: `${match.consensus.homePercent}%` }} className="h-full bg-emerald-500/80" />
              <div style={{ width: `${match.consensus.drawPercent}%` }} className="h-full bg-slate-500/80" />
              <div style={{ width: `${match.consensus.awayPercent}%` }} className="h-full bg-amber-500/80" />
            </div>
          </div>
        )}

        {/* Status do palpite */}
        {status === "grace" && !userBet && (
          <div className={`border-t pt-2 flex items-center justify-between ${isUrgent ? "border-rose-500/30" : "border-amber-500/20"}`}>
            <span className={`flex items-center gap-1.5 font-bold text-[11px] ${isUrgent ? "text-rose-400 animate-pulse" : "text-amber-400"}`}>
              <HelpCircle className="w-3.5 h-3.5" />
              Toque para palpitar!
            </span>
            <span className={`flex items-center gap-1 font-black font-mono text-sm tabular-nums ${isUrgent ? "text-rose-400" : "text-amber-400"}`}>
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
            <span className={`flex items-center gap-1 font-black font-mono text-sm tabular-nums ${isUrgent ? "text-rose-400 animate-pulse" : "text-amber-400"}`}>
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
        {status === "upcoming" && !userBet && (
          <div className="border-t border-slate-800/60 pt-2">
            <span className="text-amber-500 flex items-center gap-1 font-semibold animate-pulse text-[11px] font-sans">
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
              {userBet.winner === "home" ? match.homeTeam : userBet.winner === "away" ? match.awayTeam : "Empate"}
              {userBet.homeScore !== undefined ? ` · ${userBet.homeScore}x${userBet.awayScore}` : ""}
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
              {userBet.winner === "home" ? match.homeTeam : userBet.winner === "away" ? match.awayTeam : "Empate"}
              {userBet.homeScore !== undefined ? ` · ${userBet.homeScore}x${userBet.awayScore}` : ""}
            </span>
          </div>
        )}
      </div>
    );
  };

  // Helper de chave de ordenação por data+hora
  const sortKey = (m: Match) => `${m.date}T${m.time || "99:99"}`;

  // Listas para a view "Meus Palpites"
  const myPicksMatches = matches.filter(m => userBets.some(b => b.matchId === m.id))
    .sort((a, b) => sortKey(b).localeCompare(sortKey(a))); // desc
  const pendingPicksMatches = matches.filter(m => !userBets.some(b => b.matchId === m.id))
    .sort((a, b) => sortKey(a).localeCompare(sortKey(b))); // asc

  // Pendentes da fase selecionada (para o contador do botão)
  const stagePendingCount = pendingPicksMatches.filter(m =>
    activeStage === "group" ? m.stage === "group" : m.stage !== "group"
  ).length;

  // Filtrar partidas
  const filteredMatches = matches.filter(m => {
    if (activeStage === "group") {
      if (selectedGroupFilter !== "TODOS" && m.group !== selectedGroupFilter) {
        return false;
      }
      return m.stage === "group";
    } else {
      return m.stage !== "group";
    }
  });

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 pb-16">
      {/* Cabeçalho */}
      <div className="flex justify-between items-center pb-1">
        <div className="text-left space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-white">Seus Palpites</h2>
          <p className="text-xs text-slate-400">Defina o vencedor para pontuar no bolão</p>
        </div>
      </div>

      {/* Banner do Campeão — sempre bloqueado (gate garante que foi escolhido) */}
      {currentUser.championPick && (() => {
        const championTeam = teams.find(t => t.id === currentUser.championPick);
        if (!championTeam) return null;
        return (
          <div className="flex items-center gap-4 bg-yellow-500/5 border border-yellow-500/25 rounded-2xl px-4 py-3.5">
            <div className="relative shrink-0">
              <TeamFlag
                teamName={championTeam.name}
                teamCode={championTeam.code}
                className="w-16 h-11 object-cover rounded-lg shadow-lg border border-yellow-500/30"
              />
              <div className="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full bg-yellow-500 flex items-center justify-center shadow">
                <Lock className="w-2.5 h-2.5 text-slate-950" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[9px] text-yellow-500/70 font-mono uppercase tracking-widest mb-0.5">Seu Campeão da Copa 2026</p>
              <p className="text-base font-black text-yellow-400 leading-tight truncate">{championTeam.name}</p>
              <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                <Lock className="w-2.5 h-2.5" /> Escolha bloqueada · vale 300 pts
              </p>
            </div>
            <Trophy className="w-7 h-7 text-yellow-500/40 shrink-0" />
          </div>
        );
      })()}

      {/* Botão Meus Palpites */}
      <button
        onClick={() => setShowMyPicks(v => !v)}
        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all cursor-pointer ${
          showMyPicks
            ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-400"
            : stagePendingCount > 0
              ? "bg-orange-500/10 border-orange-500/40 text-orange-400 hover:bg-orange-500/15"
              : "bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
        }`}
      >
        <div className="flex items-center gap-2">
          <ListChecks className="w-4 h-4" />
          <span className="text-xs font-extrabold uppercase tracking-wide">Meus Palpites</span>
          {userBets.length > 0 && (
            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${showMyPicks ? "bg-emerald-500/20 text-emerald-400" : stagePendingCount > 0 ? "bg-orange-500/20 text-orange-400" : "bg-slate-800 text-slate-400"}`}>
              {userBets.length}
            </span>
          )}
        </div>
        {showMyPicks
          ? <X className="w-4 h-4" />
          : stagePendingCount > 0
            ? <span className="text-[10px] text-orange-400 font-mono font-bold">{stagePendingCount} sem palpite</span>
            : <span className="text-[10px] text-slate-500 font-mono">Tudo em dia ✓</span>
        }
      </button>

      {/* Tabs Mata-mata x Fase de Grupos — botões empilhados */}
      {!showMyPicks && (
        <div className="flex flex-col gap-2">
          <button
            onClick={() => setActiveStage("knockout")}
            className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeStage === "knockout"
                ? "bg-emerald-500 text-slate-950 font-extrabold shadow-md"
                : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600"
            }`}
          >
            🏆 Mata-Mata (16 Avos)
          </button>
          <button
            onClick={() => setActiveStage("group")}
            className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
              activeStage === "group"
                ? "bg-emerald-500 text-slate-950 font-extrabold shadow-md"
                : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600"
            }`}
          >
            ⚽ Fase de Grupos
          </button>
        </div>
      )}

      {/* Seleção de Grupo (Pills horizontais para facilitar navegação) */}
      {activeStage === "group" && !showMyPicks && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 flex-nowrap scrollbar-none" id="group-filters">
          {["TODOS", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"].map(letter => (
            <button
              key={letter}
              onClick={() => {
                setSelectedGroupFilter(letter);
                setTimeout(() => matchListRef.current?.scrollTo({ top: 0, behavior: "smooth" }), 50);
              }}
              className={`px-3.5 py-1.5 text-[10px] font-bold rounded-lg font-mono transition-all shrink-0 cursor-pointer ${selectedGroupFilter === letter ? "bg-slate-100 text-slate-900 shadow font-black" : "bg-slate-900 border border-slate-850 text-slate-400 hover:text-white"}`}
            >
              {letter === "TODOS" ? "Todos os Grupos" : `Grupo ${letter}`}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center py-12">
          <span className="w-8 h-8 border-3 border-emerald-400 border-t-transparent rounded-full animate-spin mb-2" />
          <p className="text-xs text-slate-500 font-mono">Buscando tabela de jogos...</p>
        </div>
      ) : showMyPicks ? (
        /* ── VIEW MEUS PALPITES ── */
        <div ref={matchListRef} className="space-y-5 max-h-[600px] overflow-y-auto pr-1">

          {/* Palpites realizados — ordem decrescente */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-1">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="text-[10px] font-extrabold text-emerald-400 uppercase tracking-wide">Palpites Realizados</span>
              <span className="ml-auto text-[10px] text-slate-500 font-mono">{myPicksMatches.length} jogo{myPicksMatches.length !== 1 ? "s" : ""}</span>
            </div>
            {myPicksMatches.length === 0 ? (
              <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-xl px-4 py-5 text-center">
                <p className="text-xs text-slate-500 font-mono">Nenhum palpite registrado ainda</p>
              </div>
            ) : (
              myPicksMatches.map(match => renderMatchCard(match))
            )}
          </div>

          {/* Jogos sem palpite — ordem crescente */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-1">
              <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
              <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wide">Aguardando Palpite</span>
              <span className="ml-auto text-[10px] text-slate-500 font-mono">{pendingPicksMatches.length} jogo{pendingPicksMatches.length !== 1 ? "s" : ""}</span>
            </div>
            {pendingPicksMatches.length === 0 ? (
              <div className="bg-slate-900/40 border border-dashed border-slate-800 rounded-xl px-4 py-5 text-center">
                <p className="text-xs text-emerald-400 font-mono">Todos os jogos já têm palpite!</p>
              </div>
            ) : (
              pendingPicksMatches.map(match => renderMatchCard(match))
            )}
          </div>
        </div>
      ) : selectedGroupFilter !== "TODOS" && activeStage === "group" ? (
        /* ── VIEW GRUPO ESPECÍFICO: encerrados primeiro, depois abertos ── */
        <div ref={matchListRef} className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
          {/* Encerrados */}
          {(() => {
            const finished = filteredMatches.filter(m => m.finished).sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
            if (finished.length === 0) return null;
            return (
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-1">
                  <Check className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wide">Encerrados</span>
                  <span className="ml-auto text-[10px] text-slate-500 font-mono">{finished.length} jogo{finished.length !== 1 ? "s" : ""}</span>
                </div>
                {finished.map(m => renderMatchCard(m))}
              </div>
            );
          })()}

          {/* Abertos para palpitar */}
          {(() => {
            const open = filteredMatches.filter(m => !m.finished).sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
            if (open.length === 0) return null;
            return (
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-1">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wide">Abertos — toque para palpitar</span>
                  <span className="ml-auto text-[10px] text-slate-500 font-mono">{open.length} jogo{open.length !== 1 ? "s" : ""}</span>
                </div>
                {open.map(m => renderMatchCard(m))}
              </div>
            );
          })()}

          {filteredMatches.length === 0 && (
            <div className="text-center py-10 text-slate-500 text-xs font-mono border border-dashed border-slate-800 rounded-xl">
              Nenhum jogo encontrado para o Grupo {selectedGroupFilter}
            </div>
          )}
        </div>
      ) : activeStage === "knockout" ? (
        /* ── VIEW MATA-MATA: Bracket por fase ── */
        <div ref={matchListRef}>
          <KnockoutBracket
            matches={filteredMatches}
            userBets={userBets}
            teams={teams}
            nowMs={nowMs}
            onOpenBet={handleOpenBetModal}
          />
        </div>
      ) : (
        /* ── VIEW NORMAL (Todos os grupos) ── */
        <div ref={matchListRef} className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {filteredMatches.map(match => renderMatchCard(match))}
        </div>
      )}

      {/* MODAL DE PALPITE */}
      {selectedMatch && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-start justify-center z-50 pt-4">
          <div className="w-full glass-panel border border-slate-700 rounded-2xl p-5 space-y-4 max-h-[92%] overflow-y-auto mx-2 animate-in slide-in-from-top duration-250">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <span className="text-sm font-bold text-white">
                {selectedMatch.homeTeam} <span className="text-slate-500 font-normal">vs</span> {selectedMatch.awayTeam}
              </span>
              <button
                onClick={() => setSelectedMatch(null)}
                className="text-slate-400 hover:text-white text-xs bg-slate-800 px-2.5 py-1 rounded-lg cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <p className="text-xs text-slate-400 text-center">Toque na bandeira para escolher o vencedor ou preencha o placar:</p>

            {isKnockout && (
              <p className="text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2 text-center font-mono">
                Eliminatória — em empate no placar, escolha quem vence nos pênaltis
              </p>
            )}

            {/* Seleção por bandeira */}
            <div className="flex items-center justify-around gap-2">
              <button
                onClick={() => setPredictionWinner("home")}
                className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all cursor-pointer ${predictionWinner === "home" ? "border-emerald-500 bg-emerald-500/10" : "border-slate-800 bg-slate-950/40 hover:border-slate-600"}`}
              >
                <TeamFlag teamName={selectedMatch.homeTeam} className="w-14 h-9 object-cover rounded shadow" />
                <span className="text-xs font-bold text-white max-w-[90px] truncate text-center">{selectedMatch.homeTeam}</span>
                {predictionWinner === "home" && <span className="text-[10px] text-emerald-400 font-bold">✓ Selecionado</span>}
              </button>

              {!isKnockout && (
                <button
                  onClick={() => setPredictionWinner("draw")}
                  className={`flex flex-col items-center gap-2 px-3 py-4 rounded-xl border-2 transition-all cursor-pointer ${predictionWinner === "draw" ? "border-emerald-500 bg-emerald-500/10" : "border-slate-800 bg-slate-950/40 hover:border-slate-600"}`}
                >
                  <span className="text-xl">🤝</span>
                  <span className="text-[10px] font-bold text-slate-400">Empate</span>
                  {predictionWinner === "draw" && <span className="text-[10px] text-emerald-400 font-bold">✓</span>}
                </button>
              )}

              <button
                onClick={() => setPredictionWinner("away")}
                className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all cursor-pointer ${predictionWinner === "away" ? "border-emerald-500 bg-emerald-500/10" : "border-slate-800 bg-slate-950/40 hover:border-slate-600"}`}
              >
                <TeamFlag teamName={selectedMatch.awayTeam} className="w-14 h-9 object-cover rounded shadow" />
                <span className="text-xs font-bold text-white max-w-[90px] truncate text-center">{selectedMatch.awayTeam}</span>
                {predictionWinner === "away" && <span className="text-[10px] text-emerald-400 font-bold">✓ Selecionado</span>}
              </button>
            </div>

            {/* Inputs de Placar Opcionais */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-mono text-slate-400 block uppercase tracking-wider font-bold">Placar do Jogo (Opcional)</span>
              <div className="grid grid-cols-5 items-center justify-center gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  pattern="[0-9]*"
                  value={predictionHomeScore}
                  onChange={e => handleHomeScoreChange(e.target.value)}
                  placeholder="0"
                  className="col-span-2 text-center bg-slate-900 border border-slate-800 rounded-xl py-3 text-lg font-black font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                />
                <span className="col-span-1 text-center font-bold text-slate-600">x</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  pattern="[0-9]*"
                  value={predictionAwayScore}
                  onChange={e => handleAwayScoreChange(e.target.value)}
                  placeholder="0"
                  className="col-span-2 text-center bg-slate-900 border border-slate-800 rounded-xl py-3 text-lg font-black font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Texto de Erro */}
            {errorText && (
              <p className="text-xs bg-rose-500/10 text-rose-400 border border-rose-500/20 p-2.5 rounded-lg text-center font-semibold animate-shake">
                {errorText}
              </p>
            )}

            {/* Botão Salvar Palpite */}
            <button
              onClick={handleSaveBet}
              disabled={saveLoading}
              className="w-full bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black py-3 rounded-xl transition-all flex items-center justify-center gap-1 text-sm shadow-[0_5px_15px_rgba(34,197,94,0.3)] cursor-pointer"
            >
              {saveLoading ? (
                <span className="w-5 h-5 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Salvar Palpite Oficial
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* MODAL SUPLEMENTAR DE TRANSPARÊNCIA COLETIVA */}
      {transparencyMatch && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-xs flex items-end justify-center z-50">
          <div className="w-full glass-panel border-t border-slate-700 rounded-t-3xl p-5 space-y-4 max-h-[85%] overflow-y-auto animate-in slide-in-from-bottom duration-250">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <span className="bg-slate-800 text-[10px] uppercase font-mono px-2 py-0.5 rounded text-white tracking-widest font-black">
                Transparência Pública de Palpites
              </span>
              <button
                onClick={() => setTransparencyMatch(null)}
                className="text-slate-400 hover:text-white font-mono text-sm cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <div className="text-center space-y-1">
              <h4 className="text-sm font-bold text-slate-200">
                Palpites de terceiros para: {transparencyMatch.homeTeam} vs {transparencyMatch.awayTeam}
              </h4>
              <p className="text-[10px] text-slate-500 font-mono uppercase">
                {transparencyMatch.finished 
                  ? `Placar Oficial: ${transparencyMatch.homeScore} x ${transparencyMatch.awayScore}`
                  : `Situação: Em aberto`
                }
              </p>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {transparencyLoading ? (
                <div className="py-12 text-center flex flex-col items-center justify-center">
                  <span className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin inline-block mb-1" />
                  <p className="text-[10px] font-mono text-slate-500">Recuperando base de palpites...</p>
                </div>
              ) : transparencyBets.length === 0 ? (
                <p className="text-center text-xs text-slate-500 py-6">Nenhum palpite confirmado de outros usuários para este jogo.</p>
              ) : (
                transparencyBets.map(bet => {
                  const isExact = bet.pointsEarned === 100;
                  const isWinner = bet.pointsEarned === 50;

                  return (
                    <div key={bet.id} className="bg-slate-950/80 p-3 rounded-xl border border-slate-900 flex justify-between items-center text-xs">
                      <div className="space-y-0.5 text-left">
                        <span className="font-extrabold text-slate-300 block">{bet.userName}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          Previsão: {bet.winner === "home" ? transparencyMatch.homeTeam : bet.winner === "away" ? transparencyMatch.awayTeam : "Empate"}
                        </span>
                      </div>
                      <div className="text-right flex items-center gap-3">
                        <div className="text-[11px] font-mono bg-slate-900 border border-slate-850 px-2.5 py-1 rounded text-white font-bold">
                          {bet.homeScore !== undefined ? `${bet.homeScore} x ${bet.awayScore}` : "S/P"}
                        </div>
                        <div className="shrink-0 min-w-[70px] text-right">
                          {transparencyMatch.finished ? (
                            isExact ? (
                              <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-extrabold px-1.5 py-0.5 rounded border border-emerald-500/20 shadow-[0_0_8px_rgba(34,197,94,0.1)]">
                                +100 pts
                              </span>
                            ) : isWinner ? (
                              <span className="bg-emerald-500/5 text-emerald-400/80 text-[10px] font-bold px-1.5 py-0.5 rounded border border-emerald-500/10">
                                +50 pts
                              </span>
                            ) : (
                              <span className="bg-slate-900 text-slate-600 text-[10px] font-mono px-1.5 py-0.5 rounded">
                                0 pts
                              </span>
                            )
                          ) : (
                            <span className="text-slate-500 text-[10px] italic">Privado</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
