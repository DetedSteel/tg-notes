import { NoteEditorPage } from "@/_pages/note-editor";

type Props = { params: Promise<{ id: string }> };

export default async function NotePage({ params }: Props) {
  const { id } = await params;
  return <NoteEditorPage noteId={id} />;
}
