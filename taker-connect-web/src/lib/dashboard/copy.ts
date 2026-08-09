/**
 * Taker dashboard copy mirrored verbatim from the mobile app's
 * res/values/strings.xml (bookings_*, events_*, analytics_*,
 * availability_*, booked_date_*, dashboard_*, mark_*).
 */

// Greeting + dashboard
export const HELLO_USER = "Hello, {name}";
export const DASHBOARD_REMINDER =
  "Increase your visibility! Update your calendar to show clients you are ready for hire.";

// Availability calendar
export const MARK_AVAILABLE = "Mark Available";
export const MARK_BUSY = "Mark Busy";
export const MAKE_MONTH_AVAILABLE = "Make Month Available";
export const MAKE_MONTH_BUSY = "Make Month Busy";
export const NO_EDITABLE_MONTH_DATES = "No editable dates in this month";
export const TAP_DATES_FIRST = "Tap dates on the calendar first";
export const AVAILABILITY_UPDATED = "Availability updated!";
export const AVAILABILITY_UPDATED_BOOKED_KEPT = "Updated. Booked and past dates were kept unchanged.";
export const AVAILABILITY_DAY_PART_TITLE = "Choose availability";
export const AVAILABILITY_DAY_PART_MESSAGE = "Apply this to the selected date(s).";
export const DAY_PART_FULL = "Full day";
export const DAY_PART_FIRST_HALF = "First half";
export const DAY_PART_SECOND_HALF = "Second half";
export const DAY_PART_SHORT_FIRST = "1st half";
export const DAY_PART_SHORT_SECOND = "2nd half";
export const BOOKED_DATE_DETAILS_TITLE = "Booked on this date";
export const BOOKED_DATE_DETAILS_EMPTY = "No bookings on this date yet.";
export const BOOKED_DATE_DETAILS_LINE = "{service} · {date}\n{dayPart} · Client: {client} · Status: {status}";

// Bookings / events notebook
export const BOOKINGS_HEADING_TAKER = "Events Notebook";
export const BOOKINGS_SUBHEADING_TAKER =
  "Track client events, booking requests, budgets, paid amounts, and balances.";
export const BOOKINGS_SCOPE_PLACED = "My Bookings";
export const BOOKINGS_SCOPE_RECEIVED = "Client Bookings";
export const BOOKINGS_COUNT_LABEL = "Events";
export const BOOKINGS_EMPTY = "No events yet";
export const BOOKING_REQUESTS_EMPTY = "No booking requests yet";
export const EVENTS_ALL = "All";
export const EVENTS_UPCOMING = "Upcoming";
export const EVENTS_PENDING = "Pending";
export const EVENTS_COMPLETED = "Completed";
export const EVENTS_CANCELLED = "Cancelled";
export const EVENTS_ALL_TIME = "All Time";
export const EVENTS_FILTER_BY_MONTH = "Filter by Month";
export const EVENTS_SEARCH_HINT = "Search events, clients...";
export const EVENTS_TOTAL_BUDGET = "Total";
export const EVENTS_PAID_BUDGET = "Paid";
export const EVENTS_BALANCE_BUDGET = "Balance";
export const EVENTS_AVG_INCOME_PER_EVENT = "Avg: {amount}/event";
export const EVENTS_VIEW_ADVANCED_ANALYTICS = "View Advanced Analytics";

// Booking actions
export const EVENT_ACTION_CONFIRM_TITLE = "Confirm event update";
export const EVENT_ACTION_CONFIRM_MESSAGE = "Are you sure you want to {action} this booking?";
export const EVENT_CONFIRM_CONFLICTS_WARNING =
  "These unconfirmed events use the same creator, date, and time. They will be cancelled automatically before this booking is confirmed:";
export const EVENT_CONFLICTS_MORE_COUNT = "...and {count} more.";
export const CANCEL_EVENT_ACTION = "Cancel event";
export const KEEP_EVENT = "Keep event";
export const CONFIRM = "Confirm";
export const CANCEL = "Cancel";
export const MARK_COMPLETE = "Mark Complete";
export const BOOKING_UPDATED_TO = "Booking updated to {status}";
export const BOOKING_DEFAULT_CLIENT = "Client";
export const BOOKING_DEFAULT_TAKER = "Taker";

// Analytics
export const ANALYTICS_TITLE = "Financial Analytics";
export const ANALYTICS_RANGE_3_MONTHS = "Last 3 Months";
export const ANALYTICS_RANGE_6_MONTHS = "Last 6 Months";
export const ANALYTICS_RANGE_THIS_YEAR = "This Year";
export const ANALYTICS_RANGE_ALL_TIME = "All Time";
export const ANALYTICS_TOTAL_REVENUE = "Total Revenue";
export const ANALYTICS_TOTAL_EVENTS = "Total Events";
export const ANALYTICS_UPCOMING_INCOME = "Upcoming Income";
export const ANALYTICS_REALIZED_INCOME = "Realized Income";
export const ANALYTICS_MONTHLY_REVENUE_TREND = "Monthly Revenue Trend";
export const ANALYTICS_NOT_ENOUGH_DATA = "Not enough data";
export const ANALYTICS_EVENT_STATUS_BREAKDOWN = "Event Status Breakdown";
export const ANALYTICS_REVENUE_BY_SERVICE = "Revenue by Service";
export const ANALYTICS_OUTSTANDING_BALANCES = "Outstanding Balances";
export const ANALYTICS_NO_DATA = "No data";
export const ANALYTICS_CHART_UNAVAILABLE_ALL_TIME = "Chart not available for All Time";
export const ANALYTICS_NO_DATA_AVAILABLE = "No data available";
export const ANALYTICS_UPCOMING_EVENTS_COUNT = "Upcoming Events ({count})";
export const ANALYTICS_PAST_EVENTS_COUNT = "Past Events ({count})";
export const ANALYTICS_ALL_CAUGHT_UP = "All caught up! No outstanding balances.";
export const ANALYTICS_UNKNOWN_CLIENT = "Unknown Client";

// Portfolio performance
export const PORTFOLIO_TITLE = "Portfolio performance";
export const PORTFOLIO_PROFILE_VIEWS = "Profile views";
export const PORTFOLIO_LIKES_RECEIVED = "Likes received";
export const PORTFOLIO_SAVES = "Saves";
export const PORTFOLIO_POSTS = "Posts";
