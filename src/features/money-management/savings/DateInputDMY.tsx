import { useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import { formatDateDDMMYYYY, parseDDMMYYYYToISO } from '../../../services/calculations/savingsAccounting';

export interface AutoSlashDateResult {
  value: string;
  caret: number;
}

/**
 * Format up to 8 raw digit characters into DD/MM/YYYY.
 * When `appendTrailingSlash` is true (typing forward), automatically inserts "/"
 * immediately after 2 day digits and after 2 month digits.
 * Never produces duplicate slashes.
 */
export function formatDigitsAsDMY(rawDigits: string, appendTrailingSlash: boolean): string {
  const digits = rawDigits.replace(/\D/g, '').slice(0, 8);
  if (digits.length === 0) return '';
  if (digits.length < 2) return digits;
  if (digits.length === 2) return appendTrailingSlash ? `${digits}/` : digits;
  if (digits.length < 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  if (digits.length === 4) {
    return appendTrailingSlash
      ? `${digits.slice(0, 2)}/${digits.slice(2, 4)}/`
      : `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
  }
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

/**
 * Given a digit count before the caret, compute the corresponding character index
 * inside a formatted DD/MM/YYYY string.
 */
export function caretIndexForDigitCount(formatted: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i])) {
      seen += 1;
      if (seen === digitCount) {
        return i + 1;
      }
    }
  }
  return formatted.length;
}

/**
 * Pure state transition helper for auto-slash DD/MM/YYYY inputs.
 * Handles forward typing, auto-slash insertion after DD and MM, editing in the middle,
 * backspace/delete across auto-inserted slashes, and pasting (including YYYY-MM-DD).
 */
export function applyAutoSlashDateEdit(
  prevValue: string,
  rawNextValue: string,
  selectionStart: number | null,
  inputType?: string
): AutoSlashDateResult {
  const trimmedRaw = rawNextValue.trim();

  // Support pasting an ISO date (YYYY-MM-DD or YYYY/MM/DD) cleanly
  const isoPaste = /^(\d{4})[-/](\d{2})[-/](\d{2})$/.exec(trimmedRaw);
  if (isoPaste && (inputType === 'insertFromPaste' || rawNextValue.length - prevValue.length > 2)) {
    const formatted = `${isoPaste[3]}/${isoPaste[2]}/${isoPaste[1]}`;
    return { value: formatted, caret: formatted.length };
  }

  const prevDigits = prevValue.replace(/\D/g, '').slice(0, 8);
  let nextDigits = rawNextValue.replace(/\D/g, '').slice(0, 8);

  const safeCursor =
    selectionStart === null || selectionStart === undefined
      ? rawNextValue.length
      : Math.max(0, Math.min(selectionStart, rawNextValue.length));

  const isDeleting =
    inputType === 'deleteContentBackward' ||
    inputType === 'deleteContentForward' ||
    rawNextValue.length < prevValue.length;

  let digitsBeforeCaret = rawNextValue.slice(0, safeCursor).replace(/\D/g, '').length;

  // If the user pressed Backspace on an auto-inserted slash (digits didn't drop),
  // delete the digit immediately before that slash so they never feel stuck.
  if (isDeleting && prevDigits === nextDigits && inputType !== 'deleteContentForward') {
    if (digitsBeforeCaret > 0 && digitsBeforeCaret <= nextDigits.length) {
      nextDigits =
        nextDigits.slice(0, digitsBeforeCaret - 1) + nextDigits.slice(digitsBeforeCaret);
      digitsBeforeCaret -= 1;
    }
  }

  // Only auto-append a trailing slash when inserting forward at/past that boundary.
  const isAtEnd = digitsBeforeCaret >= nextDigits.length;
  const isPasting = inputType === 'insertFromPaste';
  const appendTrailingSlash = !isDeleting && (isAtEnd || isPasting);

  const formatted = formatDigitsAsDMY(nextDigits, appendTrailingSlash);

  let nextCaret = caretIndexForDigitCount(formatted, digitsBeforeCaret);

  // When typing forward at the end and an auto-slash was just inserted after DD or MM,
  // place the cursor right after the slash so the next digit flows naturally.
  if (
    !isDeleting &&
    isAtEnd &&
    (digitsBeforeCaret === 2 || digitsBeforeCaret === 4) &&
    formatted[nextCaret] === '/'
  ) {
    nextCaret += 1;
  }

  // Never allow duplicate or out-of-range caret
  nextCaret = Math.max(0, Math.min(nextCaret, formatted.length));

  return { value: formatted, caret: nextCaret };
}

export interface DateInputDMYProps {
  id: string;
  valueDMY: string;
  onChangeDMY: (val: string) => void;
  ariaLabel: string;
  invalidMessage?: string;
}

/**
 * Reusable DD/MM/YYYY text input with automatic forward-slash insertion,
 * correct cursor management, full paste/edit/delete support, live validation,
 * and an integrated native calendar picker button.
 */
export function DateInputDMY({
  id,
  valueDMY,
  onChangeDMY,
  ariaLabel,
  invalidMessage,
}: DateInputDMYProps) {
  const isoVal = parseDDMMYYYYToISO(valueDMY) ?? '';
  const inputRef = useRef<HTMLInputElement>(null);
  const pickerRef = useRef<HTMLInputElement>(null);
  const [touched, setTouched] = useState(false);

  const trimmed = valueDMY.trim();
  const isComplete = /^\d{2}\/\d{2}\/\d{4}$/.test(trimmed);
  const showInvalid = trimmed.length > 0 && ((isComplete && !isoVal) || (touched && !isoVal));

  const updateWithCaret = (next: AutoSlashDateResult) => {
    onChangeDMY(next.value);
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el && document.activeElement === el) {
        try {
          el.setSelectionRange(next.caret, next.caret);
        } catch {
          // Ignore browsers that disallow selection range on unfocused elements
        }
      }
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputType = (e.nativeEvent as InputEvent | undefined)?.inputType;
    const result = applyAutoSlashDateEdit(
      valueDMY,
      e.target.value,
      e.target.selectionStart,
      inputType
    );
    updateWithCaret(result);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text');
    if (!pasted) return;
    e.preventDefault();
    const el = e.currentTarget;
    const start = el.selectionStart ?? valueDMY.length;
    const end = el.selectionEnd ?? valueDMY.length;
    const trimmedPaste = pasted.trim();

    // Replacing entire field when pasting a full ISO or full DMY date
    const isFullDatePaste =
      /^(\d{4})[-/](\d{2})[-/](\d{2})$/.test(trimmedPaste) ||
      trimmedPaste.replace(/\D/g, '').length >= 8;

    if (isFullDatePaste) {
      const result = applyAutoSlashDateEdit(valueDMY, trimmedPaste, trimmedPaste.length, 'insertFromPaste');
      updateWithCaret(result);
      return;
    }

    const combined = valueDMY.slice(0, start) + pasted + valueDMY.slice(end);
    const result = applyAutoSlashDateEdit(
      valueDMY,
      combined,
      start + pasted.length,
      'insertFromPaste'
    );
    updateWithCaret(result);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow navigation, editing, and clipboard shortcuts
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.key === 'Backspace' ||
      e.key === 'Delete' ||
      e.key === 'Tab' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight' ||
      e.key === 'Home' ||
      e.key === 'End' ||
      e.key === 'Enter' ||
      e.key === 'Escape'
    ) {
      return;
    }

    // Ignore manual slash typing right after an auto-slash (prevents duplicate slashes)
    if (e.key === '/') {
      const pos = e.currentTarget.selectionStart ?? valueDMY.length;
      if (valueDMY[pos - 1] === '/' || valueDMY[pos] === '/') {
        e.preventDefault();
      }
      return;
    }

    // Allow digits only
    if (!/^\d$/.test(e.key)) {
      e.preventDefault();
    }
  };

  return (
    <div className="space-y-1">
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={10}
          placeholder="DD/MM/YYYY"
          value={valueDMY}
          onChange={handleChange}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          onBlur={() => setTouched(true)}
          aria-label={ariaLabel}
          aria-invalid={showInvalid || undefined}
          className={`w-full min-h-[44px] ps-3 pe-11 rounded-xl border bg-white text-sm font-semibold tabular-nums text-[#171717] focus:outline-none focus:ring-2 ${
            showInvalid
              ? 'border-red-400 focus:ring-red-400'
              : 'border-[#C4E2D2] focus:ring-[#087A43]'
          }`}
        />
        <button
          type="button"
          onClick={() => {
            const el = pickerRef.current;
            if (!el) return;
            if (typeof el.showPicker === 'function') {
              el.showPicker();
            } else {
              el.focus();
              el.click();
            }
          }}
          className="absolute end-1.5 min-h-[34px] min-w-[34px] rounded-lg text-[#087A43] hover:bg-[#E8F5EC] flex items-center justify-center cursor-pointer"
          aria-label="Open calendar"
        >
          <Calendar className="w-4 h-4" />
        </button>
        <input
          ref={pickerRef}
          type="date"
          value={isoVal}
          onChange={(e) => {
            if (e.target.value) {
              setTouched(false);
              onChangeDMY(formatDateDDMMYYYY(e.target.value));
            }
          }}
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only pointer-events-none"
        />
      </div>
      {showInvalid && invalidMessage && (
        <p className="text-[11px] font-medium text-red-600">{invalidMessage}</p>
      )}
    </div>
  );
}
