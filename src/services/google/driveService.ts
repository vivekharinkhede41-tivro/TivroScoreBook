import { DriveRecordFile, Match, Tournament } from '../../types/cricket';
import {
  DEFAULT_PROFILE,
  EMPTY_STORE,
  ScorebookDataStore,
} from '../storage/StorageRepository';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';

export const APP_FOLDER_NAME = 'TIVRO Scorebook';
export const MATCHES_FOLDER_NAME = 'Match Records';
export const MASTER_FILE_NAME = 'TIVRO_Scorebook_Master.json';
const APP_MARKER_KEY = 'tivroScorebookApp';
const APP_MARKER_VAL = 'tivro_scorebook_v1';

export class DriveAuthError extends Error {
  constructor(message = 'Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export interface DriveFolders {
  rootFolderId: string;
  rootFolderUrl: string;
  matchesFolderId: string;
}

export interface LoadedMasterStore {
  store: ScorebookDataStore;
  fileId: string;
  folders: DriveFolders;
  modifiedTime: string;
  sizeBytes: number;
}

function escapeQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function sanitizeFileSegment(raw: string): string {
  return (
    raw
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28) || 'Record'
  );
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildMatchFileName(
  match: Match,
  tournament?: Tournament
): string {
  const datePart = (match.dateTime || match.createdAt || '')
    .slice(0, 10)
    .replace(/[^0-9-]/g, '') || new Date().toISOString().slice(0, 10);
  const teamA = sanitizeFileSegment(match.teamA.name);
  const teamB = sanitizeFileSegment(match.teamB.name);
  const trnPart = tournament ? `_${sanitizeFileSegment(tournament.name)}` : '';
  return `${datePart}_${teamA}_vs_${teamB}_M${match.matchNumber}${trnPart}.json`;
}

async function driveFetch(
  url: string,
  token: string,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 401) {
    throw new DriveAuthError();
  }
  if (!res.ok) {
    let detail = '';
    try {
      const body = await res.json();
      detail = body?.error?.message || '';
    } catch {
      detail = '';
    }
    throw new Error(detail || `Google Drive request failed (${res.status})`);
  }
  return res;
}

function normalizeStore(raw: Partial<ScorebookDataStore>): ScorebookDataStore {
  return {
    tournaments: Array.isArray(raw.tournaments) ? raw.tournaments : [],
    matches: Array.isArray(raw.matches) ? raw.matches : [],
    savedTeams: Array.isArray(raw.savedTeams) ? raw.savedTeams : [],
    profile: {
      name:
        typeof raw.profile?.name === 'string' && raw.profile.name.trim()
          ? raw.profile.name
          : DEFAULT_PROFILE.name,
      homeGround:
        typeof raw.profile?.homeGround === 'string'
          ? raw.profile.homeGround
          : DEFAULT_PROFILE.homeGround,
      defaultOvers:
        typeof raw.profile?.defaultOvers === 'number' &&
        raw.profile.defaultOvers >= 1
          ? raw.profile.defaultOvers
          : DEFAULT_PROFILE.defaultOvers,
    },
  };
}

async function findFolder(
  token: string,
  name: string,
  parentId?: string
): Promise<{ id: string; webViewLink?: string } | null> {
  const parts = [
    `mimeType = 'application/vnd.google-apps.folder'`,
    `name = '${escapeQueryValue(name)}'`,
    `trashed = false`,
    `appProperties has { key='${APP_MARKER_KEY}' and value='${APP_MARKER_VAL}' }`,
  ];
  if (parentId) {
    parts.push(`'${escapeQueryValue(parentId)}' in parents`);
  }
  const q = encodeURIComponent(parts.join(' and '));
  const res = await driveFetch(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name,webViewLink)&pageSize=5`,
    token
  );
  const data = (await res.json()) as {
    files?: Array<{ id: string; webViewLink?: string }>;
  };
  return data.files?.[0] ?? null;
}

async function createFolder(
  token: string,
  name: string,
  parentId?: string
): Promise<{ id: string; webViewLink: string }> {
  const metadata: Record<string, unknown> = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
    appProperties: {
      [APP_MARKER_KEY]: APP_MARKER_VAL,
    },
  };
  if (parentId) {
    metadata.parents = [parentId];
  }
  const res = await driveFetch(
    `${DRIVE_API}/files?fields=id,name,webViewLink`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(metadata),
    }
  );
  const data = (await res.json()) as { id: string; webViewLink?: string };
  return {
    id: data.id,
    webViewLink:
      data.webViewLink || `https://drive.google.com/drive/folders/${data.id}`,
  };
}

