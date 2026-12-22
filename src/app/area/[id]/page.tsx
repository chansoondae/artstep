import { Suspense } from "react";
import { notFound } from "next/navigation";
import { areaMeta } from "@/lib/seo";
import { AREAS, AREA_BY_ID, type AreaId } from "@/data/areas";
import { AreaView } from "./AreaView";

export function generateStaticParams() {
  return AREAS.map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: PageProps<"/area/[id]">) {
  const { id } = await params;
  const a = AREA_BY_ID[id as AreaId];
  return a ? areaMeta(a) : {};
}

// params 는 Suspense 안에서 읽어 앱 셸(공통 프리페치)을 링크마다 재사용할 수 있게 함
export default function Page({ params }: PageProps<"/area/[id]">) {
  return (
    <Suspense fallback={<div className="h-[60vh] animate-pulse bg-surface" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<PageProps<"/area/[id]">, "params">) {
  const { id } = await params;
  if (!AREA_BY_ID[id as AreaId]) notFound();
  return <AreaView id={id as AreaId} />;
}
