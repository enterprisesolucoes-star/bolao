import React, { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';

function ReloadPrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      if (!r) return;
      // Verifica atualização imediatamente e a cada 5 minutos
      r.update();
      setInterval(() => r.update(), 5 * 60 * 1000);
    },
  });

  // Verifica atualização quando o app volta ao foco (usuário abre PWA novamente)
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        navigator.serviceWorker.getRegistration().then(r => r?.update());
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const close = () => {
    setOfflineReady(false);
    setNeedRefresh(false);
  };

  if (!offlineReady && !needRefresh) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-[100] md:left-auto md:right-8 md:bottom-8 md:w-80">
      <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl shadow-2xl p-4 backdrop-blur-xl flex items-center gap-4 animate-in slide-in-from-bottom-4 duration-300">
        <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
          <RefreshCw className={`w-5 h-5 text-emerald-400 ${needRefresh ? 'animate-spin' : ''}`} />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-white">
            {offlineReady ? 'App pronto para offline!' : 'Nova versão disponível!'}
          </p>
          <p className="text-[10px] text-slate-400">
            {offlineReady ? 'Acesse o bolão sem internet.' : 'Toque em Atualizar para aplicar.'}
          </p>
        </div>

        <div className="flex flex-col gap-2 items-end">
          {needRefresh && (
            <button
              onClick={() => updateServiceWorker(true)}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-black px-3 py-1.5 rounded-lg transition-colors uppercase tracking-wider cursor-pointer"
            >
              Atualizar
            </button>
          )}
          <button onClick={close} className="p-1 text-slate-500 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReloadPrompt;
