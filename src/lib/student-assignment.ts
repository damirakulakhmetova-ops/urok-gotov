// Что функции базы student_open_assignment / student_submit_assignment отдают ученику (миграция шага 9)

export type StudentQuestion = {
  id: string;
  position: number;
  kind: "choice" | "text";
  text: string;
  options: string[] | null; // правильного ответа здесь нет — его знает только база
};

export type StudentAnswer =
  | { question_id: string; position: number; kind: "choice"; choice: number; correct: boolean }
  | { question_id: string; position: number; kind: "text"; text: string };

export type StudentSubmission = {
  answers: StudentAnswer[];
  auto_score: number;
  max_auto: number;
  status: "submitted" | "checked";
  submitted_at: string;
  teacher_comment: string | null; // приходит только после проверки
};

export type StudentAssignment = {
  assignment: { title: string; due_on: string; material_url: string | null; lesson_title: string | null };
  student: { full_name: string };
  questions: StudentQuestion[];
  submission: StudentSubmission | null;
};

export type StudentErrorCode = "not_found" | "phone" | "unanswered" | "already_submitted" | "bad_answers";

// Тексты ошибок для ученика (спека, раздел 6)
export const studentErrorText: Record<StudentErrorCode | "network", string> = {
  not_found: "Задание не найдено — возможно, ссылка устарела. Попросите преподавателя прислать новую.",
  phone: "Такого номера нет в списке учеников этого задания. Проверьте номер или напишите преподавателю.",
  unanswered: "Ответьте на все вопросы с выбором ответа.",
  already_submitted: "Это задание уже сдано.",
  bad_answers: "Не получилось отправить ответы. Обновите страницу и попробуйте ещё раз.",
  network: "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.",
};
