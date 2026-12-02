import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { PlayerRecords, UserTeamIdentity } from '../types';
import { firebaseAuth, googleAuthProvider, isFirebaseConfigured } from '../utils/firebaseClient';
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
  signInWithGoogle: () => Promise<{ error?: string }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, nick: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
  updateNick: (newNick: string) => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const WEAK_PASSWORDS = new Set([
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '123123',
  'password',
  'qwerty',
  'senha123',
  'abc123',
  '111111',
  '000000',
]);

function resolveUserNick(user: User | null): string {
  if (user?.displayName && user.displayName.trim().length > 0) {
    return user.displayName.trim().slice(0, 20);
  }
  const stored = getPlayerNick();
  if (stored && stored !== 'Jogador') return stored;
  if (user?.email) {
    return user.email.split('@')[0].slice(0, 20) || 'Jogador';
  }
  return 'Jogador';
}

function formatFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já possui conta cadastrada.';
    case 'auth/weak-password':
      return 'Escolha uma senha mais forte (mínimo 8 caracteres com letras e números).';
    case 'auth/popup-closed-by-user':
      return 'Login com Google cancelado.';
    case 'auth/unauthorized-domain':
      return 'Domínio ainda não autorizado no Firebase Console (Authentication → Settings → Authorized domains).';
    default:
      return (err as { message?: string })?.message || 'Erro ao autenticar com o Firebase.';
  }
}

interface AuthProviderProps {
  records: PlayerRecords;
  teamIdentity: UserTeamIdentity;
  onMergeCloudRecords?: (
    cloudStats: Pick<PlayerRecords, 'titles' | 'bestOverallRating' | 'bestStreak' | 'runsPlayed'>
  ) => void;
  onRestoreCloudTeamIdentity?: (identity: UserTeamIdentity) => void;
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({
  records,
  teamIdentity,
  onMergeCloudRecords,
  onRestoreCloudTeamIdentity,
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [playerName, setPlayerName] = useState<string>(() => getPlayerNick());
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!firebaseAuth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(firebaseAuth, nextUser => {
      setUser(nextUser);
      if (nextUser) {
        const resolved = resolveUserNick(nextUser);
        setPlayerName(resolved);
        setPlayerNick(resolved);
      }
      setLoading(false);
      notifyLeaderboardUpdated();
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    syncOnlineLeaderboardEntry({
      userId: user.uid,
      playerName: resolveUserNick(user),
      records,
      teamIdentity,
    }).then(synced => {
      if (cancelled || !synced) return;

      if (
        onMergeCloudRecords &&
        (synced.titles > records.titles ||
          synced.bestOverallRating > records.bestOverallRating ||
          synced.bestStreak > records.bestStreak ||
          synced.runsPlayed > records.runsPlayed)
      ) {
        onMergeCloudRecords({
          titles: synced.titles,
          bestOverallRating: synced.bestOverallRating,
          bestStreak: synced.bestStreak,
          runsPlayed: synced.runsPlayed,
        });
      }

      const localIsDefault =
        teamIdentity.name === 'SEU ELENCO' &&
        !teamIdentity.logoTeamKey &&
        teamIdentity.emblemId === 'shield';

      if (
        onRestoreCloudTeamIdentity &&
        localIsDefault &&
        synced.teamName &&
        (synced.teamName !== 'SEU ELENCO' || synced.teamLogoKey)
      ) {
        onRestoreCloudTeamIdentity({
          name: synced.teamName,
          emblemId: synced.teamEmblemId || 'shield',
          color: synced.teamColor || '#ff4655',
          logoTeamKey: synced.teamLogoKey,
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
    teamIdentity.name,
    teamIdentity.emblemId,
    teamIdentity.color,
    teamIdentity.logoTeamKey,
    onMergeCloudRecords,
    onRestoreCloudTeamIdentity,
  ]);

  const signInWithGoogle = useCallback(async () => {
    if (!firebaseAuth) {
      return { error: 'Firebase ainda não configurado.' };
    }
    try {
      const cred = await signInWithPopup(firebaseAuth, googleAuthProvider);
      const cleanNick = setPlayerNick(resolveUserNick(cred.user));
      setPlayerName(cleanNick);
      await syncOnlineLeaderboardEntry({
        userId: cred.user.uid,
        playerName: cleanNick,
        records,
        teamIdentity,
      });
      return {};
    } catch (err) {
      return { error: formatFirebaseAuthError(err) };
    }
  }, [records, teamIdentity]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!firebaseAuth) {
      return { error: 'Firebase ainda não configurado.' };
    }
    try {
      await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      return {};
    } catch (err) {
      return { error: formatFirebaseAuthError(err) };
    }
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, nick: string): Promise<SignUpResult> => {
      if (!firebaseAuth) {
        return { needsEmailConfirmation: false, error: 'Firebase ainda não configurado.' };
      }

      if (password.length < 8 || WEAK_PASSWORDS.has(password.toLowerCase())) {
        return {
          needsEmailConfirmation: false,
          error:
            'Use uma senha segura com pelo menos 8 caracteres (ou entre com o Google em 1 clique sem senha).',
        };
      }

      const cleanNick = setPlayerNick(nick);
      setPlayerName(cleanNick);

      try {
        const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
        await updateProfile(cred.user, { displayName: cleanNick });
        await syncOnlineLeaderboardEntry({
          userId: cred.user.uid,
          playerName: cleanNick,
          records,
          teamIdentity,
        });
        return { needsEmailConfirmation: false };
      } catch (err) {
        return {
          needsEmailConfirmation: false,
          error: formatFirebaseAuthError(err),
        };
      }
    },
    [records, teamIdentity]
  );

  const signOut = useCallback(async () => {
    if (!firebaseAuth) return;
    await firebaseSignOut(firebaseAuth);
    notifyLeaderboardUpdated();
  }, []);

  const updateNick = useCallback(
    async (newNick: string) => {
      const clean = setPlayerNick(newNick);
      setPlayerName(clean);

      if (!user) return {};

      try {
        await updateProfile(user, { displayName: clean });
        await syncOnlineLeaderboardEntry({
          userId: user.uid,
          playerName: clean,
          records,
          teamIdentity,
        });
        return {};
      } catch (err) {
        return { error: formatFirebaseAuthError(err) };
      }
    },
    [user, records, teamIdentity]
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
        signInWithGoogle,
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
