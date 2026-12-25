import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { marked } from "marked";

export const metadata: Metadata = { title: "추천 피드 설계", robots: { index: false } };

/** docs/ 의 설계 문서를 그대로 보여 줌. 내부 문서라 개발 서버에서만 열림 */
export default function FeedDoc() {
  if (process.env.NODE_ENV === "production") notFound();
  const read = (name: string) => readFileSync(join(process.cwd(), "docs", name), "utf8");
  // 우리가 쓴 문서만 읽으므로 HTML 을 그대로 넣어도 됨
  const html = marked.parse(read("feed-recommendation.md").replaceAll("(feed.sql)", "(#sql)"), { async: false });
  return (
    <main className="mx-auto max-w-3xl px-5 pb-20 pt-5">
      <nav className="flex gap-4 text-sm font-semibold text-accent">
        <Link href="/">‹ 홈</Link>
        <Link href="/feed">추천 피드 열기</Link>
      </nav>
      <article className="doc mt-4" dangerouslySetInnerHTML={{ __html: html.replaceAll("<table>", '<div class="doc-table"><table>').replaceAll("</table>", "</table></div>") }} />
      <section className="doc">
        <h2 id="sql">SQL 예시 (feed.sql)</h2>
        <pre><code>{read("feed.sql")}</code></pre>
      </section>
    </main>
  );
}
