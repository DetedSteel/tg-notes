import { AddFinanceRecordPage } from "@/_pages/add-finance-record";

type Props = { params: Promise<{ id: string }> };

export default async function AddFinanceRecordRoute({ params }: Props) {
  const { id } = await params;
  return <AddFinanceRecordPage noteId={id} />;
}
