import type { Character } from '@/lib/data';

export interface ProfileRow {
  label: string;
  value: string;
}

export interface ProfileOverrides {
  gender?: string;
  species?: string;
  height?: string;
  body_type?: string;
  job?: string;
}

export function buildProfileRows(character: Character, age: string, overrides?: ProfileOverrides): ProfileRow[] {
  const pick = (value: string | undefined, fallback: string) => value || fallback;
  return [
    { label: '성별', value: pick(overrides?.gender, character.gender || '여성') },
    { label: '나이', value: age || '20세' },
    { label: '종족', value: pick(overrides?.species, character.species || '인간') },
    { label: '신장', value: pick(overrides?.height, character.height || '170cm') },
    { label: '체형', value: pick(overrides?.body_type, character.body_type || '보통') },
    { label: '직업', value: pick(overrides?.job, character.job || '작가') },
  ];
}
