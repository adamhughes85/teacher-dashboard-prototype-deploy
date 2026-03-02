import type { ActiveTab } from '@/lib/types';

interface TabsProps {
  activeTab: ActiveTab;
  onChange: (tab: ActiveTab) => void;
}

export function Tabs({ activeTab, onChange }: TabsProps) {
  return (
    <div className="dashboard-tabs" role="tablist" aria-label="Dashboard views">
      <button
        className={`tab-button ${activeTab === 'overview' ? 'is-active' : ''}`}
        type="button"
        role="tab"
        aria-selected={activeTab === 'overview'}
        onClick={() => onChange('overview')}
      >
        Overview
      </button>
      <button
        className={`tab-button ${activeTab === 'tools' ? 'is-active' : ''}`}
        type="button"
        role="tab"
        aria-selected={activeTab === 'tools'}
        onClick={() => onChange('tools')}
      >
        Classroom tools
      </button>
    </div>
  );
}
