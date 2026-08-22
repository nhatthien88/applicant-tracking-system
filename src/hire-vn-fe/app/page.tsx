import { HomeHeader } from "@/components/home/home-header";
import { HomeHero } from "@/components/home/home-hero";
import { ResumeReviewSection } from "@/components/home/resume-review-section";
import { RoleEntrySection } from "@/components/home/role-entry-section";
import { WorkflowSection } from "@/components/home/workflow-section";
import { SiteFooter } from "@/components/layout/site-footer";


export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[var(--background)] text-[var(--foreground)]">
      <HomeHeader />
      <HomeHero />
      <RoleEntrySection />
      <WorkflowSection />
      <ResumeReviewSection />
      <SiteFooter/>
    </main>
  );
}