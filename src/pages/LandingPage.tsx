import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components';
import {
  CityShowcase,
  ExperienceShowcase,
  FeaturesSection,
  FinalCTA,
  HeroSection,
  HowItWorks,
  LandingFooter,
  LandingHeader,
  PlanRoomShowcase,
  SocialPresence,
} from '@/components/landing';
import {
  LANDING_DEMO_PLAN_ID,
  type LandingActivityItem,
  type LandingExperience,
} from '@/components/landing/landingData';
import {
  ROUTES,
  buildCreatePlanPath,
  buildExplorePath,
  buildPlanRoomPath,
} from '@/routes/paths';
import { planService, savedExperiencesService } from '@/services';
import '@/styles/landing.css';

/**
 * Public entry point (`/`): Gather Landing Page integrated with React Router
 * and shared demo services (bookmarks via savedExperiencesService, demo Plan Room links).
 * Styles remain strictly scoped under `.gl-root`.
 */
export function LandingPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    savedExperiencesService.getSavedIds()
  );

  useEffect(() => {
    let active = true;
    void savedExperiencesService
      .fetchSavedIds()
      .then((ids) => {
        if (active) setSavedIds(ids);
      })
      .catch(() => {
        // Keep cached saved IDs
      });
    return () => {
      active = false;
    };
  }, []);

  const openHome = () => navigate(ROUTES.HOME);
  const openExplore = () => navigate(ROUTES.EXPLORE);
  const openBengaluru = () => navigate(buildExplorePath({ city: 'Bengaluru' }));
  const openCreatePlan = (experienceId?: string) =>
    navigate(buildCreatePlanPath(experienceId));

  const openDemoPlan = async (planId = LANDING_DEMO_PLAN_ID) => {
    const exists = await planService.getPlanById(planId);
    if (exists) {
      navigate(buildPlanRoomPath(planId));
    } else {
      navigate(ROUTES.HOME);
    }
  };

  const handleToggleSave = async (experience: LandingExperience) => {
    try {
      const result = await savedExperiencesService.toggleSavedAsync(experience.experienceId);
      setSavedIds(result.ids);
      showToast({
        title: result.saved ? `Saved ${experience.title}` : `Removed ${experience.title}`,
        description: result.saved ? 'Synced to Saved experiences on your Profile.' : undefined,
        tone: result.saved ? 'success' : 'info',
      });
    } catch {
      const fallback = savedExperiencesService.toggleSaved(experience.experienceId);
      setSavedIds(fallback.ids);
    }
  };

  const handleSelectExperience = (experience: LandingExperience) => {
    navigate(buildExplorePath({ q: experience.title }));
  };

  const handleSocialAction = (item: LandingActivityItem) => {
    if (item.actionType === 'open-demo-plan' && item.planId) {
      void openDemoPlan(item.planId);
      return;
    }
    openCreatePlan(item.experienceId);
  };

  return (
    <div className="gl-root">
      <LandingHeader onLogin={openHome} onGetStarted={openHome} />

      <main className="gl-main">
        <HeroSection onExplore={openExplore} onCreatePlan={openCreatePlan} />
        <ExperienceShowcase
          savedIds={savedIds}
          onToggleSave={(exp) => void handleToggleSave(exp)}
          onSelectExperience={handleSelectExperience}
          onCreatePlan={openCreatePlan}
          onExploreAll={openExplore}
        />
        <HowItWorks />
        <SocialPresence onAction={handleSocialAction} />
        <PlanRoomShowcase onConfirm={() => void openDemoPlan(LANDING_DEMO_PLAN_ID)} />
        <FeaturesSection />
        <CityShowcase onDiscoverCity={openBengaluru} />
        <FinalCTA onGetStarted={openHome} onExplore={openExplore} />
      </main>

      <LandingFooter onExplore={openExplore} onOpenHome={openHome} />
    </div>
  );
}

export default LandingPage;
