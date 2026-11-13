// Временные данные для главного экрана (урок 1).
// На уроке 2 они переедут в базу данных Supabase.

export type Skill = "Reading" | "Listening" | "Writing" | "Speaking" | "Grammar";
export type Course = "IELTS" | "General English";

export type Lesson = {
  id: string;
  title: string;
  course: Course;
  level: string;
  skill: Skill;
  minutes: number;
  description: string;
  hasHomework: boolean;
};

export const lessons: Lesson[] = [
  { id: "1", title: "Matching Headings: стратегия за 20 минут", course: "IELTS", level: "Band 5.5–6.5", skill: "Reading", minutes: 60, description: "Пошаговая стратегия, 2 текста формата экзамена и разбор типичных ловушек.", hasHomework: true },
  { id: "2", title: "Task 1: описание графиков и диаграмм", course: "IELTS", level: "Band 6–7", skill: "Writing", minutes: 90, description: "Структура ответа, лексика трендов, образец на 7.0 и чек-лист проверки.", hasHomework: true },
  { id: "3", title: "Speaking Part 2: как говорить 2 минуты", course: "IELTS", level: "Band 5.5–6.5", skill: "Speaking", minutes: 60, description: "Техника планирования за минуту, 12 карточек и критерии оценки.", hasHomework: true },
  { id: "4", title: "Section 3: академические диалоги", course: "IELTS", level: "Band 6–7", skill: "Listening", minutes: 60, description: "Аудио формата экзамена, работа с синонимами и дистракторами.", hasHomework: false },
  { id: "5", title: "Task 2: opinion essay от плана до текста", course: "IELTS", level: "Band 6.5–7.5", skill: "Writing", minutes: 90, description: "Как развернуть аргумент, связки, разбор эссе ученика с комментариями.", hasHomework: true },
  { id: "6", title: "Present Perfect vs Past Simple", course: "General English", level: "B1", skill: "Grammar", minutes: 60, description: "Объяснение на таймлайнах, 30 упражнений и игра для онлайн-урока.", hasHomework: true },
  { id: "7", title: "Small talk: знакомство и работа", course: "General English", level: "A2", skill: "Speaking", minutes: 45, description: "Ролевые карточки, фразы-шаблоны и видео для разогрева.", hasHomework: false },
  { id: "8", title: "News reading: тексты из СМИ", course: "General English", level: "B2", skill: "Reading", minutes: 60, description: "Адаптированная статья, вопросы на понимание и лексика по теме.", hasHomework: true },
  { id: "9", title: "Conditionals 0–3 в одном уроке", course: "General English", level: "B1–B2", skill: "Grammar", minutes: 75, description: "Схема, примеры из сериалов и тест с автопроверкой.", hasHomework: true },
];

export const skills: Skill[] = ["Reading", "Listening", "Writing", "Speaking", "Grammar"];
