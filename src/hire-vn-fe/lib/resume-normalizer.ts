import { ResumeReviewResponse, ReviewedExperienceItem, ReviewedEducationItem } from "@/types/resume";

/**
 * Trích xuất giá trị chuỗi thuần từ một biến (có thể là chuỗi hoặc object trace có trường .value)
 */
export function extractValueString(val: unknown): string {
  if (val === null || val === undefined) {
    return "";
  }

  if (typeof val === "string") {
    return val.trim();
  }

  if (typeof val === "number" || typeof val === "boolean") {
    return String(val);
  }

  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if ("value" in obj) {
      return extractValueString(obj.value);
    }
  }

  return "";
}

/**
 * Trích xuất mảng an toàn từ một biến (có thể là mảng thuần, object { value: [...] }, hoặc chuỗi nối dấu phẩy)
 */
export function extractArray(val: unknown): unknown[] {
  if (Array.isArray(val)) {
    return val;
  }
  if (typeof val === "object" && val !== null) {
    const obj = val as Record<string, unknown>;
    if ("value" in obj) {
      return extractArray(obj.value);
    }
  }
  if (typeof val === "string" && val.trim().length > 0) {
    return val
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  }
  return [];
}

export interface NormalizedResumeFormData {
  fullName: string;
  email: string;
  phoneNumber: string;
  summary: string;
  skills: string[];
  experiences: ReviewedExperienceItem[];
  educations: ReviewedEducationItem[];
}

/**
 * Chuẩn hóa dữ liệu từ ResumeReviewResponse (có thể chứa trace object trước khi review hoặc dữ liệu đã review)
 * thành cấu trúc form state đồng nhất để HR chỉnh sửa.
 */
export function normalizeResumeDataForForm(response?: ResumeReviewResponse | null): NormalizedResumeFormData {
  if (!response) {
    return {
      fullName: "",
      email: "",
      phoneNumber: "",
      summary: "",
      skills: [],
      experiences: [],
      educations: [],
    };
  }

  // Skills
  const rawSkills = extractArray(response.skills);
  const skills = rawSkills.map(extractValueString).filter((s) => s.length > 0);

  // Experiences
  const rawExperiences = extractArray(response.experiences);
  const experiences: ReviewedExperienceItem[] = rawExperiences.map((item) => {
    const expObj = typeof item === "object" && item !== null ? (item as Record<string, unknown>) : {};
    return {
      company: extractValueString(expObj.company),
      position: extractValueString(expObj.position),
      startDate: extractValueString(expObj.startDate) || undefined,
      endDate: extractValueString(expObj.endDate) || undefined,
      description: extractValueString(expObj.description) || undefined,
    };
  });

  // Educations
  const rawEducations = extractArray(response.educations);
  const educations: ReviewedEducationItem[] = rawEducations.map((item) => {
    const eduObj = typeof item === "object" && item !== null ? (item as Record<string, unknown>) : {};
    return {
      school: extractValueString(eduObj.school),
      degree: extractValueString(eduObj.degree) || undefined,
      major: extractValueString(eduObj.major || eduObj.fieldOfStudy) || undefined,
      startDate: extractValueString(eduObj.startDate) || undefined,
      endDate: extractValueString(eduObj.endDate) || undefined,
    };
  });

  return {
    fullName: extractValueString(response.fullName),
    email: extractValueString(response.email),
    phoneNumber: extractValueString(response.phoneNumber),
    summary: extractValueString(response.summary),
    skills,
    experiences,
    educations,
  };
}
