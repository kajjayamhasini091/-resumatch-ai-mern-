import React, { useEffect, useState } from "react";
import {
  api,
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
} from "./api/client";
import { AuthModal } from "./components/AuthModal";
import { Layout } from "./components/Layout";
import { AtsScanner } from "./pages/AtsScanner";
import { CareerSuite } from "./pages/CareerSuite";
import { LandingHub } from "./pages/LandingHub";
import { LearningRoadmap } from "./pages/LearningRoadmap";
import { PrivacySettings } from "./pages/PrivacySettings";
import { ProfileBuilder } from "./pages/ProfileBuilder";
import { ResumeWizard } from "./pages/ResumeWizard";
import { WeaknessReport } from "./pages/WeaknessReport";
import type {
  HealthInfo,
  JobDescriptionItem,
  PageRoute,
  ResumeItem,
  StudentProfile,
  UserInfo,
} from "./types";

export const App: React.FC = () => {
  const [route, setRoute] = useState<PageRoute>("hub");
  const [user, setUser] = useState<UserInfo | null>(getStoredUser);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [jds, setJds] = useState<JobDescriptionItem[]>([]);
  const [health, setHealth] = useState<HealthInfo | null>(null);

  const [selectedJDId, setSelectedJDId] = useState<number | null>(null);
  const [selectedResumeForAts, setSelectedResumeForAts] = useState<number | null>(null);

  const refreshAll = async () => {
    if (!getStoredToken()) return;
    try {
      const [prof, resList, jdList] = await Promise.all([
        api.getProfile(),
        api.listResumes(),
        api.listJDs(),
      ]);
      setProfile(prof);
      setResumes(resList);
      setJds(jdList);
    } catch {
      clearAuthSession();
      setUser(null);
      setProfile(null);
      setResumes([]);
      setJds([]);
    }
  };

  useEffect(() => {
    api.health().then(setHealth).catch(() => {});
    if (getStoredToken()) {
      refreshAll();
    }
  }, []);

  const handleStartDemo = async () => {
    const res = await api.demoLogin();
    saveAuthSession(res.access_token, res.user);
    setUser(res.user);
    await refreshAll();
  };

  const handleAuthenticated = async (authUser: UserInfo) => {
    setUser(authUser);
    await refreshAll();
  };

  const handleLogout = () => {
    clearAuthSession();
    setUser(null);
    setProfile(null);
    setResumes([]);
    setJds([]);
    setRoute("hub");
  };

  const handleProtectedNavigate = async (nextRoute: PageRoute) => {
    if (nextRoute !== "hub" && !getStoredToken()) {
      await handleStartDemo();
    }
    setRoute(nextRoute);
  };

  return (
    <Layout
      activeRoute={route}
      onNavigate={handleProtectedNavigate}
      user={user}
      profileCompletion={profile?.completion_pct ?? 0}
      health={health}
      onOpenAuth={() => setAuthModalOpen(true)}
      onLogout={handleLogout}
    >
      {route === "hub" && (
        <LandingHub
          user={user}
          profile={profile}
          resumes={resumes}
          onNavigate={handleProtectedNavigate}
          onStartDemo={handleStartDemo}
          onOpenAuth={() => setAuthModalOpen(true)}
          onUploadedResume={(r) => {
            setSelectedResumeForAts(r.id);
            refreshAll();
          }}
          onCreatedJD={(jd) => {
            setSelectedJDId(jd.id);
            refreshAll();
          }}
        />
      )}

      {route === "profile" && (
        <ProfileBuilder
          profile={profile}
          onProfileSaved={(p) => setProfile(p)}
          onGenerateResumeClick={() => setRoute("wizard")}
        />
      )}

      {route === "wizard" && (
        <ResumeWizard
          profile={profile}
          resumes={resumes}
          jds={jds}
          selectedJDId={selectedJDId}
          onResumesChanged={async () => {
            setResumes(await api.listResumes());
          }}
          onRunAtsForResume={(id) => {
            setSelectedResumeForAts(id);
            setRoute("ats");
          }}
          onNavigate={handleProtectedNavigate}
        />
      )}

      {route === "ats" && (
        <AtsScanner
          resumes={resumes}
          jds={jds}
          preselectedResumeId={selectedResumeForAts}
          onResumesChanged={async () => {
            setResumes(await api.listResumes());
          }}
          onJDsChanged={async () => {
            setJds(await api.listJDs());
          }}
        />
      )}

      {route === "weakness" && (
        <WeaknessReport jds={jds} onNavigate={handleProtectedNavigate} />
      )}

      {route === "roadmap" && (
        <LearningRoadmap onProfileUpdated={(p) => setProfile(p)} />
      )}

      {route === "career" && (
        <CareerSuite
          resumes={resumes}
          jds={jds}
          onCreatedJDAndNavigate={(jd, targetRoute) => {
            setSelectedJDId(jd.id);
            refreshAll();
            setRoute(targetRoute);
          }}
        />
      )}

      {route === "privacy" && (
        <PrivacySettings health={health} onAccountDeleted={handleLogout} />
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </Layout>
  );
};
