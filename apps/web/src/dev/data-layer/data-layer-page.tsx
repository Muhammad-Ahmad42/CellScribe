import { getMessages } from "next-intl/server";

import { PageHeader } from "@/components/layout/page-header";

import { DataLayerView } from "./data-layer-view";
import { readDataPageWords } from "./data-words";

export async function DataLayerPage() {
  const words = readDataPageWords(await getMessages());
  return (
    <main
      id="main"
      className="mx-auto flex max-w-page flex-col gap-page-region px-page-inline pt-12 pb-page-bottom outline-none"
    >
      <PageHeader title={words.data.title} description={words.data.intro} />
      <DataLayerView words={words} />
    </main>
  );
}
// The development data page (06 §13): its header and the sample feature, with words read on the server and passed down.
