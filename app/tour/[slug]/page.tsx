import { notFound } from "next/navigation";
import { getTourBySlug, getCategories } from "@/lib/wordpress";
import { Metadata } from "next";
import TourPageClient from "./TourPageClient";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tour = await getTourBySlug(slug);
  
  if (!tour) return {};

  return {
    title: `${tour.title.rendered} | Entertainer`,
    description: tour.excerpt?.rendered 
      ? tour.excerpt.rendered.replace(/<[^>]*>?/gm, '') 
      : "Live Tour details and tickets.",
  };
}

export default async function TourPage({ params }: Props) {
  const { slug } = await params;
  
  const [tour, categories] = await Promise.all([
    getTourBySlug(slug),
    getCategories(),
  ]);

  if (!tour) {
    notFound();
  }

  return <TourPageClient tour={tour} categories={categories} />;
}
