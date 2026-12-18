import type { Metadata } from "next";
import { Boveda } from "@/components/Boveda";

export const metadata: Metadata = {
  title: "Bóveda",
};

export default function Page() {
  return <Boveda />;
}
