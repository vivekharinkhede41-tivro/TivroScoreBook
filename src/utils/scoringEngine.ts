import {
  BattingStat,
  BowlingStat,
  ComputedInnings,
  Delivery,
  DeliveryDisplay,
  ExtrasBreakdown,
  FallOfWicket,
  InningsData,
  Match,
  MatchResultSummary,
  Player,
  WicketType,
} from '../types/cricket';

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function formatOvers(legalBalls: number): string {
  const completed = Math.floor(legalBalls / 6);
  const rem = legalBalls % 6;
  return `${completed}.${rem}`;
}

export function formatRunRate(runs: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return ((runs * 6) / legalBalls).toFixed(2);
}

export function formatStrikeRate(runs: number, balls: number): string {
  if (balls <= 0) return '0.0';
  return ((runs / balls) * 100).toFixed(1);
}

export function formatEconomy(runsConceded: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return ((runsConceded * 6) / legalBalls).toFixed(2);
}

export const WICKET_TYPE_LABELS: Record<WicketType, string> = {
  bowled: 'Bowled',
  caught: 'Caught',
  lbw: 'LBW',
  runOut: 'Run Out',
  stumped: 'Stumped',
  hitWicket: 'Hit Wicket',
};

function buildDismissalText(
  type: WicketType,
  bowlerName: string,
  fielderName?: string
): string {
  const f = fielderName?.trim();
  switch (type) {
    case 'bowled':
      return `b ${bowlerName}`;
    case 'caught':
      return f ? `c ${f} b ${bowlerName}` : `c & b ${bowlerName}`;
    case 'lbw':
      return `lbw b ${bowlerName}`;
    case 'runOut':
      return f ? `run out (${f})` : 'run out';
    case 'stumped':
      return f ? `st ${f} b ${bowlerName}` : `st b ${bowlerName}`;
    case 'hitWicket':
      return `hit wicket b ${bowlerName}`;
    default:
      return `out b ${bowlerName}`;
  }
}

export function getDeliveryTotals(delivery: Delivery): {
  totalAddedRuns: number;
  bowlerRuns: number;
  batterRuns: number;
  isLegal: boolean;
  countsAsBallFaced: boolean;
  isBowlerWicket: boolean;
  runningRunsForStrike: number;
  label: string;
} {
  if (delivery.kind === 'runs') {
    const r = Math.max(0, delivery.runs);
    return {
      totalAddedRuns: r,
      bowlerRuns: r,
      batterRuns: r,
      isLegal: true,
      countsAsBallFaced: true,
      isBowlerWicket: false,
      runningRunsForStrike: r,
      label: `${r}`,
    };
  }

  if (delivery.kind === 'wide') {
    const extra = Math.max(0, delivery.runs);
    return {
      totalAddedRuns: 1 + extra,
      bowlerRuns: 1 + extra,
      batterRuns: 0,
      isLegal: false,
      countsAsBallFaced: false,
      isBowlerWicket: false,
      runningRunsForStrike: extra,
      label: extra > 0 ? `Wd+${extra}` : 'Wd',
    };
  }

  if (delivery.kind === 'noBall') {
    const r = Math.max(0, delivery.runs);
    const sub = delivery.noBallSubType ?? 'bat';
    const isBat = sub === 'bat';
    return {
      totalAddedRuns: 1 + r,
      bowlerRuns: isBat ? 1 + r : 1,
      batterRuns: isBat ? r : 0,
      isLegal: false,
      countsAsBallFaced: true,
      isBowlerWicket: false,
      runningRunsForStrike: r,
      label:
        r === 0
          ? 'Nb'
          : sub === 'bye'
            ? `Nb+B${r}`
            : sub === 'legBye'
              ? `Nb+Lb${r}`
              : `Nb+${r}`,
    };
  }

  if (delivery.kind === 'bye') {
    const r = Math.max(0, delivery.runs);
    return {
      totalAddedRuns: r,
      bowlerRuns: 0,
      batterRuns: 0,
      isLegal: true,
      countsAsBallFaced: true,
      isBowlerWicket: false,
      runningRunsForStrike: r,
      label: `B${r}`,
    };
  }

  if (delivery.kind === 'legBye') {
    const r = Math.max(0, delivery.runs);
    return {
      totalAddedRuns: r,
      bowlerRuns: 0,
      batterRuns: 0,
      isLegal: true,
      countsAsBallFaced: true,
      isBowlerWicket: false,
      runningRunsForStrike: r,
      label: `Lb${r}`,
    };
  }

  // Wicket delivery
  const wicket = delivery.wicket!;
  const illegal = wicket.onWideOrNoBall ?? 'none';
  const r = Math.max(0, delivery.runs);
  const isBowlerWicket = wicket.type !== 'runOut';

  if (illegal === 'wide') {
    return {
      totalAddedRuns: 1 + r,
      bowlerRuns: 1 + r,
      batterRuns: 0,
      isLegal: false,
      countsAsBallFaced: false,
      isBowlerWicket,
      runningRunsForStrike: r,
      label: r > 0 ? `W+Wd${r}` : 'W+Wd',
    };
  }

  if (illegal === 'noBall') {
    return {
      totalAddedRuns: 1 + r,
      bowlerRuns: 1 + r,
      batterRuns: r,
      isLegal: false,
      countsAsBallFaced: true,
      isBowlerWicket: false, // cannot be bowled/caught/lbw/stumped off a no-ball
      runningRunsForStrike: r,
      label: r > 0 ? `W+Nb${r}` : 'W+Nb',
    };
  }

  return {
    totalAddedRuns: r,
    bowlerRuns: r,
    batterRuns: r,
    isLegal: true,
    countsAsBallFaced: true,
    isBowlerWicket,
    runningRunsForStrike: r,
    label: r > 0 ? `W+${r}` : 'W',
  };
}

