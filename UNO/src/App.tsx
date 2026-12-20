import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Mail, Shield, XCircle } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { ApplicationPortal } from './components/ApplicationPortal';
import { ApplicationTracker } from './components/ApplicationTracker';
import { LiveNewsAndGallery } from './components/LiveNewsAndGallery';
import { StatusPopupModal, type StatusPopupPayload } from './components/StatusPopupModal';
import { UnoGlobeScene } from './components/UnoGlobeScene';
import { ASSETS } from './data/unoContent';
import type { PublicStatusNotice, PublicSummaryResponse } from './types';

const EMPTY_SUMMARY: PublicSummaryResponse = {
  metrics: {
    totalApplications: 0,
    acceptedCount: 0,
    processingCount: 0,
    declinedCount: 0,
    activeMissions: 12,
    emailsDispatched: 0,
  },
  recentNotices: [],
  adverts: [],
};

function isAdminPathname(pathname: string): boolean {
  return /^\/admin(\/|$)/i.test(pathname);
}

export default function App() {
  const [summary, setSummary] = useState<PublicSummaryResponse>(EMPTY_SUMMARY);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isAdminPathname(window.location.pathname) : false,
  );
  const [popupData, setPopupData] = useState<StatusPopupPayload | null>(null);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(isAdminPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setIsAdminRoute(isAdminPathname(path));
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const loadSummary = useCallback(async () => {
    try {
      const res = await fetch('/api/public/summary');
      if (!res.ok) return;
      const json = (await res.json()) as PublicSummaryResponse;
      setSummary(json);
    } catch {
      // keep existing state cleanly on transient error
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleApplicationSubmitted = (
    notice: PublicStatusNotice,
    recipientEmail: string,
    personnelName: string,
  ) => {
    void loadSummary();
    setPopupData({
      caseId: notice.caseId,
      status: 'Processing',
      applicationType: notice.applicationType,
      subCategory: notice.subCategory,
      personnelName,
      missionZone: notice.missionZone,
      applicantMode: notice.applicantMode,
      recipientEmail,
      adminNote: `Your petition has been received and assigned Case ID ${notice.caseId}. Once Command Administration approves or updates your request, an official write-up will be dispatched to ${recipientEmail}.`,
      emailDispatchStatus: 'Pending Command Review',
      updatedAt: notice.updatedAt,
      titleOverride: 'Application Submitted — On Processing',
    });
  };

  // Standalone /admin/ view
  if (isAdminRoute) {
    return (
      <>
        <AdminPanel
          onClose={() => navigateTo('/')}
          onDataChanged={() => void loadSummary()}
          onOpenPopup={setPopupData}
        />
        <StatusPopupModal data={popupData} onClose={() => setPopupData(null)} />
      </>
    );
  }

  return (
    <div className="relative min-h-screen bg-white text-[#0B223D] overflow-x-clip">
      {/* Subtle fixed UNO emblem watermark background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 uno-emblem-watermark"
      />

      {/* Top Bar Contract: exactly 3 zones separated by gap-8 with attached logo as heading */}
      <header className="sticky top-0 z-40 border-b border-[#D2E0EE] bg-white/95">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between gap-8">
          <a href="#overview" className="flex items-center gap-2.5 shrink-0">
            <img
              src={ASSETS.seal}
              alt="International Monetary Fund Seal"
              className="h-9 w-9 sm:h-10 sm:w-10 object-contain shrink-0"
            />
            <img
              src={ASSETS.logo}
              alt="International Monetary Fund"
              className="h-3.5 sm:h-4 w-auto max-w-[175px] sm:max-w-[250px] object-contain"
            />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#39536E]">
            <a href="#overview" className="hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0">
              Overview
            </a>
            <a href="#news" className="hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0">
              Live News
            </a>
            <a href="#missions" className="hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0">
              Missions
            </a>
            <a href="#apply" className="hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0">
              Apply
            </a>
            <a href="#track" className="hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0">
              Track
            </a>
          </nav>

          <a
            href="#apply"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#004C97] text-white hover:bg-[#003A73] transition-colors whitespace-nowrap shrink-0"
          >
            Apply Now
          </a>
        </div>
      </header>

      <main className="relative z-10">
        {/* 3D Interactive Hero Section */}
        <section id="overview" className="relative pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="flex items-center gap-3.5 pt-1">
                  <img
                    src={ASSETS.seal}
                    alt="International Monetary Fund Seal"
                    className="h-14 w-14 sm:h-16 sm:w-16 object-contain shrink-0"
                  />
                  <img
                    src={ASSETS.logo}
                    alt="International Monetary Fund"
                    className="h-4 sm:h-6 w-auto max-w-[220px] sm:max-w-[340px] object-contain object-left"
                  />
                </div>
                <h1 className="font-display text-5xl sm:text-6xl lg:text-[62px] font-bold leading-[1.02] tracking-tight text-[#0B223D] [text-wrap:balance]">
                  Global Peacekeeping Retirement &amp; Leave Portal
                </h1>
                <p className="text-base sm:text-lg text-[#4B627B] leading-relaxed max-w-xl">
                  Serving military men and women—or authorized spouses, partners, and family relations—can submit
                  retirement or leave petitions directly, track official decisions, and receive formal approval letters
                  by email.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <a
                    href="#apply"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#004C97] px-6 py-3 text-sm font-semibold text-white hover:bg-[#003A73] transition-colors whitespace-nowrap shrink-0"
                  >
                    Submit Application
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href="#track"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#C5D5E6] bg-white px-6 py-3 text-sm font-medium text-[#0B223D] hover:border-[#004C97] hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0"
                  >
                    Track Application Status
                  </a>
                </div>

                {/* Quick interactive status preview triggers */}
                <div className="pt-4 border-t border-[#D2E0EE] flex flex-wrap items-center gap-5 text-xs font-medium text-[#4B627B]">
                  <button
                    type="button"
                    onClick={() => {
                      const match = summary.recentNotices.find((n) => n.status === 'Accepted');
                      if (match) {
                        setPopupData({
                          caseId: match.caseId,
                          status: 'Accepted',
                          applicationType: match.applicationType,
                          subCategory: match.subCategory,
                          personnelName: match.maskedName,
                          missionZone: match.missionZone,
                          applicantMode: match.applicantMode,
                          adminNote: match.adminNote,
                          emailDispatchStatus: match.emailDispatchStatus,
                          updatedAt: match.updatedAt,
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 hover:text-[#0F7A4D] transition-colors"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0F7A4D]" aria-hidden="true" />
                    Accepted Pop-Up
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const match = summary.recentNotices.find((n) => n.status === 'Processing');
                      if (match) {
                        setPopupData({
                          caseId: match.caseId,
                          status: 'Processing',
                          applicationType: match.applicationType,
                          subCategory: match.subCategory,
                          personnelName: match.maskedName,
                          missionZone: match.missionZone,
                          applicantMode: match.applicantMode,
                          adminNote: match.adminNote,
                          emailDispatchStatus: match.emailDispatchStatus,
                          updatedAt: match.updatedAt,
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 hover:text-[#B45309] transition-colors"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
                    Processing Pop-Up
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const match = summary.recentNotices.find((n) => n.status === 'Declined');
                      if (match) {
                        setPopupData({
                          caseId: match.caseId,
                          status: 'Declined',
                          applicationType: match.applicationType,
                          subCategory: match.subCategory,
                          personnelName: match.maskedName,
                          missionZone: match.missionZone,
                          applicantMode: match.applicantMode,
                          adminNote: match.adminNote,
                          emailDispatchStatus: match.emailDispatchStatus,
                          updatedAt: match.updatedAt,
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1.5 hover:text-[#B91C1C] transition-colors"
                  >
                    <XCircle className="h-3.5 w-3.5 text-[#B91C1C]" aria-hidden="true" />
                    Declined Pop-Up
                  </button>
                </div>
              </div>

              {/* 3D Interactive Three.js UNO Command Globe */}
              <div className="lg:col-span-6">
                <div className="relative h-[380px] sm:h-[460px] lg:h-[500px] w-full">
                  <UnoGlobeScene />
                  <p className="mt-1 text-center text-xs text-[#4B627B]">
                    Drag to rotate the 3D orbital mission command globe
                  </p>
                </div>
              </div>
            </div>

            {/* Full-width 4-Column Metric Bar below Hero split */}
            <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-[#D2E0EE] pt-8">
              <div>
                <div className="text-xs text-[#4B627B]">Active Mission Sectors</div>
                <div className="mt-1 font-display text-4xl font-semibold text-[#0B223D] tabular-nums">
                  {summary.metrics.activeMissions}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4B627B]">Accepted Decisions</div>
                <div className="mt-1 font-display text-4xl font-semibold text-[#0F7A4D] tabular-nums">
                  {summary.metrics.acceptedCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4B627B]">Currently On Processing</div>
                <div className="mt-1 font-display text-4xl font-semibold text-[#B45309] tabular-nums">
                  {summary.metrics.processingCount}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#4B627B]">Decision Emails Logged</div>
                <div className="mt-1 font-display text-4xl font-semibold text-[#004C97] tabular-nums">
                  {summary.metrics.emailsDispatched}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Active Military News Advert Strip + Live Watchable Feed + Worldwide Mission Gallery */}
        <LiveNewsAndGallery adverts={summary.adverts} />

        {/* Retirement & Leave Application Form (Self or Spouse/Partner/Relation) */}
        <ApplicationPortal onSubmitted={handleApplicationSubmitted} />

        {/* Application Status Tracker & Recent Decisions Pop-Up Table */}
        <ApplicationTracker
          recentNotices={summary.recentNotices}
          onOpenPopup={setPopupData}
        />
      </main>

      {/* Clean Institutional Footer */}
      <footer className="relative z-10 border-t border-[#D2E0EE] bg-[#F4F8FC] py-12">
        <div className="mx-auto max-w-6xl px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex items-center gap-3.5">
            <img
              src={ASSETS.seal}
              alt="International Monetary Fund Seal"
              className="h-12 w-12 object-contain shrink-0"
            />
            <div className="flex flex-col gap-1.5">
              <img
                src={ASSETS.logo}
                alt="International Monetary Fund"
                className="h-4 sm:h-5 w-auto max-w-[240px] object-contain object-left"
              />
              <p className="text-xs text-[#4B627B]">
                Global peacekeeping retirement, leave coordination, and diplomatic personnel administration.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#39536E]">
            <a href="#apply" className="hover:text-[#004C97] transition-colors">
              File Petition
            </a>
            <a href="#news" className="hover:text-[#004C97] transition-colors">
              Live Broadcasts
            </a>
            <a href="#missions" className="hover:text-[#004C97] transition-colors">
              Mission Gallery
            </a>
            <a href="#track" className="hover:text-[#004C97] transition-colors">
              Case Tracker
            </a>
            <a
              href="/admin/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/admin/');
              }}
              className="inline-flex items-center gap-1.5 text-[#004C97] font-semibold hover:underline"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              Admin Portal
            </a>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-6 mt-8 pt-6 border-t border-[#D2E0EE] flex flex-wrap items-center justify-between gap-4 text-xs text-[#4B627B]">
          <span>© 2026 UNO Personnel Command Portal. All official decisions are issued in writing.</span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-[#004C97]" aria-hidden="true" />
            Automated correspondence delivered to verified applicant emails
          </span>
        </div>
      </footer>

      {/* Global Official Status Pop-Up Modal */}
      <StatusPopupModal data={popupData} onClose={() => setPopupData(null)} />
    </div>
  );
}
