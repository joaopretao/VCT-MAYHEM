import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { PlayerRecords, UserTeamIdentity } from '../types';
import { firebaseAuth, googleAuthProvider, isFirebaseConfigured } from '../utils/firebaseClient';
import {
  deleteOwnLeaderboardEntry,
  getPlayerNick,
  notifyLeaderboardUpdated,
  setPlayerNick,
  syncOnlineLeaderboardEntry,
} from '../utils/leaderboard';
import { deleteOwnSupportTickets } from '../utils/admin';
import { containsOffensiveText, stripUnsafeChars } from '../utils/moderation';

interface SignUpResult {
  needsEmailConfirmation: boolean;
  error?: string;
}

interface AuthContextValue {
  user: User | null;
  emailVerified: boolean;
  isAdmin: boolean;
  playerName: string;
  loading: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<{ error?: string }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, nick: string) => Promise<SignUpResult>;
  resetPassword: (email: string) => Promise<{ message: string; error?: string }>;
  resendVerificationEmail: () => Promise<{ error?: string }>;
  refreshVerificationStatus: () => Promise<{ verified: boolean; error?: string }>;
  deleteAccount: () => Promise<{ error?: string }>;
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
    const clean = stripUnsafeChars(user.displayName).slice(0, 20);
    if (clean && !containsOffensiveText(clean)) return clean;
  }
  const stored = getPlayerNick();
  if (stored && stored !== 'Jogador') return stored;
  if (user?.email) {
    const prefix = stripUnsafeChars(user.email.split('@')[0]).slice(0, 20);
    if (prefix && !containsOffensiveText(prefix)) return prefix;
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
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde alguns instantes antes de tentar novamente.';
    case 'auth/requires-recent-login':
      return 'Por segurança, saia da conta, entre novamente e repita a exclusão.';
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
  const [emailVerified, setEmailVerified] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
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
      setEmailVerified(Boolean(nextUser?.emailVerified));
      if (nextUser) {
        const resolved = resolveUserNick(nextUser);
        setPlayerName(resolved);
        setPlayerNick(resolved);
        nextUser
          .getIdTokenResult()
          .then(res => setIsAdmin(res.claims.admin === true))
          .catch(() => setIsAdmin(false));
      } else {
        setIsAdmin(false);
      }
      setLoading(false);
      notifyLeaderboardUpdated();
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user || !emailVerified) return;
    let cancelled = false;

    syncOnlineLeaderboardEntry({
      userId: user.uid,
      emailVerified: true,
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
    emailVerified,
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
      setEmailVerified(Boolean(cred.user.emailVerified));
      if (cred.user.emailVerified) {
        await syncOnlineLeaderboardEntry({
          userId: cred.user.uid,
          emailVerified: true,
          playerName: cleanNick,
          records,
          teamIdentity,
        });
      }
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
      const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      setEmailVerified(Boolean(cred.user.emailVerified));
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

      const trimmedNick = stripUnsafeChars(nick).slice(0, 20);
      if (!trimmedNick || containsOffensiveText(trimmedNick)) {
        return {
          needsEmailConfirmation: false,
          error: 'Escolha um nick válido e respeitoso para o placar.',
        };
      }

      if (password.length < 8 || WEAK_PASSWORDS.has(password.toLowerCase())) {
        return {
          needsEmailConfirmation: false,
          error:
            'Use uma senha segura com pelo menos 8 caracteres (ou entre com o Google em 1 clique sem senha).',
        };
      }

      const cleanNick = setPlayerNick(trimmedNick);
      setPlayerName(cleanNick);

      try {
        const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
        await updateProfile(cred.user, { displayName: cleanNick });
        await sendEmailVerification(cred.user);
        setEmailVerified(Boolean(cred.user.emailVerified));
        return { needsEmailConfirmation: !cred.user.emailVerified };
      } catch (err) {
        return {
          needsEmailConfirmation: false,
          error: formatFirebaseAuthError(err),
        };
      }
    },
    []
  );

  const resetPassword = useCallback(async (email: string) => {
    const neutralMessage =
      'Se este e-mail tiver uma conta cadastrada, enviamos um link para redefinir sua senha (confira também a caixa de spam).';
    if (!firebaseAuth) {
      return { message: neutralMessage, error: 'Firebase ainda não configurado.' };
    }
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
      return { message: neutralMessage };
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/user-not-found' || code === 'auth/invalid-email') {
        // Never leak whether an email exists
        return { message: neutralMessage };
      }
      return { message: neutralMessage, error: formatFirebaseAuthError(err) };
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!firebaseAuth?.currentUser) {
      return { error: 'Nenhuma conta conectada.' };
    }
    try {
      await sendEmailVerification(firebaseAuth.currentUser);
      return {};
    } catch (err) {
      return { error: formatFirebaseAuthError(err) };
    }
  }, []);

  const refreshVerificationStatus = useCallback(async () => {
    if (!firebaseAuth?.currentUser) {
      return { verified: false, error: 'Nenhuma conta conectada.' };
    }
    try {
      await firebaseAuth.currentUser.reload();
      await firebaseAuth.currentUser.getIdToken(true);
      const verified = Boolean(firebaseAuth.currentUser.emailVerified);
      setEmailVerified(verified);
      if (verified) {
        await syncOnlineLeaderboardEntry({
          userId: firebaseAuth.currentUser.uid,
          emailVerified: true,
          playerName: resolveUserNick(firebaseAuth.currentUser),
          records,
          teamIdentity,
        });
      }
      return { verified };
    } catch (err) {
      return { verified: false, error: formatFirebaseAuthError(err) };
    }
  }, [records, teamIdentity]);

  const deleteAccount = useCallback(async () => {
    if (!firebaseAuth?.currentUser) {
      return { error: 'Nenhuma conta conectada.' };
    }
    const targetUser = firebaseAuth.currentUser;
    try {
      // Order required by LGPD reliability rule: delete all user database data FIRST, then Auth user
      await Promise.all([
        deleteOwnLeaderboardEntry(targetUser.uid),
        deleteOwnSupportTickets(targetUser.uid),
      ]);
      try {
        await deleteUser(targetUser);
      } catch (deleteErr) {
        const code = (deleteErr as { code?: string })?.code;
        const usesGoogle = targetUser.providerData.some(p => p.providerId === 'google.com');
        if (code === 'auth/requires-recent-login' && usesGoogle) {
          await reauthenticateWithPopup(targetUser, googleAuthProvider);
          await deleteUser(targetUser);
        } else {
          throw deleteErr;
        }
      }
      notifyLeaderboardUpdated();
      return {};
    } catch (err) {
      return { error: formatFirebaseAuthError(err) };
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!firebaseAuth) return;
    await firebaseSignOut(firebaseAuth);
    notifyLeaderboardUpdated();
  }, []);

  const updateNick = useCallback(
    async (newNick: string) => {
      const cleaned = stripUnsafeChars(newNick).slice(0, 20);
      if (!cleaned || containsOffensiveText(cleaned)) {
        return { error: 'Escolha um nick válido e sem termos ofensivos.' };
      }

      const clean = setPlayerNick(cleaned);
      setPlayerName(clean);

      if (!user) return {};

      try {
        await updateProfile(user, { displayName: clean });
        if (emailVerified) {
          await syncOnlineLeaderboardEntry({
            userId: user.uid,
            emailVerified: true,
            playerName: clean,
            records,
            teamIdentity,
          });
        }
        return {};
      } catch (err) {
        return { error: formatFirebaseAuthError(err) };
      }
    },
    [user, emailVerified, records, teamIdentity]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        emailVerified,
        isAdmin,
        playerName,
        loading,
        isAuthModalOpen,
        openAuthModal: () => setIsAuthModalOpen(true),
        closeAuthModal: () => setIsAuthModalOpen(false),
        signInWithGoogle,
        signIn,
        signUp,
        resetPassword,
        resendVerificationEmail,
        refreshVerificationStatus,
        deleteAccount,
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
