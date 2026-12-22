import { HomeClient } from "@/components/HomeClient";
import { SeenTicker } from "@/components/ticker/SeenTicker";
import { demoTicker } from "@/lib/ticker";

export default function Home() {
  return <HomeClient ticker={<SeenTicker items={demoTicker()} />} />;
}
