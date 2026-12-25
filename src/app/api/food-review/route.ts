// 사진 보정 비교(/food/compare)의 결정을 scripts/food_review.json 에 저장. 개발 서버에서만 동작
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { connection } from "next/server";
import edits from "@/../scripts/food_edits.json";

const FILE = join(process.cwd(), "scripts", "food_review.json");
const off = () => process.env.NODE_ENV === "production";

export async function GET() {
  await connection();
  if (off()) return new Response("Not found", { status: 404 });
  try {
    return Response.json(JSON.parse(await readFile(FILE, "utf8")));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return Response.json({});
    return new Response("food_review.json 을 읽지 못했어요", { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (off()) return new Response("Not found", { status: 404 });
  const body = (await req.json()) as Record<string, { pick?: string; note?: string }>;
  const clean: Record<string, { pick: string; note?: string }> = {};
  for (const id of Object.keys(edits)) {
    const v = body?.[id];
    if (!v || !["edit", "original", "redo"].includes(v.pick ?? "")) continue;
    clean[id] = { pick: v.pick!, ...(typeof v.note === "string" && v.note.trim() ? { note: v.note.trim().slice(0, 300) } : {}) };
  }
  await writeFile(FILE, JSON.stringify(clean, null, 1) + "\n");
  return Response.json({ saved: Object.keys(clean).length });
}
