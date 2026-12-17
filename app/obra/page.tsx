import type { Metadata } from "next";
import { Inversion } from "@/components/Inversion";

export const metadata: Metadata = {
  title: "Obra",
};

export default function Page() {
  return <Inversion />;
}
