import { VerificationScreen } from "@/components/profile/verification-screen";

export const metadata = { title: "Verification" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ role?: string | string[] }>;
}) {
  const { role } = await searchParams;
  const roleValue = Array.isArray(role) ? role[0] : role;
  return <VerificationScreen roleOverride={roleValue} />;
}
