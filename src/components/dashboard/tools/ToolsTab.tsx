'use client';

import { Fragment, useState } from 'react';

import { formatClock } from '@/lib/time';
import type { DashboardMockState } from '@/lib/types';

interface ToolsTabProps {
  state: DashboardMockState;
  selectorDisplayText: string;
  selectorAnimating: boolean;
  selectorHighlightStudentId: string | null;
  selectorPoolSize: number;
  onAtmospherePresetChange: (preset: DashboardMockState['tools']['atmosphere']['preset']) => Promise<void>;
  onAtmosphereToggle: () => Promise<void>;
  onAtmosphereVolumeChange: (value: number) => void;
  onAtmosphereChimeToggle: (enabled: boolean) => void;
  onNoiseToggle: () => Promise<void>;
  onSelectorPick: () => Promise<void>;
  onSelectorReset: () => void;
  onStudentPresenceChange: (studentId: string, present: boolean) => void;
  onTimerPreset: (minutes: number) => void;
  onTimerCustom: (minutes: number) => boolean;
  onTimerToggle: () => void;
  onTimerReset: () => void;
  onTimerLinkChange: (linked: boolean) => void;
}

const timerPresets = [1, 3, 5, 10];

function permissionCopy(permission: DashboardMockState['tools']['noise']['permission'], running: boolean): string {
  if (permission === 'not_requested') {
    return 'Click start to request microphone access.';
  }

  if (permission === 'granted') {
    return running
      ? 'Meter is on. Audio is never stored in this prototype.'
      : 'Meter is off. Click start to resume live monitoring.';
  }

  if (permission === 'denied') {
    return 'Microphone access was denied. Enable permission in browser settings to retry.';
  }

  return 'This browser does not support microphone access for the demo.';
}

