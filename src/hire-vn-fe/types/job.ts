export type JobStatus = "DRAFT" | "OPEN" | "PAUSED" | "CLOSED";

export type JobResponse = {
  id: number;
  hrId: number;
  title: string;
  description: string;
  requirements: string;
  benefits: string | null;
  location: string;
  deadline: string; // YYYY-MM-DD
  jobStatus: JobStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
};

export type CreateJobRequest = {
  title: string;
  description: string;
  requirements: string;
  benefits?: string;
  location: string;
  deadline: string; // YYYY-MM-DD
};

export type UpdateJobRequest = {
  title: string;
  description: string;
  requirements: string;
  benefits?: string;
  location: string;
  deadline: string; // YYYY-MM-DD
  version: number;
};

export type UpdateJobStatusRequest = {
  status: JobStatus;
  version: number;
};
