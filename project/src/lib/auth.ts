export interface LocalUser {
  id: string;
  email: string;
  created_at: string;
}

interface StoredUser extends LocalUser {
  passwordHash: string;
}

const USERS_KEY = 'aether_users';
const SESSION_KEY = 'aether_session';

function hashPassword(password: string): string {
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return `h${Math.abs(hash).toString(36)}${password.length}`;
}

function getUsers(): StoredUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as StoredUser[];
  } catch {
    return [];
  }
}

function saveUsers(users: StoredUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function signUp(email: string, password: string): LocalUser {
  const users = getUsers();
  const normalized = email.toLowerCase().trim();

  const existing = users.find((u) => u.email === normalized);
  if (existing) {
    if (existing.passwordHash !== hashPassword(password)) {
      throw new Error('Email already registered with a different password');
    }
    setSession(existing);
    return stripPassword(existing);
  }

  const newUser: StoredUser = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    email: normalized,
    passwordHash: hashPassword(password),
    created_at: new Date().toISOString(),
  };

  users.push(newUser);
  saveUsers(users);
  setSession(newUser);
  return stripPassword(newUser);
}

export function signIn(email: string, password: string): LocalUser {
  const users = getUsers();
  const normalized = email.toLowerCase().trim();
  const user = users.find((u) => u.email === normalized);

  if (!user) {
    throw new Error('No account found with this email. Try signing up first.');
  }
  if (user.passwordHash !== hashPassword(password)) {
    throw new Error('Incorrect password. Please try again.');
  }

  setSession(user);
  return stripPassword(user);
}

export function getSession(): LocalUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalUser;
  } catch {
    return null;
  }
}

export function signOut(): void {
  localStorage.removeItem(SESSION_KEY);
}

function setSession(user: StoredUser): void {
  const { passwordHash: _ph, ...publicUser } = user;
  void _ph;
  localStorage.setItem(SESSION_KEY, JSON.stringify(publicUser));
}

function stripPassword(user: StoredUser): LocalUser {
  const { passwordHash: _ph, ...publicUser } = user;
  void _ph;
  return publicUser;
}
