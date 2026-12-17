import { notFound } from "next/navigation";
import { ModelReview } from "@/components/canvas/dev/ModelReview";
import { MODEL_VIEWS, type ModelName } from "@/components/canvas/dev/modelViews";

/** One modelled object close up, for review (`?view=` picks a view). Development only: a 404 in production. */
export default async function DevModelPage({
  params,
  searchParams,
}: {
  params: Promise<{ name: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { name } = await params;
  const { view } = await searchParams;
  if (!(name in MODEL_VIEWS)) notFound();
  return <ModelReview name={name as ModelName} initialView={view} />;
}
