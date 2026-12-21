import { EditFinanceRecordPage } from "@/_pages/add-finance-record";

type Props = { params: Promise<{ id: string; recordId: string }> };

export default async function EditFinanceRecordRoute({ params }: Props) {
  const { id, recordId } = await params;
  return <EditFinanceRecordPage noteId={id} recordId={recordId} />;
}
