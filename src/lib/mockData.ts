import type { ClassContext, DashboardMockState, Student } from '@/lib/types';

const classContext: ClassContext = {
  id: 'class-7a',
  name: 'Class 7A',
  subject: 'English',
  grade: '7',
  startDate: '2025-06-30',
  inviteCode: 'C1B2A7'
};

const LESSONS_PER_UNIT = 4;
const ACCURACY_WEEKS = 7;

const studentProfiles: Array<{ name: string; lastSeen: string }> = [
  { name: 'Alef Gabriel Ferreira', lastSeen: '3 weeks' },
  { name: 'Camilla Pereira de Jesus', lastSeen: '2 days' },
  { name: 'Victor Hugo Souza Correa', lastSeen: '5 days' },
  { name: 'Luan Ricarte Faria Ferreira', lastSeen: '1 week' },
  { name: 'Miguel Rocha Almeida', lastSeen: '1 day' },
  { name: 'Ana Clara Bezerra', lastSeen: '8 hours' },
  { name: 'Giovana Mendes', lastSeen: '3 hours' },
  { name: 'Bruno Martins', lastSeen: '2 weeks' },
  { name: 'Daniela Araujo', lastSeen: 'today' },
  { name: 'Pedro Henrique Silva', lastSeen: '4 days' },
  { name: 'Sofia Tavares', lastSeen: '9 days' },
  { name: 'Marcos Vinicius', lastSeen: '10 days' },
  { name: 'Isabella Nunes', lastSeen: '1 day' },
  { name: 'Rafael Costa', lastSeen: '2 days' },
  { name: 'Julia Moreira', lastSeen: '3 days' },
  { name: 'Lucas Andrade', lastSeen: '5 days' },
  { name: 'Beatriz Freitas', lastSeen: '6 days' },
  { name: 'Enzo Ribeiro', lastSeen: '1 week' },
  { name: 'Helena Duarte', lastSeen: '2 weeks' },
  { name: 'Matheus Lima', lastSeen: '9 days' },
  { name: 'Laura Cavalcante', lastSeen: '4 days' },
  { name: 'Gabriel Rocha', lastSeen: '1 day' },
  { name: 'Manuela Santos', lastSeen: '2 days' },
  { name: 'Thiago Azevedo', lastSeen: '6 days' },
  { name: 'Cecilia Barros', lastSeen: '1 week' },
  { name: 'Otavio Martins', lastSeen: '8 days' },
  { name: 'Alice Faria', lastSeen: '2 weeks' },
  { name: 'Felipe Gomes', lastSeen: '11 days' },
  { name: 'Yasmin Moraes', lastSeen: '4 days' },
  { name: 'Caio Fernandes', lastSeen: '3 days' },
  { name: 'Nicolas Teixeira', lastSeen: '5 days' },
  { name: 'Clara Almeida', lastSeen: '2 days' },
  { name: 'Joao Pedro Silva', lastSeen: '1 week' },
  { name: 'Valentina Prado', lastSeen: '4 days' },
  { name: 'Eduardo Nascimento', lastSeen: '8 days' },
  { name: 'Livia Monteiro', lastSeen: '3 days' },
  { name: 'Gustavo Cardoso', lastSeen: '2 weeks' },
  { name: 'Mariana Teixeira', lastSeen: '6 days' },
  { name: 'Vinicius Lopes', lastSeen: '1 day' },
  { name: 'Bianca Araujo', lastSeen: '5 days' },
  { name: 'Leonardo Souza', lastSeen: '9 days' },
  { name: 'Carolina Dias', lastSeen: '4 days' },
  { name: 'Arthur Melo', lastSeen: '1 week' },
  { name: 'Maria Eduarda Reis', lastSeen: '2 days' },
  { name: 'Samuel Borges', lastSeen: '8 days' },
  { name: 'Luiza Campos', lastSeen: '3 days' },
  { name: 'Davi Ferreira', lastSeen: '6 days' },
  { name: 'Larissa Neves', lastSeen: '2 weeks' },
  { name: 'Pedro Lucas Ramos', lastSeen: '10 days' },
  { name: 'Ana Vitoria Pires', lastSeen: '4 days' }
];

