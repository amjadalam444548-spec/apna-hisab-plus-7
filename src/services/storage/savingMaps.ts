/**
 * My Maps (Saving Grid) data model, localStorage persistence, and
 * mixed-amount distribution generator.
 *
 * Strictly isolated under its own localStorage key (`ahp_saving_maps_v1`) so
 * it never modifies the six primary Goals, Business Ledger, or existing balances.
 */

export const SAVING_MAPS_STORAGE_KEY = 'ahp_saving_maps_v1';

export const SAVING_MAP_PRESET_GOALS = [
  'Hajj',
  'Umrah',
  'Gold',
  'Education',
  'Business',
  'Saving Money',
  'Petrol',
  'Dollar',
] as const;

export interface SavingMapCell {
  index: number;
  amount: number;
  paid: boolean;
  paidAt?: number;
}

export interface SavingMap {
  id: string;
  goalName: string;
  targetAmount: number;
  days: number;
  cells: SavingMapCell[];
  completed: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface SavingMapStats {
  totalPaid: number;
  remaining: number;
  progressPercent: number;
  paidCount: number;
  unpaidCount: number;
  allPaid: boolean;
}

/**
 * Generates EXACTLY `days` mixed positive amounts (small + medium + large,
 * small more frequent, large less frequent) whose sum equals `Math.round(targetAmount)`.
 * NEVER divides equally when `days > 1` and `targetAmount` allows variety.
 */
export function generateMixedSavingAmounts(
  targetAmount: number,
  days: number,
  rng: () => number = Math.random
): number[] {
  const total = Math.round(targetAmount);
  const count = Math.floor(days);

  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(count) || count <= 0) {
    return [];
  }
  if (count === 1) {
    return [total];
  }

  // If total is smaller than count, distribute 1s and 0s (edge case safety)
  if (total <= count) {
    const arr = Array.from({ length: count }, (_, i) => (i < total ? 1 : 0));
    return shuffleArray(arr, rng);
  }

  const avg = total / count;

