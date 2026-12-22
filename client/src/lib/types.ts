export interface Profile {
  id: string;
  fullName: string;
  headline: string | null;
  course: string | null;
  tagline: string | null;
  bio: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  avatarUrl: string | null;
  resumeUrl: string | null;
  interests: string[];
  githubUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  updatedAt: string | null;
}

export interface Project {
  id: string;
  title: string;
  subtitle: string | null;
  summary: string | null;
  description: string | null;
  category: string | null;
  techStack: string[];
  highlights: string[];
  imageUrl: string | null;
  repoUrl: string | null;
  liveUrl: string | null;
  featured: boolean;
  sortOrder: number;
  updatedAt: string | null;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  level: number | null;
  sortOrder: number;
  updatedAt: string | null;
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string | null;
  field: string | null;
  startYear: string | null;
  endYear: string | null;
  grade: string | null;
  status: string | null;
  description: string | null;
  sortOrder: number;
  updatedAt: string | null;
}

export interface Certification {
  id: string;
  title: string;
  issuer: string | null;
  issuedOn: string | null;
  credentialUrl: string | null;
  description: string | null;
  sortOrder: number;
  updatedAt: string | null;
}

export type MessageStatus = 'new' | 'read' | 'archived';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  status: MessageStatus;
  createdAt: string;
  readAt: string | null;
}

export interface PortfolioPayload {
  source: 'database' | 'static-baseline';
  notice: string | null;
  profile: Profile | null;
  projects: Project[];
  skills: Skill[];
  education: EducationItem[];
  certifications: Certification[];
}

export interface AdminUser {
  id: string;
  email: string;
}

export interface HealthStatus {
  status: string;
  time: string;
  database: {
    configured: boolean;
    tablesReady: boolean | null;
    details: string | null;
  };
}

export type ResourceKey = 'projects' | 'skills' | 'education' | 'certifications';

export interface ContactPayload {
  name: string;
  email: string;
  subject?: string;
  message: string;
}

export interface ContactResult {
  id: string;
  createdAt: string;
  message: string;
}
