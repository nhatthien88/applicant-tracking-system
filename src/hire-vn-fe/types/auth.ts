export type Role = "ADMIN" | "HR" | "CANDIDATE" | "INTERVIEWER";

export type AuthResponse = {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  userId: number;
  role: Role;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RegisterRequest = {
  fullName: string;
  email: string;
  password: string;
};

export const VALID_ROLES: readonly Role[] = ["ADMIN", "HR", "CANDIDATE", "INTERVIEWER"] as const;

export type UserSession = {
  userId: number;
  role: Role;
  accessToken: string;
  email?: string;
  expiresAt: number;
};
