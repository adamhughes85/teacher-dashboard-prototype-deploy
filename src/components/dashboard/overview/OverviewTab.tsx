'use client';

import { useEffect, useMemo, useState } from 'react';

import type { ClassContext, Student, StudentStudyStatus, TableMetricView } from '@/lib/types';

interface OverviewTabProps {
  classContext: ClassContext;
  students: Student[];
  tableMetricView: TableMetricView;
}

type AddiActionStatus = 'todo' | 'seen';
type SortDirection = 'asc' | 'desc';
type StudentSortKey =
  | 'name'
  | 'studyStatus'
  | 'level'
  | 'lastCompleted'
  | 'lessons'
  | 'overallAccuracy'
  | 'recentQuiz'
  | 'classPercentile'
  | 'studyTime'
  | 'lastSeen';
type StudentSortState = { key: StudentSortKey; direction: SortDirection };
type AccuracyChartMode = 'all' | 'skills';
type MetricColumnKey = 'overallAccuracy' | 'recentQuiz' | 'classPercentile';
interface MetricColumn {
  key: MetricColumnKey;
  label: string;
}

interface AddiAction {
  id: string;
  title: string;
  copy: string;
  tone: 'warning' | 'success' | 'encourage' | 'celebrate';
  status: AddiActionStatus;
}

const INITIAL_ADDI_ACTIONS: AddiAction[] = [
  {
    id: 'addi-1',
    title: 'Pedro Henrique Silva has a low study pace.',
    copy: 'Check if the content is currently too difficult and adjust support if needed.',
    tone: 'warning',
    status: 'todo'
  },
  {
    id: 'addi-2',
    title: 'Giovana Mendes is 1 lesson from earning a certificate.',
    copy: 'A quick encouragement can help them finish this week with momentum.',
    tone: 'encourage',
    status: 'todo'
  },
  {
    id: 'addi-3',
    title: 'Daniela Araujo completed level 4.',
    copy: 'Celebrate this milestone to reinforce consistent progress.',
    tone: 'celebrate',
    status: 'todo'
  },
  {
    id: 'addi-4',
    title: 'Marcos Vinicius has not completed an activity recently.',
    copy: 'Reach out to identify blockers and re-engage their study routine.',
    tone: 'warning',
    status: 'todo'
  },
  {
    id: 'addi-5',
    title: 'Ana Clara Bezerra improved her study pace this week.',
    copy: 'The recent support appears effective. Keep this learning path active.',
    tone: 'success',
    status: 'todo'
  }
];

const CLASS_INSIGHT_BUCKETS = [
  { key: 'units6plus', label: '6+ units' },
  { key: 'units5', label: '5 units' },
  { key: 'units4', label: '4 units' },
  { key: 'units3', label: '3 units' },
  { key: 'units2', label: '2 units' },
  { key: 'units1', label: '1 unit' },
  { key: 'under1Unit', label: '< 1 unit' },
  { key: 'under1Lesson', label: '< 1 lesson' }
] as const;

type ClassInsightBucketKey = (typeof CLASS_INSIGHT_BUCKETS)[number]['key'];
const LESSONS_PER_UNIT = 4;

function buildWeeklyDateRangeLabels(startDateIso: string, numberOfWeeks: number): string[] {
  const labels: string[] = [];
  const baseDate = new Date(startDateIso);

  for (let weekIndex = 0; weekIndex < numberOfWeeks; weekIndex += 1) {
    const rangeStart = new Date(baseDate);
    rangeStart.setDate(baseDate.getDate() + (weekIndex * 7));

    const rangeEnd = new Date(rangeStart);
    rangeEnd.setDate(rangeStart.getDate() + 6);

    const startMonth = rangeStart.toLocaleString('en-US', { month: 'short' });
    const endMonth = rangeEnd.toLocaleString('en-US', { month: 'short' });
    const startDay = rangeStart.getDate();
    const endDay = rangeEnd.getDate();

    if (startMonth === endMonth) {
      labels.push(`${startMonth} ${startDay}-${endDay}`);
    } else {
      labels.push(`${startMonth} ${startDay}-${endMonth} ${endDay}`);
    }
  }

  return labels;
}

const STUDENT_EFFORT_DATE_LABELS = buildWeeklyDateRangeLabels('2026-02-01T00:00:00', 7);
const ACCURACY_SKILL_SERIES: Array<{ key: keyof Student['weeklyAccuracyBySkill']; label: string; className: string }> = [
  { key: 'reading', label: 'Reading', className: 'reading' },
  { key: 'listening', label: 'Listening', className: 'listening' },
  { key: 'writing', label: 'Writing', className: 'writing' },
  { key: 'grammar', label: 'Grammar', className: 'grammar' },
  { key: 'vocabulary', label: 'Vocabulary', className: 'vocabulary' }
];

