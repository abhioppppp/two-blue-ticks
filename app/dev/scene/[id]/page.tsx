import { notFound } from "next/navigation";
import { SCENE_IDS, type SceneId } from "@/config/journey";
import { DevScene } from "./DevScene";

/** One scene alone with a progress slider. Development only: a 404 in production builds. */
export default async function DevScenePage({ params }: { params: Promise<{ id: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { id } = await params;
  if (!(SCENE_IDS as readonly string[]).includes(id)) notFound();
  return <DevScene id={id as SceneId} />;
}