export function computeInningsState(
  match: Match,
  innings: InningsData
): ComputedInnings {
  const battingTeam = match[innings.battingTeamKey];
  const bowlingTeam = match[innings.bowlingTeamKey];
  const maxLegalBalls = match.overs * 6;
  const maxWickets = 10;

  const playerMap = new Map<string, Player>();
  for (const p of battingTeam.players) playerMap.set(p.id, p);
  for (const p of bowlingTeam.players) playerMap.set(p.id, p);

  const battingMap = new Map<string, BattingStat>();
  let orderCounter = 0;

  const ensureBatter = (playerId: string): BattingStat => {
    let stat = battingMap.get(playerId);
    if (!stat) {
      stat = {
        playerId,
        playerName: playerMap.get(playerId)?.name ?? 'Player',
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        dismissalText: 'not out',
        batted: true,
        orderIndex: orderCounter++,
      };
      battingMap.set(playerId, stat);
    }
    return stat;
  };

  const bowlingMap = new Map<string, BowlingStat>();
  const ensureBowler = (playerId: string): BowlingStat => {
    let stat = bowlingMap.get(playerId);
    if (!stat) {
      stat = {
        playerId,
        playerName: playerMap.get(playerId)?.name ?? 'Bowler',
        legalBalls: 0,
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        wides: 0,
        noBalls: 0,
      };
      bowlingMap.set(playerId, stat);
    }
    return stat;
  };

  // Initialize openers & opening bowler
  let strikerId = innings.openingBatsman1Id;
  let nonStrikerId = innings.openingBatsman2Id;
  ensureBatter(strikerId);
  ensureBatter(nonStrikerId);
  ensureBowler(innings.openingBowlerId);

  let totalRuns = 0;
  let wickets = 0;
  let legalBalls = 0;
  const extras: ExtrasBreakdown = {
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
    total: 0,
  };
  const fallOfWickets: FallOfWicket[] = [];
  const deliveryDisplays: DeliveryDisplay[] = [];

  let overBowlerRuns = 0;
  let overLegalBalls = 0;
  let overTotalRuns = 0;
  let lastCompletedBowlerId: string | null = null;
  let lastOverDeliveries: DeliveryDisplay[] = [];
  const manualSwaps = new Set(innings.manualStrikeSwaps ?? []);

  // Apply manual swap before delivery 0 if requested
  if (manualSwaps.has(0)) {
    const tmp = strikerId;
    strikerId = nonStrikerId;
    nonStrikerId = tmp;
  }

  for (let i = 0; i < innings.deliveries.length; i++) {
    const delivery = innings.deliveries[i];
    const totals = getDeliveryTotals(delivery);
    const overNumber = Math.floor(legalBalls / 6) + 1;

    const batter = ensureBatter(delivery.strikerId);
    const bowler = ensureBowler(delivery.bowlerId);

    // Team runs
    totalRuns += totals.totalAddedRuns;
    overTotalRuns += totals.totalAddedRuns;
    overBowlerRuns += totals.bowlerRuns;

    // Extras breakdown
    if (delivery.kind === 'wide') {
      extras.wides += totals.totalAddedRuns;
      extras.total += totals.totalAddedRuns;
      bowler.wides += 1;
    } else if (delivery.kind === 'noBall') {
      extras.noBalls += 1;
      extras.total += 1;
      bowler.noBalls += 1;
      if (delivery.noBallSubType === 'bye') {
        extras.byes += delivery.runs;
        extras.total += delivery.runs;
      } else if (delivery.noBallSubType === 'legBye') {
        extras.legByes += delivery.runs;
        extras.total += delivery.runs;
      }
    } else if (delivery.kind === 'bye') {
      extras.byes += delivery.runs;
      extras.total += delivery.runs;
    } else if (delivery.kind === 'legBye') {
      extras.legByes += delivery.runs;
      extras.total += delivery.runs;
    } else if (delivery.kind === 'wicket' && delivery.wicket) {
      if (delivery.wicket.onWideOrNoBall === 'wide') {
        extras.wides += totals.totalAddedRuns;
        extras.total += totals.totalAddedRuns;
        bowler.wides += 1;
      } else if (delivery.wicket.onWideOrNoBall === 'noBall') {
        extras.noBalls += 1;
        extras.total += 1;
        bowler.noBalls += 1;
      }
    }

    // Batter updates
    if (totals.countsAsBallFaced) {
      batter.balls += 1;
    }
    if (totals.batterRuns > 0) {
      batter.runs += totals.batterRuns;
      if (totals.batterRuns === 4) batter.fours += 1;
      if (totals.batterRuns === 6) batter.sixes += 1;
    }

    // Bowler updates
    bowler.runsConceded += totals.bowlerRuns;
    if (totals.isLegal) {
      bowler.legalBalls += 1;
      legalBalls += 1;
      overLegalBalls += 1;
    }

    // Record display item
    const display: DeliveryDisplay = {
      id: delivery.id,
      label: totals.label,
      runsAdded: totals.totalAddedRuns,
      isLegal: totals.isLegal,
      isWicket: delivery.kind === 'wicket',
      isBoundary: totals.batterRuns === 4 || totals.batterRuns === 6,
      isExtra:
        delivery.kind === 'wide' ||
        delivery.kind === 'noBall' ||
        delivery.kind === 'bye' ||
        delivery.kind === 'legBye' ||
        (delivery.kind === 'wicket' &&
          (delivery.wicket?.onWideOrNoBall === 'wide' ||
            delivery.wicket?.onWideOrNoBall === 'noBall')),
      overNumber,
      bowlerName: bowler.playerName,
    };
    deliveryDisplays.push(display);
    lastOverDeliveries.push(display);

    // Odd-run strike rotation
    if (totals.runningRunsForStrike % 2 === 1) {
      const tmp = strikerId;
      strikerId = nonStrikerId;
      nonStrikerId = tmp;
    }

    // Wicket handling
    if (delivery.kind === 'wicket' && delivery.wicket) {
      const w = delivery.wicket;
      const dismissedStat = ensureBatter(w.dismissedPlayerId);
      dismissedStat.isOut = true;
      dismissedStat.dismissalText = buildDismissalText(
        w.type,
        bowler.playerName,
        w.fielderName
      );
      wickets += 1;
      if (totals.isBowlerWicket) {
        bowler.wickets += 1;
      }
      fallOfWickets.push({
        wicketNumber: wickets,
        runs: totalRuns,
        legalBalls,
        playerId: w.dismissedPlayerId,
        playerName: dismissedStat.playerName,
      });

      if (w.newBatsmanId && !battingMap.has(w.newBatsmanId)) {
        ensureBatter(w.newBatsmanId);
        if (strikerId === w.dismissedPlayerId) {
          strikerId = w.newBatsmanId;
        } else if (nonStrikerId === w.dismissedPlayerId) {
          nonStrikerId = w.newBatsmanId;
        }
      } else if (w.newBatsmanId) {
        if (strikerId === w.dismissedPlayerId) {
          strikerId = w.newBatsmanId;
        } else if (nonStrikerId === w.dismissedPlayerId) {
          nonStrikerId = w.newBatsmanId;
        }
      }
    }

    // Over completion
    if (totals.isLegal && overLegalBalls === 6) {
      if (overBowlerRuns === 0) {
        bowler.maidens += 1;
      }
      lastCompletedBowlerId = delivery.bowlerId;
      overBowlerRuns = 0;
      overLegalBalls = 0;
      overTotalRuns = 0;
      lastOverDeliveries = [];

      // Swap strike at end of over
      const tmp = strikerId;
      strikerId = nonStrikerId;
      nonStrikerId = tmp;
    }

    // Optional manual strike swap after delivery i+1
    if (manualSwaps.has(i + 1)) {
      const tmp = strikerId;
      strikerId = nonStrikerId;
      nonStrikerId = tmp;
    }
  }

  // Add batters who did not bat
  const battingStats = Array.from(battingMap.values()).sort(
    (a, b) => a.orderIndex - b.orderIndex
  );
  const battedIds = new Set(battingStats.map((s) => s.playerId));
  const availableNextBatsmen = battingTeam.players.filter(
    (p) => !battedIds.has(p.id)
  );

  const bowlingStats = Array.from(bowlingMap.values()).filter(
    (b) => b.legalBalls > 0 || b.runsConceded > 0 || b.wides > 0 || b.noBalls > 0 || b.playerId === innings.openingBowlerId
  );

  const currentOverIndex = Math.floor(legalBalls / 6);
  const target = innings.target ?? null;
  const isAllOut = wickets >= maxWickets;
  const isOversCompleted = legalBalls >= maxLegalBalls;
  const isTargetChased = target !== null && totalRuns >= target;
  // 1st innings ends only when scorer clicks Complete First Innings (so 17/1 never auto-ends).
  // 2nd innings ends immediately when target is chased, 10 wickets fall, or all overs complete.
  const isEnded =
    innings.inningsNumber === 2
      ? Boolean(
          innings.manuallyEnded ||
            isTargetChased ||
            isAllOut ||
            isOversCompleted
        )
      : Boolean(innings.manuallyEnded);

  const chosenBowlerForCurrentOver = innings.overBowlers?.[currentOverIndex];
  const currentBowlerId =
    chosenBowlerForCurrentOver ??
    (currentOverIndex === 0
      ? innings.openingBowlerId
      : lastCompletedBowlerId ?? innings.openingBowlerId);

  const strikerStat = battingMap.get(strikerId);
  const nonStrikerStat = battingMap.get(nonStrikerId);
  const needsNewBatsman =
    !isEnded &&
    !isAllOut &&
    !isOversCompleted &&
    !isTargetChased &&
    Boolean(strikerStat?.isOut || nonStrikerStat?.isOut);

  const needsNewBowler =
    !isEnded &&
    !isOversCompleted &&
    !isAllOut &&
    !isTargetChased &&
    legalBalls > 0 &&
    legalBalls % 6 === 0 &&
    !chosenBowlerForCurrentOver;

  const ballsRemaining = Math.max(0, maxLegalBalls - legalBalls);
  const runsNeeded = target !== null ? Math.max(0, target - totalRuns) : null;
  const requiredRunRate =
    target !== null && !isTargetChased
      ? ballsRemaining > 0
        ? (((target - totalRuns) * 6) / ballsRemaining).toFixed(2)
        : '0.00'
      : null;

  return {
    battingTeamName: battingTeam.name,
    bowlingTeamName: bowlingTeam.name,
    totalRuns,
    wickets,
    maxWickets,
    legalBalls,
    maxLegalBalls,
    oversText: formatOvers(legalBalls),
    runRate: formatRunRate(totalRuns, legalBalls),
    requiredRunRate,
    runsNeeded,
    ballsRemaining,
    target,
    strikerId,
    nonStrikerId,
    currentBowlerId,
    lastCompletedBowlerId,
    currentOverIndex,
    needsNewBatsman,
    needsNewBowler,
    isAllOut,
    isOversCompleted,
    isTargetChased,
    isEnded,
    battingStats,
    bowlingStats,
    extras,
    fallOfWickets,
    deliveryDisplays,
    currentOverDeliveries: lastOverDeliveries,
    availableNextBatsmen,
    currentOverRuns: overTotalRuns,
  };
}

