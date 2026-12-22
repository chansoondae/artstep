import { Footprints } from "lucide-react";
import { FACE_BY_ID } from "@/data/faces";
import { frameColor, shapeCls, type Shape } from "@/lib/look";

/** 종합 레벨마다 다른 테두리: 1–2 선, 3–4 은빛, 5–6 금빛, 7 이중 금빛 */
const RING = ["", "ring-1 ring-line", "ring-1 ring-line", "ring-1 ring-line", "face-silver", "face-silver", "face-silver", "face-gold", "face-gold", "face-gold", "face-master"];

/** frame 을 고르면 레벨 테두리 대신 그 색 테두리, shape 로 얼굴 모양 */
export function FaceAvatar({
  face,
  rank = 1,
  size = 40,
  shape,
  frame,
  className = "",
}: {
  face: string | null;
  rank?: number;
  size?: number;
  shape?: Shape;
  frame?: string;
  className?: string;
}) {
  const f = face ? FACE_BY_ID[face] : null;
  const color = frameColor(frame);
  const w = Math.max(2, Math.round(size / 22));
  return (
    <span
      style={{ width: size, height: size, ...(color ? { boxShadow: `0 0 0 ${w}px ${color}, 0 0 0 ${w + 1}px rgb(0 0 0 / 0.08)` } : null) }}
      className={`relative inline-grid shrink-0 place-items-center overflow-hidden bg-accent text-on-accent ${shapeCls(shape)} ${color ? "" : (RING[rank] ?? "")} ${className}`}
    >
      {f ? (
        // eslint-disable-next-line @next/next/no-img-element -- 작은 정사각 초상
        <img src={`/faces/${f.id}.jpg`} alt={`${f.name} (${f.work})`} className="size-full object-cover" />
      ) : (
        <Footprints size={size * 0.5} />
      )}
    </span>
  );
}
