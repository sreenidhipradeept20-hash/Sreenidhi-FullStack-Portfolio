import type { PortfolioPayload } from '../types';

export const STATIC_BASELINE_NOTICE =
  'Showing the built-in baseline content. The Supabase database is not connected yet, so editing content, saving contact messages and admin sign-in stay disabled until credentials are configured.';

export const SCHEMA_MISSING_NOTICE =
  'Supabase is connected but the portfolio tables do not exist yet. Run supabase/schema.sql in the Supabase SQL editor, then reload.';

/**
 * Read-only copy of the facts supplied for this portfolio. It is returned with
 * `source: 'static-baseline'` so every page can clearly label that the data
 * did not come from the database. No write operation ever uses this content.
 */
export function buildBaselinePayload(notice: string): PortfolioPayload {
  return {
    source: 'static-baseline',
    notice,
    profile: {
      id: 'baseline-profile',
      fullName: 'SREENIDHI PRADEEP T.',
      headline: '4th-year Integrated MSc Data Science student',
      course: 'Integrated MSc Data Science',
      tagline: 'Exploring data science, artificial intelligence and machine learning through hands-on projects.',
      bio:
        'I am a 4th-year Integrated MSc Data Science student with a strong interest in turning data into practical, explainable solutions. My areas of focus span data science, artificial intelligence, machine learning, deep learning, computer vision, natural language processing and data analytics. I enjoy building end-to-end projects — from framing a problem and preparing data to evaluating models and presenting results clearly.',
      email: null,
      phone: null,
      location: null,
      avatarUrl: null,
      resumeUrl: null,
      interests: [
        'Data Science',
        'Artificial Intelligence',
        'Machine Learning',
        'Deep Learning',
        'Computer Vision',
        'Natural Language Processing',
        'Data Analytics',
      ],
      githubUrl: null,
      linkedinUrl: null,
      websiteUrl: null,
      updatedAt: null,
    },
    projects: [
      {
        id: 'baseline-agrivision',
        title: 'AgriVision',
        subtitle: 'Climate Intelligence and Agricultural Monitoring Platform',
        summary:
          'A platform concept that brings climate intelligence and agricultural monitoring together for data-driven farming decisions.',
        description:
          'AgriVision is a climate intelligence and agricultural monitoring platform that combines climate data with agricultural observations to support informed, timely decisions. The project focuses on analysing environmental signals, monitoring crop conditions and surfacing insights that are easy to act on.',
        category: 'Climate & Agriculture',
        techStack: ['Climate Data', 'Data Analytics', 'Monitoring'],
        highlights: [
          'Combines climate intelligence with agricultural monitoring',
          'Presents insights for data-informed decision making',
        ],
        imageUrl: null,
        repoUrl: null,
        liveUrl: null,
        featured: true,
        sortOrder: 1,
        updatedAt: null,
      },
      {
        id: 'baseline-budget-assistant',
        title: 'Union Budget AI Assistant',
        subtitle: 'RAG-based AI application',
        summary:
          'A retrieval-augmented generation (RAG) assistant for exploring Union Budget documents and answering questions in natural language.',
        description:
          'The Union Budget AI Assistant is a RAG-based application that retrieves relevant passages from budget documents and uses them to ground generated answers. It is designed to make dense fiscal documents easier to search, understand and compare.',
        category: 'AI & Natural Language Processing',
        techStack: ['Retrieval-Augmented Generation', 'LLM Applications', 'Natural Language Processing'],
        highlights: [
          'Answers questions grounded in retrieved budget content',
          'Makes lengthy budget documents easier to explore',
        ],
        imageUrl: null,
        repoUrl: null,
        liveUrl: null,
        featured: true,
        sortOrder: 2,
        updatedAt: null,
      },
      {
        id: 'baseline-deep-learning-research',
        title: 'Deep Learning Research Projects',
        subtitle: 'Deep Learning • Computer Vision • NLP',
        summary:
          'A collection of research-oriented deep learning experiments spanning computer vision and natural language processing.',
        description:
          'A set of deep learning research projects covering model design, training, evaluation and analysis across computer vision and natural language processing tasks. Each experiment documents the problem framing, methodology and findings.',
        category: 'Deep Learning Research',
        techStack: ['Deep Learning', 'Computer Vision', 'Natural Language Processing'],
        highlights: ['Research-oriented model experimentation', 'Covers both computer vision and NLP tasks'],
        imageUrl: null,
        repoUrl: null,
        liveUrl: null,
        featured: true,
        sortOrder: 3,
        updatedAt: null,
      },
    ],
    skills: [
      'Data Science',
      'Artificial Intelligence',
      'Machine Learning',
      'Deep Learning',
      'Computer Vision',
      'Natural Language Processing',
      'Data Analytics',
    ].map((name, index) => ({
      id: `baseline-skill-${index + 1}`,
      name,
      category: 'Core Focus',
      level: null,
      sortOrder: index + 1,
      updatedAt: null,
    })),
    education: [
      {
        id: 'baseline-education-1',
        degree: 'Integrated MSc Data Science',
        institution: null,
        field: 'Data Science',
        startYear: null,
        endYear: null,
        grade: null,
        status: 'In progress — 4th year',
        description: 'Currently in the fourth year of the Integrated MSc Data Science programme.',
        sortOrder: 1,
        updatedAt: null,
      },
    ],
    certifications: [],
  };
}
