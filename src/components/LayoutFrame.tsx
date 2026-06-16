import React from "react";
import { Youtube } from "lucide-react";

interface LayoutFrameProps {
  children: React.ReactNode;
  userName?: string;
  userPoints?: number;
  onLogout?: () => void;
}

export default function LayoutFrame({ children, userName, userPoints, onLogout }: LayoutFrameProps) {
  return (
    <div className="h-screen sm:min-h-screen bg-[#070a13] flex flex-col items-center justify-center relative overflow-hidden px-0 sm:px-4 py-0 sm:py-8 select-none">
      {/* Imagem de Fundo Temática de Estádio de Alta Qualidade */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-25 scale-105 pointer-events-none blur-[2px]"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&q=80&w=1600')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070a13] via-[#070a13]/90 to-[#070a13]/80 pointer-events-none" />

      {/* Background ambient lighting */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-yellow-500/10 blur-[120px] pointer-events-none" />
      
      {/* Info Header do Hub Desktop */}
      <div className="hidden lg:flex absolute top-6 left-6 flex-col gap-1 text-slate-400 font-mono text-xs">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 live-pulse" />
          <span>BOLÃO COPA 2026 | SELEÇÕES: 48</span>
        </div>
        <div>PIX CHAVE: <span className="text-emerald-400 font-bold">heliomaralves@msn.com</span></div>
        <a 
          href="https://www.youtube.com/@CazeTV" 
          target="_blank" 
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-red-500 hover:text-red-400 transition-colors mt-1 no-underline font-black uppercase tracking-tighter"
        >
          <Youtube className="w-4 h-4" />
          Assista ao Vivo (CazeTV)
        </a>
      </div>

      <div className="hidden lg:flex absolute top-6 right-6 flex-col gap-1 text-right text-slate-400 font-mono text-xs">
        <div>MODO: <span className="text-emerald-400 font-bold">MOBILE SIMULATOR</span></div>
        <div>INÍCIO: <span className="text-amber-400">14 JUNHO 2026</span></div>
      </div>

      {/* Main Container - Phone Mockup */}
      <div className="w-full max-w-md h-full sm:h-[860px] bg-[#0c101f] sm:rounded-[40px] sm:border-8 sm:border-slate-800 shadow-[0_0_50px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden relative sm:aspect-[9/19.5]">
        
        {/* Dynamic Island / Notch Simulation on Desktop */}
        <div className="hidden sm:flex absolute top-0 left-0 right-0 h-7 bg-slate-900 z-50 items-center justify-between px-6 text-[11px] text-slate-400 font-mono">
          <span>08:12</span>
          <div className="w-24 h-4 bg-black rounded-full absolute left-1/2 transform -translate-x-1/2 top-1.5 flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-slate-800" />
          </div>
          <div className="flex items-center gap-1.5">
            <span>5G</span>
            <div className="w-5 h-2.5 border border-slate-400 rounded-sm p-0.5 flex items-center">
              <div className="w-full h-full bg-emerald-400 rounded-2xs" />
            </div>
          </div>
        </div>

        {/* Content area — overflow-hidden para o scroll ficar nos filhos */}
        <div className="flex-1 flex flex-col overflow-hidden sm:pt-7 bg-[#0b0f19]">
          {children}
        </div>
      </div>
    </div>
  );
}
