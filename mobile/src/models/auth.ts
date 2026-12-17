export type AuthMode = 'login' | 'register' | 'forgot';

export interface AuthFields {
  name: string;
  email: string;
  password: string;
}

export interface AuthUser {
  id: string;
  _id: string;
  name: string;
  username?: string;
  email: string;
  avatar?: string;
  status?: string;
  lastSeen?: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}
