import {
  DEFAULT_PROFILE,
  EMPTY_STORE,
  ScorebookDataStore,
  StorageRepository,
} from './StorageRepository';

const STORAGE_KEY = 'smart_cricket_scorebook_v1';

export class LocalStorageRepository implements StorageRepository {
  loadAll(): ScorebookDataStore {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...EMPTY_STORE, profile: { ...DEFAULT_PROFILE } };
      const parsed = JSON.parse(raw) as Partial<ScorebookDataStore>;
      return {
        tournaments: Array.isArray(parsed.tournaments) ? parsed.tournaments : [],
        matches: Array.isArray(parsed.matches) ? parsed.matches : [],
        savedTeams: Array.isArray(parsed.savedTeams) ? parsed.savedTeams : [],
        profile: {
          name:
            typeof parsed.profile?.name === 'string' && parsed.profile.name.trim()
              ? parsed.profile.name
              : DEFAULT_PROFILE.name,
          homeGround:
            typeof parsed.profile?.homeGround === 'string'
              ? parsed.profile.homeGround
              : DEFAULT_PROFILE.homeGround,
          defaultOvers:
            typeof parsed.profile?.defaultOvers === 'number' &&
            parsed.profile.defaultOvers >= 1
              ? parsed.profile.defaultOvers
              : DEFAULT_PROFILE.defaultOvers,
        },
      };
    } catch {
      return { ...EMPTY_STORE, profile: { ...DEFAULT_PROFILE } };
    }
  }

  saveAll(data: ScorebookDataStore): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  clearAll(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  }
}

export const storageRepository: StorageRepository = new LocalStorageRepository();

const STORAGE_MODE_KEY = 'tivro_storage_mode_v1';

export function getSavedStorageMode(): 'drive' | 'local' {
  try {
    const val = window.localStorage.getItem(STORAGE_MODE_KEY);
    if (val === 'local' || val === 'drive') return val;
  } catch {
    // Ignore storage read errors
  }
  // Default storage mode is always Google Drive (user's own Google account)
  return 'drive';
}

export function setSavedStorageMode(mode: 'drive' | 'local'): void {
  try {
    window.localStorage.setItem(STORAGE_MODE_KEY, mode);
  } catch {
    // Ignore storage write errors
  }
}

