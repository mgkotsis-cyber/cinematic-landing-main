 "use client";

import { usePathname } from "next/navigation";

export default function CategoryLoading() {
  const pathname = usePathname();
  const isFood = pathname?.includes("/category/food");
  const logoSrc = isFood ? "/cooking-network-logo.svg" : "/logo-horizontal.svg";
  const logoAlt = isFood ? "Cooking Network" : "Entertainer";

  return (
    <main className="container">
      <div className="brandLoading" aria-hidden="true">
        <strong className="brandLoadingLogo">
          <img src={logoSrc} alt={logoAlt} />
        </strong>
        <div className="brandLoadingBar">
          <span />
        </div>
      </div>
      <div className="pageSkeleton" aria-hidden="true">
        <section className="heroSkeleton">
          <div className="skimmer skeletonPill" />
          <div className="skimmer skeletonTitle" />
          <div className="skimmer skeletonText" />
          <div className="skimmer skeletonTextShort" />
          <div className="skimmer skeletonButton" />
        </section>
        <section className="rowsSkeleton">
          <div className="skimmer skeletonRowTitle" />
          <div className="skeletonCards">
            <div className="skimmer skeletonCard" />
            <div className="skimmer skeletonCard" />
            <div className="skimmer skeletonCard" />
            <div className="skimmer skeletonCard" />
          </div>
        </section>
      </div>
    </main>
  );
}
