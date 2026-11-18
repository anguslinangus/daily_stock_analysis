import type React from 'react';
import { useId, useState } from 'react';
import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { SkillInfo } from '../../api/agent';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { agentSkillLabel } from '../../locales/featureText';
import { cn } from '../../utils/cn';
import { TemplateFigures } from '../report/DeskPanel';

interface ChatStrategyPickerProps {
  skills: SkillInfo[];
  /** Selected strategy ids in selection order; an empty list means 通用分析. */
  selectedIds: string[];
  max: number;
  onChange: (ids: string[]) => void;
  disabled?: boolean;
  /** Optional control of the phone disclosure (the page collapses it after a send). */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
}

/** Keyboard focus only (`:focus-visible`); a pointer or touch press does not count. */
function isKeyboardFocus(element: HTMLElement): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    return true;
  }
}

/**
 * Chat strategy selector: a labelled multi-select of up to `max` concrete strategies (zero means
 * general analysis). Native checkboxes drawn as neutral squares with a check glyph; below 768px
 * the fieldset collapses behind a 44px disclosure button that names the current selection.
 */
export const ChatStrategyPicker: React.FC<ChatStrategyPickerProps> = ({
  skills,
  selectedIds,
  max,
  onChange,
  disabled = false,
  expanded: controlledExpanded,
  onExpandedChange,
}) => {
  const { language, t } = useUiLanguage();
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const limitId = `${baseId}-limit`;
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState(false);
  const expanded = controlledExpanded ?? uncontrolledExpanded;
  const setExpanded = (next: boolean) => {
    setUncontrolledExpanded(next);
    onExpandedChange?.(next);
  };
  const [describedSkillId, setDescribedSkillId] = useState<string | null>(null);
  // Descriptions follow a hovering pointer or keyboard focus; a tap on a touch screen must not leave one open.
  const canHover = useMediaQuery('(hover: hover) and (pointer: fine)');

  const selectedSet = new Set(selectedIds);
  const limitReached = selectedIds.length >= max;
  // Built-in strategies are labelled by id in the interface language; unknown ids keep the backend text.
  const labelOf = (skill: SkillInfo) => agentSkillLabel(language, skill.id, skill.name, skill.description);
  const selectedNames = selectedIds.map((id) => {
    const skill = skills.find((item) => item.id === id);
    return skill ? labelOf(skill).name : id;
  });
  const summary = selectedNames.length > 0 ? selectedNames.join(t('chat.skillSeparator')) : t('chat.strategy.generalShort');

  const toggle = (skillId: string) => {
    if (selectedSet.has(skillId)) {
      onChange(selectedIds.filter((id) => id !== skillId));
      return;
    }
    if (selectedIds.length < max) {
      onChange([...selectedIds, skillId]);
    }
  };

  return (
    <div className="min-w-0">
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[var(--radius)] border border-input bg-card px-3 text-left text-sm text-foreground transition-colors hover:bg-hover md:hidden"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded(!expanded)}
      >
        <span className="flex min-w-0 items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="shrink-0 font-medium">{t('chat.strategy.legend')}</span>
          <span className="truncate text-xs text-muted-text">{summary}</span>
        </span>
        <ChevronDown
          className={cn('h-4 w-4 shrink-0 text-muted-text transition-transform', expanded && 'rotate-180')}
          aria-hidden="true"
        />
      </button>

      <div
        id={panelId}
        data-testid="chat-skill-picker-panel"
        className={cn(
          expanded ? 'block' : 'hidden',
          'mt-2 max-h-[30dvh] overflow-y-auto md:mt-0 md:block md:max-h-none md:overflow-visible',
        )}
      >
        <fieldset className="min-w-0" disabled={disabled}>
          {/* The phone disclosure already reads 策略, so the legend is only visible from 768px. */}
          <legend className="sr-only md:not-sr-only md:float-left md:mr-3 md:text-xs md:leading-5 md:font-medium md:text-muted-text">
            {t('chat.strategy.legend')}
          </legend>
          <div className="flex min-h-5 flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-xs text-secondary-text" data-testid="chat-strategy-status">
              {selectedIds.length === 0 ? (
                t('chat.strategy.general')
              ) : (
                <TemplateFigures template={t('chat.strategy.count')} params={{ count: selectedIds.length, max }} />
              )}
            </span>
            {selectedIds.length > 0 ? (
              <button
                type="button"
                onClick={() => onChange([])}
                className="min-h-11 rounded-[var(--radius)] px-2 text-xs text-secondary-text underline-offset-2 md:min-h-0 md:px-1 transition-colors hover:text-foreground hover:underline focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {t('chat.strategy.clear')}
              </button>
            ) : null}
            {limitReached ? (
              <span id={limitId} className="text-xs text-muted-text">
                {t('chat.strategy.limit', { max })}
              </span>
            ) : null}
          </div>

          <div className="clear-both mt-2 flex flex-col md:flex-row md:flex-wrap md:gap-x-5 md:gap-y-2">
            {skills.map((skill) => {
              const label = labelOf(skill);
              const checked = selectedSet.has(skill.id);
              const optionDisabled = !checked && limitReached;
              const descriptionId = `${baseId}-desc-${skill.id}`;
              const showDescription = describedSkillId === skill.id && Boolean(label.description);
              const describedBy = [showDescription ? descriptionId : null, optionDisabled ? limitId : null]
                .filter(Boolean)
                .join(' ');
              return (
                <label
                  key={skill.id}
                  className={cn(
                    'group relative flex min-h-11 items-center gap-2 md:min-h-0',
                    optionDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                  )}
                  onMouseEnter={() => {
                    if (canHover) setDescribedSkillId(skill.id);
                  }}
                  onMouseLeave={() => setDescribedSkillId((current) => (current === skill.id ? null : current))}
                >
                  <span className="relative inline-flex h-3.5 w-3.5 shrink-0">
                    <input
                      type="checkbox"
                      name="skills"
                      value={skill.id}
                      checked={checked}
                      disabled={optionDisabled}
                      aria-describedby={describedBy || undefined}
                      onChange={() => toggle(skill.id)}
                      onFocus={(event) => {
                        if (isKeyboardFocus(event.currentTarget)) setDescribedSkillId(skill.id);
                      }}
                      onBlur={() => setDescribedSkillId((current) => (current === skill.id ? null : current))}
                      className="chat-strategy-checkbox"
                    />
                    {checked ? (
                      <Check
                        aria-hidden="true"
                        data-testid="chat-strategy-check"
                        strokeWidth={2}
                        className="pointer-events-none absolute inset-0 m-auto h-2.5 w-2.5 text-background"
                      />
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'text-sm transition-colors',
                      checked ? 'font-medium text-foreground' : 'text-secondary-text group-hover:text-foreground',
                    )}
                  >
                    {label.name}
                  </span>
                  {showDescription ? (
                    <span id={descriptionId} role="tooltip" className="skill-desc-tooltip">
                      <span className="skill-title block">{label.name}</span>
                      <span className="block">{label.description}</span>
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>
    </div>
  );
};
