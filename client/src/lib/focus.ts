import {
  BarChart3,
  BrainCircuit,
  Cpu,
  Eye,
  Layers,
  LineChart,
  MessageSquareText,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

export const FOCUS_AREA_FALLBACKS = [
  'Data Science',
  'Artificial Intelligence',
  'Machine Learning',
  'Deep Learning',
  'Computer Vision',
  'Natural Language Processing',
  'Data Analytics',
];

export function mapFocusIcon(interest: string): LucideIcon {
  const key = interest.toLowerCase();
  if (key.includes('natural language') || key.includes('nlp')) return MessageSquareText;
  if (key.includes('computer vision')) return Eye;
  if (key.includes('deep learning')) return Layers;
  if (key.includes('machine learning')) return Cpu;
  if (key.includes('artificial intelligence') || key.includes(' ai')) return BrainCircuit;
  if (key.includes('analytic') || key.includes('visual')) return BarChart3;
  if (key.includes('data')) return LineChart;
  return Sparkles;
}
