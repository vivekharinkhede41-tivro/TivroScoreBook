import { Match, SavedTeam, ScorerProfile, Tournament } from '../../types/cricket';

export interface ScorebookDataStore {
  tournaments: Tournament[];
  matches: Match[];
  savedTeams: SavedTeam[];
  profile: ScorerProfile;
}

/**
 * Storage contract designed so Firebase Firestore / Authentication
 * can replace LocalStorageRepository later without modifying UI pages.
 */
export interface StorageRepository {
  loadAll(): ScorebookDataStore;
  saveAll(data: ScorebookDataStore): void;
  clearAll(): void;
}

export const DEFAULT_PROFILE: ScorerProfile = {
  name: 'Match Scorer',
  homeGround: 'Village Cricket Ground',
  defaultOvers: 6,
};

export const EMPTY_STORE: ScorebookDataStore = {
  tournaments: [],
  matches: [],
  savedTeams: [],
  profile: DEFAULT_PROFILE,
};
