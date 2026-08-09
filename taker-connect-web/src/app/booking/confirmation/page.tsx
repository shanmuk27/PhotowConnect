import type { Metadata } from "next";
import { BookingConfirmationScreen } from "@/components/booking/booking-confirmation-screen";

export const metadata: Metadata = { title: "Booking confirmed" };

export default async function BookingConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{
    ref?: string | string[];
    name?: string | string[];
    date?: string | string[];
    service?: string | string[];
  }>;
}) {
  const sp = await searchParams;
  const first = (value: string | string[] | undefined): string =>
    Array.isArray(value) ? (value[0] ?? "") : (value ?? "");

  return (
    <BookingConfirmationScreen
      bookingRef={first(sp.ref)}
      creatorName={first(sp.name)}
      eventDate={first(sp.date)}
      service={first(sp.service)}
    />
  );
}
