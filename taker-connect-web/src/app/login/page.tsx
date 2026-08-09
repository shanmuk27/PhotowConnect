import type { Metadata } from "next";
import { LoginScreen } from "@/components/auth/login-screen";

export const metadata: Metadata = { title: "Sign in" };

interface PageProps {
  searchParams: Promise<{ from?: string | string[] }>;
}

export default async function Page({ searchParams }: PageProps) {
  const { from } = await searchParams;
  const fromPath = Array.isArray(from) ? from[0] : from;
  return <LoginScreen from={fromPath} />;
}
