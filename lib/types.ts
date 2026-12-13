export type Role = 'admin' | 'teacher' | 'student';
export type Profile = { id: string; full_name: string; email: string | null; role: Role };
export type Course = { id: string; name: string; years: string; grp: string; position: number };
export type Topic = { id: string; course_id: string; code: string; name: string; position: number };
export type Lesson = {
  id: string; topic_id: string; title: string; body: string; video_url: string; video_path: string;
  image_path: string; position: number; updated_at?: string;
};
export type QType = 'num' | 'mc' | 'written';
export type Question = {
  id: string; topic_id: string; lesson_id: string | null; type: QType; prompt: string; options: string[];
  marks: number; position: number; image_path: string;
};
export type QuestionKey = { question_id: string; answer: string; solution: string };
export type Klass = { id: string; name: string; course_id: string | null; teacher_id: string | null };
export type Assignment = {
  id: string; class_id: string; lesson_id: string | null; title: string; kind: 'activity' | 'assessment';
  due: string; created_at?: string;
};
export type Response = {
  id: string; assignment_id: string | null; student_id: string; question_id: string; value: string | null;
  image_path: string | null; status: 'pending' | 'marked'; mark: number | null; feedback: string | null;
  auto: boolean; created_at: string; updated_at: string;
};
export const qTypeLabel: Record<QType, string> = { num: 'Numeric', mc: 'Multiple choice', written: 'Handwritten' };
export const roleLabel: Record<Role, string> = { admin: 'Administrator', teacher: 'Teacher', student: 'Student' };
