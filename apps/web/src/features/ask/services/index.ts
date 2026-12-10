export { questionsService } from "@/features/ask/services/questions-service.mock";
export { issuesService } from "@/features/ask/services/issues-service.mock";
export { notesService } from "@/features/ask/services/notes-service.mock";
export type {
  AskOptions,
  QuestionsService,
} from "@/features/ask/services/questions-service";
export type { IssuesService } from "@/features/ask/services/issues-service";
export type {
  AddAnswerOptions,
  NotesService,
} from "@/features/ask/services/notes-service";
// Picks the ask services the build names (06 §7): the mocks here, swapped for their .http twins by the live build's alias.
