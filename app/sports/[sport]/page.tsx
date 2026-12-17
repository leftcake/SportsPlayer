import { notFound } from "next/navigation";
import PlatformWorkspace from "../../../features/platform/platform-workspace";
import { sportSlugs, sportFromSlug } from "../../../lib/sports/routes";
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.entries(sportSlugs)
    .filter(([id]) => id !== "tt")
    .map(([, sport]) => ({ sport }));
}
export default async function SportPage({
  params,
}: {
  params: Promise<{ sport: string }>;
}) {
  const { sport } = await params;
  const id = sportFromSlug(sport);
  if (!id) notFound();
  return <PlatformWorkspace initialView={"sport/" + id} />;
}