export function calculateMatchResult(match: Match): MatchResultSummary | null {
  if (!match.firstInnings || !match.secondInnings) return null;
  const first = computeInningsState(match, match.firstInnings);
  const second = computeInningsState(match, match.secondInnings);

  const firstTeamName = match[match.firstInnings.battingTeamKey].name;
  const secondTeamName = match[match.secondInnings.battingTeamKey].name;

  if (second.totalRuns > first.totalRuns) {
    const wicketsLeft = Math.max(1, second.maxWickets - second.wickets);
    const ballsLeft = second.ballsRemaining;
    const wicketWord = wicketsLeft === 1 ? 'wicket' : 'wickets';
    const ballWord = ballsLeft === 1 ? 'ball' : 'balls';
    return {
      winnerTeamKey: match.secondInnings.battingTeamKey,
      winnerName: secondTeamName,
      marginText:
        ballsLeft > 0
          ? `Won by ${wicketsLeft} ${wicketWord} (${ballsLeft} ${ballWord} remaining)`
          : `Won by ${wicketsLeft} ${wicketWord}`,
      headline: `${secondTeamName} won by ${wicketsLeft} ${wicketWord}`,
    };
  }

  if (first.totalRuns > second.totalRuns) {
    const runDiff = first.totalRuns - second.totalRuns;
    const runWord = runDiff === 1 ? 'run' : 'runs';
    return {
      winnerTeamKey: match.firstInnings.battingTeamKey,
      winnerName: firstTeamName,
      marginText: `Won by ${runDiff} ${runWord}`,
      headline: `${firstTeamName} won by ${runDiff} ${runWord}`,
    };
  }

  return {
    winnerTeamKey: 'tie',
    winnerName: 'Match Tied',
    marginText: `Both teams scored ${first.totalRuns} runs`,
    headline: 'Match Tied',
  };
}

export function generateMatchSummaryText(
  match: Match,
  tournamentName?: string
): string {
  const lines: string[] = [];
  if (tournamentName) lines.push(`${tournamentName} · Match #${match.matchNumber}`);
  else lines.push(`Match #${match.matchNumber}`);
  lines.push(`${match.teamA.name} vs ${match.teamB.name} (${match.overs} Overs)`);
  lines.push('---');

  if (match.firstInnings) {
    const s1 = computeInningsState(match, match.firstInnings);
    lines.push(
      `1st Inn: ${s1.battingTeamName} ${s1.totalRuns}/${s1.wickets} (${s1.oversText} ov)`
    );
  }
  if (match.secondInnings) {
    const s2 = computeInningsState(match, match.secondInnings);
    lines.push(
      `2nd Inn: ${s2.battingTeamName} ${s2.totalRuns}/${s2.wickets} (${s2.oversText} ov)`
    );
  }

  const res = calculateMatchResult(match);
  if (res) {
    lines.push(`Result: ${res.winnerName} - ${res.marginText}`);
  }
  lines.push('Scored with TIVRO Scorebook');
  return lines.join('\n');
}
