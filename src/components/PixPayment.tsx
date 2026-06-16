import React, { useState } from "react";
import { Copy, Check, ShieldCheck, CheckCircle, Clock } from "lucide-react";
import { User } from "../types";

interface PixPaymentProps {
  user: User;
  onPaymentConfirmed: (updatedUser: User) => void;
  onBackToDashboard?: () => void;
}

export default function PixPayment({ user, onPaymentConfirmed, onBackToDashboard }: PixPaymentProps) {
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const pixKey = "heliomaralves@msn.com";

  const handleCopy = () => {
    navigator.clipboard.writeText(pixKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmPayment = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/confirm-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });

      if (res.ok) {
        const data = await res.json();
        setConfirmed(true);
        onPaymentConfirmed(data.user);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col p-4 space-y-4 pb-16">
      {/* Header */}
      <div className="flex justify-between items-center pb-1">
        <div className="text-left space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-white">Inscrição Pix</h2>
          <p className="text-xs text-slate-400">Garanta sua vaga no bolão Copa 2026</p>
        </div>
      </div>

      {/* Card de Pagamento */}
      <div className="glass-panel p-5 rounded-2xl border-emerald-500/25 space-y-4 text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-1">
          <ShieldCheck className="w-6 h-6 text-emerald-400" />
        </div>

        <div>
          <span className="text-[10px] uppercase font-mono tracking-wider font-semibold text-slate-400">VALOR DA INSCRIÇÃO</span>
          <p className="text-3xl font-extrabold text-emerald-400 font-mono mt-0.5">R$ 50,00</p>
        </div>

        <div className="bg-slate-900/50 p-4 rounded-xl border border-slate-800 space-y-3 relative overflow-hidden text-left">
          <span className="text-[11px] font-mono text-slate-400 block uppercase tracking-wider">Chave Pix (Telefone Celular)</span>
          <div className="flex items-center justify-between bg-black/40 px-3 py-2.5 rounded-lg border border-slate-700">
            <span className="font-mono text-white text-sm tracking-wider font-semibold">{pixKey}</span>
            <button
              onClick={handleCopy}
              className={`p-1.5 rounded-md transition-colors ${copied ? "bg-emerald-500/20 text-emerald-400" : "hover:bg-slate-800 text-slate-400 hover:text-white"}`}
              title="Copiar Chave Pix"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Nome do Beneficiário: <strong className="text-slate-200">Heliomar Alves</strong></span>
          </div>
        </div>
      </div>

      {/* Status */}
      <div className={`glass-panel p-4 rounded-2xl border ${user.pixConfirmed || confirmed ? "border-emerald-500/30 bg-emerald-950/10" : "border-slate-800"}`}>
        <div className="flex items-start gap-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${user.pixConfirmed || confirmed ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-500"}`}>
            {user.pixConfirmed || confirmed ? <CheckCircle className="w-5 h-5" /> : <Clock className="w-4 h-4" />}
          </div>
          <div className="space-y-1 flex-1">
            {user.pixConfirmed || confirmed ? (
              <>
                <h4 className="text-sm font-semibold text-emerald-400">Sua inscrição está ativa!</h4>
                <p className="text-xs text-slate-400 leading-normal">
                  Recebemos a confirmação do seu pagamento. Em breve o acesso completo ao bolão será liberado pelo administrador.
                </p>
              </>
            ) : (
              <>
                <h4 className="text-sm font-semibold text-white">Aguardando Confirmação</h4>
                <p className="text-xs text-slate-400 leading-normal">
                  Faça a transferência de R$50,00 para a chave Pix acima e clique no botão abaixo para confirmar seu pagamento.
                </p>
                <button
                  onClick={handleConfirmPayment}
                  disabled={loading}
                  className="mt-3 w-full bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-bold text-xs py-2.5 px-4 rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-[0_4px_12px_rgba(34,197,94,0.3)] cursor-pointer"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    "Confirmar Pagamento"
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
