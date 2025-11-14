
export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isGrounded?: boolean;
  groundingSources?: GroundingSource[];
  suggestedQuestions?: string[];
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface FaqSubCategory {
  title: string;
  questions: string[];
}

export interface FaqCategory {
  title: string;
  questions: string[];
  subcategories?: FaqSubCategory[];
}

export type LanguageCode = 'el' | 'en' | 'fr' | 'de' | 'es' | 'it';

export interface Language {
  code: LanguageCode;
  name: string;
}

export type VoiceId = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface TtsSettings {
  voice: VoiceId;
  rate: number;
}
