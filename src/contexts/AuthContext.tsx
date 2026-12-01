import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { PlayerRecords } from '../types';
import { supabase } from '../utils/supabaseClient';
import {
  getPlayerNick,
  notifyLeaderboardUpdated,
  setPlayerNick,
  syncOnlineLeaderboardEntry,
} from '../utils/leaderboard';

interface SignUpResult {
  needsEmailConfirmation: boolean;
  error?: string;
}

interface AuthContextValue {
  user: User | null;
  playerName: string;
  loading: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, nick: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  updateNick: (newNick: string) => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function resolveUserNick(user: User | null): string {
  const metaName = user?.user_metadata?.player_name;
  if (typeof metaName === 'string' && metaName.trim().length > 0) {
    return metaName.trim().slice(0, 20);
  }
  const stored = getPlayerNick();
  if (stored && stored !== 'Jogador') return stored;
  if (user?.email) {
    return user.email.split('@')[0].slice(0, 20) || 'Jogador';
  }
  return 'Jogador';
}

interface AuthProviderProps {
  records: PlayerRecords;
  onMergeCloudRecords?: (cloudStats: Pick<PlayerRecords, 'titles' | 'bestOverallRating' | 'bestStreak' | 'runsPlayed'>) => void;
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({
  records,
  onMergeCloudRecords,
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [playerName, setPlayerName] = useState<string>(() => getPlayerNick());
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const currentUser = data.session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        const resolved = resolveUserNick(currentUser);
        setPlayerName(resolved);
        setPlayerNick(resolved);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        const resolved = resolveUserNick(nextUser);
        setPlayerName(resolved);
        setPlayerNick(resolved);
      }
      notifyLeaderboardUpdated();
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Sync player records automatically whenever logged in or records change
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    syncOnlineLeaderboardEntry({
      userId: user.id,
      playerName: resolveUserNick(user),
      records,
    }).then(synced => {
      if (cancelled || !synced || !onMergeCloudRecords) return;
      if (
        synced.titles > records.titles ||
        synced.bestOverallRating > records.bestOverallRating ||
        synced.bestStreak > records.bestStreak ||
        synced.runsPlayed > records.runsPlayed
      ) {
        onMergeCloudRecords({
          titles: synced.titles,
          bestOverallRating: synced.bestOverallRating,
          bestStreak: synced.bestStreak,
          runsPlayed: synced.runsPlayed,
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    user,
    records.titles,
    records.bestOverallRating,
    records.bestStreak,
    records.runsPlayed,
    onMergeCloudRecords,
  ]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return {
        error:
          error.message === 'Invalid login credentials'
            ? 'E-mail ou senha incorretos.'
            : error.message === 'Email not confirmed'
              ? 'Confirme seu e-mail pelo link enviado antes de entrar.'
              : error.message,
      };
    }
    return {};
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, nick: string): Promise<SignUpResult> => {
      const cleanNick = setPlayerNick(nick);
      setPlayerName(cleanNick);

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { player_name: cleanNick },
          emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });

      if (error) {
        return {
          needsEmailConfirmation: false,
          error:
            error.message.includes('already registered')
              ? 'Este e-mail já possui conta cadastrada.'
              : error.message,
        };
      }

      if (data.user && data.session) {
        await syncOnlineLeaderboardEntry({
          userId: data.user.id,
          playerName: cleanNick,
          records,
        });
        return { needsEmailConfirmation: false };
      }

      return { needsEmailConfirmation: true };
    },
    [records]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    notifyLeaderboardUpdated();
  }, []);

  const updateNick = useCallback(
    async (newNick: string) => {
      const clean = setPlayerNick(newNick);
      setPlayerName(clean);

      if (!user) return {};

      const { error } = await supabase.auth.updateUser({
        data: { player_name: clean },
      });
      if (error) {
        return { error: error.message };
      }

      await syncOnlineLeaderboardEntry({
        userId: user.id,
        playerName: clean,
        records,
      });
      return {};
    },
    [user, records]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        playerName,
        loading,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        signIn,
        signUp,
        signOut,
        updateNick,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