export async function ensureAppFolders(token: string): Promise<DriveFolders> {
  let root = await findFolder(token, APP_FOLDER_NAME);
  if (!root) {
    root = await createFolder(token, APP_FOLDER_NAME);
  }
  let matches = await findFolder(token, MATCHES_FOLDER_NAME, root.id);
  if (!matches) {
    matches = await createFolder(token, MATCHES_FOLDER_NAME, root.id);
  }
  return {
    rootFolderId: root.id,
    rootFolderUrl:
      root.webViewLink || `https://drive.google.com/drive/folders/${root.id}`,
    matchesFolderId: matches.id,
  };
}

async function multipartUploadJson(
  token: string,
  metadata: Record<string, unknown>,
  jsonContent: string,
  existingFileId?: string
): Promise<{ id: string; name: string; size: number; modifiedTime: string; webViewLink?: string }> {
  const boundary = 'tivro_scorebook_boundary_' + Date.now();
  const body = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    jsonContent,
    `--${boundary}--`,
  ].join('\r\n');

  const url = existingFileId
    ? `${DRIVE_UPLOAD_API}/files/${existingFileId}?uploadType=multipart&fields=id,name,size,modifiedTime,webViewLink`
    : `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,size,modifiedTime,webViewLink`;

  const res = await driveFetch(url, token, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  const data = (await res.json()) as {
    id: string;
    name: string;
    size?: string;
    modifiedTime?: string;
    webViewLink?: string;
  };
  return {
    id: data.id,
    name: data.name,
    size: Number(data.size ?? new Blob([jsonContent]).size),
    modifiedTime: data.modifiedTime || new Date().toISOString(),
    webViewLink: data.webViewLink,
  };
}

export async function loadMasterStore(
  token: string
): Promise<LoadedMasterStore> {
  const folders = await ensureAppFolders(token);
  const q = encodeURIComponent(
    `'${escapeQueryValue(folders.rootFolderId)}' in parents and name = '${escapeQueryValue(MASTER_FILE_NAME)}' and trashed = false`
  );
  const listRes = await driveFetch(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name,size,modifiedTime,webViewLink)&pageSize=5`,
    token
  );
  const listData = (await listRes.json()) as {
    files?: Array<{ id: string; size?: string; modifiedTime?: string }>;
  };
  const existing = listData.files?.[0];

  if (!existing) {
    const empty: ScorebookDataStore = {
      ...EMPTY_STORE,
      profile: { ...DEFAULT_PROFILE },
    };
    const saved = await saveMasterStore(token, empty, folders.rootFolderId);
    return {
      store: empty,
      fileId: saved.id,
      folders,
      modifiedTime: saved.modifiedTime,
      sizeBytes: saved.size,
    };
  }

  const contentRes = await driveFetch(
    `${DRIVE_API}/files/${existing.id}?alt=media`,
    token
  );
  const text = await contentRes.text();
  let parsed: Partial<ScorebookDataStore> = {};
  try {
    parsed = JSON.parse(text) as Partial<ScorebookDataStore>;
  } catch {
    parsed = {};
  }

  return {
    store: normalizeStore(parsed),
    fileId: existing.id,
    folders,
    modifiedTime: existing.modifiedTime || new Date().toISOString(),
    sizeBytes: Number(existing.size ?? new Blob([text]).size),
  };
}

export async function saveMasterStore(
  token: string,
  store: ScorebookDataStore,
  rootFolderId: string,
  existingFileId?: string
): Promise<{ id: string; name: string; size: number; modifiedTime: string }> {
  const payload = {
    app: 'TIVRO Scorebook',
    schemaVersion: 1,
    storageType: 'google_drive',
    savedAt: new Date().toISOString(),
    ...store,
  };
  const jsonContent = JSON.stringify(payload, null, 2);

  const metadata: Record<string, unknown> = existingFileId
    ? {
        name: MASTER_FILE_NAME,
        appProperties: {
          [APP_MARKER_KEY]: APP_MARKER_VAL,
          recordType: 'master',
        },
      }
    : {
        name: MASTER_FILE_NAME,
        mimeType: 'application/json',
        parents: [rootFolderId],
        appProperties: {
          [APP_MARKER_KEY]: APP_MARKER_VAL,
          recordType: 'master',
        },
      };

  return multipartUploadJson(token, metadata, jsonContent, existingFileId);
}

export async function syncMatchRecordFile(
  token: string,
  match: Match,
  matchesFolderId: string,
  tournament?: Tournament
): Promise<{ id: string; name: string; size: number; modifiedTime: string }> {
  const q = encodeURIComponent(
    `'${escapeQueryValue(matchesFolderId)}' in parents and trashed = false and appProperties has { key='matchId' and value='${escapeQueryValue(match.id)}' }`
  );
  const searchRes = await driveFetch(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name)&pageSize=5`,
    token
  );
  const searchData = (await searchRes.json()) as {
    files?: Array<{ id: string; name: string }>;
  };
  const existingId = searchData.files?.[0]?.id;
  const fileName = buildMatchFileName(match, tournament);

  const payload = {
    app: 'TIVRO Scorebook',
    recordType: 'match',
    savedAt: new Date().toISOString(),
    tournament: tournament
      ? {
          id: tournament.id,
          name: tournament.name,
          location: tournament.location,
          date: tournament.date,
          ballType: tournament.ballType,
        }
      : null,
    match,
  };
  const jsonContent = JSON.stringify(payload, null, 2);

  const metadata: Record<string, unknown> = existingId
    ? {
        name: fileName,
        appProperties: {
          [APP_MARKER_KEY]: APP_MARKER_VAL,
          recordType: 'match',
          matchId: match.id,
        },
      }
    : {
        name: fileName,
        mimeType: 'application/json',
        parents: [matchesFolderId],
        appProperties: {
          [APP_MARKER_KEY]: APP_MARKER_VAL,
          recordType: 'match',
          matchId: match.id,
        },
      };

  return multipartUploadJson(token, metadata, jsonContent, existingId);
}

