export interface AuthEvent {
  id: string;
  type: 'register' | 'login' | 'profile_update' | 'password_change';
  label: string;
  timestamp: string;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  email: string;
  createdAt: string;
  lastLoginAt: string;
  events: AuthEvent[];
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface RegisterPayload {
  name: string;
  phone: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name: string;
  phone: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