function statusMetadata(status: StudentStudyStatus): { label: string; className: string } {
  if (status === 'falling') {
    return { label: 'FALLING BEHIND', className: 'falling' };
  }

  if (status === 'track') {
    return { label: 'ON TRACK', className: 'track' };
  }

  return { label: 'HIGH PERFORMER', className: 'high' };
}

function formatClassStartDate(isoDate: string): string {
  const parsedDate = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) {
    return isoDate;
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(parsedDate);
}

function resolvedCompletedUnits(student: Student): number {
  const numericLevel = Number(student.level);
  if (Number.isFinite(numericLevel) && numericLevel > 0) {
    return Math.max(0, Math.floor(numericLevel) - 1);
  }

  const unitMatch = student.lastCompleted.match(/Unit\s+(\d+)/i);
  if (unitMatch) {
    return Math.max(0, Number(unitMatch[1]) - 1);
  }

  return 0;
}

function formatPercent(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatAccuracyPercent(value: number): string {
  if (!Number.isFinite(value)) {
    return '0%';
  }

  const clamped = Math.max(0, Math.min(1, value));
  return `${Math.round(clamped * 100)}%`;
}

function formatLessonQuizAccuracy(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return 'N/A';
  }

  const clamped = Math.max(0, Math.min(1, value));
  return `${Math.round(clamped * 100)}%`;
}

function mostRecentQuizScore(student: Student): number | null {
  for (let index = student.lessonQuizAccuracy.length - 1; index >= 0; index -= 1) {
    const score = student.lessonQuizAccuracy[index];
    if (score !== null && Number.isFinite(score)) {
      return score;
    }
  }

  return null;
}

function resolveMetricColumns(tableMetricView: TableMetricView): MetricColumn[] {
  if (tableMetricView === 'option2_recent_quiz') {
    return [{ key: 'recentQuiz', label: 'Recent quiz' }];
  }

  if (tableMetricView === 'option3_accuracy_and_recent_quiz') {
    return [
      { key: 'overallAccuracy', label: 'Accuracy' },
      { key: 'recentQuiz', label: 'Recent quiz' }
    ];
  }

  if (tableMetricView === 'option4_percentile') {
    return [{ key: 'classPercentile', label: 'Accuracy' }];
  }

  return [{ key: 'overallAccuracy', label: 'Accuracy' }];
}

function groupQuizScoresByUnit(
  lessonQuizAccuracy: Array<number | null>
): Array<{ unitNumber: number; lessons: Array<{ lessonNumber: number; score: number | null }> }> {
  const unitCount = Math.max(1, Math.ceil(lessonQuizAccuracy.length / LESSONS_PER_UNIT));
  return Array.from({ length: unitCount }, (_, unitIndex) => {
    const unitNumber = unitIndex + 1;
    const lessons = Array.from({ length: LESSONS_PER_UNIT }, (_, lessonIndex) => {
      const lessonNumber = lessonIndex + 1;
      const sourceIndex = (unitIndex * LESSONS_PER_UNIT) + lessonIndex;
      const score = sourceIndex < lessonQuizAccuracy.length ? lessonQuizAccuracy[sourceIndex] : null;
      return { lessonNumber, score };
    });

    return { unitNumber, lessons };
  });
}

function buildWeeklyLessonsSeries(totalLessons: number): number[] {
  const sanitizedLessons = Math.max(0, Math.round(totalLessons));
  if (sanitizedLessons === 0) {
    return STUDENT_EFFORT_DATE_LABELS.map(() => 0);
  }

  const weightedTemplate = [0.06, 0.08, 0.1, 0.14, 0.18, 0.21, 0.23];
  const raw = weightedTemplate.map((weight) => weight * sanitizedLessons);
  const baseValues = raw.map((value) => Math.floor(value));
  let remainder = sanitizedLessons - baseValues.reduce((sum, value) => sum + value, 0);

  const rankedRemainders = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);

  let cursor = 0;
  while (remainder > 0) {
    const target = rankedRemainders[cursor % rankedRemainders.length];
    baseValues[target.index] += 1;
    remainder -= 1;
    cursor += 1;
  }

  return baseValues;
}

function buildLinePath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) {
    return '';
  }

  return points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(' ');
}

function parseStudyStatusRank(status: StudentStudyStatus): number {
  if (status === 'falling') {
    return 0;
  }

  if (status === 'track') {
    return 1;
  }

  return 2;
}

function parseLastCompletedRank(lastCompleted: string): number {
  const match = lastCompleted.match(/Unit\s+(\d+)\s*-\s*Lesson\s+(\d+)/i);
  if (!match) {
    return -1;
  }

  const unit = Number(match[1]);
  const lesson = Number(match[2]);

  if (!Number.isFinite(unit) || !Number.isFinite(lesson)) {
    return -1;
  }

  return (unit * 100) + lesson;
}

