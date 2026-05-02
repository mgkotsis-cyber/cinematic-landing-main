export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { getPostBySlug, getCategories } from "@/lib/wordpress";
import { toPlainText } from "@/lib/post-utils";
import { Metadata } from "next";
import EventPageClient from "./EventPageClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  const title = toPlainText(post.title.rendered);
  return {
    title: `${title} | Entertainer`,
    description: toPlainText(post.excerpt?.rendered ?? ""),
  };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const [post, categories] = await Promise.all([
    getPostBySlug(slug),
    getCategories(),
  ]);

  if (!post) notFound();

  return <EventPageClient post={post} categories={categories} />;
}
