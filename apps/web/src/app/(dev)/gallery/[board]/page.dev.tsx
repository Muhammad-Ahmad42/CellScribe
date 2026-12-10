import "@cellscribe/tokens/gallery.css";

import { notFound } from "next/navigation";

import { GalleryBoard, isBoard } from "@/dev/gallery";

type GalleryPageProps = { params: Promise<{ board: string }> };

export default async function GalleryPage({ params }: GalleryPageProps) {
  const { board } = await params;
  if (!isBoard(board)) notFound();
  return <GalleryBoard board={board} />;
}
// The gallery route: one foundation board per page; the (dev) layout refuses it outside mock builds.
