import { ExploreSection } from "@/components/home/explore-section";
import { HeroSection } from "@/components/home/hero-section";
import { JourneySection } from "@/components/home/journey-section";
import { ProfileSection } from "@/components/home/profile-section";
import { getPortfolio, getProfessionalLinks } from "@/lib/portfolio";

export default async function Home() {
  const portfolio = await getPortfolio();
  const professionalLinks = getProfessionalLinks(portfolio.links);

  return (
    <>
      <HeroSection
        name={portfolio.name}
        headline={portfolio.headline}
        bio={portfolio.bio}
        professionalLinks={professionalLinks}
      />
      <ProfileSection
        interests={portfolio.interests}
        skills={portfolio.skills}
      />
      <JourneySection journey={portfolio.journey} />
      <ExploreSection />
    </>
  );
}