export async function listDriveRecordFiles(
  token: string
): Promise<DriveRecordFile[]> {
  const q = encodeURIComponent(
    `trashed = false and mimeType != 'application/vnd.google-apps.folder' and appProperties has { key='${APP_MARKER_KEY}' and value='${APP_MARKER_VAL}' }`
  );
  const res = await driveFetch(
    `${DRIVE_API}/files?q=${q}&fields=files(id,name,mimeType,size,modifiedTime,webViewLink,appProperties)&orderBy=modifiedTime desc&pageSize=100`,
    token
  );
  const data = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      mimeType: string;
      size?: string;
      modifiedTime?: string;
      webViewLink?: string;
      appProperties?: Record<string, string>;
    }>;
  };

  return (data.files ?? []).map((f) => {
    const rt = f.appProperties?.recordType;
    const recordType: DriveRecordFile['recordType'] =
      rt === 'master' ? 'master' : rt === 'match' ? 'match' : 'other';
    return {
      id: f.id,
      name: f.name,
      mimeType: f.mimeType,
      size: Number(f.size ?? 0),
      modifiedTime: f.modifiedTime || '',
      webViewLink: f.webViewLink,
      recordType,
      matchId: f.appProperties?.matchId,
    };
  });
}

export async function deleteDriveFile(
  token: string,
  fileId: string
): Promise<void> {
  await driveFetch(`${DRIVE_API}/files/${fileId}`, token, {
    method: 'DELETE',
  });
}

export async function deleteMatchDriveFile(
  token: string,
  matchId: string
): Promise<boolean> {
  const q = encodeURIComponent(
    `trashed = false and appProperties has { key='matchId' and value='${escapeQueryValue(matchId)}' }`
  );
  const res = await driveFetch(
    `${DRIVE_API}/files?q=${q}&fields=files(id)&pageSize=10`,
    token
  );
  const data = (await res.json()) as { files?: Array<{ id: string }> };
  const files = data.files ?? [];
  for (const f of files) {
    await deleteDriveFile(token, f.id);
  }
  return files.length > 0;
}