  // Nice human-friendly PKR denominations
  const baseDenoms = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];

  // Determine step size relative to average so tiny targets (e.g. 500 in 10 days) still work cleanly
  const minUnit = avg < 50 ? 1 : avg < 200 ? 10 : 50;

  // Build candidate denominations scaled to target size:
  // include small (down to minUnit), medium (around avg), and large (up to ~3x avg)
  let pool: number[];
  if (avg >= 200) {
    pool = baseDenoms.filter((d) => d >= minUnit && d <= Math.max(avg * 3.5, 1000));
    if (pool.length < 3) {
      pool = [50, 100, 200, 500, 1000, 2000, 5000, 10000];
    }
  } else {
    const raw = [
      minUnit,
      Math.max(minUnit * 2, Math.round(avg * 0.25)),
      Math.max(minUnit * 3, Math.round(avg * 0.5)),
      Math.max(minUnit * 4, Math.round(avg * 0.85)),
      Math.max(minUnit * 5, Math.round(avg * 1.4)),
      Math.max(minUnit * 6, Math.round(avg * 2.2)),
      Math.max(minUnit * 7, Math.round(avg * 3.0)),
    ];
    pool = Array.from(new Set(raw.filter((v) => v > 0 && v < total))).sort((a, b) => a - b);
  }

  // Fallback if pool is somehow tiny
  if (pool.length < 2) {
    pool = [1, Math.max(2, Math.round(avg))];
  }

  // Weighted picker: small amounts appear more often, large amounts less often
  const weights = pool.map((_, idx) => {
    const ratio = idx / Math.max(1, pool.length - 1);
    return Math.pow(1 - ratio * 0.72, 1.4) + 0.12;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  const pickDenom = (): number => {
    let r = rng() * totalWeight;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[0];
  };

  // Start by choosing weighted mixed values
  const values: number[] = Array.from({ length: count }, () => pickDenom());
  let currentSum = values.reduce((a, b) => a + b, 0);

  // If sum is way off from target, blend gently using pool-aligned step adjustments
  const adjustSteps = [...pool].sort((a, b) => b - a);
  const fineSteps = minUnit >= 50 ? [50, 10, 1] : minUnit >= 10 ? [10, 1] : [1];
  const allSteps = Array.from(new Set([...adjustSteps, ...fineSteps])).sort((a, b) => b - a);

  let diff = total - currentSum;
  let guard = 0;
  const maxGuard = count * 80;

  while (diff !== 0 && guard < maxGuard) {
    guard++;
    const idx = Math.floor(rng() * count);

    if (diff > 0) {
      // Increase a cell using the largest step <= diff (preferring smaller cells first sometimes)
      const step = allSteps.find((s) => s <= diff) ?? 1;
      // Keep variance realistic: only raise cells that aren't already huge outliers
      if (values[idx] + step <= Math.max(total - (count - 1), avg * 4.5) || guard > count * 20) {
        values[idx] += step;
        diff -= step;
      }
    } else {
      const needed = -diff;
      const maxReducible = values[idx] - 1;
      if (maxReducible <= 0) continue;
      // Prefer reducing cells larger than minimum denomination
      const step = allSteps.find((s) => s <= Math.min(needed, maxReducible)) ?? 1;
      if (values[idx] > step) {
        values[idx] -= step;
        diff += step;
      }
    }
  }

  // Final deterministic safety pass (guarantees exact sum === total and every cell >= 1)
  if (diff !== 0) {
    if (diff > 0) {
      values[0] += diff;
    } else {
      let rem = -diff;
      for (let i = 0; i < count && rem > 0; i++) {
        const take = Math.min(rem, Math.max(0, values[i] - 1));
        values[i] -= take;
        rem -= take;
      }
    }
  }

  // Snap awkward small remainders onto nice multiples of 50 only if target is divisible by 50
  if (total % 50 === 0 && minUnit === 50) {
    let carry = 0;
    for (let i = 0; i < count; i++) {
      const r = values[i] % 50;
      if (r !== 0) {
        values[i] -= r;
        carry += r;
        if (values[i] < 50) {
          values[i] += 50;
          carry -= 50;
        }
      }
    }
    while (carry >= 50) {
      const idx = Math.floor(rng() * count);
      values[idx] += 50;
      carry -= 50;
    }
    while (carry <= -50) {
      const idx = Math.floor(rng() * count);
      if (values[idx] >= 100) {
        values[idx] -= 50;
        carry += 50;
      }
    }
  }

  // Ensure NOT all values are equal when variety is possible
  const uniqueCount = new Set(values).size;
  if (uniqueCount === 1 && count >= 2 && values[0] >= 2) {
    const delta = values[0] >= 100 && total % 50 === 0 ? 50 : 1;
    values[0] += delta;
    values[1] -= delta;
  }

  return shuffleArray(values, rng);
}

function shuffleArray<T>(input: T[], rng: () => number): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createSavingMap(
  goalName: string,
  targetAmount: number,
  days: number,
  rng: () => number = Math.random
): SavingMap {
  const cleanGoal = goalName.trim() || 'Saving Goal';
  const cleanTarget = Math.max(1, Math.round(targetAmount));
  const cleanDays = Math.max(1, Math.floor(days));
  const amounts = generateMixedSavingAmounts(cleanTarget, cleanDays, rng);
  const now = Date.now();

  return {
    id: `map_${now}_${Math.random().toString(36).slice(2, 7)}`,
    goalName: cleanGoal,
    targetAmount: cleanTarget,
    days: cleanDays,
    cells: amounts.map((amount, index) => ({
      index,
      amount,
      paid: false,
    })),
    completed: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function computeSavingMapStats(map: SavingMap): SavingMapStats {
  let totalPaid = 0;
  let paidCount = 0;
  for (const cell of map.cells) {
    if (cell.paid) {
      totalPaid += cell.amount;
      paidCount++;
    }
  }
  const unpaidCount = Math.max(0, map.cells.length - paidCount);
  const remaining = Math.max(0, map.targetAmount - totalPaid);
  const progressPercent =
    map.targetAmount > 0 ? Math.min(100, Math.round((totalPaid / map.targetAmount) * 100)) : 0;

  return {
    totalPaid,
    remaining,
    progressPercent,
    paidCount,
    unpaidCount,
    allPaid: map.cells.length > 0 && unpaidCount === 0,
  };
}

/** Format PKR amounts neatly with grouping (e.g. 4,00,000 or 5,050) */
export function formatMapAmount(amount: number): string {
  return Math.round(amount).toLocaleString('en-IN');
}

export function loadSavingMaps(): SavingMap[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(SAVING_MAPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavingMap[]) : [];
  } catch {
    return [];
  }
}

export function validateSavingMapsArray(
  raw: unknown
): { valid: boolean; error?: string; normalized?: SavingMap[] } {
  if (!Array.isArray(raw)) {
    return { valid: false, error: 'Invalid backup: savingMaps must be a list.' };
  }
  const seenMapIds = new Set<string>();
  const normalized: SavingMap[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, error: 'Invalid saving map entry detected in backup.' };
    }
    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const goalName = typeof rec.goalName === 'string' ? rec.goalName.trim() : '';
    const targetAmount = Number(rec.targetAmount);
    const days = Number(rec.days);

    if (!id) {
      return { valid: false, error: 'One or more saving maps are missing a valid ID.' };
    }
    if (seenMapIds.has(id)) {
      return { valid: false, error: `Duplicate saving map ID detected in backup: ${id}` };
    }
    seenMapIds.add(id);

    if (!goalName) {
      return { valid: false, error: `Saving map "${id}" is missing a goal name.` };
    }
    if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
      return { valid: false, error: `Saving map "${goalName}" has an invalid target amount.` };
    }
    if (!Number.isInteger(days) || days < 1 || days > 1000) {
      return { valid: false, error: `Saving map "${goalName}" has an invalid number of days.` };
    }
    if (!Array.isArray(rec.cells) || rec.cells.length !== days) {
      return { valid: false, error: `Saving map "${goalName}" cells do not match its day count.` };
    }

    const seenCellIndices = new Set<number>();
    let cellsSum = 0;
    const validCells: SavingMapCell[] = [];

    for (const c of rec.cells) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) {
        return { valid: false, error: `Saving map "${goalName}" contains an invalid cell.` };
      }
      const cell = c as Record<string, unknown>;
      const index = Number(cell.index);
      const amount = Number(cell.amount);
      if (
        !Number.isInteger(index) ||
        index < 0 ||
        index >= days ||
        seenCellIndices.has(index) ||
        !Number.isFinite(amount) ||
        amount < 0 ||
        typeof cell.paid !== 'boolean'
      ) {
        return { valid: false, error: `Saving map "${goalName}" contains invalid cell data.` };
      }
      seenCellIndices.add(index);
      cellsSum += amount;
      const paidAt =
        typeof cell.paidAt === 'number' && Number.isFinite(cell.paidAt) && cell.paidAt >= 0
          ? cell.paidAt
          : undefined;
      validCells.push({
        index,
        amount,
        paid: cell.paid,
        ...(paidAt !== undefined ? { paidAt } : {}),
      });
    }

    if (Math.abs(cellsSum - Math.round(targetAmount)) > 0.01) {
      return {
        valid: false,
        error: `Saving map "${goalName}" cell amounts do not sum to its target amount.`,
      };
    }

    const createdAt =
      typeof rec.createdAt === 'number' && Number.isFinite(rec.createdAt) ? rec.createdAt : Date.now();
    const updatedAt =
      typeof rec.updatedAt === 'number' && Number.isFinite(rec.updatedAt) ? rec.updatedAt : createdAt;

    normalized.push({
      id,
      goalName,
      targetAmount,
      days,
      cells: validCells.sort((a, b) => a.index - b.index),
      completed: Boolean(rec.completed),
      createdAt,
      updatedAt,
    });
  }

  return { valid: true, normalized };
}

export function saveSavingMaps(maps: SavingMap[]): void {
  if (typeof localStorage === 'undefined') {
    throw new Error('Browser LocalStorage is not available. Saving maps could not be stored.');
  }
  try {
    localStorage.setItem(SAVING_MAPS_STORAGE_KEY, JSON.stringify(maps));
  } catch (err) {
    const isQuota =
      err instanceof Error &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.message.toLowerCase().includes('quota'));
    throw new Error(
      isQuota
        ? 'Browser storage is full. Could not save My Maps changes. Export a backup and clear unused data.'
        : 'Failed to save My Maps to browser LocalStorage.'
    );
  }
}
