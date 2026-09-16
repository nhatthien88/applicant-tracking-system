import { AppHeader } from "@/components/layout/app-header";
import { HomeHero } from "@/components/home/home-hero";
import { RoleEntrySection } from "@/components/home/role-entry-section";
import { WorkflowSection } from "@/components/home/workflow-section";
import { ResumeReviewSection } from "@/components/home/resume-review-section";
import { SiteFooter } from "@/components/layout/site-footer";

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <AppHeader />
      <main>
        <HomeHero />
        <RoleEntrySection />
        <WorkflowSection />
        <ResumeReviewSection />
      </main>
      <SiteFooter />
    </div>
  );
}
