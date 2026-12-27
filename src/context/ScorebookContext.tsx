import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BallType,
  Delivery,
  DriveRecordFile,
  InningsData,
  Match,
  Player,
  SavedTeam,
  ScorerProfile,
  StorageMode,
  TeamSnapshot,
  TossDecision,
  Tournament,
} from '../types/cricket';
import {
  DEFAULT_PROFILE,
  ScorebookDataStore,
} from '../services/storage/StorageRepository';
import { storageRepository } from '../services/storage/localStorageRepository';
import { computeInningsState, generateId } from '../utils/scoringEngine';
import { useAuthStorage } from './AuthStorageContext';
import {
  deleteDriveFile,
  deleteMatchDriveFile,
  DriveAuthError,
  DriveFolders,
  listDriveRecordFiles,
  loadMasterStore,
  saveMasterStore,
  syncMatchRecordFile,
} from '../services/google/driveService';

interface CreateTournamentInput {
  name: string;
  location: string;
  date: string;
  ballType: BallType;
}

interface CreateMatchInput {
  tournamentId: string;
  teamA: TeamSnapshot;
  teamB: TeamSnapshot;
  overs: number;
  dateTime: string;
  tossWinner: 'teamA' | 'teamB';
  tossDecision: TossDecision;
  saveTeamsForReuse?: boolean;
}

interface StartInningsInput {
  matchId: string;
  battingTeamKey: 'teamA' | 'teamB';
  openingBatsman1Id?: string;
  openingBatsman1Name?: string;
  openingBatsman2Id?: string;
  openingBatsman2Name?: string;
  openingBowlerId?: string;
  openingBowlerName?: string;
}

interface StartSecondInningsInput {
  matchId: string;
  openingBatsman1Id?: string;
  openingBatsman1Name?: string;
  openingBatsman2Id?: string;
  openingBatsman2Name?: string;
  openingBowlerId?: string;
  openingBowlerName?: string;
}

export type CloudSyncStatus = 'idle' | 'loading' | 'saving' | 'synced' | 'error';

interface ScorebookContextValue {
  tournaments: Tournament[];
  matches: Match[];
  savedTeams: SavedTeam[];
  profile: ScorerProfile;
  storageMode: StorageMode;
  cloudStatus: CloudSyncStatus;
  cloudError: string | null;
  lastSyncedAt: string | null;
  driveFolderUrl: string | null;
  driveMasterFileId: string | null;
  driveFiles: DriveRecordFile[];
  isLoadingCloud: boolean;
  syncNow: () => Promise<boolean>;
  refreshDriveFiles: () => Promise<void>;
  deleteDriveRecordFile: (fileId: string, matchId?: string) => Promise<void>;
  copyLocalToDrive: () => Promise<number>;
  copyDriveToLocal: () => void;
  importDataStore: (rawJson: string) => { ok: boolean; error?: string };
  createTournament: (input: CreateTournamentInput) => Tournament;
  deleteTournament: (tournamentId: string) => void;
  getNextMatchNumber: (tournamentId: string) => number;
  createMatch: (input: CreateMatchInput) => Match;
  updateMatchOvers: (matchId: string, overs: number) => void;
  deleteMatch: (matchId: string) => void;
  addPlayerToMatchTeam: (
    matchId: string,
    teamKey: 'teamA' | 'teamB',
    playerName: string
  ) => Player | null;
  startFirstInnings: (input: StartInningsInput) => void;
  startSecondInnings: (input: StartSecondInningsInput) => void;
  recordDelivery: (
    matchId: string,
    delivery: Omit<Delivery, 'id' | 'timestamp'>,
    newBatsmanName?: string
  ) => void;
  selectNextBowler: (
    matchId: string,
    overIndex: number,
    bowlerId?: string,
    newBowlerName?: string
  ) => void;
  assignNextBatsman: (
    matchId: string,
    batsmanId?: string,
    newBatsmanName?: string
  ) => void;
  renamePlayerInMatch: (
    matchId: string,
    teamKey: 'teamA' | 'teamB',
    playerId: string,
    newName: string
  ) => void;
  undoLastDelivery: (matchId: string) => void;
  toggleStrike: (matchId: string) => void;
  endCurrentInnings: (matchId: string) => void;
  upsertSavedTeam: (team: { id?: string; name: string; players: Player[] }) => SavedTeam;
  deleteSavedTeam: (teamId: string) => void;
  updateProfile: (profile: ScorerProfile) => void;
  exportAllData: () => string;
  clearAllData: () => Promise<void>;
}

const ScorebookContext = createContext<ScorebookContextValue | null>(null);

function normalizeTeamName(name: string): string {
  return name.trim().toLowerCase();
}

function mergePlayers(existing: Player[], incoming: Player[]): Player[] {
  const seen = new Set(existing.map((p) => p.name.trim().toLowerCase()));
  const result = [...existing];
  for (const p of incoming) {
    const key = p.name.trim().toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      result.push({ id: generateId('plr'), name: p.name.trim() });
    }
  }
  return result;
}

function syncMatchStatus(match: Match): Match {
  if (!match.firstInnings) {
    return { ...match, status: 'setup' };
  }
  const s1 = computeInningsState(match, match.firstInnings);
  if (!match.secondInnings) {
    return {
      ...match,
      status: s1.isEnded ? 'innings_break' : 'live_1st',
    };
  }
  const s2 = computeInningsState(match, match.secondInnings);
  return {
    ...match,
    status: s2.isEnded ? 'completed' : 'live_2nd',
  };
}

