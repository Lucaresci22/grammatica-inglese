export interface IndexLesson { id: string; title: string; prereq: string[]; exercises: number; topics: string; available: boolean }
export interface IndexModule { id: string; title: string; goal: string; lessons: IndexLesson[] }
export interface IndexLevel { code: string; name: string; desc: string; modules: IndexModule[] }
export interface ContentIndex { generatedAt: string; levels: IndexLevel[] }

export interface Section { key: string; title: string; html: string }

interface BaseExercise {
  id: string; type: string; difficulty: 1 | 2 | 3; topics: string[]; instructions: string; explanation: string
  prompt?: string
}
export interface CommonError { match: string[]; feedback: string; gap?: number }
export interface MultipleChoice extends BaseExercise { type: 'multiple_choice'; options: string[]; answer: string; option_feedback: Record<string, string> }
export interface TextExercise extends BaseExercise {
  type: 'gap_fill' | 'verb_form' | 'transformation' | 'translation_it_en' | 'translation_en_it' | 'error_correction'
  answer: string; accepted: string[]; common_errors?: CommonError[]; require_contraction?: boolean
}
export interface Reorder extends BaseExercise { type: 'reorder'; tokens: string[]; answer: string; accepted: string[]; common_errors?: CommonError[] }
export interface Gap { n: number; answer: string; accepted: string[]; explanation: string }
export interface Cloze extends BaseExercise { type: 'context_cloze'; text: string; gaps: Gap[]; common_errors?: CommonError[] }
export interface Check { id: string; pattern: string; min_count?: number; forbidden?: boolean; feedback: string }
export interface FreeProduction extends BaseExercise { type: 'free_production'; model_answer: string; checks: Check[]; self_assessment?: boolean }
export type Exercise = MultipleChoice | TextExercise | Reorder | Cloze | FreeProduction

export interface Lesson {
  id: string; title: string; level: string; module: string; moduleTitle: string; prereq: string[]; version: number
  sections: Section[]; exercises: Exercise[]
}
export interface SearchEntry { id: string; title: string; level: string; available: boolean; summary: string; text: string }