const csvMetrics: Array<{ hours: number; self: number; quiz: Array<number | null> }> = [
  { hours: 17.85, self: 0.978904, quiz: [1, 1, 1, 1, 1, 1] },
  { hours: 19.41, self: 0.991046, quiz: [1, 1, 1, 1, 1, 1] },
  { hours: 39.22, self: 0.543342, quiz: [0.526316, 0.588235, 0.37037, 0.37037, null, null] },
  { hours: 40.88, self: 0.539224, quiz: [0.666667, 0.434783, 0.526316, 0.428571, null, null] },
  { hours: 46.54, self: 0.591457, quiz: [0.625, 0.666667, 0.588235, 0.454545, null, null] },
  { hours: 28.31, self: 0.48063, quiz: [0.454545, 0.588235, 0.526316, 0.47619, null, null] },
  { hours: 11.36, self: 0.510241, quiz: [0.47619, 0.454545, 0.454545, 0.5, null, null] },
  { hours: 22.77, self: 0.46494, quiz: [0.555556, 0.625, 0.5, 0.5, null, null] },
  { hours: 3.7, self: 0.529511, quiz: [0.47619, 0.5, 0.526316, 0.5, null, null] },
  { hours: 15.04, self: 0.533204, quiz: [0.625, 0.588235, 0.47619, 0.526316, null, null] },
  { hours: 27.69, self: 0.435561, quiz: [0.421053, 0.727273, 0.5, 0.533333, null, null] },
  { hours: 9.07, self: 0.491489, quiz: [0.555556, 0.555556, 0.588235, 0.555556, null, null] },
  { hours: 15.09, self: 0.505607, quiz: [0.555556, 0.588235, 0.411765, null, null, null] },
  { hours: 22.24, self: 0.534247, quiz: [0.666667, 0.714286, 0.416667, null, null, null] },
  { hours: 24.09, self: 0.517418, quiz: [0.5, 0.4, 0.434783, null, null, null] },
  { hours: 11.91, self: 0.550698, quiz: [0.434783, 0.47619, 0.434783, null, null, null] },
  { hours: 13.17, self: 0.607662, quiz: [0.588235, 0.47619, 0.434783, null, null, null] },
  { hours: 2.08, self: 0.480392, quiz: [0.454545, 0.615385, 0.434783, null, null, null] },
  { hours: 8.17, self: 0.542477, quiz: [0.470588, 0.526316, 0.4375, null, null, null] },
  { hours: 8.37, self: 0.444194, quiz: [0.5, 0.416667, 0.454545, null, null, null] },
  { hours: 5.08, self: 0.533036, quiz: [0.526316, 0.47619, 0.454545, null, null, null] },
  { hours: 1.98, self: 0.746595, quiz: [0.833333, 0.5, 0.454545, null, null, null] },
  { hours: 9.2, self: 0.496725, quiz: [0.5, 0.714286, 0.454545, null, null, null] },
  { hours: 22.18, self: 0.462975, quiz: [0.47619, 0.588235, 0.470588, null, null, null] },
  { hours: 24.86, self: 0.496284, quiz: [0.588235, 0.526316, 0.47619, null, null, null] },
  { hours: 21.62, self: 0.634872, quiz: [0.625, 0.833333, 0.47619, null, null, null] },
  { hours: 12.3, self: 0.440803, quiz: [0.416667, 0.461538, 0.5, null, null, null] },
  { hours: 17.69, self: 0.523219, quiz: [0.526316, 0.434783, 0.526316, null, null, null] },
  { hours: 29.83, self: 0.579549, quiz: [0.588235, 0.454545, 0.526316, null, null, null] },
  { hours: 21.25, self: 0.53714, quiz: [0.5, 0.47619, 0.526316, null, null, null] },
  { hours: 11.02, self: 0.570797, quiz: [0.416667, 0.5, 0.555556, null, null, null] },
  { hours: 10.61, self: 0.705998, quiz: [0.833333, 0.833333, 0.555556, null, null, null] },
  { hours: 12.5, self: 0.563016, quiz: [0.555556, 0.416667, 0.588235, null, null, null] },
  { hours: 8.72, self: 0.63662, quiz: [0.47619, 0.434783, 0.588235, null, null, null] },
  { hours: 8.55, self: 0.431139, quiz: [0.526316, 0.47619, 0.6, null, null, null] },
  { hours: 13.53, self: 0.516537, quiz: [0.526316, 0.454545, 0.625, null, null, null] },
  { hours: 15.52, self: 0.553385, quiz: [0.47619, 0.625, 0.625, null, null, null] },
  { hours: 1.5, self: 0.699187, quiz: [0.625, 0.625, 0.625, null, null, null] },
  { hours: 7.26, self: 0.501452, quiz: [0.5, 0.5, 0.666667, null, null, null] },
  { hours: 5.12, self: 0.52081, quiz: [0.45, 0.4, 0.714286, null, null, null] },
  { hours: 7.01, self: 0.651889, quiz: [0.909091, 0.526316, 0.769231, null, null, null] },
  { hours: 12.86, self: 0.783205, quiz: [0.555556, 1, 0.833333, null, null, null] },
  { hours: 16.63, self: 0.994873, quiz: [1, 1, 1, null, null, null] },
  { hours: 5.66, self: 0.557864, quiz: [0.5, 0.36, null, null, null, null] },
  { hours: 5.91, self: 0.47352, quiz: [0.588235, 0.363636, null, null, null, null] },
  { hours: 1.17, self: 0.555556, quiz: [0.588235, 0.37037, null, null, null, null] },
  { hours: 3.55, self: 0.544643, quiz: [0.588235, 0.384615, null, null, null, null] },
  { hours: 15.65, self: 0.502073, quiz: [0.454545, 0.4, null, null, null, null] },
  { hours: 2.2, self: 0.524601, quiz: [0.5, 0.4, null, null, null, null] },
  { hours: 7.26, self: 0.576272, quiz: [0.555556, 0.4, null, null, null, null] }
];

