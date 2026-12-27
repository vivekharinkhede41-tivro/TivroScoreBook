import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  SlidersHorizontal,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { RenamePlayerModal } from '../components/common/RenamePlayerModal';
import { BattingSection } from '../components/scoring/BattingSection';
import { StickyScoreBar } from '../components/scoring/StickyScoreBar';
import { BowlingSection } from '../components/scoring/BowlingSection';
import { BallHistoryStrip } from '../components/scoring/BallHistoryStrip';
import { ScoringPad } from '../components/scoring/ScoringPad';
import { ExtraRunsModal } from '../components/scoring/ExtraRunsModal';
import { WicketModal } from '../components/scoring/WicketModal';
import { NewBatsmanModal } from '../components/scoring/NewBatsmanModal';
import { SelectBowlerModal } from '../components/scoring/SelectBowlerModal';
import { ChangeOversModal } from '../components/scoring/ChangeOversModal';
import { useScorebook } from '../context/ScorebookContext';
import { ExtraType, NoBallSubType, WicketType } from '../types/cricket';
import {
  calculateMatchResult,
  computeInningsState,
} from '../utils/scoringEngine';
import { resolveMatchTeamColors } from '../utils/teamColors';

export function LiveScoringPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const {
    matches,
    recordDelivery,
    assignNextBatsman,
    renamePlayerInMatch,
    selectNextBowler,
    undoLastDelivery,
    toggleStrike,
    updateMatchOvers,
    endCurrentInnings,
  } = useScorebook();

  const [extraModalType, setExtraModalType] = useState<ExtraType | null>(null);
  const [wicketOpen, setWicketOpen] = useState(false);
  const [newBatsmanOpen, setNewBatsmanOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<{
    teamKey: 'teamA' | 'teamB';
    playerId: string;
    roleLabel: 'Batsman' | 'Bowler';
    currentName: string;
  } | null>(null);
  const [changeBowlerOpen, setChangeBowlerOpen] = useState(false);
  const [changeOversOpen, setChangeOversOpen] = useState(false);
  const [confirmEndInnings, setConfirmEndInnings] = useState(false);
  const [showStickyScore, setShowStickyScore] = useState(false);
  const battingAnchorRef = useRef<HTMLDivElement | null>(null);

  const match = matches.find((m) => m.id === matchId);

  useEffect(() => {
    const el = battingAnchorRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show pinned score bar once the full batting card scrolls above the 56px header
        const scrolledPastTop =
          !entry.isIntersecting && entry.boundingClientRect.bottom <= 56;
        setShowStickyScore(scrolledPastTop);
      },
      {
        rootMargin: '-56px 0px 0px 0px',
        threshold: 0,
      }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [match?.id, match?.status, match?.secondInnings?.inningsNumber]);

  if (!match) {
    return (
      <AppShell title="Live Scoring" backTo="/" hideBottomNav>
        <EmptyState
          title="Match not found"
          description="Return home to pick or start a match."
          action={
            <Link
              to="/"
              className="min-h-[44px] px-5 rounded-xl bg-[#16A34A] text-white text-sm font-semibold inline-flex items-center"
            >
              Back to Home
            </Link>
          }
        />
      </AppShell>
    );
  }

  if (match.status === 'setup' || !match.firstInnings) {
    return (
      <AppShell
        title="Live Scoring"
        backTo={`/matches/${match.id}/setup`}
        hideBottomNav
      >
        <EmptyState
          title="Match setup required"
          description="Select opening batsmen and opening bowler before scoring."
          action={
            <Link
              to={`/matches/${match.id}/setup`}
              className="min-h-[48px] px-6 rounded-xl bg-[#16A34A] text-white text-sm font-bold inline-flex items-center"
            >
              Go to Match Setup
            </Link>
          }
        />
      </AppShell>
    );
  }

  const activeInnings = match.secondInnings ?? match.firstInnings;
  const state = computeInningsState(match, activeInnings);
  const firstInningsState =
    activeInnings.inningsNumber === 2 && match.firstInnings
      ? computeInningsState(match, match.firstInnings)
      : null;
  const teamColors = resolveMatchTeamColors(match);
  const battingTeamColor = teamColors[activeInnings.battingTeamKey];
  const bowlingTeamColor = teamColors[activeInnings.bowlingTeamKey];

  const isFirstInningsOver = match.status === 'innings_break';
  const isMatchComplete = match.status === 'completed';
  const matchResult = isMatchComplete ? calculateMatchResult(match) : null;
  const scoringDisabled =
    isFirstInningsOver ||
    isMatchComplete ||
    state.needsNewBatsman ||
    state.needsNewBowler ||
    state.isOversCompleted ||
    state.isAllOut ||
    state.isTargetChased;

  const canUndo =
    activeInnings.deliveries.length > 0 || Boolean(activeInnings.manuallyEnded);

  const completedOversCount = Math.floor(state.legalBalls / 6);

  const handleRun = (runs: number) => {
    if (scoringDisabled) return;
    recordDelivery(match.id, {
      kind: 'runs',
      runs,
      extraType: null,
      strikerId: state.strikerId,
      nonStrikerId: state.nonStrikerId,
      bowlerId: state.currentBowlerId,
    });
  };

  const handleExtraConfirm = (runs: number, noBallSubType?: NoBallSubType) => {
    if (!extraModalType || scoringDisabled) return;
    recordDelivery(match.id, {
      kind: extraModalType,
      runs,
      extraType: extraModalType,
      noBallSubType:
        extraModalType === 'noBall' ? noBallSubType ?? 'bat' : undefined,
      strikerId: state.strikerId,
      nonStrikerId: state.nonStrikerId,
      bowlerId: state.currentBowlerId,
    });
  };

  const handleWicketConfirm = (payload: {
    type: WicketType;
    dismissedPlayerId: string;
    newBatsmanId?: string;
    newBatsmanName?: string;
    runs: number;
    onWideOrNoBall: 'none' | 'wide' | 'noBall';
    fielderName?: string;
  }) => {
    if (scoringDisabled) return;
    recordDelivery(
      match.id,
      {
        kind: 'wicket',
        runs: payload.runs,
        extraType:
          payload.onWideOrNoBall === 'none' ? null : payload.onWideOrNoBall,
        strikerId: state.strikerId,
        nonStrikerId: state.nonStrikerId,
        bowlerId: state.currentBowlerId,
        wicket: {
          type: payload.type,
          dismissedPlayerId: payload.dismissedPlayerId,
          newBatsmanId: payload.newBatsmanId,
          onWideOrNoBall: payload.onWideOrNoBall,
          fielderName: payload.fielderName,
        },
      },
      payload.newBatsmanName
    );
  };

  return (
    <AppShell
      title={`${match.teamA.name} v/s ${match.teamB.name}`}
      backTo={`/tournaments/${match.tournamentId}`}
      hideBottomNav
      maxWidthClass="max-w-5xl"
      headerAction={
        !isFirstInningsOver && !isMatchComplete ? (
          <button
            type="button"
            onClick={() => setChangeOversOpen(true)}
            className="min-h-[36px] px-3 rounded-lg bg-[#1B2A44] hover:bg-[#263859] text-xs font-semibold text-[#E2E8F0] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#4ADE80]" />
            <span>{match.overs} Ov</span>
          </button>
        ) : undefined
      }
    >
      {/* Innings Break Banner (only after user manually taps Complete First Innings) */}
      {isFirstInningsOver && (
        <div className="mb-4 rounded-2xl bg-[#16A34A]/15 border border-[#22C55E] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-wider text-[#4ADE80]">
              FIRST INNINGS COMPLETED
            </p>
            <h2 className="mt-0.5 text-xl font-bold text-white tabular-nums">
              {state.battingTeamName}: {state.totalRuns}/{state.wickets} (
              {state.oversText} ov)
            </h2>
            <p className="mt-0.5 text-sm text-[#CBD5E1] tabular-nums">
              Target for {state.bowlingTeamName}:{' '}
              <span className="font-bold text-white">{state.totalRuns + 1}</span>
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => undoLastDelivery(match.id)}
              className="min-h-[46px] px-4 rounded-xl bg-[#1B2A44] hover:bg-[#263859] text-sm font-semibold text-[#E2E8F0]"
            >
              Back to 1st Inn
            </button>
            <button
              type="button"
              onClick={() => navigate(`/matches/${match.id}/second-innings`)}
              className="min-h-[46px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-sm font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Start Second Innings</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Match Completed Banner (auto-triggers in 2nd innings on target chase / 10 wickets / overs complete) */}
      {isMatchComplete && (
        <div className="mb-4 rounded-2xl bg-[#16A34A]/15 border-2 border-[#22C55E] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <Trophy className="h-7 w-7 text-[#4ADE80] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold tracking-wider text-[#4ADE80]">
                MATCH COMPLETED
              </p>
              <h2 className="mt-0.5 font-display text-2xl sm:text-3xl font-bold text-white tracking-wide">
                {matchResult ? matchResult.winnerName : state.battingTeamName}
              </h2>
              <p className="mt-0.5 text-sm font-semibold text-[#4ADE80]">
                {matchResult
                  ? matchResult.marginText
                  : `${state.battingTeamName}: ${state.totalRuns}/${state.wickets} (${state.oversText} ov)`}
              </p>
              <p className="mt-1 text-xs font-mono text-[#CBD5E1] tabular-nums">
                {state.battingTeamName}: {state.totalRuns}/{state.wickets} (
                {state.oversText} ov)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => undoLastDelivery(match.id)}
              className="min-h-[46px] px-4 rounded-xl bg-[#1B2A44] hover:bg-[#263859] text-sm font-semibold text-[#E2E8F0]"
            >
              Undo Last Ball
            </button>
            <button
              type="button"
              onClick={() => navigate(`/matches/${match.id}/result`)}
              className="min-h-[46px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-sm font-bold text-white whitespace-nowrap"
            >
              View Result & Scorecard
            </button>
          </div>
        </div>
      )}

      {/* Gentle Status Guidance (Never auto-locks or ends the innings!) */}
      {!isFirstInningsOver &&
        !isMatchComplete &&
        (state.isTargetChased || state.isOversCompleted || state.isAllOut) && (
          <div className="mb-3.5 rounded-xl bg-[#F59E0B]/15 border border-[#FBBF24]/50 px-4 py-2.5 text-xs sm:text-sm text-[#FDE68A] flex flex-wrap items-center justify-between gap-2">
            <span>
              {state.isTargetChased
                ? `Target reached (${state.totalRuns}/${state.wickets}). Tap "Complete Match" below when ready.`
                : state.isAllOut
                  ? `All 10 wickets are down. Tap "${
                      activeInnings.inningsNumber === 1
                        ? 'Complete First Innings'
                        : 'Complete Match'
                    }" below when ready.`
                  : `${match.overs} overs reached (${state.oversText}). You can change overs or tap "${
                      activeInnings.inningsNumber === 1
                        ? 'Complete First Innings'
                        : 'Complete Match'
                    }" below.`}
            </span>
          </div>
        )}

      {/* Wicket recorded without replacement batsman prompt */}
      {!isFirstInningsOver && !isMatchComplete && state.needsNewBatsman && (
        <div className="mb-3.5 rounded-xl bg-[#DC2626]/15 border border-[#EF4444]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#FECACA]">
            <p className="font-bold text-white">Wicket recorded!</p>
            <p className="mt-0.5">
              Enter the new batsman name before the next ball, or tap Undo Last Ball.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNewBatsmanOpen(true)}
            className="min-h-[42px] px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add New Batsman</span>
          </button>
        </div>
      )}

      {/* Pinned Top Score Bar (visible whenever scrolling past full batting card) */}
      {showStickyScore && (
        <StickyScoreBar
          inningsNumber={activeInnings.inningsNumber}
          maxOvers={match.overs}
          maxWidthClass="max-w-5xl"
          state={state}
          teamColor={battingTeamColor}
          onSwapStrike={() => toggleStrike(match.id)}
          onAddNewBatsman={() => setNewBatsmanOpen(true)}
        />
      )}

      {/* Main Live Layout: Stacked on mobile, 2-column on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: BATTING SECTION + BOWLING SECTION */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* A. BATTING SECTION */}
          <div ref={battingAnchorRef}>
            <BattingSection
              inningsNumber={activeInnings.inningsNumber}
              maxOvers={match.overs}
              state={state}
              teamColor={battingTeamColor}
              bowlingTeamColor={bowlingTeamColor}
              firstInningsSummary={
                firstInningsState
                  ? {
                      totalRuns: firstInningsState.totalRuns,
                      wickets: firstInningsState.wickets,
                      oversText: firstInningsState.oversText,
                    }
                  : null
              }
              onSwapStrike={() => toggleStrike(match.id)}
              onChangeOvers={() => setChangeOversOpen(true)}
              onRenamePlayer={(playerId, currentName) =>
                setRenameTarget({
                  teamKey: activeInnings.battingTeamKey,
                  playerId,
                  roleLabel: 'Batsman',
                  currentName,
                })
              }
              onAddNewBatsman={() => setNewBatsmanOpen(true)}
            />
          </div>

          {/* B. BOWLING SECTION */}
          <BowlingSection
            state={state}
            maxOvers={match.overs}
            teamColor={bowlingTeamColor}
            onChangeBowler={() => setChangeBowlerOpen(true)}
            onRenamePlayer={(playerId, currentName) =>
              setRenameTarget({
                teamKey: activeInnings.bowlingTeamKey,
                playerId,
                roleLabel: 'Bowler',
                currentName,
              })
            }
          />

          {/* Last 6 Deliveries */}
          <BallHistoryStrip deliveries={state.deliveryDisplays} />
        </div>

        {/* Right Column: BIG SCORING BUTTONS */}
        <div
          className={`lg:col-span-5 lg:sticky transition-[top] duration-150 ${
            showStickyScore
              ? state.target !== null && !state.isTargetChased
                ? 'lg:top-[172px]'
                : 'lg:top-[150px]'
              : 'lg:top-[72px]'
          }`}
        >
          <ScoringPad
            disabled={scoringDisabled}
            canUndo={canUndo}
            inningsNumber={activeInnings.inningsNumber}
            onRun={handleRun}
            onExtra={(type) => setExtraModalType(type)}
            onWicket={() => setWicketOpen(true)}
            onUndo={() => undoLastDelivery(match.id)}
            onChangeOvers={
              !isFirstInningsOver && !isMatchComplete
                ? () => setChangeOversOpen(true)
                : undefined
            }
            onChangeBowler={
              !isFirstInningsOver && !isMatchComplete
                ? () => setChangeBowlerOpen(true)
                : undefined
            }
            onCompleteInnings={
              !isFirstInningsOver && !isMatchComplete
                ? () => setConfirmEndInnings(true)
                : undefined
            }
          />
          {state.needsNewBatsman && !isFirstInningsOver && !isMatchComplete && (
            <button
              type="button"
              onClick={() => setNewBatsmanOpen(true)}
              className="mt-3 w-full min-h-[48px] rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add New Batsman to Continue</span>
            </button>
          )}
          {state.needsNewBowler &&
            !state.needsNewBatsman &&
            !isFirstInningsOver &&
            !isMatchComplete && (
              <button
                type="button"
                onClick={() => setChangeBowlerOpen(true)}
                className="mt-3 w-full min-h-[48px] rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#0B1220] text-sm font-bold"
              >
                Select Next Bowler to Continue
              </button>
            )}
        </div>
      </div>

      {/* Bottom Controls: Change Overs & Manual Complete Innings Button */}
      {!isFirstInningsOver && !isMatchComplete && (
        <section className="mt-6 pt-5 border-t border-[#1E2E4A] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setChangeOversOpen(true)}
              className="min-h-[52px] px-4 rounded-xl bg-[#131E33] hover:bg-[#1B2A44] border border-[#263859] text-sm font-semibold text-[#E2E8F0] inline-flex items-center justify-center gap-2 transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#4ADE80]" />
              <span>Change Match Overs (Currently {match.overs})</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmEndInnings(true)}
              className="min-h-[54px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>
                {activeInnings.inningsNumber === 1
                  ? 'Complete First Innings'
                  : 'Complete Match & View Result'}
              </span>
            </button>
          </div>
          <p className="text-center text-xs text-[#94A3B8]">
            Innings never ends automatically. Tap the button above when you are ready to{' '}
            {activeInnings.inningsNumber === 1
              ? 'finish the 1st innings and start the 2nd innings.'
              : 'finish the match and view the final scorecard.'}
          </p>
        </section>
      )}

      {/* Modals */}
      <ExtraRunsModal
        type={extraModalType}
        onClose={() => setExtraModalType(null)}
        onConfirm={handleExtraConfirm}
      />

      <WicketModal
        open={wicketOpen}
        state={state}
        onClose={() => setWicketOpen(false)}
        onConfirm={handleWicketConfirm}
      />

      <NewBatsmanModal
        open={newBatsmanOpen}
        state={state}
        onClose={() => setNewBatsmanOpen(false)}
        onConfirm={(batsmanId, newBatsmanName) => {
          assignNextBatsman(match.id, batsmanId, newBatsmanName);
        }}
      />

      <RenamePlayerModal
        open={Boolean(renameTarget)}
        roleLabel={renameTarget?.roleLabel ?? 'Player'}
        currentName={renameTarget?.currentName ?? ''}
        onClose={() => setRenameTarget(null)}
        onSave={(newName) => {
          if (!renameTarget) return;
          renamePlayerInMatch(
            match.id,
            renameTarget.teamKey,
            renameTarget.playerId,
            newName
          );
        }}
      />

      <SelectBowlerModal
        open={
          (state.needsNewBowler && !state.needsNewBatsman) || changeBowlerOpen
        }
        isEndOfOver={state.needsNewBowler}
        bowlingTeamName={state.bowlingTeamName}
        bowlingPlayers={match[activeInnings.bowlingTeamKey].players}
        state={state}
        onClose={() => setChangeBowlerOpen(false)}
        onSelect={(bowlerId, newBowlerName) => {
          selectNextBowler(
            match.id,
            state.currentOverIndex,
            bowlerId,
            newBowlerName
          );
          setChangeBowlerOpen(false);
        }}
      />

      <ChangeOversModal
        open={changeOversOpen}
        currentOvers={match.overs}
        completedOvers={completedOversCount}
        onClose={() => setChangeOversOpen(false)}
        onSave={(newOvers) => updateMatchOvers(match.id, newOvers)}
      />

      <ConfirmDialog
        open={confirmEndInnings}
        title={
          activeInnings.inningsNumber === 1
            ? 'Complete First Innings?'
            : 'Complete Match?'
        }
        description={
          activeInnings.inningsNumber === 1
            ? `Finish 1st innings at ${state.totalRuns}/${state.wickets} (${state.oversText} ov) and set target ${
                state.totalRuns + 1
              } for ${state.bowlingTeamName}?`
            : `Finish the match at ${state.totalRuns}/${state.wickets} (${state.oversText} ov) and view the final result and scorecard?`
        }
        confirmLabel={
          activeInnings.inningsNumber === 1
            ? 'Complete 1st Innings'
            : 'Complete Match'
        }
        onCancel={() => setConfirmEndInnings(false)}
        onConfirm={() => {
          endCurrentInnings(match.id);
          setConfirmEndInnings(false);
          if (activeInnings.inningsNumber === 1) {
            navigate(`/matches/${match.id}/second-innings`);
          } else {
            navigate(`/matches/${match.id}/result`);
          }
        }}
      />
    </AppShell>
  );
}
