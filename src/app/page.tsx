import { CategoriesSection } from "@/components/sections/categories";
import { CommunitySection } from "@/components/sections/community";
import { CommunityPulse } from "@/components/sections/community-pulse";
import { Hero } from "@/components/sections/hero";
import { PopularSolutionsSection } from "@/components/sections/popular-solutions";
import { TrendingProblemsSection } from "@/components/sections/trending-problems";

export default function HomePage() {
  return (
    <>
      <Hero />
      <CommunityPulse />
      <TrendingProblemsSection />
      <CategoriesSection />
      <PopularSolutionsSection />
      <CommunitySection />
    </>
  );
}