function deriveStudyStatus(accuracy: number): Student['studyStatus'] {
  if (accuracy >= 0.75) {
    return 'high';
  }

  if (accuracy >= 0.58) {
    return 'track';
  }

  return 'falling';
}

function countCompletedLessons(scores: Array<number | null>): number {
  return scores.filter((score) => score !== null).length;
}

function deriveCurrentLevel(lessonsCompleted: number): string {
  return String(Math.floor(lessonsCompleted / LESSONS_PER_UNIT) + 1);
}

function deriveLastCompletedLabel(lessonsCompleted: number): string {
  if (lessonsCompleted <= 0) {
    return 'No lesson completed';
  }

  const completedIndex = lessonsCompleted - 1;
  const unit = Math.floor(completedIndex / LESSONS_PER_UNIT) + 1;
  const lesson = (completedIndex % LESSONS_PER_UNIT) + 1;
  return `Unit ${unit} - Lesson ${lesson}`;
}

function formatHoursToStudyTime(hours: number): string {
  const totalMinutes = Math.round(hours * 60);
  const roundedHours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${roundedHours}h ${String(minutes).padStart(2, '0')}m`;
}

function clampAccuracy(value: number): number {
  return Math.max(0.25, Math.min(1, value));
}

function seededNoise(seed: number): number {
  const raw = Math.sin(seed) * 10000;
  return raw - Math.floor(raw);
}

function averageQuizAccuracy(quizScores: Array<number | null>): number {
  const numericScores = quizScores.filter((score): score is number => score !== null);
  if (numericScores.length === 0) {
    return 0.5;
  }

  const sum = numericScores.reduce((total, score) => total + score, 0);
  return sum / numericScores.length;
}

function createWeeklyAccuracyAllSeries(
  studentIndex: number,
  overallAccuracy: number,
  quizScores: Array<number | null>
): number[] {
  const quizAverage = averageQuizAccuracy(quizScores);
  const targetAccuracy = clampAccuracy((overallAccuracy * 0.7) + (quizAverage * 0.3));
  const trendShift = targetAccuracy >= 0.7 ? 0.035 : targetAccuracy <= 0.5 ? -0.02 : 0.012;

  return Array.from({ length: ACCURACY_WEEKS }, (_, weekIndex) => {
    const weekProgress = weekIndex / (ACCURACY_WEEKS - 1);
    const trendOffset = (weekProgress - 0.5) * trendShift;
    const variance = (seededNoise(((studentIndex + 1) * 101) + ((weekIndex + 1) * 37)) - 0.5) * 0.08;
    const blendedBase = (targetAccuracy * 0.8) + (overallAccuracy * 0.2);
    return clampAccuracy(blendedBase + trendOffset + variance);
  });
}

function createWeeklySkillAccuracySeries(studentIndex: number, weeklyAccuracyAll: number[]): Student['weeklyAccuracyBySkill'] {
  const skillOffsetMap = {
    reading: 0.04,
    listening: 0.01,
    writing: -0.035,
    grammar: -0.015,
    vocabulary: 0.015
  } as const;

  const buildSkillSeries = (skillKey: keyof typeof skillOffsetMap, skillSalt: number): number[] =>
    weeklyAccuracyAll.map((weekValue, weekIndex) => {
      const skillVariance = (seededNoise(((studentIndex + 1) * 59) + ((weekIndex + 1) * 41) + skillSalt) - 0.5) * 0.06;
      return clampAccuracy(weekValue + skillOffsetMap[skillKey] + skillVariance);
    });

  return {
    reading: buildSkillSeries('reading', 1),
    listening: buildSkillSeries('listening', 2),
    writing: buildSkillSeries('writing', 3),
    grammar: buildSkillSeries('grammar', 4),
    vocabulary: buildSkillSeries('vocabulary', 5)
  };
}

const baseStudents: Omit<Student, 'present' | 'picks'>[] = csvMetrics.map((metric, index) => {
  const profile = studentProfiles[index];
  const lessons = countCompletedLessons(metric.quiz);
  const weeklyAccuracyAll = createWeeklyAccuracyAllSeries(index, metric.self, metric.quiz);
  const weeklyAccuracyBySkill = createWeeklySkillAccuracySeries(index, weeklyAccuracyAll);

  return {
    id: `s${index + 1}`,
    name: profile.name,
    studyStatus: deriveStudyStatus(metric.self),
    level: deriveCurrentLevel(lessons),
    lastCompleted: deriveLastCompletedLabel(lessons),
    lessons,
    overallAccuracy: metric.self,
    lessonQuizAccuracy: metric.quiz,
    weeklyAccuracyAll,
    weeklyAccuracyBySkill,
    studyTime: formatHoursToStudyTime(metric.hours),
    lastSeen: profile.lastSeen
  };
});

export function createInitialState(): DashboardMockState {
  return {
    activeTab: 'overview',
    classContext,
    tools: {
      atmosphere: {
        preset: 'soft-rain',
        isPlaying: false,
        volume: 0.5,
        endChimeEnabled: true
      },
      noise: {
        running: false,
        permission: 'not_requested',
        level: 0
      },
      selector: {
        selectedStudentId: null,
        pool: [],
        cyclePickedIds: [],
        isPicking: false
      },
      timer: {
        durationSec: 300,
        remainingSec: 300,
        isRunning: false,
        targetEndAt: null,
        linkedAtmosphere: true,
        lastFinishedAt: null
      }
    },
    students: baseStudents.map((student) => ({ ...student, present: true, picks: 0 }))
  };
}
