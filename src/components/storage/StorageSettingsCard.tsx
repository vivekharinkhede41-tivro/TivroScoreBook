import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  FileJson,
  FolderOpen,
  HardDrive,
  Loader2,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { useAuthStorage } from '../../context/AuthStorageContext';
import { useScorebook } from '../../context/ScorebookContext';
import {
  APP_FOLDER_NAME,
  buildMatchFileName,
  formatBytes,
} from '../../services/google/driveService';
import { calculateMatchResult, computeInningsState } from '../../utils/scoringEngine';
import { DriveRecordFile, Match } from '../../types/cricket';

function formatDateTime(iso?: string): string {
  if (!iso) return 'Unknown date';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function downloadJsonFile(filename: string, json: string) {
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function StorageSettingsCard() {
  const {
    storageMode,
    setStorageMode,
    user,
    token,
    isSigningIn,
    signInWithGoogle,
    signOutGoogle,
  } = useAuthStorage();

  const {
    tournaments,
    matches,
    cloudStatus,
    cloudError,
    lastSyncedAt,
    driveFolderUrl,
    driveFiles,
    syncNow,
    refreshDriveFiles,
    deleteDriveRecordFile,
    deleteMatch,
    copyLocalToDrive,
    copyDriveToLocal,
    importDataStore,
    exportAllData,
    clearAllData,
  } = useScorebook();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [deleteDriveTarget, setDeleteDriveTarget] = useState<DriveRecordFile | null>(null);
  const [deleteLocalMatch, setDeleteLocalMatch] = useState<Match | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const tournamentById = useMemo(
    () => new Map(tournaments.map((t) => [t.id, t])),
    [tournaments]
  );
  const matchById = useMemo(
    () => new Map(matches.map((m) => [m.id, m])),
    [matches]
  );

  const estimatedBytes = useMemo(() => {
    try {
      return new Blob([exportAllData()]).size;
    } catch {
      return 0;
    }
  }, [exportAllData]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 4000);
  };

  const handleSelectDrive = async () => {
    if (storageMode === 'drive' && token) return;
    if (!token) {
      const tok = await signInWithGoogle(true);
      if (tok) {
        showNotice('ok', 'Connected to Google Drive. Records now save permanently to your Google account.');
      }
      return;
    }
    setStorageMode('drive');
    showNotice('ok', 'Switched to Google Drive storage.');
  };

  const handleSelectLocal = () => {
    if (storageMode === 'local') return;
    copyDriveToLocal();
    setStorageMode('local');
    showNotice('ok', 'Switched to Phone Storage. A copy of your records is saved on this device.');
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    const ok = await syncNow();
    setIsSyncing(false);
    if (ok) {
      showNotice(
        'ok',
        storageMode === 'drive'
          ? 'All match records saved to Google Drive.'
          : 'All match records saved on this phone.'
      );
    }
  };

  const handleCopyLocalUp = async () => {
    setIsSyncing(true);
    const count = await copyLocalToDrive();
    setIsSyncing(false);
    if (count > 0) {
      showNotice('ok', `Copied ${count} match record(s) from this phone to Google Drive.`);
    } else {
      showNotice('ok', 'No extra phone records needed copying to Google Drive.');
    }
  };

  const handleExportMaster = () => {
    const filename = `TIVRO-Scorebook-Records-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    downloadJsonFile(filename, exportAllData());
    showNotice('ok', `Saved file "${filename}" to your phone.`);
  };

  const handleDownloadSingleMatch = (match: Match) => {
    const trn = tournamentById.get(match.tournamentId);
    const filename = buildMatchFileName(match, trn);
    const payload = {
      app: 'TIVRO Scorebook',
      recordType: 'match',
      savedAt: new Date().toISOString(),
      tournament: trn ?? null,
      match,
    };
    downloadJsonFile(filename, JSON.stringify(payload, null, 2));
    showNotice('ok', `Downloaded "${filename}" to your phone.`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = importDataStore(text);
      if (res.ok) {
        showNotice('ok', `Imported "${file.name}" successfully.`);
      } else {
        showNotice('err', res.error || 'Could not import file.');
      }
    } catch {
      showNotice('err', 'Could not read the selected file.');
    }
  };

  const sortedMatches = useMemo(
    () => [...matches].sort((a, b) => b.dateTime.localeCompare(a.dateTime)),
    [matches]
  );

  return (
    <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">
            Storage & Saved Records
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
            Choose where TIVRO Scorebook saves your records permanently. Data
            stays saved until you delete it.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncNow}
          disabled={isSyncing || cloudStatus === 'saving' || (storageMode === 'drive' && !token)}
          className="min-h-[40px] px-3.5 rounded-xl bg-[#1B2A44] hover:bg-[#263859] disabled:opacity-60 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
        >
          {isSyncing || cloudStatus === 'saving' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4ADE80]" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5 text-[#4ADE80]" />
          )}
          <span>{storageMode === 'drive' ? 'Sync Now' : 'Save Now'}</span>
        </button>
      </div>

      {/* Storage Destination Picker */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleSelectDrive}
          disabled={isSigningIn}
          className={`p-4 rounded-xl border-2 text-left transition-colors ${
            storageMode === 'drive'
              ? 'bg-[#16A34A]/15 border-[#22C55E]'
              : 'bg-[#0B1220] border-[#263859] hover:border-[#3B82F6]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cloud
                className={`h-5 w-5 ${
                  storageMode === 'drive' ? 'text-[#4ADE80]' : 'text-[#94A3B8]'
                }`}
              />
              <span className="text-sm font-bold text-white">
                Google Drive (Default)
              </span>
            </div>
            {storageMode === 'drive' && (
              <CheckCircle2 className="h-4 w-4 text-[#4ADE80] shrink-0" />
            )}
          </div>
          <p className="mt-1.5 text-xs text-[#CBD5E1] leading-relaxed">
            Saves automatically inside your Google account folder{' '}
            <strong className="text-white">{APP_FOLDER_NAME}</strong>.
          </p>
          <p className="mt-2 text-[11px] font-medium text-[#4ADE80] truncate">
            {user?.email ? `Connected: ${user.email}` : 'Tap to sign in with Google'}
          </p>
        </button>

        <button
          type="button"
          onClick={handleSelectLocal}
          className={`p-4 rounded-xl border-2 text-left transition-colors ${
            storageMode === 'local'
              ? 'bg-[#FACC15]/10 border-[#FACC15]'
              : 'bg-[#0B1220] border-[#263859] hover:border-[#475569]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <HardDrive
                className={`h-5 w-5 ${
                  storageMode === 'local' ? 'text-[#FACC15]' : 'text-[#94A3B8]'
                }`}
              />
              <span className="text-sm font-bold text-white">
                Phone Storage
              </span>
            </div>
            {storageMode === 'local' && (
              <CheckCircle2 className="h-4 w-4 text-[#FACC15] shrink-0" />
            )}
          </div>
          <p className="mt-1.5 text-xs text-[#CBD5E1] leading-relaxed">
            Keeps records saved permanently inside this browser on your phone.
          </p>
          <p className="mt-2 text-[11px] font-medium text-[#94A3B8]">
            {matches.length} match{matches.length === 1 ? '' : 'es'} ·{' '}
            {formatBytes(estimatedBytes)}
          </p>
        </button>
      </div>

      {/* Connected Google Account Bar */}
      {storageMode === 'drive' && (
        <div className="rounded-xl bg-[#0B1220] border border-[#1E2E4A] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {user?.email || 'Google Drive connected'}
            </p>
            <p className="mt-0.5 text-[11px] text-[#94A3B8]">
              {cloudStatus === 'saving'
                ? 'Saving latest changes to Google Drive...'
                : cloudStatus === 'loading'
                  ? 'Loading records from Google Drive...'
                  : lastSyncedAt
                    ? `Last saved: ${formatDateTime(lastSyncedAt)}`
                    : 'Ready to save automatically'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {driveFolderUrl && (
              <a
                href={driveFolderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 rounded-lg bg-[#1B2A44] hover:bg-[#263859] text-xs font-semibold text-[#4ADE80] inline-flex items-center gap-1.5"
              >
                <FolderOpen className="h-3.5 w-3.5" />
                <span>Open Folder</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            <button
              type="button"
              onClick={handleCopyLocalUp}
              className="min-h-[38px] px-3 rounded-lg bg-[#1B2A44] hover:bg-[#263859] text-xs font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Copy Phone Data</span>
            </button>
            <button
              type="button"
              onClick={() => void signOutGoogle()}
              className="min-h-[38px] px-3 rounded-lg bg-[#1B2A44] hover:bg-[#7F1D1D] text-xs font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {cloudError && (
        <div className="rounded-xl bg-[#7F1D1D]/30 border border-[#DC2626]/60 px-4 py-3 text-xs font-medium text-[#FCA5A5]">
          {cloudError}
        </div>
      )}

      {notice && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
            notice.type === 'ok'
              ? 'bg-[#16A34A]/15 border-[#22C55E]/50 text-[#4ADE80]'
              : 'bg-[#7F1D1D]/30 border-[#DC2626]/60 text-[#FCA5A5]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Saved Files / Records Explorer */}
      <div className="space-y-3 pt-2 border-t border-[#1E2E4A]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">
              {storageMode === 'drive'
                ? 'Files Stored in Your Google Drive'
                : 'Records Stored on This Phone'}
            </h3>
            <p className="text-[11px] text-[#94A3B8]">
              {storageMode === 'drive'
                ? `Folder: ${APP_FOLDER_NAME} / Match Records`
                : 'Saved locally inside this browser. Export a file anytime for your phone folder.'}
            </p>
          </div>
          {storageMode === 'drive' && (
            <button
              type="button"
              onClick={() => void refreshDriveFiles()}
              className="min-h-[34px] px-2.5 rounded-lg bg-[#0B1220] hover:bg-[#1B2A44] border border-[#263859] text-[11px] font-semibold text-[#CBD5E1] inline-flex items-center gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Refresh</span>
            </button>
          )}
        </div>

        {storageMode === 'drive' ? (
          driveFiles.length === 0 ? (
            <p className="text-xs text-[#64748B] py-3">
              No Google Drive files found yet. Create a tournament or match and
              it will be saved automatically.
            </p>
          ) : (
            <div className="rounded-xl bg-[#0B1220] border border-[#1E2E4A] divide-y divide-[#1E2E4A] overflow-hidden">
              {driveFiles.map((file) => {
                const matched = file.matchId ? matchById.get(file.matchId) : undefined;
                const trn = matched
                  ? tournamentById.get(matched.tournamentId)
                  : undefined;
                const result =
                  matched && matched.status === 'completed'
                    ? calculateMatchResult(matched)
                    : null;

                return (
                  <div
                    key={file.id}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <FileJson
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          file.recordType === 'master'
                            ? 'text-[#FACC15]'
                            : 'text-[#4ADE80]'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-white break-all">
                          {file.recordType === 'master'
                            ? `${file.name} (All Data Master File)`
                            : file.name}
                        </p>
                        {matched && (
                          <p className="mt-0.5 text-xs text-[#CBD5E1]">
                            {matched.teamA.name} vs {matched.teamB.name}
                            {trn ? ` · ${trn.name}` : ''}
                            {trn?.location ? ` · ${trn.location}` : ''}
                          </p>
                        )}
                        <p className="mt-0.5 text-[11px] text-[#94A3B8] tabular-nums">
                          {matched
                            ? `Match date: ${formatDateTime(matched.dateTime)}`
                            : `Updated: ${formatDateTime(file.modifiedTime)}`}
                          {' · '}
                          {formatBytes(file.size)}
                          {' · '}
                          Google Drive
                          {result ? ` · ${result.headline}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      {file.webViewLink && (
                        <a
                          href={file.webViewLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#1B2A44] hover:bg-[#263859] text-[11px] font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Open</span>
                        </a>
                      )}
                      {file.recordType !== 'master' && (
                        <button
                          type="button"
                          onClick={() => setDeleteDriveTarget(file)}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#7F1D1D]/40 hover:bg-[#991B1B] text-[11px] font-semibold text-[#FCA5A5] hover:text-white inline-flex items-center gap-1"
                          aria-label={`Delete ${file.name}`}
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : sortedMatches.length === 0 ? (
          <p className="text-xs text-[#64748B] py-3">
            No match records saved on this phone yet.
          </p>
        ) : (
          <div className="rounded-xl bg-[#0B1220] border border-[#1E2E4A] divide-y divide-[#1E2E4A] overflow-hidden">
            {sortedMatches.map((match) => {
              const trn = tournamentById.get(match.tournamentId);
              const s1 = match.firstInnings
                ? computeInningsState(match, match.firstInnings)
                : null;
              const s2 = match.secondInnings
                ? computeInningsState(match, match.secondInnings)
                : null;
              const fileSize = new Blob([JSON.stringify(match)]).size;

              return (
                <div
                  key={match.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">
                      {match.teamA.name} vs {match.teamB.name} · Match #
                      {match.matchNumber}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#CBD5E1]">
                      {trn ? trn.name : 'Tournament'}
                      {trn?.location ? ` · ${trn.location}` : ''}
                      {' · '}
                      {formatDateTime(match.dateTime)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#94A3B8] tabular-nums">
                      {s1 && `${s1.battingTeamName} ${s1.totalRuns}/${s1.wickets}`}
                      {s2 && ` · ${s2.battingTeamName} ${s2.totalRuns}/${s2.wickets}`}
                      {(s1 || s2) && ' · '}
                      {formatBytes(fileSize)} · Phone Storage
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleDownloadSingleMatch(match)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#1B2A44] hover:bg-[#263859] text-[11px] font-semibold text-[#CBD5E1] hover:text-white inline-flex items-center gap-1"
                    >
                      <Download className="h-3 w-3" />
                      <span>Save File</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteLocalMatch(match)}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#7F1D1D]/40 hover:bg-[#991B1B] text-[11px] font-semibold text-[#FCA5A5] hover:text-white inline-flex items-center gap-1"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Backup File Export / Import & Clear All */}
      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#1E2E4A]">
        <button
          type="button"
          onClick={handleExportMaster}
          className="min-h-[44px] px-4 rounded-xl bg-[#1B2A44] hover:bg-[#263859] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
        >
          <Download className="h-4 w-4" />
          <span>Save All Records File to Phone</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleImportFile}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] px-4 rounded-xl bg-[#1B2A44] hover:bg-[#263859] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
        >
          <Upload className="h-4 w-4" />
          <span>Restore Record File</span>
        </button>

        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          className="min-h-[44px] px-4 rounded-xl bg-[#7F1D1D]/40 hover:bg-[#991B1B] border border-[#DC2626]/50 text-[#FCA5A5] hover:text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2"
        >
          <Trash2 className="h-4 w-4" />
          <span>
            {storageMode === 'drive'
              ? 'Delete All Drive Records'
              : 'Clear All Phone Records'}
          </span>
        </button>
      </div>

      {/* Confirm Delete Single Google Drive File */}
      <ConfirmDialog
        open={Boolean(deleteDriveTarget)}
        title="Delete File from Google Drive?"
        description={
          deleteDriveTarget
            ? `Permanently delete "${deleteDriveTarget.name}" from your Google Drive (${APP_FOLDER_NAME})${
                deleteDriveTarget.matchId
                  ? ' and remove this match from your scorebook history'
                  : ''
              }? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete from Drive"
        danger
        onCancel={() => setDeleteDriveTarget(null)}
        onConfirm={() => {
          if (deleteDriveTarget) {
            void deleteDriveRecordFile(
              deleteDriveTarget.id,
              deleteDriveTarget.matchId
            );
            showNotice('ok', `Deleted "${deleteDriveTarget.name}" from Google Drive.`);
          }
          setDeleteDriveTarget(null);
        }}
      />

      {/* Confirm Delete Single Phone Match */}
      <ConfirmDialog
        open={Boolean(deleteLocalMatch)}
        title="Delete Match from Phone?"
        description={
          deleteLocalMatch
            ? `Permanently delete Match #${deleteLocalMatch.matchNumber} (${deleteLocalMatch.teamA.name} vs ${deleteLocalMatch.teamB.name}) from this phone?`
            : ''
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteLocalMatch(null)}
        onConfirm={() => {
          if (deleteLocalMatch) {
            deleteMatch(deleteLocalMatch.id);
            showNotice('ok', 'Match deleted from this phone.');
          }
          setDeleteLocalMatch(null);
        }}
      />

      {/* Confirm Clear All */}
      <ConfirmDialog
        open={confirmClear}
        title={
          storageMode === 'drive'
            ? 'Delete All Google Drive Records?'
            : 'Clear All Phone Records?'
        }
        description={
          storageMode === 'drive'
            ? `This permanently deletes all ${matches.length} match record(s) and resets your master file in Google Drive (${APP_FOLDER_NAME}).`
            : `This permanently deletes all ${tournaments.length} tournament(s), ${matches.length} match(es), saved teams, and profile settings stored in this browser.`
        }
        confirmLabel="Delete All"
        danger
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          void clearAllData();
          setConfirmClear(false);
          showNotice(
            'ok',
            storageMode === 'drive'
              ? 'All records deleted from Google Drive.'
              : 'All phone records cleared.'
          );
        }}
      />
    </section>
  );
}
