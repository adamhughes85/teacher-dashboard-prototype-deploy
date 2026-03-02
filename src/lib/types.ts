export type ActiveTab = 'overview' | 'tools';
export type TableMetricView =
  | 'option1_accuracy'
  | 'option2_recent_quiz'
  | 'option3_accuracy_and_recent_quiz'
  | 'option4_percentile';

export type StudentStudyStatus = 'falling' | 'track' | 'high';

export type ToolType = 'atmosphere' | 'noise' | 'selector' | 'timer';

export interface StudentWeeklySkillAccuracy {
  reading: number[];
  listening: number[];
  writing: number[];
  grammar: number[];
  vocabulary: number[];
}

export interface Student {
  id: string;
  name: string;
  studyStatus: StudentStudyStatus;
  level: string;
  lastCompleted: string;
  lessons: number;
  overallAccuracy: number;
  lessonQuizAccuracy: Array<number | null>;
  weeklyAccuracyAll: number[];
  weeklyAccuracyBySkill: StudentWeeklySkillAccuracy;
  studyTime: string;
  lastSeen: string;
  present: boolean;
  picks: number;
}

export interface ClassContext {
  id: string;
  name: string;
  subject: string;
  grade: string;
  startDate: string;
  inviteCode: string;
}

export interface AtmosphereState {
  preset: 'soft-rain' | 'brown-noise' | 'library-hum';
  isPlaying: boolean;
  volume: number;
  endChimeEnabled: boolean;
}

export interface NoiseState {
  running: boolean;
  permission: 'not_requested' | 'granted' | 'denied' | 'unsupported';
  level: number;
}

export interface SelectorState {
  selectedStudentId: string | null;
  pool: string[];
  cyclePickedIds: string[];
  isPicking: boolean;
}

export interface TimerState {
  durationSec: number;
  remainingSec: number;
  isRunning: boolean;
  targetEndAt: number | null;
  linkedAtmosphere: boolean;
  lastFinishedAt: number | null;
}

export interface ToolsState {
  atmosphere: AtmosphereState;
  noise: NoiseState;
  selector: SelectorState;
  timer: TimerState;
}

export interface DashboardMockState {
  activeTab: ActiveTab;
  classContext: ClassContext;
  tools: ToolsState;
  students: Student[];
}

export const DashboardEventTypes = {
  TOOL_ACTIVITY: 'TOOL_ACTIVITY',
  TIMER_FINISHED: 'TIMER_FINISHED',
  STUDENT_SELECTED: 'STUDENT_SELECTED'
} as const;

export type DashboardEventType = (typeof DashboardEventTypes)[keyof typeof DashboardEventTypes];

export interface DashboardEventMap {
  TOOL_ACTIVITY: {
    toolType: ToolType;
    eventType: string;
    at: number;
    classId: string;
  };
  TIMER_FINISHED: {
    at: number;
    linkedAtmosphere: boolean;
  };
  STUDENT_SELECTED: {
    studentId: string;
    studentName: string;
    at: number;
  };
}
