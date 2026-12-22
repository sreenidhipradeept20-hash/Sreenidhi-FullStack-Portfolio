import type { AdminResourceItem } from '../../lib/api';
import type { ResourceKey } from '../../lib/types';

export type ResourceFieldType = 'text' | 'textarea' | 'number' | 'checkbox' | 'list' | 'lines';

export interface ResourceFieldConfig {
  key: string;
  label: string;
  type: ResourceFieldType;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  url?: boolean;
  fullWidth?: boolean;
}

export interface ResourceDescription {
  title: string;
  subtitle?: string;
  badge?: string;
}

export interface ResourceConfig {
  key: ResourceKey;
  singular: string;
  plural: string;
  description: string;
  fields: ResourceFieldConfig[];
  describe: (item: AdminResourceItem) => ResourceDescription;
}

const record = (item: AdminResourceItem): Record<string, unknown> => item as unknown as Record<string, unknown>;
const asText = (value: unknown): string => (typeof value === 'string' && value.trim().length > 0 ? value : '');

const SORT_ORDER_FIELD: ResourceFieldConfig = {
  key: 'sortOrder',
  label: 'Sort order',
  type: 'number',
  placeholder: '0',
  hint: 'Lower numbers are shown first.',
  min: -1000,
  max: 1000,
};

export const RESOURCE_CONFIGS: Record<ResourceKey, ResourceConfig> = {
  projects: {
    key: 'projects',
    singular: 'project',
    plural: 'Projects',
    description: 'Portfolio projects shown on the public Projects page and the homepage.',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true, placeholder: 'AgriVision', maxLength: 140 },
      { key: 'category', label: 'Category', type: 'text', placeholder: 'Climate Intelligence', maxLength: 80 },
      { key: 'subtitle', label: 'Subtitle', type: 'text', placeholder: 'Climate Intelligence and Agricultural Monitoring Platform', maxLength: 220, fullWidth: true },
      { key: 'summary', label: 'Summary', type: 'textarea', placeholder: 'One or two sentences shown on project cards.', maxLength: 400, fullWidth: true },
      { key: 'description', label: 'Full description', type: 'textarea', placeholder: 'Detailed description shown on the project card.', maxLength: 4000, fullWidth: true },
      { key: 'techStack', label: 'Tech stack', type: 'list', placeholder: 'Python, TensorFlow, React', hint: 'Separate technologies with commas.', maxLength: 400, fullWidth: true },
      { key: 'highlights', label: 'Highlights', type: 'lines', placeholder: 'One highlight per line', hint: 'One key outcome or feature per line (up to 12).', maxLength: 800, fullWidth: true },
      { key: 'imageUrl', label: 'Image URL', type: 'text', url: true, placeholder: 'https://…', maxLength: 600 },
      { key: 'repoUrl', label: 'Repository URL', type: 'text', url: true, placeholder: 'https://github.com/…', maxLength: 600 },
      { key: 'liveUrl', label: 'Live demo URL', type: 'text', url: true, placeholder: 'https://…', maxLength: 600 },
      { key: 'featured', label: 'Feature this project on the homepage', type: 'checkbox' },
      SORT_ORDER_FIELD,
    ],
    describe: (item) => {
      const data = record(item);
      return {
        title: asText(data.title) || 'Untitled project',
        subtitle: asText(data.summary) || asText(data.subtitle) || undefined,
        badge: asText(data.category) || undefined,
      };
    },
  },

  skills: {
    key: 'skills',
    singular: 'skill',
    plural: 'Skills',
    description: 'Technical skills grouped by category on the public Skills page.',
    fields: [
      { key: 'name', label: 'Skill name', type: 'text', required: true, placeholder: 'Machine Learning', maxLength: 80 },
      { key: 'category', label: 'Category', type: 'text', placeholder: 'Core Focus', hint: 'Skills with the same category are grouped together.', maxLength: 60 },
      { key: 'level', label: 'Proficiency level (%)', type: 'number', placeholder: 'Optional, 0–100', min: 0, max: 100, hint: 'Leave empty to hide the progress bar.' },
      SORT_ORDER_FIELD,
    ],
    describe: (item) => {
      const data = record(item);
      const level = typeof data.level === 'number' ? `${data.level}%` : undefined;
      return {
        title: asText(data.name) || 'Unnamed skill',
        subtitle: level ? `Proficiency: ${level}` : 'No proficiency level set',
        badge: asText(data.category) || 'Core Focus',
      };
    },
  },

  education: {
    key: 'education',
    singular: 'education entry',
    plural: 'Education',
    description: 'Academic timeline entries shown on the public Education page.',
    fields: [
      { key: 'degree', label: 'Degree / programme', type: 'text', required: true, placeholder: 'Integrated MSc Data Science', maxLength: 160, fullWidth: true },
      { key: 'field', label: 'Field of study', type: 'text', placeholder: 'Data Science', maxLength: 120 },
      { key: 'institution', label: 'Institution', type: 'text', placeholder: 'University / college name', maxLength: 200 },
      { key: 'startYear', label: 'Start year', type: 'text', placeholder: 'e.g. 2022', maxLength: 40 },
      { key: 'endYear', label: 'End year', type: 'text', placeholder: 'e.g. 2027', maxLength: 40 },
      { key: 'status', label: 'Status', type: 'text', placeholder: 'Ongoing', maxLength: 80, hint: 'For example Ongoing, Completed or Expected.' },
      { key: 'grade', label: 'Grade / result', type: 'text', placeholder: 'Add only if you want it shown', maxLength: 80 },
      { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Optional notes about coursework, focus or achievements.', maxLength: 2500, fullWidth: true },
      SORT_ORDER_FIELD,
    ],
    describe: (item) => {
      const data = record(item);
      const start = asText(data.startYear);
      const end = asText(data.endYear);
      const years = start && end ? `${start} – ${end}` : start || end;
      const details = [asText(data.institution), years].filter(Boolean).join(' · ');
      return {
        title: asText(data.degree) || 'Untitled programme',
        subtitle: details || asText(data.field) || undefined,
        badge: asText(data.status) || undefined,
      };
    },
  },

  certifications: {
    key: 'certifications',
    singular: 'certification',
    plural: 'Certifications',
    description: 'Certifications shown on the public Certifications page. Only add genuine credentials.',
    fields: [
      { key: 'title', label: 'Certification title', type: 'text', required: true, placeholder: 'Certification name', maxLength: 160, fullWidth: true },
      { key: 'issuer', label: 'Issuing organisation', type: 'text', placeholder: 'e.g. Coursera, NPTEL', maxLength: 160 },
      { key: 'issuedOn', label: 'Date issued', type: 'text', placeholder: 'YYYY-MM-DD', maxLength: 60, hint: 'Text or ISO date, e.g. 2025-03-14.' },
      { key: 'credentialUrl', label: 'Credential URL', type: 'text', url: true, placeholder: 'https://…', maxLength: 600, fullWidth: true },
      { key: 'description', label: 'Description', type: 'textarea', placeholder: 'Optional short description.', maxLength: 1500, fullWidth: true },
      SORT_ORDER_FIELD,
    ],
    describe: (item) => {
      const data = record(item);
      const parts = [asText(data.issuer), asText(data.issuedOn)].filter(Boolean).join(' · ');
      return {
        title: asText(data.title) || 'Untitled certification',
        subtitle: parts || undefined,
      };
    },
  },
};
