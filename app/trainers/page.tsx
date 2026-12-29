import type { Metadata } from "next";
import { TrainersDirectory } from "@/components/trainers/trainers-directory";

export const metadata: Metadata = {
  title: "Personal Trainers — Repwise",
  description:
    "Browse verified Repwise personal trainers, book 60-minute 1-on-1 video coaching sessions, and start direct coach chat.",
};

export default function TrainersPage() {
  return <TrainersDirectory />;
}
