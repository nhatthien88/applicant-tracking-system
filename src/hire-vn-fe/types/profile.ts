export type UserProfileResponse = {
  userId: number;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  location: string | null;
  personalLink: string | null;
};

export type UpdateProfileRequest = {
  fullName?: string;
  phoneNumber?: string | null;
  location?: string | null;
  personalLink?: string | null;
};
