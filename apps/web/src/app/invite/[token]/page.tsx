import { InviteAcceptPage } from "@/_pages/invite-accept";

type Props = { params: Promise<{ token: string }> };

export default async function InvitePage({ params }: Props) {
  const { token } = await params;
  return <InviteAcceptPage token={token} />;
}
