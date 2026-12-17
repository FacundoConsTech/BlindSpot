import type { Metadata } from "next";
import { Checklist } from "@/components/Checklist";

export const metadata: Metadata = {
  title: "Filtro",
};

export default function Page() {
  return <Checklist />;
}