function parseStudyTimeMinutes(studyTime: string): number {
  const match = studyTime.match(/(\d+)h\s+(\d+)m/i);
  if (!match) {
    return 0;
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return 0;
  }

  return (hours * 60) + minutes;
}

function parseLastSeenHours(lastSeen: string): number {
  const normalized = lastSeen.trim().toLowerCase();

  if (normalized === 'today') {
    return 0;
  }

  const amountMatch = normalized.match(/^(\d+)\s+(hour|hours|day|days|week|weeks)$/);
  if (!amountMatch) {
    return Number.POSITIVE_INFINITY;
  }

  const amount = Number(amountMatch[1]);
  const unit = amountMatch[2];

  if (!Number.isFinite(amount)) {
    return Number.POSITIVE_INFINITY;
  }

  if (unit.startsWith('hour')) {
    return amount;
  }

  if (unit.startsWith('day')) {
    return amount * 24;
  }

  return amount * 24 * 7;
}

function buildChartPoints(
  values: number[],
  margin: { top: number; right: number; bottom: number; left: number },
  chartWidth: number,
  chartHeight: number,
  minValue: number,
  maxValue: number
): Array<{ x: number; y: number; value: number }> {
  if (values.length === 0) {
    return [];
  }

  const innerWidth = chartWidth - margin.left - margin.right;
  const innerHeight = chartHeight - margin.top - margin.bottom;
  const denominator = Math.max(1, values.length - 1);
  const range = Math.max(0.0001, maxValue - minValue);

  return values.map((value, index) => {
    const normalized = (value - minValue) / range;
    const x = margin.left + (index / denominator) * innerWidth;
    const y = margin.top + (1 - normalized) * innerHeight;
    return { x, y, value };
  });
}

