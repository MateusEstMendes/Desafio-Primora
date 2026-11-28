import React, { useId, useRef } from 'react';
import { m } from 'motion/react';
import { PILL_TRANSITION } from './MotionPrimitives';

/**
 * Controle segmentado executivo com pílula deslizante (substitui Radio.Group do AntD).
 * Mantém a mesma linguagem visual do seletor de período da Visão Executiva.
 */
export default function SegmentedPill({
  options = [],
  value,
  onChange,
  ariaLabel = 'Filtro de visualização',
  size = 'md'
}) {
  const layoutGroupId = useId();
  const buttonRefs = useRef([]);

  const handleKeyDown = (event, currentIndex) => {
    const total = options.length;
    if (!total) return;

    let nextIndex = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % total;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (currentIndex - 1 + total) % total;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = total - 1;
    }

    if (nextIndex !== -1) {
      event.preventDefault();
      const targetOption = options[nextIndex];
      if (targetOption) {
        onChange?.(targetOption.value);
        buttonRefs.current[nextIndex]?.focus();
      }
    }
  };

  const hasActiveMatch = options.some((opt) => opt.value === value);

  return (
    <div
      className={`exec-segmented ${size === 'sm' ? 'exec-segmented--sm' : ''}`}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((opt, idx) => {
        const isActive = value === opt.value;
        const isTabStop = isActive || (!hasActiveMatch && idx === 0);
        return (
          <button
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isTabStop ? 0 : -1}
            className={`exec-segmented-btn ${isActive ? 'is-active' : ''}`}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            {isActive && (
              <m.span
                layoutId={`seg-pill-${layoutGroupId}`}
                className="exec-segmented-pill"
                transition={PILL_TRANSITION}
                aria-hidden="true"
              />
            )}
            <span className="exec-segmented-label">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
