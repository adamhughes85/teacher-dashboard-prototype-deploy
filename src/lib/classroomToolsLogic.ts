import type { Student } from '@/lib/types';

type SelectorPoolStudent = Pick<Student, 'id' | 'present'>;

export function computeSelectorPool(
  students: SelectorPoolStudent[],
  cyclePickedIds: string[]
): string[] {
  const pickedSet = new Set(cyclePickedIds);
  return students
    .filter((student) => student.present && !pickedSet.has(student.id))
    .map((student) => student.id);
}
