import { Suspense } from "react";
import { notFound } from "next/navigation";
import { galleryMeta } from "@/lib/seo";
import { AREA_BY_ID } from "@/data/areas";
import { GALLERIES, GALLERY_BY_ID } from "@/lib/galleries";
import { GalleryView } from "./GalleryView";

export function generateStaticParams() {
  return GALLERIES.map((g) => ({ id: g.id }));
}

export async function generateMetadata({ params }: PageProps<"/gallery/[id]">) {
  const { id } = await params;
  const g = GALLERY_BY_ID[id];
  return g ? galleryMeta(g, AREA_BY_ID[g.area].name) : {};
}

// params 는 Suspense 안에서 읽어 앱 셸(공통 프리페치)을 링크마다 재사용할 수 있게 함
export default function Page({ params }: PageProps<"/gallery/[id]">) {
  return (
    <Suspense fallback={<div className="h-[60vh] animate-pulse bg-surface" />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<PageProps<"/gallery/[id]">, "params">) {
  const { id } = await params;
  if (!GALLERY_BY_ID[id]) notFound();
  return <GalleryView id={id} />;
}
