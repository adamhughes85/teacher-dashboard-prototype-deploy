'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { OverviewTab } from '@/components/dashboard/overview/OverviewTab';
import { LeftRail } from '@/components/dashboard/shared/LeftRail';
import { Tabs } from '@/components/dashboard/shared/Tabs';
import { TopHeader } from '@/components/dashboard/shared/TopHeader';
import { ToolsTab } from '@/components/dashboard/tools/ToolsTab';
import { useDashboardMockState } from '@/hooks/useDashboardMockState';
import type { ActiveTab, TableMetricView } from '@/lib/types';

export function DashboardPrototype() {
  return (
    <Suspense fallback={null}>
      <DashboardPrototypeContent />
    </Suspense>
  );
}

function DashboardPrototypeContent() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const {
    state,
    selectorDisplayText,
    selectorAnimating,
    selectorHighlightStudentId,
    selectorPoolSize,
    actions: {
      setActiveTab,
      setAtmospherePreset,
      toggleAtmosphere,
      setAtmosphereVolume,
      setAtmosphereChimeEnabled,
      toggleNoiseMeter,
      pickStudent,
      resetSelectorPool,
      setStudentPresence,
      setTimerDuration,
      toggleTimer,
      resetTimer,
      setTimerLinkedAtmosphere
    }
  } = useDashboardMockState();
  const [tableMetricView, setTableMetricView] = useState<TableMetricView>('option1_accuracy');

  const queryView: ActiveTab = searchParams.get('view') === 'tools' ? 'tools' : 'overview';

  useEffect(() => {
    if (state.activeTab !== queryView) {
      setActiveTab(queryView);
    }
  }, [queryView, setActiveTab, state.activeTab]);

  const handleTabChange = useCallback(
    (tab: ActiveTab) => {
      if (tab === state.activeTab) {
        return;
      }

      setActiveTab(tab);
      const nextSearchParams = new URLSearchParams(searchParams.toString());
      nextSearchParams.set('view', tab);
      const nextQuery = nextSearchParams.toString();
      const nextUrl = nextQuery ? `${pathname}?${nextQuery}` : pathname;
      router.replace(nextUrl, { scroll: false });
    },
    [pathname, router, searchParams, setActiveTab, state.activeTab]
  );

  return (
    <div className="app-shell">
      <LeftRail selectedTableMetricView={tableMetricView} onTableMetricViewChange={setTableMetricView} />
      <main className="dashboard-main">
        <TopHeader
          classContext={state.classContext}
          showDateRange={state.activeTab === 'overview'}
        />
        <Tabs activeTab={state.activeTab} onChange={handleTabChange} />

        {state.activeTab === 'overview' ? (
          <OverviewTab
            classContext={state.classContext}
            students={state.students}
            tableMetricView={tableMetricView}
          />
        ) : (
          <ToolsTab
            state={state}
            selectorDisplayText={selectorDisplayText}
            selectorAnimating={selectorAnimating}
            selectorHighlightStudentId={selectorHighlightStudentId}
            selectorPoolSize={selectorPoolSize}
            onAtmospherePresetChange={setAtmospherePreset}
            onAtmosphereToggle={toggleAtmosphere}
            onAtmosphereVolumeChange={setAtmosphereVolume}
            onAtmosphereChimeToggle={setAtmosphereChimeEnabled}
            onNoiseToggle={toggleNoiseMeter}
            onSelectorPick={pickStudent}
            onSelectorReset={resetSelectorPool}
            onStudentPresenceChange={setStudentPresence}
            onTimerPreset={(minutes) => setTimerDuration(minutes * 60, 'preset_change')}
            onTimerCustom={(minutes) => {
              if (!Number.isFinite(minutes) || minutes < 1 || minutes > 120) {
                return false;
              }

              setTimerDuration(minutes * 60, 'custom_duration');
              return true;
            }}
            onTimerToggle={toggleTimer}
            onTimerReset={resetTimer}
            onTimerLinkChange={setTimerLinkedAtmosphere}
          />
        )}
      </main>
    </div>
  );
}
