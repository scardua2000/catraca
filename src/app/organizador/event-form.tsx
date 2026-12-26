import { errorMessages, type OwnedEvent } from "../../lib/events";

export function toInputValue(date: Date) {
  return date.toISOString().slice(0, 16);
}

export function priceInput(cents: number) {
  return `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")}`;
}

export function ErrorList({ codes }: { codes?: string }) {
  if (!codes) return null;
  const known = codes.split(",").filter((code) => Object.hasOwn(errorMessages, code));
  if (!known.length) return null;
  return <ul role="alert">{known.map((code) => <li key={code}>{errorMessages[code]}</li>)}</ul>;
}

export function EventFields({ event }: { event?: OwnedEvent }) {
  return (
    <>
      <label>Nome <input name="name" required maxLength={120} defaultValue={event?.name} /></label><br />
      <label>Início (UTC) <input name="startsAt" type="datetime-local" required defaultValue={event ? toInputValue(event.startsAt) : undefined} /></label><br />
      <label>Local <input name="location" required maxLength={200} defaultValue={event?.location} /></label><br />
      <label>Lotação <input name="capacity" type="number" min={1} step={1} required defaultValue={event?.capacity} /></label><br />
      <label>Preço (R$) <input name="price" inputMode="decimal" required defaultValue={event ? priceInput(event.priceCents) : undefined} /></label><br />
    </>
  );
}
