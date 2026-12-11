import type { Metadata } from "next";
import { StatsScreen } from "@/components/quiz/StatsScreen";

export const metadata: Metadata = {
  title: "成績",
};

export default function StatsPage() {
  return <StatsScreen />;
}
