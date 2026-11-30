import React, { useState, useRef, useEffect } from 'react';
import {
  DownOutlined,
  CheckOutlined,
  GlobalOutlined,
  EnvironmentOutlined
} from '@ant-design/icons';
import './componentsCSS/ScopeSelector.css';

export default function ScopeSelector({
  value = 'todos',
  onChange,
  tenants = [],
  isMobile = false,
  className = ''
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);

  const options = React.useMemo(
    () => [
      {
        value: 'todos',
        label: 'Todas as regionais',
        icon: <GlobalOutlined />
      },
      ...tenants.map(t => ({
        value: t.id,
        label: t.regiao || t.nome,
        icon: <EnvironmentOutlined />
      }))
    ],
    [tenants]
  );

  // Fecha ao clicar fora ou ao pressionar Escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const selectedIdx = Math.max(0, options.findIndex(o => o.value === value));
    optionRefs.current[selectedIdx]?.focus();
  }, [isOpen, options, value]);

  const currentOption = options.find(o => o.value === value) || options[0];

  const handleSelect = (val) => {
    onChange?.(val);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
    }
  };

  const handleListboxKeyDown = (event) => {
    const total = options.length;
    if (!total) return;
    const currentIdx = optionRefs.current.findIndex(el => el === document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % total;
      optionRefs.current[nextIdx]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIdx = currentIdx < 0 ? total - 1 : (currentIdx - 1 + total) % total;
      optionRefs.current[prevIdx]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      optionRefs.current[total - 1]?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      className={`scope-selector-container ${isMobile ? 'is-mobile' : 'is-desktop'} ${className} ${isOpen ? 'is-open' : ''}`}
    >
      <button
        ref={triggerRef}
        type="button"
        className="scope-selector-trigger"
        onClick={() => setIsOpen(prev => !prev)}
        onKeyDown={handleTriggerKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`${currentOption.label} — filtrar por unidade regional`}
      >
        <span className="scope-trigger-icon" aria-hidden="true">
          {currentOption.icon}
        </span>
        <span className="scope-trigger-label">
          {isMobile
            ? (value === 'todos' ? 'Todas' : currentOption.label.replace('Unidade ', ''))
            : currentOption.label}
        </span>
        <DownOutlined aria-hidden="true" className={`scope-trigger-chevron ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div
          className="scope-selector-dropdown"
          role="listbox"
          aria-label="Unidades regionais"
          onKeyDown={handleListboxKeyDown}
        >
          <div className="scope-dropdown-list">
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              return (
                <button
                  ref={(el) => { optionRefs.current[idx] = el; }}
                  type="button"
                  key={opt.value}
                  className={`scope-option-item ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleSelect(opt.value)}
                  role="option"
                  aria-selected={isSelected}
                >
                  <span className="scope-option-icon" aria-hidden="true">{opt.icon}</span>
                  <span className="scope-option-title">{opt.label}</span>
                  {isSelected && (
                    <CheckOutlined className="scope-option-check" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
