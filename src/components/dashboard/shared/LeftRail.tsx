import type { TableMetricView } from '@/lib/types';

interface LeftRailProps {
  selectedTableMetricView: TableMetricView;
  onTableMetricViewChange: (view: TableMetricView) => void;
}

const TABLE_VIEW_OPTIONS: Array<{ id: TableMetricView; label: string; short: string }> = [
  { id: 'option1_accuracy', label: 'Option 1: Accuracy', short: 'O1' },
  { id: 'option2_recent_quiz', label: 'Option 2: Recent quiz', short: 'O2' },
  { id: 'option3_accuracy_and_recent_quiz', label: 'Option 3: Accuracy + Recent quiz', short: 'O3' },
  { id: 'option4_percentile', label: 'Option 4: Class percentile', short: 'O4' }
];

export function LeftRail({ selectedTableMetricView, onTableMetricViewChange }: LeftRailProps) {
  return (
    <aside className="left-rail" aria-label="Primary navigation">
      <div className="rail-top">
        <div className="brand-mark">TF</div>
        <button className="rail-nav-button is-active" type="button">
          C
        </button>
        <div className="rail-view-group" role="group" aria-label="Table visualization options">
          {TABLE_VIEW_OPTIONS.map((option) => (
            <button
              key={option.id}
              className={`rail-view-button ${selectedTableMetricView === option.id ? 'is-active' : ''}`}
              type="button"
              title={option.label}
              aria-label={option.label}
              onClick={() => onTableMetricViewChange(option.id)}
            >
              {option.short}
            </button>
          ))}
        </div>
      </div>
      <div className="rail-bottom">
        <button className="rail-icon" type="button" aria-label="Language">
          A
        </button>
        <button className="rail-icon" type="button" aria-label="Media">
          M
        </button>
        <button className="rail-icon" type="button" aria-label="Logout">
          L
        </button>
      </div>
    </aside>
  );
}
