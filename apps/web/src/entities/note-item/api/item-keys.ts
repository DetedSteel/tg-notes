export const itemKeys = {
  all: ["note-items"] as const,
  list: (noteId: string) => [...itemKeys.all, noteId] as const,
};
