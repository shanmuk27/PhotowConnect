import {
  TOUR_CLIENT_1_BODY,
  TOUR_CLIENT_1_TITLE,
  TOUR_CLIENT_2_BODY,
  TOUR_CLIENT_2_TITLE,
  TOUR_CLIENT_3_BODY,
  TOUR_CLIENT_3_TITLE,
  TOUR_CLIENT_4_BODY,
  TOUR_CLIENT_4_TITLE,
  TOUR_CLIENT_5_BODY,
  TOUR_CLIENT_5_TITLE,
  TOUR_CLIENT_6_BODY,
  TOUR_CLIENT_6_TITLE,
  TOUR_CREATOR_1_BODY,
  TOUR_CREATOR_1_TITLE,
  TOUR_CREATOR_2_BODY,
  TOUR_CREATOR_2_TITLE,
  TOUR_CREATOR_3_BODY,
  TOUR_CREATOR_3_TITLE,
  TOUR_CREATOR_4_BODY,
  TOUR_CREATOR_4_TITLE,
  TOUR_CREATOR_5_BODY,
  TOUR_CREATOR_5_TITLE,
  TOUR_CREATOR_6_BODY,
  TOUR_CREATOR_6_TITLE,
  TOUR_GUEST_1_BODY,
  TOUR_GUEST_1_TITLE,
  TOUR_GUEST_2_BODY,
  TOUR_GUEST_2_TITLE,
  TOUR_GUEST_3_BODY,
  TOUR_GUEST_3_TITLE,
} from "./copy";

export type TourRole = "guest" | "client" | "creator";

export interface TourStep {
  title: string;
  body: string;
  target?: string;
  href?: string;
}

export function stepsForRole(role: TourRole): TourStep[] {
  switch (role) {
    case "client":
      return [
        { title: TOUR_CLIENT_1_TITLE(1, 6), body: TOUR_CLIENT_1_BODY, href: "/", target: "tour-takers" },
        { title: TOUR_CLIENT_2_TITLE(2, 6), body: TOUR_CLIENT_2_BODY, href: "/", target: "tour-search" },
        { title: TOUR_CLIENT_3_TITLE(3, 6), body: TOUR_CLIENT_3_BODY, href: "/", target: "tour-categories" },
        { title: TOUR_CLIENT_4_TITLE(4, 6), body: TOUR_CLIENT_4_BODY, href: "/events", target: "tour-events" },
        { title: TOUR_CLIENT_5_TITLE(5, 6), body: TOUR_CLIENT_5_BODY, href: "/", target: "tour-notifications" },
        { title: TOUR_CLIENT_6_TITLE(6, 6), body: TOUR_CLIENT_6_BODY, href: "/profile", target: "tour-profile" },
      ];
    case "creator":
      return [
        { title: TOUR_CREATOR_1_TITLE(1, 6), body: TOUR_CREATOR_1_BODY, href: "/", target: "tour-dashboard" },
        { title: TOUR_CREATOR_2_TITLE(2, 6), body: TOUR_CREATOR_2_BODY, href: "/", target: "tour-availability" },
        { title: TOUR_CREATOR_3_TITLE(3, 6), body: TOUR_CREATOR_3_BODY, href: "/", target: "tour-events" },
        { title: TOUR_CREATOR_4_TITLE(4, 6), body: TOUR_CREATOR_4_BODY, href: "/profile", target: "tour-profile" },
        { title: TOUR_CREATOR_5_TITLE(5, 6), body: TOUR_CREATOR_5_BODY, href: "/profile", target: "tour-new-post" },
        { title: TOUR_CREATOR_6_TITLE(6, 6), body: TOUR_CREATOR_6_BODY, href: "/profile/verify", target: "tour-verify" },
      ];
    case "guest":
    default:
      return [
        { title: TOUR_GUEST_1_TITLE(1, 3), body: TOUR_GUEST_1_BODY, href: "/", target: "tour-hero" },
        { title: TOUR_GUEST_2_TITLE(2, 3), body: TOUR_GUEST_2_BODY, href: "/", target: "tour-search" },
        { title: TOUR_GUEST_3_TITLE(3, 3), body: TOUR_GUEST_3_BODY, href: "/", target: "tour-signin" },
      ];
  }
}
