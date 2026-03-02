'use client';

import { useEffect, useState } from 'react';

import type { ClassContext } from '@/lib/types';

interface TopHeaderProps {
  classContext: ClassContext;
  showDateRange: boolean;
}

export function TopHeader({ classContext, showDateRange }: TopHeaderProps) {
  const [showInviteCode, setShowInviteCode] = useState(false);
  const [allowNewStudents, setAllowNewStudents] = useState(true);

  useEffect(() => {
    if (!showInviteCode) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowInviteCode(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showInviteCode]);

  return (
    <>
      <header className="top-header">
        <div className="breadcrumb-row">
          <span className="breadcrumb-arrow" aria-hidden>
            &lt;
          </span>
          <span className="breadcrumb-link">My classes</span>
          <span className="breadcrumb-sep">/</span>
          <span className="breadcrumb-current">{classContext.name}</span>
        </div>
        <div className="header-controls">
          {showDateRange ? (
            <button className="header-select" type="button">
              Entire date range
            </button>
          ) : null}
          <button className="header-primary" type="button" onClick={() => setShowInviteCode(true)}>
            Show invite code
          </button>
          <div className="avatar" aria-hidden>
            AH
          </div>
        </div>
      </header>

      {showInviteCode ? (
        <div className="invite-overlay-scrim" role="presentation" onClick={() => setShowInviteCode(false)}>
          <section
            className="invite-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="invite-overlay-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="invite-overlay-close"
              type="button"
              onClick={() => setShowInviteCode(false)}
            >
              Close
            </button>
            <h2 className="invite-overlay-title" id="invite-overlay-title">
              Enter this code to join {classContext.name}
            </h2>
            <p className="invite-overlay-code">{classContext.inviteCode}</p>
            <div className="invite-overlay-footer">
              <p className="invite-overlay-helper">
                {allowNewStudents ? 'Class unlocked for new joins.' : 'Class locked for new joins.'}
              </p>
              <label className="invite-lock-toggle">
                <input
                  className="invite-lock-checkbox"
                  type="checkbox"
                  checked={allowNewStudents}
                  onChange={(event) => setAllowNewStudents(event.target.checked)}
                />
                <span className="invite-lock-track" aria-hidden>
                  <span className="invite-lock-thumb" />
                </span>
                <span className="invite-lock-label">
                  {allowNewStudents ? 'Class unlocked' : 'Class locked'}
                </span>
              </label>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
