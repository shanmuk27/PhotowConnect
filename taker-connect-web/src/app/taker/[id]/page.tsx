import { notFound } from "next/navigation";
import { getTakerDetail, getAllTakerIds } from "@/lib/data/taker-detail";
import { TakerDetailScreen } from "@/components/taker/taker-detail";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllTakerIds().map((id) => ({ id: String(id) }));
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const taker = getTakerDetail(Number(id));
  if (!taker) return { title: "Taker not found" };
  return {
    title: taker.name,
    description: `${taker.service ?? "Professional photographer"} · ${taker.rating?.toFixed(1) ?? "New"} rating · ${taker.location ?? "India"}`,
  };
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  const taker = getTakerDetail(Number(id));
  if (!taker) notFound();
  return (
    <div className="animate-fade-in">
      <TakerDetailScreen taker={taker} />
    </div>
  );
}
