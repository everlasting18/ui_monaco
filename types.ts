export interface HookFile {
  id: string;
  project_id: string;
  filename: string;
  content: string;
  active?: boolean;
  created: string;
  updated: string;
}

export type HookStatus = 'deployed' | 'draft' | 'modified';

export interface AIAnalysisResult {
  summary: string;
  suggestions: string[];
  riskLevel: 'Low' | 'Medium' | 'High';
}

export interface CodeSnippet {
  id: string;
  trigger: string;
  label: string;
  code: string;
}