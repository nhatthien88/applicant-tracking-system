import { Role } from "./auth";

export type StaffRole = "HR" | "INTERVIEWER";

export type AdminUserResponse = {
  id: number;
  email: string;
  fullName: string | null;
  role: Role;
  active: boolean;
  createdAt: string; // ISO Instant UTC
};

export type CreateStaffUserRequest = {
  fullName: string;
  email: string;
  password: string; // 8 - 72 characters
  role: StaffRole;
};
