export interface AuthResponse {
  token: string;
  userId: number;
  name: string;
  email: string;
}

export interface UserProfile {
  userId: number;
  name: string;
  email: string;
}

export interface SessionUser {
  userId: number;
  name: string;
  email: string;
}