export function ToolsTab({
  state,
  selectorDisplayText,
  selectorAnimating,
  selectorHighlightStudentId,
  selectorPoolSize,
  onAtmospherePresetChange,
  onAtmosphereToggle,
  onAtmosphereVolumeChange,
  onAtmosphereChimeToggle,
  onNoiseToggle,
  onSelectorPick,
  onSelectorReset,
  onStudentPresenceChange,
  onTimerPreset,
  onTimerCustom,
  onTimerToggle,
  onTimerReset,
  onTimerLinkChange
}: ToolsTabProps) {
  const [customMinutes, setCustomMinutes] = useState(8);
  const [customError, setCustomError] = useState('');

  const selectedPresetMinutes = timerPresets.find(
    (value) => value * 60 === state.tools.timer.durationSec
  );
  const timerClock = formatClock(state.tools.timer.remainingSec);
  const timerSegments = timerClock.split(':');
  const timerRunning = state.tools.timer.isRunning;
  const timerHasHours = timerSegments.length === 3;

  return (
    <section className="tab-panel" role="tabpanel" aria-label="Classroom tools">
      <div className="tools-grid">
        <article className="card tool-card">
          <div className="card-header-row">
            <h3>Classroom atmosphere</h3>
            <span className="subtle-status">{state.tools.atmosphere.isPlaying ? 'Playing' : 'Stopped'}</span>
          </div>
          <p className="tool-copy">Built-in ambient loops to support reading, writing, and independent work.</p>

          <div className="preset-row">
            {[
              { key: 'soft-rain', label: 'Soft rain' },
              { key: 'brown-noise', label: 'Brown noise' },
              { key: 'library-hum', label: 'Library hum' }
            ].map((preset) => (
              <button
                key={preset.key}
                type="button"
                className={`preset-button ${state.tools.atmosphere.preset === preset.key ? 'is-active' : ''}`}
                onClick={() => void onAtmospherePresetChange(preset.key as DashboardMockState['tools']['atmosphere']['preset'])}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="tool-controls-row">
            <button className="header-primary" type="button" onClick={() => void onAtmosphereToggle()}>
              {state.tools.atmosphere.isPlaying ? 'Pause' : 'Play'}
            </button>
            <label className="range-label" htmlFor="atmosphere-volume">
              Volume
            </label>
            <input
              id="atmosphere-volume"
              type="range"
              min={0}
              max={100}
              value={Math.round(state.tools.atmosphere.volume * 100)}
              onChange={(event) => onAtmosphereVolumeChange(Number(event.target.value) / 100)}
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={state.tools.atmosphere.endChimeEnabled}
              onChange={(event) => onAtmosphereChimeToggle(event.target.checked)}
            />
            <span>Enable end chime</span>
          </label>
        </article>

        <article className="card tool-card">
          <div className="card-header-row">
            <h3>Noise meter</h3>
            <span className="subtle-status">Permission: {state.tools.noise.permission.replace('_', ' ')}</span>
          </div>
          <p className="tool-copy">Realtime microphone level meter. Raw audio is never stored in this prototype.</p>
          <div className="tool-controls-row">
            <button className="header-primary" type="button" onClick={() => void onNoiseToggle()}>
              {state.tools.noise.running ? 'Stop Meter' : 'Start Meter'}
            </button>
            <span className="noise-level-value">{state.tools.noise.level}%</span>
          </div>

          <div
            className="noise-track"
            role="meter"
            aria-label="Noise level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={state.tools.noise.level}
          >
            <div className="noise-fill" style={{ width: `${state.tools.noise.level}%` }} />
          </div>

          <p className="tool-copy">{permissionCopy(state.tools.noise.permission, state.tools.noise.running)}</p>
        </article>

        <article className="card tool-card selector-card">
          <div className="card-header-row">
            <h3>Random student selector</h3>
            <span className="subtle-status">Available: {selectorPoolSize}</span>
          </div>

          <div className={`selector-display ${selectorAnimating ? 'is-animating' : ''}`} aria-live="polite">
            {selectorDisplayText}
          </div>

          <div className="tool-controls-row">
            <button
              className="header-primary"
              type="button"
              disabled={selectorPoolSize === 0 || state.tools.selector.isPicking}
              onClick={() => void onSelectorPick()}
            >
              Pick student
            </button>
            <button className="header-select" type="button" onClick={onSelectorReset}>
              Reset pool
            </button>
          </div>

          <div className="selector-list">
            {state.students.map((student) => (
              <div
                className={`selector-student ${selectorHighlightStudentId === student.id ? 'is-highlighted' : ''}`}
                key={student.id}
              >
                <label>
                  <input
                    type="checkbox"
                    checked={student.present}
                    onChange={(event) => onStudentPresenceChange(student.id, event.target.checked)}
                  />
                  <span>
                    {student.name}
                    {!student.present ? ' (absent)' : ''}
                  </span>
                </label>
                <span className="selector-meta">Picks: {student.picks}</span>
              </div>
            ))}
          </div>
        </article>

        <article className={`card tool-card timer-card ${timerRunning ? 'is-running' : ''}`}>
          <div className="card-header-row">
            <h3>Timer</h3>
            <span className="subtle-status">
              {timerRunning
                ? 'Running'
                : state.tools.timer.remainingSec === 0 && state.tools.timer.lastFinishedAt
                  ? 'Finished'
                  : 'Ready'}
            </span>
          </div>

          {timerRunning ? (
            <div className="timer-running-stage">
              <div className="timer-running-main">
                <div
                  className={`flip-clock ${timerHasHours ? 'is-long' : ''}`}
                  role="timer"
                  aria-label={`Countdown timer ${timerClock}`}
                >
                  {timerSegments.map((segment, segmentIndex) => (
                    <Fragment key={`segment-${segmentIndex}`}>
                      <div className="flip-segment">
                        {segment.split('').map((digit, digitIndex) => (
                          <span className="flip-digit" key={`digit-${segmentIndex}-${digitIndex}-${digit}`}>
                            {digit}
                          </span>
                        ))}
                      </div>
                      {segmentIndex < timerSegments.length - 1 ? (
                        <span className="flip-separator" aria-hidden="true">
                          :
                        </span>
                      ) : null}
                    </Fragment>
                  ))}
                </div>
              </div>

              <div className="timer-running-actions">
                <button className="header-primary" type="button" onClick={onTimerToggle}>
                  Pause
                </button>
                <button className="header-select" type="button" onClick={onTimerReset}>
                  Reset
                </button>
              </div>
            </div>
          ) : (
            <div className="timer-config-stage">
              <div className="timer-display">{timerClock}</div>

              <div className="preset-row">
                {timerPresets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`preset-button ${selectedPresetMinutes === preset ? 'is-active' : ''}`}
                    onClick={() => onTimerPreset(preset)}
                  >
                    {preset === 1 ? `${preset} min` : `${preset} mins`}
                  </button>
                ))}
              </div>

              <div className="custom-time-row">
                <label htmlFor="custom-minutes">Custom minutes</label>
                <input
                  id="custom-minutes"
                  type="number"
                  min={1}
                  max={120}
                  value={customMinutes}
                  onChange={(event) => setCustomMinutes(Number(event.target.value))}
                />
                <button
                  className="header-select"
                  type="button"
                  onClick={() => {
                    const isValid = onTimerCustom(customMinutes);
                    if (!isValid) {
                      setCustomError('Use 1 to 120 minutes');
                      return;
                    }

                    setCustomError('');
                  }}
                >
                  Set
                </button>
              </div>

              {customError ? <p className="tool-copy timer-error">{customError}</p> : null}

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={state.tools.timer.linkedAtmosphere}
                  onChange={(event) => onTimerLinkChange(event.target.checked)}
                />
                <span>On timer end, stop atmosphere and play chime</span>
              </label>

              <div className="tool-controls-row">
                <button className="header-primary" type="button" onClick={onTimerToggle}>
                  Start
                </button>
                <button className="header-select" type="button" onClick={onTimerReset}>
                  Reset
                </button>
              </div>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