function formatAccuracyTickLabel(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function OverviewTab({ classContext, students, tableMetricView }: OverviewTabProps) {
  const [selectedAddiTab, setSelectedAddiTab] = useState<AddiActionStatus>('todo');
  const [addiActions, setAddiActions] = useState<AddiAction[]>(INITIAL_ADDI_ACTIONS);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [accuracyChartMode, setAccuracyChartMode] = useState<AccuracyChartMode>('all');
  const [studentSort, setStudentSort] = useState<StudentSortState>({
    key: 'name',
    direction: 'asc'
  });

  const classStartDate = useMemo(
    () => formatClassStartDate(classContext.startDate),
    [classContext.startDate]
  );

  const selectedStudent = useMemo(
    () => students.find((student) => student.id === selectedStudentId) ?? null,
    [selectedStudentId, students]
  );

  const statusCounts = useMemo(
    () =>
      students.reduce(
        (accumulator, student) => {
          if (student.studyStatus === 'high') {
            accumulator.high += 1;
          } else if (student.studyStatus === 'track') {
            accumulator.track += 1;
          } else {
            accumulator.falling += 1;
          }

          return accumulator;
        },
        { high: 0, track: 0, falling: 0 }
      ),
    [students]
  );

  const todoActions = useMemo(
    () => addiActions.filter((action) => action.status === 'todo'),
    [addiActions]
  );
  const seenActions = useMemo(
    () => addiActions.filter((action) => action.status === 'seen'),
    [addiActions]
  );
  const visibleAddiActions = selectedAddiTab === 'todo' ? todoActions : seenActions;

  const classInsightDistribution = useMemo(() => {
    const counts: Record<ClassInsightBucketKey, number> = {
      units6plus: 0,
      units5: 0,
      units4: 0,
      units3: 0,
      units2: 0,
      units1: 0,
      under1Unit: 0,
      under1Lesson: 0
    };

    students.forEach((student) => {
      if (student.lessons <= 0) {
        counts.under1Lesson += 1;
        return;
      }

      const completedUnits = resolvedCompletedUnits(student);
      if (completedUnits >= 6) {
        counts.units6plus += 1;
      } else if (completedUnits === 5) {
        counts.units5 += 1;
      } else if (completedUnits === 4) {
        counts.units4 += 1;
      } else if (completedUnits === 3) {
        counts.units3 += 1;
      } else if (completedUnits === 2) {
        counts.units2 += 1;
      } else if (completedUnits === 1) {
        counts.units1 += 1;
      } else {
        counts.under1Unit += 1;
      }
    });

    const denominator = students.length || 1;
    return CLASS_INSIGHT_BUCKETS.map((bucket) => {
      const value = (counts[bucket.key] / denominator) * 100;
      return {
        label: bucket.label,
        percentage: Math.round(value * 10) / 10
      };
    });
  }, [students]);

  useEffect(() => {
    if (!selectedStudent) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedStudentId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedStudent]);

  const moveAddiActionToSeen = (actionId: string) => {
    setAddiActions((previousActions) =>
      previousActions.map((action) =>
        action.id === actionId && action.status === 'todo' ? { ...action, status: 'seen' } : action
      )
    );
  };

  const selectedStudentStatus = selectedStudent ? statusMetadata(selectedStudent.studyStatus) : null;
  const selectedStudentProgressPercent = selectedStudent
    ? Math.max(6, Math.min(100, Math.round((selectedStudent.lessons / 18) * 100)))
    : 0;
  const studentEffortSeries = useMemo(
    () => buildWeeklyLessonsSeries(selectedStudent?.lessons ?? 0),
    [selectedStudent]
  );
  const groupedQuizScores = useMemo(
    () => groupQuizScoresByUnit(selectedStudent?.lessonQuizAccuracy ?? []),
    [selectedStudent]
  );
  const selectedStudentAccuracyAll = useMemo(
    () => selectedStudent?.weeklyAccuracyAll ?? [],
    [selectedStudent]
  );
  const selectedStudentSkillAccuracy = useMemo(
    () =>
      ACCURACY_SKILL_SERIES.map((skill) => ({
        ...skill,
        values: selectedStudent ? selectedStudent.weeklyAccuracyBySkill[skill.key] : []
      })),
    [selectedStudent]
  );
  const metricColumns = useMemo(() => resolveMetricColumns(tableMetricView), [tableMetricView]);
  const recentQuizByStudentId = useMemo(
    () => new Map(students.map((student) => [student.id, mostRecentQuizScore(student)])),
    [students]
  );
  const percentileBandByStudentId = useMemo(() => {
    const sortedByAccuracy = [...students].sort(
      (studentA, studentB) =>
        studentB.overallAccuracy - studentA.overallAccuracy ||
        studentA.name.localeCompare(studentB.name, 'en', { sensitivity: 'base' })
    );

    const totalStudents = sortedByAccuracy.length || 1;
    return new Map(
      sortedByAccuracy.map((student, index) => {
        const topPercent = Math.ceil(((index + 1) / totalStudents) * 100);
        if (topPercent <= 20) {
          return [student.id, { label: 'Top 20% in class', rank: 0 }];
        }

        if (topPercent <= 40) {
          return [student.id, { label: 'Top 40% in class', rank: 1 }];
        }

        if (topPercent <= 50) {
          return [student.id, { label: 'Top 50% in class', rank: 2 }];
        }

        return [student.id, { label: 'Lower 50% in class', rank: 3 }];
      })
    );
  }, [students]);

  useEffect(() => {
    const alwaysVisibleSortKeys: StudentSortKey[] = [
      'name',
      'studyStatus',
      'level',
      'lastCompleted',
      'lessons',
      'studyTime',
      'lastSeen'
    ];
    const visibleSortKeys = new Set<StudentSortKey>([
      ...alwaysVisibleSortKeys,
      ...metricColumns.map((column) => column.key)
    ]);

    if (!visibleSortKeys.has(studentSort.key)) {
      setStudentSort({ key: 'name', direction: 'asc' });
    }
  }, [metricColumns, studentSort.key]);

  useEffect(() => {
    if (selectedStudentId) {
      setAccuracyChartMode('all');
    }
  }, [selectedStudentId]);

  const sortedStudents = useMemo(() => {
    const directionMultiplier = studentSort.direction === 'asc' ? 1 : -1;
    const sorted = [...students].sort((studentA, studentB) => {
      let comparison = 0;

      if (studentSort.key === 'name') {
        comparison = studentA.name.localeCompare(studentB.name, 'en', { sensitivity: 'base' });
      } else if (studentSort.key === 'studyStatus') {
        comparison = parseStudyStatusRank(studentA.studyStatus) - parseStudyStatusRank(studentB.studyStatus);
      } else if (studentSort.key === 'level') {
        comparison = Number(studentA.level) - Number(studentB.level);
      } else if (studentSort.key === 'lastCompleted') {
        comparison = parseLastCompletedRank(studentA.lastCompleted) - parseLastCompletedRank(studentB.lastCompleted);
      } else if (studentSort.key === 'lessons') {
        comparison = studentA.lessons - studentB.lessons;
      } else if (studentSort.key === 'overallAccuracy') {
        comparison = studentA.overallAccuracy - studentB.overallAccuracy;
      } else if (studentSort.key === 'recentQuiz') {
        const recentQuizA = recentQuizByStudentId.get(studentA.id) ?? null;
        const recentQuizB = recentQuizByStudentId.get(studentB.id) ?? null;
        comparison = (recentQuizA ?? -1) - (recentQuizB ?? -1);
      } else if (studentSort.key === 'classPercentile') {
        const percentileRankA = percentileBandByStudentId.get(studentA.id)?.rank ?? Number.POSITIVE_INFINITY;
        const percentileRankB = percentileBandByStudentId.get(studentB.id)?.rank ?? Number.POSITIVE_INFINITY;
        comparison = percentileRankA - percentileRankB;
      } else if (studentSort.key === 'studyTime') {
        comparison = parseStudyTimeMinutes(studentA.studyTime) - parseStudyTimeMinutes(studentB.studyTime);
      } else if (studentSort.key === 'lastSeen') {
        comparison = parseLastSeenHours(studentA.lastSeen) - parseLastSeenHours(studentB.lastSeen);
      }

      if (comparison === 0) {
        return studentA.name.localeCompare(studentB.name, 'en', { sensitivity: 'base' });
      }

      return comparison * directionMultiplier;
    });

    return sorted;
  }, [percentileBandByStudentId, recentQuizByStudentId, studentSort, students]);

  const handleSort = (key: StudentSortKey) => {
    setStudentSort((currentSort) => {
      if (currentSort.key !== key) {
        return { key, direction: 'asc' };
      }

      return {
        key,
        direction: currentSort.direction === 'asc' ? 'desc' : 'asc'
      };
    });
  };

  const resolveAriaSort = (key: StudentSortKey): 'ascending' | 'descending' | 'none' => {
    if (studentSort.key !== key) {
      return 'none';
    }

    return studentSort.direction === 'asc' ? 'ascending' : 'descending';
  };

  return (
    <section className="tab-panel" role="tabpanel" aria-label="Overview">
      <div className="overview-grid-top">
        <article className="card class-card">
          <div className="class-chip">{classContext.name}</div>
          <dl className="class-details">
            <div className="class-detail-row">
              <dt>Subject:</dt>
              <dd>{classContext.subject}</dd>
            </div>
            <div className="class-detail-row">
              <dt>Start date:</dt>
              <dd>{classStartDate}</dd>
            </div>
            <div className="class-detail-row">
              <dt>Students:</dt>
              <dd>{students.length}</dd>
            </div>
            <div className="class-detail-row">
              <dt>Grade:</dt>
              <dd>{classContext.grade}</dd>
            </div>
          </dl>
          <button className="outline-inverse" type="button">
            Edit class
          </button>
        </article>

        <article className="card status-card">
          <h2>Student study status</h2>
          <div className="status-content">
            <div className="donut-wrap" aria-hidden>
              <div className="donut-chart" />
            </div>
            <ul className="legend-list">
              <li>
                <span className="legend-dot high" />
                {statusCounts.high} High performers
              </li>
              <li>
                <span className="legend-dot track" />
                {statusCounts.track} On-track
              </li>
              <li>
                <span className="legend-dot behind" />
                {statusCounts.falling} Falling behind
              </li>
              <li>
                <span className="legend-dot inactive" />0 Inactive
              </li>
            </ul>
          </div>
        </article>
      </div>

      <div className="overview-grid-middle">
        <article className="card insights-card">
          <div className="card-header-row">
            <h2>Class insights</h2>
            <button className="header-select" type="button">
              Improvement
            </button>
          </div>
          <div className="insight-bars">
            {classInsightDistribution.map((bucket) => (
              <div className="insight-row" key={bucket.label}>
                <span>{bucket.label}</span>
                <div className="track">
                  <div className="bar" style={{ width: `${bucket.percentage}%` }} />
                </div>
                <strong>{formatPercent(bucket.percentage)}%</strong>
              </div>
            ))}
          </div>
        </article>

        <article className="card addi-card">
          <div className="card-header-row">
            <h2>Addi&apos;s actions</h2>
            <div className="addi-filters">
              <button
                className={`header-pill ${selectedAddiTab === 'todo' ? 'is-active' : ''}`}
                type="button"
                onClick={() => setSelectedAddiTab('todo')}
              >
                {todoActions.length} To-do
              </button>
              <button
                className={`header-pill ${selectedAddiTab === 'seen' ? 'is-active' : ''}`}
                type="button"
                onClick={() => setSelectedAddiTab('seen')}
              >
                {seenActions.length} Seen
              </button>
            </div>
          </div>
          <div className="addi-list">
            {visibleAddiActions.length > 0 ? (
              visibleAddiActions.map((action) =>
                action.status === 'todo' ? (
                  <button
                    key={action.id}
                    className={`addi-item addi-item-button tone-${action.tone}`}
                    type="button"
                    onClick={() => moveAddiActionToSeen(action.id)}
                  >
                    <span className={`addi-icon tone-${action.tone}`} aria-hidden>
                      <span className="addi-icon-dot" />
                    </span>
                    <span className="addi-main">
                      <p className="addi-title">{action.title}</p>
                      <p className="addi-copy">{action.copy}</p>
                    </span>
                    <span className="addi-action-indicator" aria-hidden />
                  </button>
                ) : (
                  <article key={action.id} className={`addi-item is-seen tone-${action.tone}`}>
                    <span className={`addi-icon tone-${action.tone}`} aria-hidden>
                      <span className="addi-icon-dot" />
                    </span>
                    <span className="addi-main">
                      <p className="addi-title">{action.title}</p>
                      <p className="addi-copy">{action.copy}</p>
                    </span>
                    <span className="addi-action-indicator is-seen" aria-hidden />
                  </article>
                )
              )
            ) : (
              <p className="addi-empty">
                {selectedAddiTab === 'todo'
                  ? 'No pending actions right now.'
                  : 'Seen actions from this week will appear here.'}
              </p>
            )}
          </div>
        </article>
      </div>

      <article className="card student-table-card">
        <table className="student-table" aria-label="Student list">
          <thead>
            <tr>
              <th aria-sort={resolveAriaSort('name')}>
                <button className="table-sort-button" type="button" onClick={() => handleSort('name')}>
                  Student name
                </button>
              </th>
              <th aria-sort={resolveAriaSort('studyStatus')}>
                <button className="table-sort-button" type="button" onClick={() => handleSort('studyStatus')}>
                  Study status
                </button>
              </th>
              <th aria-sort={resolveAriaSort('level')}>
                <button className="table-sort-button" type="button" onClick={() => handleSort('level')}>
                  Level
                </button>
              </th>
              <th aria-sort={resolveAriaSort('lastCompleted')}>
                <button className="table-sort-button" type="button" onClick={() => handleSort('lastCompleted')}>
                  Last completed
                </button>
              </th>
              <th aria-sort={resolveAriaSort('lessons')}>
                <button className="table-sort-button" type="button" onClick={() => handleSort('lessons')}>
                  Lessons
                </button>
              </th>
              {metricColumns.map((column) => (
                <th key={column.key} aria-sort={resolveAriaSort(column.key)}>
                  <button className="table-sort-button" type="button" onClick={() => handleSort(column.key)}>
                    {column.label}
                  </button>
                </th>
              ))}
              <th aria-sort={resolveAriaSort('studyTime')}>
                <button className="table-sort-button" type="button" onClick={() => handleSort('studyTime')}>
                  Study time
                </button>
              </th>
              <th aria-sort={resolveAriaSort('lastSeen')}>
                <button className="table-sort-button" type="button" onClick={() => handleSort('lastSeen')}>
                  Last seen
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedStudents.map((student) => {
              const status = statusMetadata(student.studyStatus);
              return (
                <tr
                  key={student.id}
                  className="is-clickable"
                  role="button"
                  tabIndex={0}
                  aria-label={`Open student details for ${student.name}`}
                  onClick={() => setSelectedStudentId(student.id)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedStudentId(student.id);
                    }
                  }}
                >
                  <td>{student.name}</td>
                  <td>
                    <span className={`status-pill ${status.className}`}>{status.label}</span>
                  </td>
                  <td>{student.level}</td>
                  <td>{student.lastCompleted}</td>
                  <td>{student.lessons}</td>
                  {metricColumns.map((column) => {
                    if (column.key === 'overallAccuracy') {
                      return <td key={`${student.id}-overall-accuracy`}>{formatAccuracyPercent(student.overallAccuracy)}</td>;
                    }

                    if (column.key === 'recentQuiz') {
                      return (
                        <td key={`${student.id}-recent-quiz`}>
                          {formatLessonQuizAccuracy(recentQuizByStudentId.get(student.id) ?? null)}
                        </td>
                      );
                    }

                    return (
                      <td key={`${student.id}-percentile`}>
                        {percentileBandByStudentId.get(student.id)?.label ?? 'Lower 50% in class'}
                      </td>
                    );
                  })}
                  <td>{student.studyTime}</td>
                  <td>{student.lastSeen}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </article>

      {selectedStudent && selectedStudentStatus ? (
        <div className="dialog-scrim" role="presentation" onClick={() => setSelectedStudentId(null)}>
          <section
            className="student-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              type="button"
              aria-label="Close student details"
              onClick={() => setSelectedStudentId(null)}
            >
              Close
            </button>
            <h3 className="student-modal-title" id="student-modal-title">
              {selectedStudent.name}
            </h3>
            <span className={`status-pill ${selectedStudentStatus.className}`}>{selectedStudentStatus.label}</span>

            <section className="student-progress-card" aria-label="Current level progress">
              <div className="student-progress-head">
                <span className="student-progress-chip">CURRENT LEVEL PROGRESS</span>
                <strong>{selectedStudentProgressPercent}% complete</strong>
              </div>
              <p className="student-progress-level">Level {selectedStudent.level}</p>
              <div className="student-progress-track">
                <div
                  className="student-progress-fill"
                  style={{ width: `${selectedStudentProgressPercent}%` }}
                />
              </div>
            </section>

            <section className="student-summary">
              <h4>Study completed</h4>
              <div className="student-summary-chips">
                <span className="student-summary-chip">{selectedStudent.lessons} lessons</span>
                <span className="student-summary-chip">
                  Overall accuracy: {formatAccuracyPercent(selectedStudent.overallAccuracy)}
                </span>
                <span className="student-summary-chip">{selectedStudent.studyTime} total study time</span>
                <span className="student-summary-chip">Last completed: {selectedStudent.lastCompleted}</span>
                <span className="student-summary-chip">Last seen: {selectedStudent.lastSeen}</span>
              </div>
            </section>

            <section className="student-quiz-scores">
              <h4>Quiz scores</h4>
              <div className="student-quiz-units">
                {groupedQuizScores.map((unit) => (
                  <section key={`quiz-unit-${unit.unitNumber}`} className="student-quiz-unit">
                    <h5>Unit {unit.unitNumber}</h5>
                    <div className="student-quiz-list">
                      {unit.lessons.map((lesson) => (
                        <div
                          className="student-quiz-row"
                          key={`unit-${unit.unitNumber}-lesson-${lesson.lessonNumber}`}
                        >
                          <span className="student-quiz-label">Lesson {lesson.lessonNumber}</span>
                          <span className="student-quiz-value">{formatLessonQuizAccuracy(lesson.score)}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </section>

            <section className="student-effort-card">
              <div className="student-effort-header">
                <h4>Student effort</h4>
                <button className="header-select" type="button">
                  Lessons completed
                </button>
              </div>
              <div className="student-effort-chart" aria-label="Lessons completed per week">
                {(() => {
                  const chartWidth = 680;
                  const chartHeight = 280;
                  const margin = { top: 16, right: 16, bottom: 38, left: 36 };
                  const innerWidth = chartWidth - margin.left - margin.right;
                  const innerHeight = chartHeight - margin.top - margin.bottom;
                  const maxValue = Math.max(3, ...studentEffortSeries);
                  const yTicks = Array.from({ length: 4 }, (_, index) => {
                    const ratio = index / 3;
                    return Math.round((maxValue * (1 - ratio)) * 10) / 10;
                  });

                  const points = studentEffortSeries.map((value, index) => {
                    const x = margin.left + (index / (studentEffortSeries.length - 1)) * innerWidth;
                    const y = margin.top + ((maxValue - value) / maxValue) * innerHeight;
                    return { x, y, value };
                  });

                  const linePath = buildLinePath(points);
                  const areaPath = points.length > 0
                    ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${(margin.top + innerHeight).toFixed(2)} L ${points[0].x.toFixed(2)} ${(margin.top + innerHeight).toFixed(2)} Z`
                    : '';

                  return (
                    <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="student-effort-svg" role="img">
                      {yTicks.map((tickValue) => {
                        const y = margin.top + ((maxValue - tickValue) / maxValue) * innerHeight;
                        return (
                          <g key={tickValue}>
                            <line
                              x1={margin.left}
                              y1={y}
                              x2={margin.left + innerWidth}
                              y2={y}
                              className="student-effort-grid-line"
                            />
                            <text x={8} y={y + 4} className="student-effort-axis-label">
                              {formatPercent(tickValue)}
                            </text>
                          </g>
                        );
                      })}

                      <path d={areaPath} className="student-effort-area" />
                      <path d={linePath} className="student-effort-line" />

                      {points.map((point, index) => (
                        <g key={`${point.x}-${point.y}`}>
                          <circle cx={point.x} cy={point.y} r={4.5} className="student-effort-point" />
                          <text
                            x={point.x}
                            y={chartHeight - 10}
                            textAnchor="middle"
                            className="student-effort-axis-label x-axis"
                          >
                            {STUDENT_EFFORT_DATE_LABELS[index]}
                          </text>
                        </g>
                      ))}
                    </svg>
                  );
                })()}
              </div>
            </section>

            <section className="student-effort-card student-accuracy-card">
              <div className="student-effort-header">
                <h4>Student accuracy</h4>
                <div className="student-chart-toggle" role="group" aria-label="Student accuracy view">
                  <button
                    className={`chart-mode-button ${accuracyChartMode === 'all' ? 'is-active' : ''}`}
                    type="button"
                    onClick={() => setAccuracyChartMode('all')}
                  >
                    All
                  </button>
                  <button
                    className={`chart-mode-button ${accuracyChartMode === 'skills' ? 'is-active' : ''}`}
                    type="button"
                    onClick={() => setAccuracyChartMode('skills')}
                  >
                    Skills
                  </button>
                </div>
              </div>

              {accuracyChartMode === 'skills' ? (
                <div className="student-accuracy-legend">
                  {ACCURACY_SKILL_SERIES.map((skill) => (
                    <span className="student-accuracy-legend-item" key={skill.key}>
                      <span className={`student-accuracy-legend-dot ${skill.className}`} aria-hidden />
                      {skill.label}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="student-effort-chart" aria-label="Accuracy percentage by week">
                {(() => {
                  const chartWidth = 680;
                  const chartHeight = 280;
                  const margin = { top: 16, right: 16, bottom: 38, left: 44 };
                  const seriesValues =
                    accuracyChartMode === 'skills'
                      ? selectedStudentSkillAccuracy.flatMap((series) => series.values)
                      : selectedStudentAccuracyAll;
                  const minSeriesValue = Math.max(0, Math.min(...seriesValues, 0.4) - 0.08);
                  const maxSeriesValue = Math.min(1, Math.max(...seriesValues, 0.8) + 0.08);
                  const yTicks = Array.from({ length: 5 }, (_, index) => {
                    const ratio = index / 4;
                    return maxSeriesValue - ((maxSeriesValue - minSeriesValue) * ratio);
                  });

                  const allPoints = buildChartPoints(
                    selectedStudentAccuracyAll,
                    margin,
                    chartWidth,
                    chartHeight,
                    minSeriesValue,
                    maxSeriesValue
                  );
                  const allLinePath = buildLinePath(allPoints);
                  const innerHeight = chartHeight - margin.top - margin.bottom;
                  const areaPath = allPoints.length > 0
                    ? `${allLinePath} L ${allPoints[allPoints.length - 1].x.toFixed(2)} ${(margin.top + innerHeight).toFixed(2)} L ${allPoints[0].x.toFixed(2)} ${(margin.top + innerHeight).toFixed(2)} Z`
                    : '';

                  const skillLines = selectedStudentSkillAccuracy.map((series) => {
                    const points = buildChartPoints(
                      series.values,
                      margin,
                      chartWidth,
                      chartHeight,
                      minSeriesValue,
                      maxSeriesValue
                    );
                    return {
                      ...series,
                      points,
                      path: buildLinePath(points)
                    };
                  });

                  return (
                    <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="student-effort-svg" role="img">
                      {yTicks.map((tickValue) => {
                        const y = margin.top + ((maxSeriesValue - tickValue) / (maxSeriesValue - minSeriesValue || 1)) * innerHeight;
                        return (
                          <g key={`accuracy-tick-${tickValue.toFixed(4)}`}>
                            <line
                              x1={margin.left}
                              y1={y}
                              x2={chartWidth - margin.right}
                              y2={y}
                              className="student-effort-grid-line"
                            />
                            <text x={8} y={y + 4} className="student-effort-axis-label">
                              {formatAccuracyTickLabel(tickValue)}
                            </text>
                          </g>
                        );
                      })}

                      {accuracyChartMode === 'all' ? (
                        <>
                          <path d={areaPath} className="student-effort-area" />
                          <path d={allLinePath} className="student-effort-line" />
                          {allPoints.map((point) => (
                            <circle key={`accuracy-all-${point.x}-${point.y}`} cx={point.x} cy={point.y} r={4.5} className="student-effort-point" />
                          ))}
                        </>
                      ) : (
                        <>
                          {skillLines.map((series) => (
                            <g key={`skill-series-${series.key}`}>
                              <path d={series.path} className={`student-accuracy-line ${series.className}`} />
                              {series.points.map((point) => (
                                <circle
                                  key={`${series.key}-${point.x}-${point.y}`}
                                  cx={point.x}
                                  cy={point.y}
                                  r={3.2}
                                  className={`student-accuracy-point ${series.className}`}
                                />
                              ))}
                            </g>
                          ))}
                        </>
                      )}

                      {STUDENT_EFFORT_DATE_LABELS.map((label, index) => {
                        const denominator = Math.max(1, STUDENT_EFFORT_DATE_LABELS.length - 1);
                        const x = margin.left + (index / denominator) * (chartWidth - margin.left - margin.right);
                        return (
                          <text
                            key={`accuracy-label-${label}`}
                            x={x}
                            y={chartHeight - 10}
                            textAnchor="middle"
                            className="student-effort-axis-label x-axis"
                          >
                            {label}
                          </text>
                        );
                      })}
                    </svg>
                  );
                })()}
              </div>
            </section>

            <div className="student-modal-actions">
              <button className="header-select" type="button" onClick={() => setSelectedStudentId(null)}>
                Close
              </button>
              <button className="header-primary" type="button">
                View profile
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </section>
  );
}
