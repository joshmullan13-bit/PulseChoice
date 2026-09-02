import { useState, useEffect, useCallback } from 'react';
import { getSession, signIn as localSignIn, signUp as localSignUp, signOut as localSignOut, type LocalUser } from '@/lib/auth';

export function useAuth() {
  const [user, setUser] = useState<LocalUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const session = getSession();
    setUser(session);
    setLoading(false);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const u = localSignIn(email, password);
    setUser(u);
    return u;
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const u = localSignUp(email, password);
    setUser(u);
    return u;
  }, []);

  const signOut = useCallback(async () => {
    localSignOut();
    setUser(null);
  }, []);

  return { user, loading, signIn, signUp, signOut };
}
