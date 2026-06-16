import { create } from 'zustand';
import { User } from '../types';

interface AppState {
  user: User | null;
  activeTab: 'dashboard' | 'palpites' | 'ranking' | 'pix' | 'admin';
  refreshTrigger: number;
  setUser: (user: User | null) => void;
  setActiveTab: (tab: 'dashboard' | 'palpites' | 'ranking' | 'pix' | 'admin') => void;
  triggerRefresh: () => void;
  logout: () => void;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  activeTab: 'dashboard',
  refreshTrigger: 0,
  
  setUser: (user) => {
    if (user) {
      localStorage.setItem('bolao_2026_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('bolao_2026_user');
    }
    set({ user });
  },
  
  setActiveTab: (activeTab) => set({ activeTab }),
  
  triggerRefresh: () => set((state) => ({ refreshTrigger: state.refreshTrigger + 1 })),
  
  logout: () => {
    localStorage.removeItem('bolao_2026_user');
    set({ user: null, activeTab: 'dashboard' });
  },
}));

// Limpa sessão antiga ao carregar — usuário deve fazer login a cada acesso
localStorage.removeItem('bolao_2026_user');
