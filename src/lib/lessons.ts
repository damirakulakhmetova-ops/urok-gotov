export const skills = ["Reading", "Listening", "Writing", "Speaking", "Grammar"] as const;
export const courses = ["IELTS", "General English"] as const;

export type Skill = (typeof skills)[number];
export type Course = (typeof courses)[number];

export type Lesson = {
  id: string;
  title: string;
  course: Course;
  level: string;
  skill: Skill;
  minutes: number;
  description: string | null;
  has_homework: boolean;
};
