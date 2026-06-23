import React, { useState, useEffect, useRef, useCallback } from "react";
import { Users, Search, RefreshCw, Trash2, ArrowLeft, Trophy, ChevronRight, MessageCircle, Send, CheckCircle, XCircle, Clock, Wifi, WifiOff, Smartphone, Edit3 } from "lucide-react";
import TeamFlag from "./TeamFlag";

interface AdminPanelProps {
  onSimulationRun: () => void;
  onBackToDashboard?: () => void;
  currentUser?: any;
}

export default function ScoreboardOperator({ onSimulationRun, onBackToDashboard, currentUser }: AdminPanelProps) {
  const [activePanel, setActivePanel] = useState<"users" | "whatsapp">("users");
  const [sendingAccessCodes, setSendingAccessCodes] = useState(false);

  // Aba Usuários
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const DEFAULT_TEMPLATE =
    `⚽ *BOLÃO COPA 2026*\n\nOlá {nome}! Daqui a 30 minutos começa:\n\n🏆 *{jogo}*\n📅 {data} às {hora} (horário de Brasília)\n\nJá fez seu palpite? Corre lá! 🎯\n👉 bolao.esolucoesia.com`;

  // Aba WhatsApp — conexão
  const [wpStatus, setWpStatus] = useState<any>(null);
  const [wpStatusLoading, setWpStatusLoading] = useState(false);
  const [wpQrCode, setWpQrCode] = useState<string | null>(null);
  const [wpQrLoading, setWpQrLoading] = useState(false);
  const pollRef = useRef<any>(null);
  const [wpQrExpiry, setWpQrExpiry] = useState<number | null>(null); // timestamp em ms
  const [wpQrSecondsLeft, setWpQrSecondsLeft] = useState<number | null>(null);
  const qrTimerRef = useRef<any>(null);
  const qrCountdownRef = useRef<any>(null);

  // Aba WhatsApp — envio
  const [wpMatches, setWpMatches] = useState<any[]>([]);
  const [wpTemplate, setWpTemplate] = useState(DEFAULT_TEMPLATE);
  const [wpEditingTemplate, setWpEditingTemplate] = useState(false);
  const [wpSending, setWpSending] = useState<string | null>(null);
  const [wpFeedback, setWpFeedback] = useState("");
  const [wpLogs, setWpLogs] = useState<any[]>([]);

  const fetchWpStatus = useCallback(async () => {
    setWpStatusLoading(true);
    try {
      const res = await fetch("/api/admin/whatsapp-status");
      if (res.ok) setWpStatus(await res.json());
    } finally {
      setWpStatusLoading(false);
    }
  }, []);

  const fetchWpMatches = useCallback(async () => {
    const [matchesRes, logsRes] = await Promise.all([
      fetch("/api/matches"),
      fetch("/api/admin/whatsapp-logs"),
    ]);
    if (matchesRes.ok) {
      const all = await matchesRes.json();
      setWpMatches(all.filter((m: any) =>
        !m.finished &&
        !m.homeTeam.startsWith("Pendente") &&
        !m.homeTeam.startsWith("Vencedor")
      ).slice(0, 15));
    }
    if (logsRes.ok) setWpLogs(await logsRes.json());
  }, []);

  const clearQrTimer = useCallback(() => {
    if (qrTimerRef.current) { clearTimeout(qrTimerRef.current); qrTimerRef.current = null; }
    if (qrCountdownRef.current) { clearInterval(qrCountdownRef.current); qrCountdownRef.current = null; }
    setWpQrExpiry(null);
    setWpQrSecondsLeft(null);
  }, []);

  const startPolling = useCallback((chip: any) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      const res = await fetch("/api/admin/whatsapp-status");
      if (!res.ok) return;
      const data = await res.json();
      setWpStatus(data);
      if (data.connected) {
        clearInterval(pollRef.current);
        setWpQrCode(null);
        clearQrTimer();
        setWpFeedback("✅ WhatsApp conectado com sucesso!");
      }
    }, 5000);
  }, [clearQrTimer]);

  const doGenerateQr = useCallback(async () => {
    setWpQrLoading(true);
    setWpQrCode(null);
    clearQrTimer();
    try {
      const res = await fetch("/api/admin/whatsapp-qrcode");
      const data = await res.json();
      if (data.connected) {
        await fetchWpStatus();
        setWpFeedback("✅ WhatsApp já está conectado!");
      } else if (data.qrcode) {
        setWpQrCode(data.qrcode);
        const expiry = Date.now() + 55000;
        setWpQrExpiry(expiry);
        // renova automaticamente quando expirar
        qrTimerRef.current = setTimeout(() => doGenerateQr(), 55000);
        startPolling(null);
      } else {
        setWpFeedback("⚠️ " + (data.message || "Não foi possível gerar o QR code"));
      }
    } catch {
      setWpFeedback("❌ Falha de conexão com a API");
    } finally {
      setWpQrLoading(false);
    }
  }, [clearQrTimer, startPolling]);

  const handleGenerateQr = () => doGenerateQr();

  const handleWpNotify = async (matchId: string) => {
    setWpSending(matchId);
    setWpFeedback("");
    try {
      const res = await fetch(`/api/admin/whatsapp-notify/${matchId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: wpTemplate }),
      });
      const data = await res.json();
      setWpFeedback(res.ok ? `✅ ${data.message}` : `❌ ${data.error}`);
      if (res.ok) setTimeout(fetchWpMatches, 3000);
    } catch {
      setWpFeedback("❌ Falha de conexão.");
    } finally {
      setWpSending(null);
    }
  };

  useEffect(() => {
    if (activePanel === "whatsapp") {
      fetchWpStatus();
      fetchWpMatches();
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (qrTimerRef.current) clearTimeout(qrTimerRef.current);
    };
  }, [activePanel]);

  useEffect(() => {
    if (!wpQrExpiry) { setWpQrSecondsLeft(null); return; }
    const tick = () => {
      const left = Math.max(0, Math.round((wpQrExpiry - Date.now()) / 1000));
      setWpQrSecondsLeft(left);
    };
    tick();
    qrCountdownRef.current = setInterval(tick, 1000);
    return () => clearInterval(qrCountdownRef.current);
  }, [wpQrExpiry]);

  // Modal de detalhes do usuário
  const [detailUser, setDetailUser] = useState<any | null>(null);
  const [detailBets, setDetailBets] = useState<any[]>([]);
  const [detailMatches, setDetailMatches] = useState<any[]>([]);
  const [detailTeams, setDetailTeams] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectingChampion, setSelectingChampion] = useState(false);
  const [champSearch, setChampSearch] = useState("");
  const [champSaving, setChampSaving] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    setFeedback("");
    try {
      const res = await fetch("/api/admin/users");
      if (res.ok) setUsers(await res.json());
    } catch {
      setFeedback("Erro ao carregar participantes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser?.isAdmin) fetchUsers();
  }, [currentUser]);

  const handleSetChampion = async (teamId: string) => {
    if (!detailUser) return;
    setChampSaving(true);
    try {
      const res = await fetch("/api/user/champion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: detailUser.phone, teamId }),
      });
      if (res.ok) {
        setDetailUser({ ...detailUser, championPick: teamId });
        setUsers(prev => prev.map(u => u.id === detailUser.id ? { ...u, championPick: teamId } : u));
        setSelectingChampion(false);
        setChampSearch("");
      }
    } finally {
      setChampSaving(false);
    }
  };

  const handleViewDetail = async (u: any) => {
    setDetailUser(u);
    setDetailLoading(true);
    try {
      const [betsRes, matchesRes, teamsRes] = await Promise.all([
        fetch(`/api/bets/${u.id}`),
        fetch("/api/matches"),
        fetch("/api/teams"),
      ]);
      setDetailBets(betsRes.ok ? await betsRes.json() : []);
      setDetailMatches(matchesRes.ok ? await matchesRes.json() : []);
      setDetailTeams(teamsRes.ok ? await teamsRes.json() : []);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, { method: "DELETE" });
      if (res.ok) {
        setFeedback(`${deleteTarget.name} excluído com sucesso.`);
        await fetchUsers();
        onSimulationRun();
      } else {
        const err = await res.json();
        setFeedback(err.error || "Erro ao excluir.");
      }
    } catch {
      setFeedback("Falha de conexão.");
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleTogglePix = async (userId: string, currentStatus: boolean) => {
    setFeedback("");
    try {
      const res = await fetch("/api/admin/toggle-pix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, confirmed: !currentStatus }),
      });
      if (res.ok) {
        setFeedback("Status de acesso atualizado com sucesso!");
        await fetchUsers();
        onSimulationRun();
      } else {
        setFeedback("Erro ao alterar o acesso.");
      }
    } catch {
      setFeedback("Falha de conexão com o servidor.");
    }
  };

  const formatPhoneStr = (p: string) => {
    const r = p.replace(/\D/g, "");
    return r.length === 11 ? `(${r.slice(0,2)}) ${r.slice(2,7)}-${r.slice(7)}` : p;
  };

  const filteredUsers = users.filter(u => {
    const t = searchQuery.toLowerCase();
    return u.name.toLowerCase().includes(t) || u.phone.includes(t);
  });

  const pendingCount = users.filter(u => !u.pixConfirmed && !u.isAdmin).length;

  // Helpers para o modal de detalhes
  const stageLabel = (s: string) =>
    s === "group" ? "Grupos" : s === "r32" ? "16 avos" : s === "r16" ? "Oitavas" :
    s === "qf" ? "Quartas" : s === "sf" ? "Semifinal" : s === "final" ? "FINAL" : s;

  const winnerLabel = (w: string, m: any) =>
    w === "home" ? m.homeTeam : w === "away" ? m.awayTeam : "Empate";

  const pointsColor = (pts: number | undefined) =>
    pts === 100 ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" :
    pts === 50  ? "text-cyan-400 bg-cyan-500/10 border-cyan-500/20" :
    pts === 0   ? "text-slate-500 bg-slate-800 border-slate-700" :
                  "text-slate-400 bg-slate-900 border-slate-800";

  // Partidas com palpite do usuário (só as que ele apostou)
  const bettedMatches = detailMatches
    .map(m => ({ match: m, bet: detailBets.find(b => b.matchId === m.id) }))
    .filter(({ bet }) => !!bet)
    .sort((a, b) => a.match.date.localeCompare(b.match.date));

  const championTeam = detailTeams.find(t => t.id === detailUser?.championPick);

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 pb-16">
      {/* Cabeçalho + Seletor de abas */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
          <Users className="w-5 h-5 text-emerald-400" />
          Painel Administrativo
        </h2>
        <div className="flex bg-slate-900/60 p-1 rounded-xl border border-slate-800 gap-1">
          <button
            onClick={() => setActivePanel("users")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${activePanel === "users" ? "bg-emerald-500 text-slate-950" : "text-slate-400 hover:text-white"}`}
          >
            <Users className="w-3.5 h-3.5" /> Usuários
          </button>
          <button
            onClick={() => setActivePanel("whatsapp")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${activePanel === "whatsapp" ? "bg-emerald-500 text-slate-950" : "text-slate-400 hover:text-white"}`}
          >
            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
          </button>
        </div>
      </div>

      {/* ─── ABA WHATSAPP ─── */}
      {activePanel === "whatsapp" && (
        <div className="space-y-4 pb-2">

          {/* STATUS DE CONEXÃO */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-3 py-2.5 border-b border-slate-800 flex items-center justify-between">
              <p className="text-[10px] text-slate-400 font-mono uppercase tracking-widest font-bold flex items-center gap-1.5">
                <Smartphone className="w-3 h-3" /> Celular Conectado
              </p>
              <button onClick={fetchWpStatus} disabled={wpStatusLoading} className="text-slate-500 hover:text-white cursor-pointer">
                <RefreshCw className={`w-3.5 h-3.5 ${wpStatusLoading ? "animate-spin" : ""}`} />
              </button>
            </div>

            <div className="px-3 py-3">
              {wpStatusLoading && !wpStatus ? (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="w-4 h-4 border border-slate-600 border-t-transparent rounded-full animate-spin" />
                  Verificando conexão...
                </div>
              ) : wpStatus?.connected ? (
                <div className="flex items-center gap-3">
                  {wpStatus.profilePic ? (
                    <img src={wpStatus.profilePic} className="w-10 h-10 rounded-full border border-emerald-500/30 shrink-0" />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                      <Smartphone className="w-5 h-5 text-emerald-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-black text-white truncate">{wpStatus.profileName || "WhatsApp"}</p>
                    <p className="text-[11px] text-slate-400 font-mono">+{wpStatus.phone}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <div className="flex items-center gap-1.5 text-emerald-400">
                      <Wifi className="w-4 h-4" />
                      <span className="text-[10px] font-black">Conectado</span>
                    </div>
                    <button
                      onClick={async () => {
                        if (!confirm("Desconectar WhatsApp?")) return;
                        await fetch("/api/admin/whatsapp-logout", { method: "POST" });
                        await fetchWpStatus();
                        setWpFeedback("🔌 WhatsApp desconectado.");
                      }}
                      className="text-[9px] text-rose-400 hover:text-rose-300 underline cursor-pointer"
                    >
                      Desconectar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-rose-400">
                    <WifiOff className="w-4 h-4" />
                    <span className="text-xs font-bold">Desconectado</span>
                  </div>

                  {/* QR CODE */}
                  {wpQrCode ? (
                    <div className="flex flex-col items-center gap-2">
                      <div className="bg-white rounded-xl p-3 inline-block">
                        <img src={wpQrCode} alt="QR Code WhatsApp" className="w-48 h-48" />
                      </div>
                      <p className="text-[10px] text-slate-500 text-center font-mono">
                        Abra o WhatsApp → Aparelhos conectados → Conectar aparelho
                      </p>
                      <div className="flex items-center gap-1.5 text-amber-400">
                        <Clock className="w-3 h-3 animate-pulse" />
                        <span className="text-[10px] font-mono">
                          {wpQrSecondsLeft !== null && wpQrSecondsLeft > 0
                            ? `Expira em ${wpQrSecondsLeft}s — escaneie agora`
                            : "Aguardando leitura..."}
                        </span>
                      </div>
                      {wpQrSecondsLeft !== null && wpQrSecondsLeft <= 10 && wpQrSecondsLeft > 0 && (
                        <p className="text-[10px] text-rose-400 font-bold animate-pulse text-center">
                          ⚠️ Renovando QR code em breve...
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={handleGenerateQr}
                      disabled={wpQrLoading}
                      className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-black rounded-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      {wpQrLoading
                        ? <><span className="w-3.5 h-3.5 border-2 border-slate-950/40 border-t-transparent rounded-full animate-spin" /> Gerando QR Code...</>
                        : <><Smartphone className="w-3.5 h-3.5" /> Conectar WhatsApp</>}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* FEEDBACK */}
          {wpFeedback && (
            <div className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs font-semibold text-center text-slate-200">
              {wpFeedback}
            </div>
          )}

          {/* TEMPLATE DA MENSAGEM */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-3 py-2.5 border-b border-slate-800 flex items-center justify-between">
              <p className="text-[10px] text-slate-400 font-mono uppercase tracking-widest font-bold">Mensagem</p>
              <button
                onClick={() => setWpEditingTemplate(v => !v)}
                className={`flex items-center gap-1 text-[10px] font-bold cursor-pointer transition-colors ${wpEditingTemplate ? "text-emerald-400" : "text-slate-500 hover:text-white"}`}
              >
                <Edit3 className="w-3 h-3" /> {wpEditingTemplate ? "Fechar" : "Editar"}
              </button>
            </div>

            <div className="px-3 py-3 space-y-2">
              {wpEditingTemplate ? (
                <>
                  <textarea
                    value={wpTemplate}
                    onChange={e => setWpTemplate(e.target.value)}
                    rows={7}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white font-mono resize-none focus:outline-none focus:border-emerald-500"
                  />
                  <p className="text-[9px] text-slate-600 font-mono">Variáveis: {"{nome}"} {"{jogo}"} {"{data}"} {"{hora}"}</p>
                  <button
                    onClick={() => setWpTemplate(DEFAULT_TEMPLATE)}
                    className="text-[10px] text-slate-500 hover:text-white cursor-pointer"
                  >
                    Restaurar padrão
                  </button>
                </>
              ) : (
                <pre className="text-[11px] text-slate-300 whitespace-pre-wrap font-mono leading-relaxed bg-slate-950/50 rounded-lg px-3 py-2 border border-slate-900">
                  {wpTemplate}
                </pre>
              )}
            </div>
          </div>

          {/* ENVIAR CÓDIGOS DE ACESSO */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-3 py-2.5 border-b border-slate-800">
              <p className="text-[10px] text-slate-400 font-mono uppercase tracking-widest font-bold">Códigos de Acesso</p>
            </div>
            <div className="px-3 py-3 space-y-2">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Envia o código de 4 dígitos de cada participante aprovado via WhatsApp.
              </p>
              <button
                disabled={sendingAccessCodes || !wpStatus?.connected}
                title={!wpStatus?.connected ? "Conecte o WhatsApp primeiro" : ""}
                onClick={async () => {
                  setSendingAccessCodes(true);
                  setWpFeedback("");
                  try {
                    const res = await fetch("/api/admin/send-access-codes", { method: "POST" });
                    const data = await res.json();
                    setWpFeedback(res.ok ? `✅ ${data.message}` : `❌ ${data.error}`);
                  } catch {
                    setWpFeedback("❌ Falha de conexão.");
                  } finally {
                    setSendingAccessCodes(false);
                  }
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black rounded-xl active:scale-95 transition-all cursor-pointer"
              >
                {sendingAccessCodes
                  ? <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Enviando...</>
                  : <><Send className="w-3.5 h-3.5" /> Enviar Códigos a Todos</>}
              </button>
            </div>
          </div>

          {/* PRÓXIMOS JOGOS */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest">Próximos Jogos</p>
              <button onClick={fetchWpMatches} className="text-slate-500 hover:text-white cursor-pointer">
                <RefreshCw className="w-3 h-3" />
              </button>
            </div>
            {wpMatches.length === 0 ? (
              <div className="text-center py-5 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">Nenhum jogo futuro disponível</div>
            ) : (
              <div className="space-y-2">
                {wpMatches.map(m => {
                  const isSending = wpSending === m.id;
                  const dateStr = m.date ? m.date.split("-").reverse().join("/") : "";
                  return (
                    <div key={m.id} className="bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2.5 flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white truncate">{m.homeTeam} x {m.awayTeam}</p>
                        <p className="text-[10px] text-slate-500 font-mono">{dateStr}{m.time ? ` · ${m.time}` : ""}</p>
                      </div>
                      <button
                        disabled={isSending || !wpStatus?.connected}
                        onClick={() => handleWpNotify(m.id)}
                        title={!wpStatus?.connected ? "Conecte o WhatsApp primeiro" : ""}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-[10px] font-black rounded-lg active:scale-95 transition-all cursor-pointer shrink-0"
                      >
                        {isSending ? <Clock className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                        {isSending ? "Enviando..." : "Enviar"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* HISTÓRICO */}
          {wpLogs.length > 0 && (
            <div>
              <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mb-2">Histórico de Envios</p>
              <div className="space-y-2">
                {wpLogs.slice(0, 5).map((log, i) => (
                  <div key={i} className="bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white truncate">{log.matchLabel}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{log.sentAt}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono font-bold">
                        <CheckCircle className="w-3 h-3" /> {log.totalSent}
                      </span>
                      {log.totalFailed > 0 && (
                        <span className="flex items-center gap-1 text-[10px] text-rose-400 font-mono font-bold">
                          <XCircle className="w-3 h-3" /> {log.totalFailed}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[9px] text-slate-600 font-mono text-center">
            Automático: verifica a cada minuto jogos em ~30min · delay 8–25s entre msgs · pausa 2min/50 msgs
          </p>
        </div>
      )}

      {/* ─── ABA USUÁRIOS ─── */}
      {activePanel === "users" && <>

      {/* Estatísticas rápidas */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl text-left">
          <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase block">Total Inscritos</span>
          <strong className="text-2xl font-black text-slate-100">{users.length}</strong>
        </div>
        <div className="bg-slate-950/60 border border-slate-900 p-3 rounded-xl text-left relative">
          <span className="text-[10px] text-slate-500 font-mono tracking-wider uppercase block">Acessos Pendentes</span>
          <strong className="text-2xl font-black text-amber-500">{pendingCount}</strong>
          {pendingCount > 0 && <span className="absolute top-3 right-3 w-2 h-2 rounded-full bg-amber-500 animate-ping" />}
        </div>
      </div>

      {/* Busca */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar por nome ou número..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>
        <button onClick={fetchUsers} disabled={loading} className="bg-slate-900 border border-slate-800 hover:bg-slate-800 active:scale-95 transition-all text-slate-300 p-2 rounded-xl cursor-pointer">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {feedback && (
        <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl text-center">
          <p className="text-xs font-semibold text-emerald-400">{feedback}</p>
        </div>
      )}

      {/* Lista de usuários */}
      <div className="flex-1 overflow-y-auto max-h-[400px] space-y-2.5 pr-1 text-xs">
        {loading && users.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <span className="w-6 h-6 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin inline-block mb-2" />
            <p className="text-[10px] font-mono">Buscando participantes...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-12 bg-slate-950/30 rounded-xl border border-dashed border-slate-900">
            <p className="text-slate-500">Nenhum participante encontrado.</p>
          </div>
        ) : (
          filteredUsers.map(u => (
            <div key={u.id} className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-900 flex flex-col gap-3">
              <div className="flex justify-between items-start text-left">
                <div className="space-y-0.5">
                  <h4 className="font-bold text-slate-200 text-sm flex items-center gap-1.5 flex-wrap">
                    {u.name}
                    {u.isAdmin && <span className="text-[8px] bg-emerald-500/10 text-emerald-400 px-1.5 rounded font-black font-mono">ADMIN</span>}
                  </h4>
                  <p className="text-slate-400 font-mono text-[10px]">Cel: {formatPhoneStr(u.phone)}</p>
                  {u.accessCode && (
                    <p className="text-cyan-400 font-mono text-[10px] font-bold">Código: <span className="tracking-widest">{u.accessCode}</span></p>
                  )}
                </div>
                <div className="text-right space-y-1 shrink-0">
                  {u.pixConfirmed ? (
                    <span className="bg-emerald-500/10 text-emerald-400 text-[10px] border border-emerald-500/20 font-bold px-2.5 py-0.5 rounded-lg block">Acesso Ativo</span>
                  ) : (
                    <span className="bg-amber-500/10 text-amber-500 text-[10px] border border-amber-500/15 font-bold px-2.5 py-0.5 rounded-lg block animate-pulse">Pendente Pix</span>
                  )}
                  <span className="text-[9px] text-slate-500 font-mono block font-bold">{u.points} pts</span>
                </div>
              </div>

              {/* Botões de ação */}
              <div className="flex border-t border-slate-900/60 pt-2.5 gap-2 mt-0.5 flex-wrap">
                {/* Ver Detalhes — disponível para todos */}
                <button
                  onClick={() => handleViewDetail(u)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 text-[10px] font-bold rounded-lg active:scale-95 transition-all cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3" /> Ver Detalhes
                </button>

                {!u.isAdmin && (
                  <>
                    {u.pixConfirmed ? (
                      <button onClick={() => handleTogglePix(u.id, true)} className="flex-1 py-1.5 px-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[10px] font-bold rounded-lg hover:bg-rose-500/20 active:scale-95 transition-all cursor-pointer uppercase font-mono">
                        ⛔ Bloquear
                      </button>
                    ) : (
                      <button onClick={() => handleTogglePix(u.id, false)} className="flex-1 py-2 px-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black rounded-lg active:scale-95 transition-all cursor-pointer uppercase font-mono shadow-[0_4px_12px_rgba(34,197,94,0.15)]">
                        ✅ Liberar Acesso
                      </button>
                    )}
                    <button onClick={() => setDeleteTarget({ id: u.id, name: u.name })} className="py-1.5 px-3 bg-slate-900 border border-slate-800 text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/30 text-[10px] rounded-lg active:scale-95 transition-all cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      </> /* fim aba Usuários */}

      {/* MODAL DETALHES DO USUÁRIO */}
      {detailUser && (
        <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col z-50">
          <div className="flex-1 flex flex-col bg-[#0b0f19] overflow-hidden">
            {/* Header do modal */}
            <div className="px-4 pt-5 pb-3 border-b border-slate-800 flex items-center justify-between shrink-0">
              <div>
                <p className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Ficha do Participante</p>
                <h3 className="text-base font-black text-white leading-tight">{detailUser.name}</h3>
                <p className="text-[11px] text-slate-400 font-mono">{formatPhoneStr(detailUser.phone)}</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-[9px] text-slate-500 font-mono uppercase">Pontuação</p>
                  <p className="text-xl font-black text-emerald-400 font-mono leading-none">{detailUser.points}</p>
                  <p className="text-[9px] text-slate-500 font-mono">pts</p>
                </div>
                <button onClick={() => { setDetailUser(null); setSelectingChampion(false); setChampSearch(""); }} className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer">
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
              {detailLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <span className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-slate-500 font-mono">Carregando dados...</p>
                </div>
              ) : (
                <>
                  {/* Campeão escolhido */}
                  <div>
                    <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mb-2">Seleção Campeã Escolhida</p>
                    {championTeam ? (
                      <div className="flex items-center gap-3 bg-yellow-500/5 border border-yellow-500/20 rounded-xl px-3 py-3">
                        <TeamFlag teamName={championTeam.name} teamCode={championTeam.code} className="w-12 h-8 object-cover rounded shadow border border-yellow-500/20 shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm font-black text-yellow-400">{championTeam.name}</p>
                          <p className="text-[10px] text-slate-500">Vale 300 pts se acertar</p>
                        </div>
                        <button
                          onClick={() => setSelectingChampion(true)}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-yellow-500/10 border border-yellow-500/30 hover:bg-yellow-500/20 text-yellow-400 text-[10px] font-bold rounded-lg active:scale-95 transition-all cursor-pointer shrink-0"
                        >
                          <Edit3 className="w-3 h-3" /> Alterar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setSelectingChampion(true)}
                        className="w-full bg-slate-900/50 border border-slate-700 border-dashed hover:border-yellow-500/40 hover:bg-yellow-500/5 rounded-xl px-3 py-3 text-center transition-all cursor-pointer active:scale-95"
                      >
                        <p className="text-xs text-slate-400 font-semibold">Ainda não escolheu o campeão</p>
                        <p className="text-[10px] text-slate-600 mt-0.5">Toque para selecionar</p>
                      </button>
                    )}

                    {/* Seletor de campeão inline */}
                    {selectingChampion && (
                      <div className="mt-2 bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
                        <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-800">
                          <button onClick={() => { setSelectingChampion(false); setChampSearch(""); }} className="text-slate-400 hover:text-white cursor-pointer shrink-0">
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                          <input
                            autoFocus
                            type="text"
                            placeholder="Buscar seleção..."
                            value={champSearch}
                            onChange={e => setChampSearch(e.target.value)}
                            className="flex-1 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
                          />
                        </div>
                        <div className="max-h-48 overflow-y-auto">
                          {detailTeams
                            .filter(t => t.name.toLowerCase().includes(champSearch.toLowerCase()))
                            .sort((a, b) => a.name.localeCompare(b.name))
                            .map(t => (
                              <button
                                key={t.id}
                                disabled={champSaving}
                                onClick={() => handleSetChampion(t.id)}
                                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-yellow-500/10 active:bg-yellow-500/20 transition-colors cursor-pointer border-b border-slate-900/50 last:border-0 disabled:opacity-50"
                              >
                                <TeamFlag teamName={t.name} teamCode={t.code} className="w-7 h-5 object-cover rounded shrink-0" />
                                <span className="text-xs font-semibold text-slate-200 text-left">{t.name}</span>
                              </button>
                            ))
                          }
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Palpites por jogo */}
                  <div>
                    <p className="text-[10px] text-slate-500 font-mono uppercase tracking-widest mb-2">
                      Palpites ({bettedMatches.length} jogos)
                    </p>

                    {bettedMatches.length === 0 ? (
                      <div className="bg-slate-900/50 border border-slate-800 border-dashed rounded-xl px-3 py-4 text-center">
                        <p className="text-xs text-slate-500">Nenhum palpite registrado</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {bettedMatches.map(({ match: m, bet: b }) => {
                          const pts = b?.pointsEarned;
                          const hasScore = b?.homeScore != null && b?.awayScore != null;
                          return (
                            <div key={m.id} className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 space-y-2">
                              {/* Data e fase */}
                              <div className="flex justify-between items-center">
                                <span className="text-[9px] text-slate-500 font-mono">
                                  {m.date.split("-").reverse().join("/")} {m.time && `· ${m.time}`}
                                </span>
                                <span className="text-[9px] text-slate-600 font-mono uppercase">{stageLabel(m.stage)}{m.group ? ` ${m.group}` : ""}</span>
                              </div>

                              {/* Times */}
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                  <TeamFlag teamName={m.homeTeam} className="w-5 h-3.5 object-cover rounded shrink-0" />
                                  <span className="text-xs font-bold text-white truncate">{m.homeTeam}</span>
                                </div>
                                <div className="px-2 shrink-0">
                                  {m.finished ? (
                                    <span className="text-xs font-black text-emerald-400 font-mono">{m.homeScore}:{m.awayScore}</span>
                                  ) : (
                                    <span className="text-[10px] text-slate-600 font-mono">VS</span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 flex-1 min-w-0 justify-end">
                                  <span className="text-xs font-bold text-white truncate text-right">{m.awayTeam}</span>
                                  <TeamFlag teamName={m.awayTeam} className="w-5 h-3.5 object-cover rounded shrink-0" />
                                </div>
                              </div>

                              {/* Palpite + pontuação */}
                              <div className="flex items-center justify-between border-t border-slate-800/60 pt-2">
                                <div className="space-y-0.5">
                                  <p className="text-[9px] text-slate-500 font-mono uppercase">Palpite</p>
                                  <p className="text-[11px] font-bold text-slate-200">
                                    {winnerLabel(b?.winner, m)}
                                    {hasScore && <span className="text-slate-500 font-mono ml-1">({b.homeScore}x{b.awayScore})</span>}
                                  </p>
                                </div>
                                <div className={`px-2.5 py-1 rounded-lg border text-[10px] font-black font-mono ${pointsColor(pts)}`}>
                                  {m.finished
                                    ? pts !== undefined ? `+${pts} pts` : "0 pts"
                                    : "Aguardando"}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Resumo de pontos */}
                  {bettedMatches.some(({ bet: b }) => b?.pointsEarned !== undefined) && (
                    <div className="grid grid-cols-3 gap-2 pb-2">
                      {[
                        { label: "Placar Exato", pts: 100, color: "text-emerald-400", count: detailBets.filter(b => b.pointsEarned === 100).length },
                        { label: "Vencedor",     pts: 50,  color: "text-cyan-400",    count: detailBets.filter(b => b.pointsEarned === 50).length },
                        { label: "Erros",        pts: 0,   color: "text-slate-500",   count: detailBets.filter(b => b.pointsEarned === 0).length },
                      ].map(({ label, color, count }) => (
                        <div key={label} className="bg-slate-950/60 border border-slate-900 rounded-xl p-2.5 text-center">
                          <p className={`text-lg font-black ${color}`}>{count}</p>
                          <p className="text-[9px] text-slate-500 font-mono leading-tight">{label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      {deleteTarget && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-6">
          <div className="w-full max-w-sm bg-[#0c101f] border border-rose-500/30 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6 text-rose-500" />
              </div>
              <h3 className="text-base font-bold text-white">Excluir participante?</h3>
              <p className="text-sm text-slate-400">
                Tem certeza que deseja excluir <strong className="text-white">{deleteTarget.name}</strong>? Todos os palpites serão removidos e esta ação não pode ser desfeita.
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} className="flex-1 py-2.5 rounded-xl border border-slate-700 text-slate-300 text-sm font-semibold hover:bg-slate-800 transition-all cursor-pointer">
                Cancelar
              </button>
              <button onClick={handleDeleteUser} className="flex-1 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold transition-all active:scale-95 cursor-pointer">
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
