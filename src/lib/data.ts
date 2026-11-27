import { supabase } from '@/lib/supabase';
import { createImageUrls } from '@/lib/characterImages';

export interface GrowthProfile {
  age: number;
  name: string;
  english_name: string;
  catchphrase: string;
  gender: string;
  species: string;
  height: string;
  body_type: string;
  job: string;
  keywords: string[];
  community: string;
  started_at: string;
  is_public: boolean;
  thumbnail_url: string | null;
  full_body_url: string | null;
  background_url: string | null;
  personality_blocks: ContentBlock[];
  features_blocks: ContentBlock[];
  profile_blocks: ContentBlock[];
  settings_blocks: ContentBlock[];
}

export type ContentBlock = { kind: 'text'; text: string } | { kind: 'image'; path: string };

export interface CharacterRecord {
  id: number;
  dex_number: number;
  catchphrase: string;
  name: string;
  english_name: string;
  gender: string;
  age: string;
  species: string;
  height: string;
  body_type: string;
  job: string;
  keywords: string[];
  personality: string;
  features: string;
  details: string;
  personality_blocks: ContentBlock[];
  features_blocks: ContentBlock[];
  details_blocks: ContentBlock[];
  community: string;
  started_at: string;
  ended_at: string | null;
  is_public: boolean;
  thumbnail_url: string | null;
  full_body_url: string | null;
  background_url: string | null;
  growth_profiles: GrowthProfile[];
}

export interface Character extends CharacterRecord {
  thumbnail_src: string | null;
  full_body_src: string | null;
  background_src: string | null;
  image_srcs: Record<string, string>;
}

type ImagePathSource = Pick<
  CharacterRecord,
  | 'thumbnail_url'
  | 'full_body_url'
  | 'background_url'
  | 'personality_blocks'
  | 'features_blocks'
  | 'details_blocks'
  | 'growth_profiles'
>;

export function getCharacterImagePaths(record: ImagePathSource): string[] {
  const blockPaths = [
    record.personality_blocks,
    record.features_blocks,
    record.details_blocks,
    ...record.growth_profiles.flatMap((profile) => [
      profile.personality_blocks,
      profile.features_blocks,
      profile.profile_blocks,
      profile.settings_blocks,
    ]),
  ]
    .flat()
    .flatMap((block) => (block.kind === 'image' ? [block.path] : []));
  const growthImagePaths = record.growth_profiles.flatMap((profile) =>
    [profile.thumbnail_url, profile.full_body_url, profile.background_url].filter((path): path is string => path !== null),
  );
  return [record.thumbnail_url, record.full_body_url, record.background_url, ...growthImagePaths, ...blockPaths].filter(
    (path): path is string => path !== null,
  );
}

export async function fetchCharacters(): Promise<Character[]> {
  const { data, error } = await supabase
    .from('characters')
    .select('*')
    .order('id', { ascending: true });

  if (error) throw new Error(error.message);
  if (!Array.isArray(data)) throw new Error('Unexpected character response');

  const records = data.map((value) => normalizeCharacterRecord(value));
  const urls = await createImageUrls(records.flatMap(getCharacterImagePaths));

  return records.map((record) => ({
    ...record,
    thumbnail_src: record.thumbnail_url ? (urls.get(record.thumbnail_url) ?? null) : null,
    full_body_src: record.full_body_url ? (urls.get(record.full_body_url) ?? null) : null,
    background_src: record.background_url ? (urls.get(record.background_url) ?? null) : null,
    image_srcs: Object.fromEntries(urls),
  }));
}

export function normalizeGrowthProfiles(value: unknown, isPublic: boolean): GrowthProfile[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const profile = item as Record<string, unknown>;
    const age = Number(profile.age);
    if (!Number.isInteger(age) || age < 1) return [];

    return [{
      age,
      name: asString(profile.name),
      english_name: asString(profile.english_name),
      catchphrase: asString(profile.catchphrase),
      gender: asString(profile.gender),
      species: asString(profile.species),
      height: asString(profile.height),
      body_type: asString(profile.body_type),
      job: asString(profile.job),
      keywords: asStringArray(profile.keywords),
      community: asString(profile.community),
      started_at: asString(profile.started_at),
      is_public: isPublic,
      thumbnail_url: nullableString(profile.thumbnail_url),
      full_body_url: nullableString(profile.full_body_url),
      background_url: nullableString(profile.background_url),
      personality_blocks: normalizeContentBlocks(profile.personality_blocks),
      features_blocks: normalizeContentBlocks(profile.features_blocks),
      profile_blocks: normalizeContentBlocks(profile.profile_blocks),
      settings_blocks: normalizeContentBlocks(profile.settings_blocks),
    }];
  });
}

function normalizeCharacterRecord(value: unknown): CharacterRecord {
  const record = value as CharacterRecord;
  return {
    ...record,
    personality_blocks: normalizeContentBlocks(record.personality_blocks),
    features_blocks: normalizeContentBlocks(record.features_blocks),
    details_blocks: normalizeContentBlocks(record.details_blocks),
    growth_profiles: normalizeGrowthProfiles(record.growth_profiles, record.is_public),
  };
}

function normalizeContentBlocks(value: unknown): ContentBlock[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item): ContentBlock[] => {
    if (!item || typeof item !== 'object') return [];
    const block = item as Record<string, unknown>;
    if (block.kind === 'text' && typeof block.text === 'string') return [{ kind: 'text', text: block.text }];
    if (block.kind === 'image' && typeof block.path === 'string' && block.path) return [{ kind: 'image', path: block.path }];
    return [];
  });
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null;
}