function emptyStore(): ScorebookDataStore {
  return {
    tournaments: [],
    matches: [],
    savedTeams: [],
    profile: { ...DEFAULT_PROFILE },
  };
}

export function ScorebookProvider({ children }: { children: React.ReactNode }) {
  const { storageMode, token, user, handleAuthExpired } = useAuthStorage();

  const [store, setStore] = useState<ScorebookDataStore>(() =>
    storageMode === 'local' ? storageRepository.loadAll() : emptyStore()
  );

  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('idle');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [driveFolders, setDriveFolders] = useState<DriveFolders | null>(null);
  const [driveMasterFileId, setDriveMasterFileId] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveRecordFile[]>([]);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);

  const driveFoldersRef = useRef<DriveFolders | null>(null);
  const driveMasterFileIdRef = useRef<string | null>(null);
  const loadedDriveTokenRef = useRef<string | null>(null);
  const skipNextSaveRef = useRef(false);
  const dirtyMatchIdsRef = useRef<Set<string>>(new Set());
  const syncTimerRef = useRef<number | null>(null);
  const storeRef = useRef<ScorebookDataStore>(store);

  useEffect(() => {
    storeRef.current = store;
  }, [store]);

  useEffect(() => {
    driveFoldersRef.current = driveFolders;
  }, [driveFolders]);

  useEffect(() => {
    driveMasterFileIdRef.current = driveMasterFileId;
  }, [driveMasterFileId]);

  const markMatchDirty = useCallback((matchId: string) => {
    dirtyMatchIdsRef.current.add(matchId);
  }, []);

  const refreshDriveFiles = useCallback(async () => {
    if (!token || storageMode !== 'drive') return;
    try {
      const files = await listDriveRecordFiles(token);
      setDriveFiles(files);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        handleAuthExpired(err.message);
      }
    }
  }, [token, storageMode, handleAuthExpired]);

  // Switch between Google Drive mode and Phone Storage mode cleanly
  useEffect(() => {
    if (storageMode === 'local') {
      loadedDriveTokenRef.current = null;
      skipNextSaveRef.current = true;
      setStore(storageRepository.loadAll());
      setCloudStatus('idle');
      setCloudError(null);
      setIsLoadingCloud(false);
      return;
    }

    if (!token) {
      setIsLoadingCloud(false);
      return;
    }

    if (loadedDriveTokenRef.current === token) return;

    let cancelled = false;
    const loadFromDrive = async () => {
      setIsLoadingCloud(true);
      setCloudStatus('loading');
      setCloudError(null);
      try {
        const loaded = await loadMasterStore(token);
        if (cancelled) return;
        loadedDriveTokenRef.current = token;
        skipNextSaveRef.current = true;
        dirtyMatchIdsRef.current.clear();
        setDriveFolders(loaded.folders);
        driveFoldersRef.current = loaded.folders;
        setDriveMasterFileId(loaded.fileId);
        driveMasterFileIdRef.current = loaded.fileId;
        setStore(loaded.store);
        setLastSyncedAt(loaded.modifiedTime);
        setCloudStatus('synced');
        const files = await listDriveRecordFiles(token);
        if (!cancelled) setDriveFiles(files);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DriveAuthError) {
          handleAuthExpired(err.message);
        } else {
          setCloudStatus('error');
          setCloudError(
            err instanceof Error
              ? err.message
              : 'Could not connect to Google Drive.'
          );
        }
      } finally {
        if (!cancelled) setIsLoadingCloud(false);
      }
    };

    void loadFromDrive();
    return () => {
      cancelled = true;
    };
  }, [storageMode, token, handleAuthExpired]);

  const flushDriveSync = useCallback(
    async (dataToSave: ScorebookDataStore, syncAllMatches = false): Promise<boolean> => {
      if (storageMode !== 'drive' || !token) return false;
      const folders = driveFoldersRef.current;
      if (!folders) return false;

      setCloudStatus('saving');
      setCloudError(null);
      try {
        const savedMaster = await saveMasterStore(
          token,
          dataToSave,
          folders.rootFolderId,
          driveMasterFileIdRef.current ?? undefined
        );
        setDriveMasterFileId(savedMaster.id);
        driveMasterFileIdRef.current = savedMaster.id;

        const idsToSync = syncAllMatches
          ? dataToSave.matches.map((m) => m.id)
          : Array.from(dirtyMatchIdsRef.current);
        dirtyMatchIdsRef.current.clear();

        if (idsToSync.length > 0) {
          const trnMap = new Map(dataToSave.tournaments.map((t) => [t.id, t]));
          for (const id of idsToSync) {
            const match = dataToSave.matches.find((m) => m.id === id);
            if (!match) continue;
            await syncMatchRecordFile(
              token,
              match,
              folders.matchesFolderId,
              trnMap.get(match.tournamentId)
            );
          }
        }

        const files = await listDriveRecordFiles(token);
        setDriveFiles(files);
        setLastSyncedAt(savedMaster.modifiedTime || new Date().toISOString());
        setCloudStatus('synced');
        return true;
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleAuthExpired(err.message);
        } else {
          setCloudStatus('error');
          setCloudError(
            err instanceof Error
              ? err.message
              : 'Failed to save data to Google Drive.'
          );
        }
        return false;
      }
    },
    [storageMode, token, handleAuthExpired]
  );

  // Persist changes to Phone Storage OR debounced Google Drive sync
  useEffect(() => {
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    if (storageMode === 'local') {
      storageRepository.saveAll(store);
      return;
    }

    if (!token || !driveFoldersRef.current || isLoadingCloud) return;

    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }
    setCloudStatus('saving');
    syncTimerRef.current = window.setTimeout(() => {
      void flushDriveSync(storeRef.current, false);
    }, 1000);

    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [store, storageMode, token, isLoadingCloud, flushDriveSync]);

  const syncNow = useCallback(async (): Promise<boolean> => {
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    if (storageMode === 'local') {
      storageRepository.saveAll(storeRef.current);
      return true;
    }
    return flushDriveSync(storeRef.current, true);
  }, [storageMode, flushDriveSync]);

  // Reset loaded token when user signs out
  useEffect(() => {
    if (!user && !token && storageMode === 'drive') {
      loadedDriveTokenRef.current = null;
      setDriveFolders(null);
      setDriveMasterFileId(null);
      setDriveFiles([]);
      setLastSyncedAt(null);
      setCloudStatus('idle');
    }
  }, [user, token, storageMode]);

  const createTournament = useCallback((input: CreateTournamentInput): Tournament => {
    const tournament: Tournament = {
      id: generateId('trn'),
      name: input.name.trim(),
      location: input.location.trim(),
      date: input.date,
      ballType: input.ballType,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      tournaments: [tournament, ...prev.tournaments],
    }));
    return tournament;
  }, []);

  const deleteTournament = useCallback(
    (tournamentId: string) => {
      const matchIds = storeRef.current.matches
        .filter((m) => m.tournamentId === tournamentId)
        .map((m) => m.id);
      setStore((prev) => ({
        ...prev,
        tournaments: prev.tournaments.filter((t) => t.id !== tournamentId),
        matches: prev.matches.filter((m) => m.tournamentId !== tournamentId),
      }));
      if (storageMode === 'drive' && token && matchIds.length > 0) {
        void (async () => {
          try {
            for (const id of matchIds) {
              await deleteMatchDriveFile(token, id);
            }
            await refreshDriveFiles();
          } catch (err) {
            if (err instanceof DriveAuthError) handleAuthExpired(err.message);
          }
        })();
      }
    },
    [storageMode, token, refreshDriveFiles, handleAuthExpired]
  );

  const getNextMatchNumber = useCallback(
    (tournamentId: string): number => {
      const list = store.matches.filter((m) => m.tournamentId === tournamentId);
      if (list.length === 0) return 1;
      return Math.max(...list.map((m) => m.matchNumber)) + 1;
    },
    [store.matches]
  );

  const createMatch = useCallback(
    (input: CreateMatchInput): Match => {
      const now = new Date().toISOString();
      const clonedTeamA: TeamSnapshot = {
        name: input.teamA.name.trim(),
        color: input.teamA.color,
        players: input.teamA.players
          .filter((p) => p.name.trim())
          .map((p) => ({ id: generateId('plr'), name: p.name.trim() })),
      };
      const clonedTeamB: TeamSnapshot = {
        name: input.teamB.name.trim(),
        color: input.teamB.color,
        players: input.teamB.players
          .filter((p) => p.name.trim())
          .map((p) => ({ id: generateId('plr'), name: p.name.trim() })),
      };

      const existingMatches = store.matches.filter(
        (m) => m.tournamentId === input.tournamentId
      );
      const matchNumber =
        existingMatches.length === 0
          ? 1
          : Math.max(...existingMatches.map((m) => m.matchNumber)) + 1;

      const createdMatch: Match = {
        id: generateId('mtc'),
        tournamentId: input.tournamentId,
        matchNumber,
        teamA: clonedTeamA,
        teamB: clonedTeamB,
        overs: input.overs,
        dateTime: input.dateTime || now,
        tossWinner: input.tossWinner,
        tossDecision: input.tossDecision,
        status: 'setup',
        createdAt: now,
        updatedAt: now,
      };

      setStore((prev) => {
        let nextSavedTeams = [...prev.savedTeams];
        if (input.saveTeamsForReuse !== false) {
          const saveSnapshot = (snap: TeamSnapshot) => {
            const norm = normalizeTeamName(snap.name);
            const idx = nextSavedTeams.findIndex(
              (t) => normalizeTeamName(t.name) === norm
            );
            if (idx >= 0) {
              nextSavedTeams[idx] = {
                ...nextSavedTeams[idx],
                name: snap.name,
                color: snap.color ?? nextSavedTeams[idx].color,
                players: mergePlayers(nextSavedTeams[idx].players, snap.players),
                updatedAt: now,
              };
            } else {
              nextSavedTeams = [
                {
                  id: generateId('team'),
                  name: snap.name,
                  color: snap.color,
                  players: snap.players.map((p) => ({
                    id: generateId('plr'),
                    name: p.name,
                  })),
                  updatedAt: now,
                },
                ...nextSavedTeams,
              ];
            }
          };
          saveSnapshot(clonedTeamA);
          saveSnapshot(clonedTeamB);
        }

        return {
          ...prev,
          matches: [createdMatch, ...prev.matches],
          savedTeams: nextSavedTeams,
        };
      });

      markMatchDirty(createdMatch.id);
      return createdMatch;
    },
    [store.matches, markMatchDirty]
  );

  const updateMatchOvers = useCallback(
    (matchId: string, overs: number) => {
      const cleanOvers = Math.max(1, Math.floor(overs));
      const now = new Date().toISOString();
      markMatchDirty(matchId);
      setStore((prev) => ({
        ...prev,
        matches: prev.matches.map((m) =>
          m.id === matchId
            ? syncMatchStatus({ ...m, overs: cleanOvers, updatedAt: now })
            : m
        ),
      }));
    },
    [markMatchDirty]
  );

  const deleteMatch = useCallback(
    (matchId: string) => {
      dirtyMatchIdsRef.current.delete(matchId);
      setStore((prev) => ({
        ...prev,
        matches: prev.matches.filter((m) => m.id !== matchId),
      }));
      if (storageMode === 'drive' && token) {
        void (async () => {
          try {
            await deleteMatchDriveFile(token, matchId);
            await refreshDriveFiles();
          } catch (err) {
            if (err instanceof DriveAuthError) {
              handleAuthExpired(err.message);
            } else {
              setCloudError(
                err instanceof Error
                  ? err.message
                  : 'Could not delete match file from Google Drive.'
              );
            }
          }
        })();
      }
    },
    [storageMode, token, refreshDriveFiles, handleAuthExpired]
  );

  const addPlayerToMatchTeam = useCallback(
    (
      matchId: string,
      teamKey: 'teamA' | 'teamB',
      playerName: string
    ): Player | null => {
      const trimmed = playerName.trim();
      if (!trimmed) return null;
      const newPlayer: Player = { id: generateId('plr'), name: trimmed };
      const now = new Date().toISOString();

      setStore((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => {
          if (m.id !== matchId) return m;
          const team = m[teamKey];
          const updatedTeam: TeamSnapshot = {
            ...team,
            players: [...team.players, newPlayer],
          };
          return {
            ...m,
            [teamKey]: updatedTeam,
            updatedAt: now,
          };
        }),
      }));
      markMatchDirty(matchId);
      return newPlayer;
    },
    [markMatchDirty]
  );

  const startFirstInnings = useCallback((input: StartInningsInput) => {
    const bowlingTeamKey: 'teamA' | 'teamB' =
      input.battingTeamKey === 'teamA' ? 'teamB' : 'teamA';
    const now = new Date().toISOString();
    setStore((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== input.matchId) return m;
        let batPlayers = [...m[input.battingTeamKey].players];
        let bowlPlayers = [...m[bowlingTeamKey].players];

        const ensurePlayer = (
          list: Player[],
          id?: string,
          name?: string
        ): string => {
          if (id && list.some((p) => p.id === id)) return id;
          const trimmed = (name || '').trim();
          const existingByName = list.find(
            (p) => p.name.trim().toLowerCase() === trimmed.toLowerCase()
          );
          if (existingByName) return existingByName.id;
          const created: Player = { id: generateId('plr'), name: trimmed || 'Player' };
          list.push(created);
          return created.id;
        };

        const op1Id = ensurePlayer(
          batPlayers,
          input.openingBatsman1Id,
          input.openingBatsman1Name
        );
        const op2Id = ensurePlayer(
          batPlayers,
          input.openingBatsman2Id,
          input.openingBatsman2Name
        );
        const bowlId = ensurePlayer(
          bowlPlayers,
          input.openingBowlerId,
          input.openingBowlerName
        );

        const firstInnings: InningsData = {
          inningsNumber: 1,
          battingTeamKey: input.battingTeamKey,
          bowlingTeamKey,
          openingBatsman1Id: op1Id,
          openingBatsman2Id: op2Id,
          openingBowlerId: bowlId,
          overBowlers: { 0: bowlId },
          manualStrikeSwaps: [],
          deliveries: [],
        };
        return {
          ...m,
          [input.battingTeamKey]: { ...m[input.battingTeamKey], players: batPlayers },
          [bowlingTeamKey]: { ...m[bowlingTeamKey], players: bowlPlayers },
          firstInnings,
          secondInnings: undefined,
          status: 'live_1st',
          updatedAt: now,
        };
      }),
    }));
    markMatchDirty(input.matchId);
  }, [markMatchDirty]);

  const startSecondInnings = useCallback((input: StartSecondInningsInput) => {
    const now = new Date().toISOString();
    setStore((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== input.matchId || !m.firstInnings) return m;
        const firstState = computeInningsState(m, m.firstInnings);
        const battingTeamKey = m.firstInnings.bowlingTeamKey;
        const bowlingTeamKey = m.firstInnings.battingTeamKey;

        let batPlayers = [...m[battingTeamKey].players];
        let bowlPlayers = [...m[bowlingTeamKey].players];

        const ensurePlayer = (
          list: Player[],
          id?: string,
          name?: string
        ): string => {
          if (id && list.some((p) => p.id === id)) return id;
          const trimmed = (name || '').trim();
          const existingByName = list.find(
            (p) => p.name.trim().toLowerCase() === trimmed.toLowerCase()
          );
          if (existingByName) return existingByName.id;
          const created: Player = { id: generateId('plr'), name: trimmed || 'Player' };
          list.push(created);
          return created.id;
        };

        const op1Id = ensurePlayer(
          batPlayers,
          input.openingBatsman1Id,
          input.openingBatsman1Name
        );
        const op2Id = ensurePlayer(
          batPlayers,
          input.openingBatsman2Id,
          input.openingBatsman2Name
        );
        const bowlId = ensurePlayer(
          bowlPlayers,
          input.openingBowlerId,
          input.openingBowlerName
        );

        const secondInnings: InningsData = {
          inningsNumber: 2,
          battingTeamKey,
          bowlingTeamKey,
          openingBatsman1Id: op1Id,
          openingBatsman2Id: op2Id,
          openingBowlerId: bowlId,
          overBowlers: { 0: bowlId },
          manualStrikeSwaps: [],
          deliveries: [],
          target: firstState.totalRuns + 1,
        };
        return {
          ...m,
          [battingTeamKey]: { ...m[battingTeamKey], players: batPlayers },
          [bowlingTeamKey]: { ...m[bowlingTeamKey], players: bowlPlayers },
          secondInnings,
          status: 'live_2nd',
          updatedAt: now,
        };
      }),
    }));
    markMatchDirty(input.matchId);
  }, [markMatchDirty]);

  const recordDelivery = useCallback(
    (
      matchId: string,
      delivery: Omit<Delivery, 'id' | 'timestamp'>,
      newBatsmanName?: string
    ) => {
      const now = new Date().toISOString();
      const trimmedNew = newBatsmanName?.trim();

      setStore((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => {
          if (m.id !== matchId) return m;
          const isSecond = m.status === 'live_2nd' && Boolean(m.secondInnings);
          const isFirst = m.status === 'live_1st' && Boolean(m.firstInnings);
          if (!isSecond && !isFirst) return m;

          const activeInn = isSecond ? m.secondInnings! : m.firstInnings!;
          const preState = computeInningsState(m, activeInn);
          // Strict guard: never allow bowling past 6 legal balls without changing bowler,
          // past match overs, after 10 wickets, or after target chase
          if (
            preState.isEnded ||
            preState.needsNewBatsman ||
            preState.needsNewBowler ||
            preState.isOversCompleted ||
            preState.isAllOut ||
            preState.isTargetChased
          ) {
            return m;
          }

          const batKey = activeInn.battingTeamKey;
          let batPlayers = m[batKey].players;
          let wicketInfo = delivery.wicket;

          if (trimmedNew && delivery.kind === 'wicket' && delivery.wicket) {
            const existing = batPlayers.find(
              (p) => p.name.trim().toLowerCase() === trimmedNew.toLowerCase()
            );
            const playerObj: Player =
              existing ?? { id: generateId('plr'), name: trimmedNew };
            if (!existing) {
              batPlayers = [...batPlayers, playerObj];
            }
            wicketInfo = {
              ...delivery.wicket,
              newBatsmanId: playerObj.id,
            };
          }

          const fullDelivery: Delivery = {
            ...delivery,
            wicket: wicketInfo,
            id: generateId('dlv'),
            timestamp: now,
          };

          const updatedInn: InningsData = {
            ...activeInn,
            deliveries: [...activeInn.deliveries, fullDelivery],
          };

          return syncMatchStatus({
            ...m,
            [batKey]: { ...m[batKey], players: batPlayers },
            ...(isSecond
              ? { secondInnings: updatedInn }
              : { firstInnings: updatedInn }),
            updatedAt: now,
          });
        }),
      }));
      markMatchDirty(matchId);
    },
    [markMatchDirty]
  );

  const selectNextBowler = useCallback(
    (
      matchId: string,
      overIndex: number,
      bowlerId?: string,
      newBowlerName?: string
    ) => {
      const now = new Date().toISOString();
      const trimmedName = newBowlerName?.trim();

      setStore((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => {
          if (m.id !== matchId) return m;
          const isSecond = m.status === 'live_2nd' && Boolean(m.secondInnings);
          const isFirst = m.status === 'live_1st' && Boolean(m.firstInnings);
          if (!isSecond && !isFirst) return m;

          const activeInn = isSecond ? m.secondInnings! : m.firstInnings!;
          const preState = computeInningsState(m, activeInn);
          const bowlKey = activeInn.bowlingTeamKey;
          let bowlPlayers = m[bowlKey].players;

          let resolvedBowlerId = bowlerId || '';
          if (trimmedName) {
            const existing = bowlPlayers.find(
              (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
            );
            if (existing) {
              resolvedBowlerId = existing.id;
            } else {
              const created: Player = { id: generateId('plr'), name: trimmedName };
              bowlPlayers = [...bowlPlayers, created];
              resolvedBowlerId = created.id;
            }
          }

          if (!resolvedBowlerId) return m;

          // Never allow the bowler who bowled the previous over to bowl consecutive overs
          if (
            preState.needsNewBowler &&
            preState.lastCompletedBowlerId &&
            resolvedBowlerId === preState.lastCompletedBowlerId
          ) {
            return m;
          }

          const updatedInn: InningsData = {
            ...activeInn,
            overBowlers: {
              ...activeInn.overBowlers,
              [overIndex]: resolvedBowlerId,
            },
          };

          return {
            ...m,
            [bowlKey]: { ...m[bowlKey], players: bowlPlayers },
            ...(isSecond
              ? { secondInnings: updatedInn }
              : { firstInnings: updatedInn }),
            updatedAt: now,
          };
        }),
      }));
      markMatchDirty(matchId);
    },
    [markMatchDirty]
  );

  const assignNextBatsman = useCallback(
    (matchId: string, batsmanId?: string, newBatsmanName?: string) => {
      const now = new Date().toISOString();
      const trimmed = newBatsmanName?.trim();

      setStore((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => {
          if (m.id !== matchId) return m;
          const isSecond = m.status === 'live_2nd' && Boolean(m.secondInnings);
          const isFirst = m.status === 'live_1st' && Boolean(m.firstInnings);
          if (!isSecond && !isFirst) return m;

          const activeInn = isSecond ? m.secondInnings! : m.firstInnings!;
          const batKey = activeInn.battingTeamKey;
          let batPlayers = m[batKey].players;

          // Find the most recent wicket delivery without a replacement batsman
          let targetIdx = -1;
          for (let i = activeInn.deliveries.length - 1; i >= 0; i--) {
            const d = activeInn.deliveries[i];
            if (d.kind === 'wicket' && d.wicket && !d.wicket.newBatsmanId) {
              targetIdx = i;
              break;
            }
          }
          if (targetIdx < 0) return m;

          let resolvedId = batsmanId || '';
          if (trimmed) {
            const existing = batPlayers.find(
              (p) => p.name.trim().toLowerCase() === trimmed.toLowerCase()
            );
            if (existing) {
              resolvedId = existing.id;
            } else {
              const created: Player = { id: generateId('plr'), name: trimmed };
              batPlayers = [...batPlayers, created];
              resolvedId = created.id;
            }
          }
          if (!resolvedId) return m;

          const nextDeliveries = activeInn.deliveries.map((d, idx) =>
            idx === targetIdx && d.wicket
              ? { ...d, wicket: { ...d.wicket, newBatsmanId: resolvedId } }
              : d
          );

          const updatedInn: InningsData = {
            ...activeInn,
            deliveries: nextDeliveries,
          };

          return syncMatchStatus({
            ...m,
            [batKey]: { ...m[batKey], players: batPlayers },
            ...(isSecond
              ? { secondInnings: updatedInn }
              : { firstInnings: updatedInn }),
            updatedAt: now,
          });
        }),
      }));
      markMatchDirty(matchId);
    },
    [markMatchDirty]
  );

  const renamePlayerInMatch = useCallback(
    (
      matchId: string,
      teamKey: 'teamA' | 'teamB',
      playerId: string,
      newName: string
    ) => {
      const trimmed = newName.trim();
      if (!trimmed) return;
      const now = new Date().toISOString();

      setStore((prev) => ({
        ...prev,
        matches: prev.matches.map((m) => {
          if (m.id !== matchId) return m;
          const team = m[teamKey];
          return {
            ...m,
            [teamKey]: {
              ...team,
              players: team.players.map((p) =>
                p.id === playerId ? { ...p, name: trimmed } : p
              ),
            },
            updatedAt: now,
          };
        }),
      }));
      markMatchDirty(matchId);
    },
    [markMatchDirty]
  );

  const undoLastDelivery = useCallback((matchId: string) => {
    const now = new Date().toISOString();
    setStore((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== matchId) return m;
        const undoInnings = (inn: InningsData): InningsData => {
          if (inn.manuallyEnded) {
            return { ...inn, manuallyEnded: false };
          }
          if (inn.deliveries.length === 0) return inn;
          const nextDeliveries = inn.deliveries.slice(0, -1);
          const tempMatch = { ...m, [inn.inningsNumber === 1 ? 'firstInnings' : 'secondInnings']: { ...inn, deliveries: nextDeliveries } };
          const tempState = computeInningsState(tempMatch, {
            ...inn,
            deliveries: nextDeliveries,
          });
          // Clean any overBowlers entries beyond the current over index
          const cleanedBowlers: Record<number, string> = {};
          for (const [k, v] of Object.entries(inn.overBowlers)) {
            const idx = Number(k);
            // If we stepped back to exact end of previous over (needsNewBowler), remove the next over's selection
            if (idx <= tempState.currentOverIndex) {
              if (
                tempState.legalBalls > 0 &&
                tempState.legalBalls % 6 === 0 &&
                idx === tempState.currentOverIndex
              ) {
                continue;
              }
              cleanedBowlers[idx] = v;
            }
          }
          const cleanedSwaps = (inn.manualStrikeSwaps ?? []).filter(
            (s) => s <= nextDeliveries.length
          );
          return {
            ...inn,
            deliveries: nextDeliveries,
            overBowlers: cleanedBowlers,
            manualStrikeSwaps: cleanedSwaps,
            manuallyEnded: false,
          };
        };

        if (m.secondInnings && (m.status === 'live_2nd' || m.status === 'completed')) {
          return syncMatchStatus({
            ...m,
            secondInnings: undoInnings(m.secondInnings),
            updatedAt: now,
          });
        }
        if (
          m.firstInnings &&
          (m.status === 'live_1st' || m.status === 'innings_break')
        ) {
          return syncMatchStatus({
            ...m,
            firstInnings: undoInnings(m.firstInnings),
            updatedAt: now,
          });
        }
        return m;
      }),
    }));
    markMatchDirty(matchId);
  }, [markMatchDirty]);

  const toggleStrike = useCallback((matchId: string) => {
    const now = new Date().toISOString();
    setStore((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== matchId) return m;
        const applyToggle = (inn: InningsData): InningsData => {
          const at = inn.deliveries.length;
          const existing = inn.manualStrikeSwaps ?? [];
          const nextSwaps = existing.includes(at)
            ? existing.filter((x) => x !== at)
            : [...existing, at];
          return { ...inn, manualStrikeSwaps: nextSwaps };
        };
        if (m.status === 'live_2nd' && m.secondInnings) {
          return { ...m, secondInnings: applyToggle(m.secondInnings), updatedAt: now };
        }
        if (m.status === 'live_1st' && m.firstInnings) {
          return { ...m, firstInnings: applyToggle(m.firstInnings), updatedAt: now };
        }
        return m;
      }),
    }));
    markMatchDirty(matchId);
  }, [markMatchDirty]);

  const endCurrentInnings = useCallback((matchId: string) => {
    const now = new Date().toISOString();
    setStore((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => {
        if (m.id !== matchId) return m;
        if (m.status === 'live_2nd' && m.secondInnings) {
          return syncMatchStatus({
            ...m,
            secondInnings: { ...m.secondInnings, manuallyEnded: true },
            updatedAt: now,
          });
        }
        if (m.status === 'live_1st' && m.firstInnings) {
          return syncMatchStatus({
            ...m,
            firstInnings: { ...m.firstInnings, manuallyEnded: true },
            updatedAt: now,
          });
        }
        return m;
      }),
    }));
    markMatchDirty(matchId);
  }, [markMatchDirty]);

  const upsertSavedTeam = useCallback(
    (team: { id?: string; name: string; players: Player[] }): SavedTeam => {
      const now = new Date().toISOString();
      const saved: SavedTeam = {
        id: team.id || generateId('team'),
        name: team.name.trim(),
        players: team.players
          .filter((p) => p.name.trim())
          .map((p) => ({
            id: p.id || generateId('plr'),
            name: p.name.trim(),
          })),
        updatedAt: now,
      };
      setStore((prev) => {
        const exists = prev.savedTeams.some((t) => t.id === saved.id);
        return {
          ...prev,
          savedTeams: exists
            ? prev.savedTeams.map((t) => (t.id === saved.id ? saved : t))
            : [saved, ...prev.savedTeams],
        };
      });
      return saved;
    },
    []
  );

  const deleteSavedTeam = useCallback((teamId: string) => {
    setStore((prev) => ({
      ...prev,
      savedTeams: prev.savedTeams.filter((t) => t.id !== teamId),
    }));
  }, []);

  const updateProfile = useCallback((profile: ScorerProfile) => {
    setStore((prev) => ({ ...prev, profile }));
  }, []);

  const deleteDriveRecordFile = useCallback(
    async (fileId: string, matchId?: string) => {
      if (!token) return;
      try {
        await deleteDriveFile(token, fileId);
        if (matchId) {
          dirtyMatchIdsRef.current.delete(matchId);
          setStore((prev) => ({
            ...prev,
            matches: prev.matches.filter((m) => m.id !== matchId),
          }));
        }
        await refreshDriveFiles();
      } catch (err) {
        if (err instanceof DriveAuthError) {
          handleAuthExpired(err.message);
        } else {
          setCloudError(
            err instanceof Error
              ? err.message
              : 'Could not delete file from Google Drive.'
          );
        }
      }
    },
    [token, refreshDriveFiles, handleAuthExpired]
  );

  const copyLocalToDrive = useCallback(async (): Promise<number> => {
    if (!token || !driveFoldersRef.current) return 0;
    const localData = storageRepository.loadAll();
    if (localData.matches.length === 0 && localData.tournaments.length === 0) {
      return 0;
    }

    const current = storeRef.current;
    const mergedTournaments = [...current.tournaments];
    const existingTrnIds = new Set(mergedTournaments.map((t) => t.id));
    for (const t of localData.tournaments) {
      if (!existingTrnIds.has(t.id)) mergedTournaments.push(t);
    }

    const mergedMatches = [...current.matches];
    const existingMatchIds = new Set(mergedMatches.map((m) => m.id));
    let copiedMatches = 0;
    for (const m of localData.matches) {
      if (!existingMatchIds.has(m.id)) {
        mergedMatches.push(m);
        dirtyMatchIdsRef.current.add(m.id);
        copiedMatches += 1;
      }
    }

    const mergedTeams = [...current.savedTeams];
    const existingTeamIds = new Set(mergedTeams.map((t) => t.id));
    for (const team of localData.savedTeams) {
      if (!existingTeamIds.has(team.id)) mergedTeams.push(team);
    }

    const nextStore: ScorebookDataStore = {
      tournaments: mergedTournaments,
      matches: mergedMatches,
      savedTeams: mergedTeams,
      profile:
        current.tournaments.length === 0 && current.matches.length === 0
          ? localData.profile
          : current.profile,
    };

    skipNextSaveRef.current = true;
    setStore(nextStore);
    await flushDriveSync(nextStore, false);
    return copiedMatches;
  }, [token, flushDriveSync]);

  const copyDriveToLocal = useCallback(() => {
    storageRepository.saveAll(storeRef.current);
  }, []);

  const importDataStore = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<ScorebookDataStore> & {
          match?: Match;
          tournament?: Tournament | null;
        };

        // Support importing a single-match record JSON file too
        if (parsed.match && parsed.match.id && parsed.match.teamA && parsed.match.teamB) {
          const singleMatch = parsed.match;
          const singleTrn = parsed.tournament;
          markMatchDirty(singleMatch.id);
          setStore((prev) => {
            const nextTrns =
              singleTrn && !prev.tournaments.some((t) => t.id === singleTrn.id)
                ? [singleTrn, ...prev.tournaments]
                : prev.tournaments;
            const exists = prev.matches.some((m) => m.id === singleMatch.id);
            const nextMatches = exists
              ? prev.matches.map((m) => (m.id === singleMatch.id ? singleMatch : m))
              : [singleMatch, ...prev.matches];
            return { ...prev, tournaments: nextTrns, matches: nextMatches };
          });
          return { ok: true };
        }

        if (
          !Array.isArray(parsed.tournaments) &&
          !Array.isArray(parsed.matches)
        ) {
          return {
            ok: false,
            error: 'Invalid TIVRO Scorebook backup file format.',
          };
        }

        const next: ScorebookDataStore = {
          tournaments: Array.isArray(parsed.tournaments)
            ? parsed.tournaments
            : [],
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
        for (const m of next.matches) markMatchDirty(m.id);
        setStore(next);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not read JSON file.' };
      }
    },
    [markMatchDirty]
  );

  const exportAllData = useCallback(() => {
    const payload = {
      app: 'TIVRO Scorebook',
      schemaVersion: 1,
      storageType: storageMode === 'drive' ? 'google_drive' : 'phone_storage',
      exportedAt: new Date().toISOString(),
      ...store,
    };
    return JSON.stringify(payload, null, 2);
  }, [store, storageMode]);

  const clearAllData = useCallback(async () => {
    if (storageMode === 'local') {
      storageRepository.clearAll();
      setStore(emptyStore());
      return;
    }

    if (!token || !driveFoldersRef.current) return;
    try {
      setCloudStatus('saving');
      for (const file of driveFiles) {
        if (file.recordType !== 'master') {
          await deleteDriveFile(token, file.id);
        }
      }
      const cleared = emptyStore();
      skipNextSaveRef.current = true;
      setStore(cleared);
      dirtyMatchIdsRef.current.clear();
      await flushDriveSync(cleared, false);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        handleAuthExpired(err.message);
      } else {
        setCloudStatus('error');
        setCloudError(
          err instanceof Error
            ? err.message
            : 'Could not clear Google Drive records.'
        );
      }
    }
  }, [storageMode, token, driveFiles, flushDriveSync, handleAuthExpired]);

  const value = useMemo<ScorebookContextValue>(
    () => ({
      tournaments: store.tournaments,
      matches: store.matches,
      savedTeams: store.savedTeams,
      profile: store.profile,
      storageMode,
      cloudStatus,
      cloudError,
      lastSyncedAt,
      driveFolderUrl: driveFolders?.rootFolderUrl ?? null,
      driveMasterFileId,
      driveFiles,
      isLoadingCloud,
      syncNow,
      refreshDriveFiles,
      deleteDriveRecordFile,
      copyLocalToDrive,
      copyDriveToLocal,
      importDataStore,
      createTournament,
      deleteTournament,
      getNextMatchNumber,
      createMatch,
      updateMatchOvers,
      deleteMatch,
      addPlayerToMatchTeam,
      startFirstInnings,
      startSecondInnings,
      recordDelivery,
      selectNextBowler,
      assignNextBatsman,
      renamePlayerInMatch,
      undoLastDelivery,
      toggleStrike,
      endCurrentInnings,
      upsertSavedTeam,
      deleteSavedTeam,
      updateProfile,
      exportAllData,
      clearAllData,
    }),
    [
      store,
      storageMode,
      cloudStatus,
      cloudError,
      lastSyncedAt,
      driveFolders,
      driveMasterFileId,
      driveFiles,
      isLoadingCloud,
      syncNow,
      refreshDriveFiles,
      deleteDriveRecordFile,
      copyLocalToDrive,
      copyDriveToLocal,
      importDataStore,
      createTournament,
      deleteTournament,
      getNextMatchNumber,
      createMatch,
      updateMatchOvers,
      deleteMatch,
      addPlayerToMatchTeam,
      startFirstInnings,
      startSecondInnings,
      recordDelivery,
      selectNextBowler,
      assignNextBatsman,
      renamePlayerInMatch,
      undoLastDelivery,
      toggleStrike,
      endCurrentInnings,
      upsertSavedTeam,
      deleteSavedTeam,
      updateProfile,
      exportAllData,
      clearAllData,
    ]
  );

  return (
    <ScorebookContext.Provider value={value}>
      {children}
    </ScorebookContext.Provider>
  );
}

export function useScorebook(): ScorebookContextValue {
  const ctx = useContext(ScorebookContext);
  if (!ctx) {
    throw new Error('useScorebook must be used inside ScorebookProvider');
  }
  return ctx;
}
