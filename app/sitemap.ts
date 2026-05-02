import { MetadataRoute } from "next";
import { getPosts, getCategories } from "@/lib/wordpress";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL && process.env.NEXT_PUBLIC_SITE_URL.length > 0
    ? process.env.NEXT_PUBLIC_SITE_URL
    : "https://entertainer.gr";
const url = /^https?:\/\//i.test(siteUrl) ? siteUrl : `https://${siteUrl}`;

export const revalidate = 86400; // 24 hours

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    try {
        const posts = await getPosts();
        const categories = await getCategories();

        const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
            url: `${url}/posts/${post.slug}`,
            lastModified: new Date(post.modified || post.date || Date.now()),
            changeFrequency: 'weekly',
            priority: 0.8,
        }));

        const categoryEntries: MetadataRoute.Sitemap = categories.map((cat) => ({
            url: `${url}/category/${cat.slug}`,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 0.9,
        }));

        return [
            {
                url: url,
                lastModified: new Date(),
                changeFrequency: 'daily',
                priority: 1,
            },
            {
                url: `${url}/podcasts`,
                lastModified: new Date(),
                changeFrequency: 'daily',
                priority: 0.9,
            },
            {
                url: `${url}/tickets`,
                lastModified: new Date(),
                changeFrequency: 'daily',
                priority: 0.9,
            },
            ...categoryEntries,
            ...postEntries,
        ];
    } catch (error) {
        console.error("Failed to generate sitemap", error);
        return [
            {
                url: url,
                lastModified: new Date(),
            }
        ];
    }
}
