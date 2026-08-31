import type { RoutineDayType, TaskPriority, TaskType } from "@/types";

export type RoutineTemplateId = "college" | "weekend" | "exam" | "project" | "custom";

export interface RoutineTemplateTask {
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  type: TaskType;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  estimatedDuration: number | null;
  targetValue: number | null;
  targetUnit: string | null;
}

export interface RoutineTemplate {
  id: RoutineTemplateId;
  name: string;
  shortDescription: string;
  description: string;
  dayType: RoutineDayType;
  customDays: number[];
  color: string;
  tasks: RoutineTemplateTask[];
}

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  {
    id: "college",
    name: "College day",
    shortDescription: "Classes, study, and an evening review",
    description: "A balanced weekday for classes, focused study, and an intentional shutdown.",
    dayType: "weekday",
    customDays: [],
    color: "#5050c5",
    tasks: [
      ["Wake up", "Wellbeing", "medium", "time_block", "07:00", "07:20", 20],
      ["Breakfast", "Wellbeing", "medium", "time_block", "07:30", "08:00", 30],
      ["College", "Study", "high", "time_block", "08:30", "14:00", 330],
      ["Lunch & reset", "Wellbeing", "medium", "time_block", "14:00", "15:00", 60],
      ["Coding practice", "Coding", "high", "duration", "17:00", "18:15", 75],
      ["DSA practice", "Study", "high", "quantity", "19:00", "20:00", 60],
      ["Project work", "Projects", "critical", "duration", "21:00", "22:15", 75],
      ["Daily review", "Planning", "medium", "checklist", "22:30", "22:45", 15],
    ].map(([title, category, priority, type, start, end, duration]) => ({
      title: String(title),
      description: "",
      category: String(category),
      priority: priority as TaskPriority,
      type: type as TaskType,
      scheduledStart: String(start),
      scheduledEnd: String(end),
      estimatedDuration: Number(duration),
      targetValue: type === "quantity" ? 10 : null,
      targetUnit: type === "quantity" ? "problems" : null,
    })),
  },
  {
    id: "weekend",
    name: "Weekend reset",
    shortDescription: "Rest, life admin, and creative work",
    description: "A lighter weekend rhythm with room for recovery and meaningful personal work.",
    dayType: "weekend",
    customDays: [],
    color: "#216b57",
    tasks: [
      ["Slow morning", "Wellbeing", "medium", "time_block", "08:00", "09:00", 60],
      ["Weekly reset", "Planning", "high", "checklist", "09:30", "10:15", 45],
      ["Exercise", "Health", "high", "duration", "10:30", "11:30", 60],
      ["Personal project", "Projects", "high", "duration", "14:00", "16:00", 120],
      ["Reading", "Learning", "medium", "duration", "18:00", "18:45", 45],
      ["Plan next week", "Planning", "medium", "checklist", "20:30", "21:00", 30],
    ].map(([title, category, priority, type, start, end, duration]) => ({
      title: String(title), description: "", category: String(category), priority: priority as TaskPriority,
      type: type as TaskType, scheduledStart: String(start), scheduledEnd: String(end),
      estimatedDuration: Number(duration), targetValue: null, targetUnit: null,
    })),
  },
  {
    id: "exam",
    name: "Exam day",
    shortDescription: "Preparation blocks with protected breaks",
    description: "A focused exam-day plan that balances revision, logistics, and recovery.",
    dayType: "custom",
    customDays: [1],
    color: "#c46b43",
    tasks: [
      ["Wake & hydrate", "Wellbeing", "high", "time_block", "06:00", "06:20", 20],
      ["Light revision", "Study", "high", "duration", "06:30", "07:30", 60],
      ["Breakfast", "Wellbeing", "medium", "time_block", "07:30", "08:00", 30],
      ["Exam", "Study", "critical", "time_block", "09:00", "12:00", 180],
      ["Recovery break", "Wellbeing", "high", "time_block", "12:30", "14:00", 90],
      ["Exam reflection", "Planning", "low", "checklist", "18:00", "18:20", 20],
    ].map(([title, category, priority, type, start, end, duration]) => ({
      title: String(title), description: "", category: String(category), priority: priority as TaskPriority,
      type: type as TaskType, scheduledStart: String(start), scheduledEnd: String(end),
      estimatedDuration: Number(duration), targetValue: null, targetUnit: null,
    })),
  },
  {
    id: "project",
    name: "Project day",
    shortDescription: "Deep work, delivery, and review",
    description: "A protected build day organized around two substantial deep-work sessions.",
    dayType: "custom",
    customDays: [6],
    color: "#3d7bb6",
    tasks: [
      ["Define the outcome", "Planning", "high", "checklist", "08:30", "09:00", 30],
      ["Deep work I", "Projects", "critical", "duration", "09:00", "11:00", 120],
      ["Walk & lunch", "Wellbeing", "high", "time_block", "11:30", "13:00", 90],
      ["Deep work II", "Projects", "critical", "duration", "13:30", "15:30", 120],
      ["Test & document", "Projects", "high", "duration", "16:00", "17:00", 60],
      ["Ship & review", "Planning", "high", "checklist", "17:00", "17:30", 30],
    ].map(([title, category, priority, type, start, end, duration]) => ({
      title: String(title), description: "", category: String(category), priority: priority as TaskPriority,
      type: type as TaskType, scheduledStart: String(start), scheduledEnd: String(end),
      estimatedDuration: Number(duration), targetValue: null, targetUnit: null,
    })),
  },
  {
    id: "custom",
    name: "Custom routine",
    shortDescription: "Start from a clean slate",
    description: "A routine designed around your own schedule.",
    dayType: "any",
    customDays: [],
    color: "#777588",
    tasks: [],
  },
];

export function getRoutineTemplate(id: RoutineTemplateId) {
  const template = ROUTINE_TEMPLATES.find((candidate) => candidate.id === id);
  if (!template) throw new Error(`Unknown routine template: ${id}`);
  return template;
}
