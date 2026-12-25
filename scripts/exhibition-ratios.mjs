// 전시 이미지의 가로/세로 비율을 모아 둠 (피드에서 작품을 덜 자르고, 불러오는 동안 자리가 밀리지 않게).
// 전시 이미지를 새로 받은 뒤: node scripts/exhibition-ratios.mjs
import { readdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const out = {};
for (const f of readdirSync("public/exhibitions", { recursive: true }).filter((f) => /\.(jpe?g|png|webp)$/.test(f)).sort()) {
  const { width, height } = await sharp(`public/exhibitions/${f}`).metadata();
  out[`/exhibitions/${f}`] = Math.round((width / height) * 100) / 100;
}
writeFileSync("src/data/exhibition-ratios.json", JSON.stringify(out, null, 0).replaceAll(",", ",\n") + "\n");
console.log(`${Object.keys(out).length}장`);
