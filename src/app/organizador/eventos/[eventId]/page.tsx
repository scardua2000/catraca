import { notFound } from "next/navigation";
import { currentIdentity, ownedEvent } from "../../../../lib/auth";

export default async function Evento({ params }: { params: Promise<{ eventId: string }> }) {
  const account = await currentIdentity();
  if (!account || account.role !== "organizer") notFound();
  const { eventId } = await params;
  if (!(await ownedEvent(account, eventId))) notFound();
  return <main><h1>Gestão do evento</h1><p>Gestão disponível na próxima etapa.</p></main>;
}
