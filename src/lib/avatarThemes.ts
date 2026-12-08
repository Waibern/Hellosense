import type { UserGender } from '../types/attendance.ts';

export type MaleHairStyle = 'short-fade' | 'side-part' | 'curly-crop' | 'buzz' | 'quiff';
export type FemaleHairStyle = 'long' | 'waves' | 'bob' | 'bun' | 'hijab';

export interface AvatarTheme {
  gender: UserGender;
  bg: string;
  skin: string;
  hair: string;
  shirt: string;
  style: MaleHairStyle | FemaleHairStyle;
}

export const MALE_AVATAR_THEMES: AvatarTheme[] = [
  { gender: 'Male', bg: '#E3ECF5', skin: '#E9BA9E', hair: '#1F2937', shirt: '#1E3A8A', style: 'short-fade' },
  { gender: 'Male', bg: '#E5ECF4', skin: '#D49A7A', hair: '#18181B', shirt: '#334155', style: 'side-part' },
  { gender: 'Male', bg: '#E9EEF2', skin: '#EBC2A8', hair: '#292524', shirt: '#0F766E', style: 'curly-crop' },
  { gender: 'Male', bg: '#E6ECEA', skin: '#F0C5AB', hair: '#1E293B', shirt: '#0F172A', style: 'buzz' },
  { gender: 'Male', bg: '#EAEFF6', skin: '#E7B99D', hair: '#4A2C2A', shirt: '#3B4254', style: 'quiff' },
];

export const FEMALE_AVATAR_THEMES: AvatarTheme[] = [
  { gender: 'Female', bg: '#F2E7DF', skin: '#F3C7AE', hair: '#4A2C2A', shirt: '#3B4254', style: 'long' },
  { gender: 'Female', bg: '#EFE6E3', skin: '#F5CDB6', hair: '#3B2322', shirt: '#1E293B', style: 'waves' },
  { gender: 'Female', bg: '#E7EEF0', skin: '#E7B69B', hair: '#5C3828', shirt: '#334155', style: 'bob' },
  { gender: 'Female', bg: '#F0EAE2', skin: '#C68868', hair: '#1F1B24', shirt: '#0F766E', style: 'bun' },
  { gender: 'Female', bg: '#F3E9EC', skin: '#E8B89E', hair: '#312E81', shirt: '#1D4ED8', style: 'hijab' },
];

export function getAvatarTheme(seed: number, gender?: UserGender): AvatarTheme {
  const resolvedGender: UserGender =
    gender === 'Male' || gender === 'Female'
      ? gender
      : Math.abs(seed) % 2 === 0
      ? 'Male'
      : 'Female';
  const pool = resolvedGender === 'Male' ? MALE_AVATAR_THEMES : FEMALE_AVATAR_THEMES;
  const idx = Math.abs((seed || 1) - 1) % pool.length;
  return pool[idx];
}
