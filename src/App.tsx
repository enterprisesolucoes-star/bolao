import React, { useState, useEffect } from "react";
import { User } from "./types";
import LayoutFrame from "./components/LayoutFrame";
import BettingSheet from "./components/BettingSheet";
import Leaderboard from "./components/Leaderboard";
import Ranking from "./components/Ranking";
import PixPayment from "./components/PixPayment";
import ScoreboardOperator from "./components/ScoreboardOperator";
import ChampionPick from "./components/ChampionPick";
import WinnersModal from "./components/WinnersModal";
import ReloadPrompt from "./components/ReloadPrompt";
import { useStore } from "./store/useStore";
import { LogOut, Calendar, Wallet, Trophy, LayoutDashboard, Users, BarChart2, Sparkles, Phone, Youtube } from "lucide-react";

export default function App() {
  // Estado Global via Zustand
  const { user, setUser, activeTab, setActiveTab, refreshTrigger, triggerRefresh, logout } = useStore();

  // Match pré-selecionado vindo do Dashboard
  const [pendingMatchId, setPendingMatchId] = useState<string | undefined>(undefined);

  // Estados dos Formulários
  const [isRegistering, setIsRegistering] = useState(false);
  const [inputName, setInputName] = useState("");
  const [inputPhone, setInputPhone] = useState("");
  const [loginCode, setLoginCode] = useState(() => localStorage.getItem("bolao_saved_code") || "");
  const [rememberMe, setRememberMe] = useState(() => !!localStorage.getItem("bolao_saved_code"));
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  // Modal de vencedores do bolão, exibido após o login quando a Copa já foi encerrada
  const [winnersInfo, setWinnersInfo] = useState<{ winners: { id: string; name: string; points: number }[]; champion?: { name: string; code?: string } } | null>(null);

  // Limpa mensagens ao fazer logout (user vira null)
  useEffect(() => {
    if (!user) {
      setFormSuccess("");
      setFormError("");
    }
  }, [user]);

  // Formatador de Celular dinâmico tipo (XX) XXXXX-XXXX
  const formatPhoneNumber = (value: string) => {
    const numbers = value.replace(/\D/g, "");
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
  };

  const handlePhoneInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setInputPhone(formatted);
    setFormError("");
  };

  // Cadastro de Novo Jogador
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    if (!inputName.trim()) {
      setFormError("O nome é obrigatório!");
      return;
    }
    if (!inputPhone.trim() || inputPhone.replace(/\D/g, "").length < 10) {
      setFormError("O número de celular é obrigatório e deve ser válido!");
      return;
    }

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: inputName.trim(),
          phone: inputPhone.replace(/\D/g, "")
        })
      });

      const data = await res.json();
      if (res.ok) {
        // Admin recebe login direto; demais usuários aguardam aprovação
        if (data.user?.isAdmin) {
          setUser(data.user);
          triggerRefresh();
          setActiveTab("dashboard");
        } else {
          setInputName("");
          setInputPhone("");
          setIsRegistering(false);
          setFormSuccess("Cadastro realizado! Faça o Pix de R$50 para a chave heliomaralves@msn.com e aguarde a liberação pelo administrador. Após aprovado, faça o login.");
        }
      } else {
        setFormError(data.error || "Erro ao cadastrar.");
      }
    } catch (e) {
      setFormError("Erro de comunicação com o servidor.");
    }
  };

  // Login por código de acesso de 4 dígitos
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess("");

    const code = loginCode.replace(/\D/g, "");
    if (code.length !== 4) {
      setFormError("Informe o código de 4 dígitos enviado via WhatsApp.");
      return;
    }

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessCode: code })
      });

      const data = await res.json();
      if (res.ok) {
        if (rememberMe) {
          localStorage.setItem("bolao_saved_code", code);
        } else {
          localStorage.removeItem("bolao_saved_code");
        }
        setFormSuccess("Acesso autorizado!");
        setTimeout(() => {
          setUser(data.user);
          triggerRefresh();
          if (!rememberMe) setLoginCode("");
          if (!data.user.pixConfirmed && !data.user.isAdmin) {
            setActiveTab("pix");
          } else {
            setActiveTab("dashboard");
          }
        }, 800);

        // Verifica se a Copa já terminou para exibir o pódio dos vencedores
        fetch("/api/dashboard")
          .then(r => r.json())
          .then(dash => {
            if (dash.tournamentFinished && Array.isArray(dash.winners) && dash.winners.length > 0) {
              setWinnersInfo({ winners: dash.winners, champion: dash.champion });
            }
          })
          .catch(() => {});
      } else {
        setFormError(data.error || "Código inválido. Verifique o código enviado via WhatsApp.");
      }
    } catch (e) {
      setFormError("Erro ao conectar com o banco.");
    }
  };

  // Após confirmação do pagamento, fazer logout para aguardar aprovação do admin
  const handlePaymentConfirmed = (_updatedUser: User) => {
    setTimeout(() => {
      logout();
    }, 2500);
  };

  return (
    <LayoutFrame userName={user?.name} userPoints={user?.points} onLogout={logout}>
      <ReloadPrompt />
      {user && winnersInfo && (
        <WinnersModal
          winners={winnersInfo.winners}
          champion={winnersInfo.champion}
          onClose={() => setWinnersInfo(null)}
        />
      )}
      {/* SE USUÁRIO NÃO ESTIVER LOGADO (Tela de Boas-vindas, Login e Cadastro) */}
      {!user ? (
        <div className="flex-1 flex flex-col p-6 items-center justify-center space-y-8 select-none">
          {/* Logo do Bolão Copa 2026 */}
          <div className="text-center space-y-3">
            <div className="relative inline-block">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto border border-emerald-500/20 live-pulse">
                <Trophy className="w-8 h-8 text-emerald-400" />
              </div>
              <Sparkles className="w-5 h-5 text-yellow-400 absolute -top-1 -right-1 animate-pulse" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-white tracking-tight uppercase leading-none">
                BOLÃO <span className="text-emerald-400">COPA 2026</span>
              </h1>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#a3b3cc] mt-1.5">
                ⚽ Canada . Mexico . USA ⚽
              </p>
            </div>
          </div>

          {/* Form Card */}
          <div className="w-full glass-panel p-5 rounded-2xl border-slate-800 text-left space-y-4">

            {/* ERROR / SUCCESS CHIPS */}
            {formError && (
              <p className="text-xs font-bold font-sans bg-rose-500/15 border border-rose-500/25 p-3 rounded-xl text-rose-400 text-center">
                ⚠️ {formError}
              </p>
            )}
            {formSuccess && (
              <p className="text-xs font-bold font-sans bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-xl text-emerald-400 text-center">
                ✨ {formSuccess}
              </p>
            )}

            {/* FORMULÁRIO DE LOGIN */}
            {!isRegistering ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-wider font-semibold text-slate-400">Código de Acesso (4 dígitos)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={loginCode}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "").slice(0, 4);
                      setLoginCode(val);
                      setFormError("");
                    }}
                    placeholder="0000"
                    className="w-full bg-slate-950/80 border border-slate-800 rounded-xl py-3 px-4 text-2xl font-black tracking-[0.5em] text-white font-mono text-center focus:outline-none focus:border-emerald-500 placeholder:text-slate-600 placeholder:tracking-[0.5em]"
                  />
                  <p className="text-[10px] text-slate-500 text-center">Código enviado via WhatsApp após aprovação</p>
                </div>

                {/* Lembrar de mim */}
                <label className="flex items-center gap-2.5 cursor-pointer select-none group">
                  <div
                    onClick={() => setRememberMe(v => !v)}
                    className={`w-10 h-5 rounded-full transition-colors flex-shrink-0 ${rememberMe ? "bg-emerald-500" : "bg-slate-700"}`}
                  >
                    <div className={`w-4 h-4 bg-white rounded-full mt-0.5 transition-transform shadow ${rememberMe ? "translate-x-5 ml-0.5" : "translate-x-0.5 ml-0"}`} />
                  </div>
                  <span className="text-xs text-slate-400 group-hover:text-slate-300 transition-colors">Lembrar de mim</span>
                </label>

                <button
                  type="submit"
                  className="w-full bg-emerald-500 hover:bg-emerald-400 active:scale-98 transition-all rounded-xl py-3 hover:shadow-[0_4px_15px_rgba(34,197,94,0.3)] font-black text-slate-950 text-xs uppercase cursor-pointer"
                >
                  Entrar no Bolão
                </button>

                <button
                  type="button"
                  onClick={() => { setIsRegistering(true); setFormError(""); }}
                  className="w-full text-center text-xs text-slate-400 hover:text-emerald-400 transition-colors py-1 cursor-pointer"
                >
                  Venha palpitar.. cadastre-se!
                </button>
              </form>
            ) : (
              /* FORMULÁRIO DE CADASTRO OBRIGATÓRIO (NOME E CELULAR) */
              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-wider font-semibold text-slate-400">Seu Nome Completo</label>
                  <input
                    type="text"
                    value={inputName}
                    onChange={(e) => {
                      setInputName(e.target.value);
                      setFormError("");
                    }}
                    placeholder="Ex: Heliomar Alves"
                    required
                    className="w-full bg-slate-950/80 border border-slate-800 rounded-xl py-3 px-4 text-sm font-bold text-white focus:outline-none focus:border-emerald-500 placeholder:text-slate-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-wider font-semibold text-slate-400">Celular para Contato (WhatsApp)</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={15}
                      value={inputPhone}
                      onChange={handlePhoneInputChange}
                      placeholder="(99) 99999-9999"
                      required
                      className="w-full bg-slate-950/80 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-sm font-bold text-white font-mono focus:outline-none focus:border-emerald-500 placeholder:text-slate-600"
                    />
                  </div>
                </div>

                <div className="bg-slate-900/40 p-3 rounded-lg border border-slate-800/60 text-[10px] text-slate-400 leading-normal space-y-1">
                  <span className="font-semibold text-yellow-500 font-mono text-[9px] uppercase tracking-wider block">Nota Importante:</span>
                  <p>Inscrição custa <strong className="text-emerald-400">R$50,00</strong> paga via Pix chave <strong className="text-slate-200">heliomaralves@msn.com</strong>. Enviaremos um e-mail de notificação de segurança do seu cadastro ao administrador Heliomar Alves imediatamente após clicar em Salvar.</p>
                </div>

                <button
                  type="submit"
                  className="w-full bg-emerald-500 hover:bg-emerald-400 active:scale-98 transition-all rounded-xl py-3 hover:shadow-[0_4px_15px_rgba(34,197,94,0.3)] font-black text-slate-950 text-xs uppercase cursor-pointer"
                >
                  Salvar Cadastro e Pagar Pix
                </button>

                <button
                  type="button"
                  onClick={() => { setIsRegistering(false); setFormError(""); }}
                  className="w-full text-center text-xs text-slate-400 hover:text-emerald-400 transition-colors py-1 cursor-pointer"
                >
                  Já tenho cadastro — Entrar
                </button>
              </form>
            )}
          </div>
        </div>
      ) : (user.pixConfirmed || user.isAdmin) && !user.championPick ? (
        /* GATE: Seleção do Campeão obrigatória na primeira vez */
        <ChampionPick
          user={user}
          onSaved={(teamId) => {
            setUser({ ...user, championPick: teamId });
            setActiveTab("dashboard");
          }}
        />
      ) : (
        /* SE ESTIVER LOGADO (Menu Principal da Copa 2026) */
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          
          {/* STICKY HEADER PERMANENTE DO CELULAR */}
          <div className="bg-[#0b0f19]/90 backdrop-blur-md px-4 py-3 border-b border-slate-800 flex justify-between items-center z-10 sticky top-0">
            <div className="flex gap-2.5 items-center">
              <div className="w-9 h-9 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/25">
                <Trophy className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="flex flex-col text-left">
                <span className="text-xs font-black text-slate-200">Olá, {user.name.split(" ")[0]}</span>
                <span className="font-mono text-[9px] text-[#22c55e] font-extrabold tracking-wide uppercase">
                  {user.points} Pontos Acumulados
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={logout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title="Sair da Conta"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* ÁREA DE CONTEÚDO DINÂMICO — pb-16 garante espaço para o nav fixo no mobile */}
          <div className="flex-1 overflow-y-auto min-h-0 pb-16 sm:pb-0">
            {activeTab === "dashboard" && (
              <Leaderboard
                currentUser={user}
                refreshTrigger={refreshTrigger}
                onBetMatch={(match) => {
                  if (user.pixConfirmed || user.isAdmin) {
                    setPendingMatchId(match.id);
                    setActiveTab("palpites");
                  }
                }}
              />
            )}

            {activeTab === "ranking" && (
              <Ranking
                currentUser={user}
                refreshTrigger={refreshTrigger}
              />
            )}

            {activeTab === "palpites" && (
              <BettingSheet
                currentUser={user}
                onBetPlaced={triggerRefresh}
                onBackToDashboard={() => setActiveTab("dashboard")}
                autoOpenMatchId={pendingMatchId}
              />
            )}

            {activeTab === "pix" && (
              <PixPayment
                user={user}
                onPaymentConfirmed={handlePaymentConfirmed}
                onBackToDashboard={() => setActiveTab("dashboard")}
              />
            )}

            {activeTab === "admin" && (
              <ScoreboardOperator
                currentUser={user}
                onSimulationRun={triggerRefresh}
                onBackToDashboard={() => setActiveTab("dashboard")}
              />
            )}
          </div>

          {/* BARRA DE NAVEGAÇÃO INFERIOR — fixed no mobile, fluxo normal no desktop */}
          <div className="fixed bottom-0 left-0 right-0 sm:relative sm:bottom-auto sm:left-auto sm:right-auto h-14 shrink-0 bg-slate-950/95 border-t border-slate-900 flex justify-around items-center z-20">

            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${activeTab === "dashboard" ? "text-emerald-400" : "text-slate-500 hover:text-slate-300"}`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span className="text-[10px] font-bold">Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab("ranking")}
              className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${activeTab === "ranking" ? "text-emerald-400" : "text-slate-500 hover:text-slate-300"}`}
            >
              <BarChart2 className="w-4 h-4" />
              <span className="text-[10px] font-bold">Ranking</span>
            </button>

            <button
              onClick={() => {
                if (!user.pixConfirmed && !user.isAdmin) {
                  alert("Efetue o Pix e aguarde aprovação do administrador para acessar os palpites.");
                  return;
                }
                setPendingMatchId(undefined);
                setActiveTab("palpites");
              }}
              className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${!user.pixConfirmed && !user.isAdmin ? "opacity-35 cursor-not-allowed select-none" : activeTab === "palpites" ? "text-emerald-400" : "text-slate-500 hover:text-slate-300"}`}
            >
              <Calendar className="w-4 h-4" />
              <span className="text-[10px] font-bold flex items-center gap-0.5">
                Palpites {!user.pixConfirmed && !user.isAdmin && "🔒"}
              </span>
            </button>

            <button
              onClick={() => setActiveTab("pix")}
              className={`flex flex-col items-center gap-1 cursor-pointer transition-colors relative ${activeTab === "pix" ? "text-emerald-400" : "text-slate-500 hover:text-slate-300"}`}
            >
              <Wallet className="w-4 h-4" />
              <span className="text-[10px] font-bold">Pix</span>
              {!user.pixConfirmed && (
                <span className="absolute top-0 right-2 w-2 h-2 rounded-full bg-amber-500 live-pulse" />
              )}
            </button>

            {user.isAdmin && (
              <button
                onClick={() => setActiveTab("admin")}
                className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${activeTab === "admin" ? "text-emerald-400" : "text-slate-500 hover:text-slate-300"}`}
              >
                <Users className="w-4 h-4" />
                <span className="text-[10px] font-bold">Admin</span>
              </button>
            )}
          </div>

        </div>
      )}
    </LayoutFrame>
  );
}
