/**
 * Booking confirmation copy + reference generator, mirrored verbatim from
 * the mobile app:
 *   - android_project/.../res/values/strings.xml (booking_confirmed_*,
 *     go_to_my_bookings, browse_more_photographers, booking_*_label)
 *   - android_project/.../utils/BookingReference.kt (publicBookingReference)
 * The mobile app has no payment flow or gateway; this screen is purely the
 * order summary confirmation screen.
 */

export const BOOKING_CONFIRMED_TITLE = "Booking Confirmed!";
export const BOOKING_CONFIRMED_SUBTITLE = "The photographer has been notified";
export const BOOKING_SUMMARY_LABEL = "SUMMARY";
export const BOOKING_ID_LABEL = "Booking Ref";
export const BOOKING_CREATOR_LABEL = "Creator";
export const BOOKING_EVENT_DATE_LABEL = "Event Date";
export const BOOKING_SERVICE_LABEL = "Service";
export const GO_TO_MY_BOOKINGS = "Go to Events";
export const BROWSE_MORE_PHOTOGRAPHERS = "Browse More Photographers";
export const BOOKING_SUBMITTED = "Booking Submitted!";

/** Mirrors BookingReference.kt publicBookingReference(bookingId). */
export function publicBookingReference(bookingId: number): string {
  const id = bookingId || 0;
  if (id <= 0) return "PC-NEW";
  const mixed = (Math.imul(id, 2_654_435_761) ^ 0x5deece66d) >>> 0;
  return "PC-" + mixed.toString(36).toUpperCase().padStart(6, "0").slice(-6);
}
