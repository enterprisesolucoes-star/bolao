import React, { useState, useEffect } from "react";
import { Trophy, Search, Check } from "lucide-react";
import { User, Team } from "../types";
import TeamFlag from "./TeamFlag";

interface ChampionPickProps {
  user: User;
  onSaved: (teamId: string) => void;
  onCancel?: () => void;
}

export default function ChampionPick({ user, onSaved, onCancel }: ChampionPickProps) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/teams")
      .then(r => r.json())
      .then((data: Team[]) => {
        // Ordena alfabeticamente
        setTeams([...data].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")));
      })
      .catch(() => setError("Erro ao carregar seleções."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = teams.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleConfirm = async () => {
    if (!selected) {
      setError("Selecione uma seleção para continuar.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/user/champion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: user.phone, teamId: selected })
      });
      if (!res.ok) throw new Error("Erro ao salvar");
      onSaved(selected);
    } catch {
      setError("Falha ao salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  const selectedTeam = teams.find(t => t.id === selected);

  return (
    <div className="fixed inset-0 bg-[#0b0f19] z-50 flex flex-col">
      {/* Header */}
      <div className="bg-[#0b0f19]/95 backdrop-blur-md px-4 pt-8 pb-4 border-b border-slate-800 text-center space-y-1 relative">
        {onCancel && (
          <button
            onClick={onCancel}
            className="absolute top-4 right-4 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer"
          >
            Fechar
          </button>
        )}
        <div className="w-12 h-12 rounded-full bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center mx-auto mb-2">
          <Trophy className="w-6 h-6 text-yellow-500" />
        </div>
        <h2 className="text-base font-black text-white">Quem vai ser Campeão?</h2>
        <p className="text-xs text-slate-400">Escolha a seleção campeã da Copa 2026. Acertar vale <strong className="text-yellow-400">300 pontos</strong>!</p>
        <p className="text-[10px] text-slate-500">Esta escolha não poderá ser alterada após confirmação.</p>
      </div>

      {/* Busca */}
      <div className="px-4 py-3 border-b border-slate-800">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar seleção..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Lista de seleções */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <span className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filtered.map(team => {
              const isSelected = selected === team.id;
              return (
                <button
                  key={team.id}
                  onClick={() => setSelected(team.id)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer relative ${isSelected ? "border-emerald-500 bg-emerald-500/10" : "border-slate-800 bg-slate-900/50 hover:border-slate-600"}`}
                >
                  <TeamFlag
                    teamName={team.name}
                    teamCode={team.code}
                    className="w-8 h-5 object-cover rounded shadow border border-slate-700 shrink-0"
                  />
                  <span className={`text-xs font-bold leading-tight ${isSelected ? "text-emerald-300" : "text-slate-200"}`}>
                    {team.name}
                  </span>
                  {isSelected && (
                    <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 text-slate-950" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer fixo */}
      <div className="px-4 pb-6 pt-3 border-t border-slate-800 space-y-3 bg-[#0b0f19]">
        {error && (
          <p className="text-xs text-rose-400 text-center font-semibold">{error}</p>
        )}

        {selectedTeam && (
          <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2.5">
            <TeamFlag teamName={selectedTeam.name} teamCode={selectedTeam.code} className="w-8 h-5 object-cover rounded shadow border border-slate-700" />
            <div>
              <p className="text-[10px] text-slate-400 font-mono">Sua escolha:</p>
              <p className="text-sm font-black text-emerald-400">{selectedTeam.name}</p>
            </div>
            <span className="ml-auto text-[10px] font-black text-yellow-400 font-mono">+300 pts</span>
          </div>
        )}

        <button
          onClick={handleConfirm}
          disabled={!selected || saving}
          className="w-full py-3.5 rounded-xl font-black text-sm uppercase tracking-wide transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 shadow-[0_4px_15px_rgba(34,197,94,0.25)]"
        >
          {saving ? "Salvando..." : "Confirmar Minha Escolha"}
        </button>
      </div>
    </div>
  );
}
