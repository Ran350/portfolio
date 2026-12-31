import { ArtsPage } from "@/feature/arts/routes/ArtsPage";
import { createMetadata } from "@/lib/metadata";

export const metadata = createMetadata({
  title: "Ran350 | Arts",
  description: "Ran350 が制作したジェネラティブアートの一覧です。",
  path: "/arts",
});

export default function ArtsIndexPage() {
  return <ArtsPage />;
}
