import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  Mail,
  Megaphone,
  Plus,
  Search,
  Send,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { ASSETS, formatDateTime, formatShortDate } from '../data/unoContent';
import type {
  AdminAuthStatus,
  ApplicationStatus,
  EmailDispatchRecord,
  MilitaryNewsAdvert,
  PersonnelApplication,
} from '../types';
import { SafeImage } from './SafeImage';
import { StatusIndicator } from './StatusBadge';
import type { StatusPopupPayload } from './StatusPopupModal';

interface AdminPanelProps {
  onClose: () => void;
  onDataChanged: () => void;
  onOpenPopup: (payload: StatusPopupPayload) => void;
}

function buildClientDraftWriteUp(
  app: PersonnelApplication,
  status: ApplicationStatus,
  adminNote: string,
): string {
  const behalfClause =
    app.applicantMode === 'On Behalf' && app.representativeName
      ? ` filed on your behalf by ${app.representativeName} (${app.representativeRelation || 'Authorized Relation'})`
      : '';

  if (status === 'Accepted') {
    if (app.applicationType === 'Retirement') {
      return [
        'OFFICIAL DISPATCH — UNO PERSONNEL COMMAND',
        `Reference: ${app.caseId}  |  Classification: Personnel Authorization`,
        '',
        `Dear ${app.rank} ${app.personnelName} (Service ID: ${app.serviceNumber}),`,
        '',
        `We are pleased to formally confirm that your ${app.subCategory} application${behalfClause} has been APPROVED by the UNO Peacekeeping Personnel Review Board.`,
        '',
        `Assigned Mission Sector: ${app.missionZone}`,
        `Unit / Branch: ${app.unitBranch}`,
        `Recorded Years of Service: ${app.yearsOfService} years`,
        `Effective Retirement Date: ${app.startDate}`,
        `Authorization Reference: UNO-RET-${app.caseId.slice(-4)}`,
        '',
        `Command Review Remarks: ${
          adminNote || 'All service obligations, clearance audits, and honorable transition records have been verified.'
        }`,
        '',
        'On behalf of the global peacekeeping directorate, thank you for your distinguished dedication, courage, and service under international mandate. Your separation packet, medal verification record, and post-service transition entitlements will be routed through your designated liaison office.',
        '',
        'Respectfully,',
        'Office of the Personnel Administrator',
        'UNO Peacekeeping Personnel Command',
      ].join('\n');
    }

    return [
      'OFFICIAL DISPATCH — UNO PERSONNEL COMMAND',
      `Reference: ${app.caseId}  |  Classification: Authorized Leave Order`,
      '',
      `Dear ${app.rank} ${app.personnelName} (Service ID: ${app.serviceNumber}),`,
      '',
      `Following formal review by the Command Leave & Welfare Board, your ${app.subCategory} request${behalfClause} has been APPROVED.`,
      '',
      `Assigned Mission Sector: ${app.missionZone}`,
      `Unit / Branch: ${app.unitBranch}`,
      `Authorized Leave Window: ${app.startDate}${app.endDate ? ` to ${app.endDate}` : ''}`,
      `Clearance Reference: UNO-LVE-${app.caseId.slice(-4)}`,
      '',
      `Command Review Remarks: ${adminNote || 'Relief roster confirmed and regional travel clearance issued.'}`,
      '',
      'Please coordinate movement timing with your sector adjutant 24 hours prior to departure and notify the Personnel Liaison Office upon returning to active duty.',
      '',
      'Respectfully,',
      'Office of the Personnel Administrator',
      'UNO Peacekeeping Personnel Command',
    ].join('\n');
  }

  if (status === 'Declined') {
    return [
      'OFFICIAL DISPATCH — UNO PERSONNEL COMMAND',
      `Reference: ${app.caseId}  |  Classification: Review Determination`,
      '',
      `Dear ${app.rank} ${app.personnelName} (Service ID: ${app.serviceNumber}),`,
      '',
      `Following operational review, your ${app.applicationType} request (${app.subCategory})${behalfClause} has been DECLINED at this time.`,
      '',
      `Mission Sector: ${app.missionZone}`,
      `Requested Start Date: ${app.startDate}`,
      '',
      `Reason & Command Guidance: ${
        adminNote ||
        'Current deployment staffing levels or missing supporting documentation prevented approval during this review window. You may submit an updated petition with supplemental records.'
      }`,
      '',
      'Your service standing remains unaffected. Please contact your unit adjutant or family liaison officer for appeal scheduling or alternate dates.',
      '',
      'Respectfully,',
      'Office of the Personnel Administrator',
      'UNO Peacekeeping Personnel Command',
    ].join('\n');
  }

  return [
    'OFFICIAL DISPATCH — UNO PERSONNEL COMMAND',
    `Reference: ${app.caseId}  |  Classification: Application Status Update`,
    '',
    `Dear ${app.rank} ${app.personnelName} (Service ID: ${app.serviceNumber}),`,
    '',
    `Your ${app.applicationType} application (${app.subCategory})${behalfClause} is currently ON PROCESSING under active review by the Command Personnel Board.`,
    '',
    `Mission Sector: ${app.missionZone}`,
    `Current Stage: Verification & Operational Clearance`,
    `Reviewer Note: ${
      adminNote || 'Supporting service records and deployment roster schedules are being verified.'
    }`,
    '',
    'A follow-up official dispatch will be sent to this email address once a final decision is authorized.',
    '',
    'Respectfully,',
    'Office of the Personnel Administrator',
    'UNO Peacekeeping Personnel Command',
  ].join('\n');
}

const ADVERT_IMAGE_CHOICES = [
  { label: 'Armored Patrol Squad', url: ASSETS.patrol },
  { label: 'Global Coalition Parade', url: ASSETS.coalition },
  { label: 'Humanitarian Checkpoint', url: ASSETS.checkpoint },
  { label: 'Observation Officer', url: ASSETS.femaleOfficer },
  { label: 'Command Briefing Room', url: ASSETS.briefingRoom },
];

export function AdminPanel({ onClose, onDataChanged, onOpenPopup }: AdminPanelProps) {
  const [token, setToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AdminAuthStatus | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<'applications' | 'emails' | 'adverts'>('applications');
  const [applications, setApplications] = useState<PersonnelApplication[]>([]);
  const [emails, setEmails] = useState<EmailDispatchRecord[]>([]);
  const [adverts, setAdverts] = useState<MilitaryNewsAdvert[]>([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Retirement' | 'Leave' | 'On Behalf'>('All');

  const [reviewApp, setReviewApp] = useState<PersonnelApplication | null>(null);
  const [reviewStatus, setReviewStatus] = useState<ApplicationStatus>('Accepted');
  const [reviewNote, setReviewNote] = useState('');
  const [reviewWriteUp, setReviewWriteUp] = useState('');
  const [sendEmailFlag, setSendEmailFlag] = useState(true);
  const [savingReview, setSavingReview] = useState(false);
  const [actionError, setActionError] = useState('');

  const [previewEmail, setPreviewEmail] = useState<EmailDispatchRecord | null>(null);

  const [newAdHeadline, setNewAdHeadline] = useState('');
  const [newAdRegion, setNewAdRegion] = useState('');
  const [newAdCategory, setNewAdCategory] = useState<MilitaryNewsAdvert['category']>('Peacekeeping Mandate');
  const [newAdSummary, setNewAdSummary] = useState('');
  const [newAdImage, setNewAdImage] = useState<string>(ASSETS.patrol);
  const [newAdFeatured, setNewAdFeatured] = useState(false);
  const [savingAd, setSavingAd] = useState(false);

  const fetchAuthStatus = useCallback(async (currentToken: string | null) => {
    setLoadingAuth(true);
    try {
      const res = await fetch('/api/admin/status', {
        headers: currentToken ? { Authorization: `Bearer ${currentToken}` } : {},
      });
      const json = (await res.json()) as AdminAuthStatus;
      setAuthStatus(json);
      setSmtpConfigured(Boolean(json.smtpConfigured));
    } catch {
      setAuthError('Unable to reach administration authentication service.');
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    void fetchAuthStatus(token);
  }, [fetchAuthStatus, token]);

  const loadAdminData = useCallback(async (activeToken: string) => {
    setDataLoading(true);
    try {
      const headers = { Authorization: `Bearer ${activeToken}` };
      const [appsRes, emailsRes, adsRes] = await Promise.all([
        fetch('/api/admin/applications', { headers }),
        fetch('/api/admin/emails', { headers }),
        fetch('/api/admin/adverts', { headers }),
      ]);

      if (appsRes.status === 401 || emailsRes.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }

      const [appsJson, emailsJson, adsJson] = await Promise.all([
        appsRes.json(),
        emailsRes.json(),
        adsRes.json(),
      ]);

      setApplications(appsJson.applications || []);
      setEmails(emailsJson.emails || []);
      setAdverts(adsJson.adverts || []);
      setSmtpConfigured(Boolean(appsJson.smtpConfigured));
    } catch {
      setActionError('Failed to load administration records.');
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void loadAdminData(token);
    }
  }, [token, loadAdminData]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const isClaimFlow = authStatus?.source === 'unconfigured';

    if (!username.trim() || !password) {
      setAuthError('Please enter both username and password.');
      return;
    }
    if (isClaimFlow && password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthBusy(true);
    try {
      const endpoint = isClaimFlow ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAuthError(json.error || 'Authentication failed.');
        return;
      }
      setToken(json.token as string);
      setSmtpConfigured(Boolean(json.smtpConfigured));
      setPassword('');
      setConfirmPassword('');
    } catch {
      setAuthError('Network error during sign-in.');
    } finally {
      setAuthBusy(false);
    }
  };

  const openReviewModal = (app: PersonnelApplication, initialStatus?: ApplicationStatus) => {
    const nextStatus = initialStatus || app.status;
    const note = app.adminNote || '';
    setReviewApp(app);
    setReviewStatus(nextStatus);
    setReviewNote(note);
    setReviewWriteUp(
      app.decisionWriteUp && !initialStatus
        ? app.decisionWriteUp
        : buildClientDraftWriteUp(app, nextStatus, note),
    );
    setSendEmailFlag(true);
    setActionError('');
  };

  const handleStatusChoice = (next: ApplicationStatus) => {
    setReviewStatus(next);
    if (reviewApp) {
      setReviewWriteUp(buildClientDraftWriteUp(reviewApp, next, reviewNote));
    }
  };

  const handleRegenerateWriteUp = () => {
    if (reviewApp) {
      setReviewWriteUp(buildClientDraftWriteUp(reviewApp, reviewStatus, reviewNote));
    }
  };

  const handleSaveDecision = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !reviewApp) return;
    setSavingReview(true);
    setActionError('');
    try {
      const res = await fetch(`/api/admin/applications/${reviewApp.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: reviewStatus,
          adminNote: reviewNote,
          decisionWriteUp: reviewWriteUp,
          sendEmail: sendEmailFlag,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setActionError(json.error || 'Unable to update application.');
        return;
      }

      const updated = json.application as PersonnelApplication;
      await loadAdminData(token);
      onDataChanged();
      setReviewApp(null);

      onOpenPopup({
        caseId: updated.caseId,
        status: updated.status,
        applicationType: updated.applicationType,
        subCategory: updated.subCategory,
        personnelName: `${updated.rank} ${updated.personnelName}`,
        missionZone: updated.missionZone,
        applicantMode: updated.applicantMode,
        recipientEmail: updated.email,
        adminNote: updated.adminNote,
        decisionWriteUp: updated.decisionWriteUp,
        emailDispatchStatus: updated.emailDispatchStatus,
        updatedAt: updated.updatedAt,
      });
    } catch {
      setActionError('Network error while saving decision.');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteApp = async (id: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/applications/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await loadAdminData(token);
        onDataChanged();
      }
    } catch {
      setActionError('Failed to remove application record.');
    }
  };

  const handleCreateAdvert = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !newAdHeadline.trim() || !newAdSummary.trim()) return;
    setSavingAd(true);
    try {
      const res = await fetch('/api/admin/adverts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          headline: newAdHeadline.trim(),
          region: newAdRegion.trim() || 'Worldwide Sectors',
          category: newAdCategory,
          summary: newAdSummary.trim(),
          fullBrief: newAdSummary.trim(),
          imageUrl: newAdImage,
          priority: newAdFeatured ? 'Featured' : 'Standard',
        }),
      });
      if (res.ok) {
        setNewAdHeadline('');
        setNewAdRegion('');
        setNewAdSummary('');
        setNewAdFeatured(false);
        await loadAdminData(token);
        onDataChanged();
      }
    } finally {
      setSavingAd(false);
    }
  };

  const handleToggleAdvert = async (ad: MilitaryNewsAdvert) => {
    if (!token) return;
    await fetch(`/api/admin/adverts/${ad.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ active: !ad.active }),
    });
    await loadAdminData(token);
    onDataChanged();
  };

  const handleDeleteAdvert = async (id: string) => {
    if (!token) return;
    await fetch(`/api/admin/adverts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadAdminData(token);
    onDataChanged();
  };

  const filteredApps = applications.filter((app) => {
    if (statusFilter !== 'All' && app.status !== statusFilter) return false;
    if (typeFilter === 'Retirement' && app.applicationType !== 'Retirement') return false;
    if (typeFilter === 'Leave' && app.applicationType !== 'Leave') return false;
    if (typeFilter === 'On Behalf' && app.applicantMode !== 'On Behalf') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        app.caseId.toLowerCase().includes(q) ||
        app.personnelName.toLowerCase().includes(q) ||
        app.serviceNumber.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q) ||
        app.missionZone.toLowerCase().includes(q) ||
        app.representativeName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const acceptedTotal = applications.filter((a) => a.status === 'Accepted').length;
  const processingTotal = applications.filter((a) => a.status === 'Processing').length;
  const declinedTotal = applications.filter((a) => a.status === 'Declined').length;

  const inputCls =
    'w-full rounded-lg bg-white border border-[#C5D5E6] px-3.5 py-2.5 text-sm text-[#0B223D] placeholder-[#7A91AA] focus:border-[#004C97] focus:ring-2 focus:ring-[#004C97]/15 focus:outline-none transition-colors';

  // Login / First-run Claim Screen
  if (!token) {
    const isClaim = authStatus?.source === 'unconfigured';
    return (
      <div className="min-h-screen bg-[#F4F8FC] text-[#0B223D] flex flex-col">
        <div className="border-b border-[#D2E0EE] bg-white px-6 py-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-sm text-[#39536E] hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Public Portal
          </button>
          <div className="flex items-center gap-2 shrink-0">
            <img
              src={ASSETS.seal}
              alt="International Monetary Fund Seal"
              className="h-8 w-8 object-contain shrink-0"
            />
            <img
              src={ASSETS.logo}
              alt="International Monetary Fund"
              className="h-3.5 sm:h-4 w-auto max-w-[190px] sm:max-w-[250px] object-contain shrink-0"
            />
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#D2E0EE] p-8 space-y-6 shadow-sm">
            <div className="flex items-center gap-3.5">
              <img
                src={ASSETS.seal}
                alt="International Monetary Fund Seal"
                className="h-12 w-12 object-contain shrink-0"
              />
              <div>
                <h1 className="font-display text-3xl font-semibold text-[#0B223D] flex items-center gap-2">
                  {isClaim ? 'Claim Admin Control' : 'Admin Control Panel'}
                  <Lock className="h-4 w-4 text-[#004C97]" aria-hidden="true" />
                </h1>
                <p className="text-xs text-[#4B627B]">
                  {isClaim
                    ? 'First-run administrator credential setup'
                    : 'Authorized personnel command access'}
                </p>
              </div>
            </div>

            {loadingAuth ? (
              <div className="py-8 text-center text-sm text-[#4B627B]">Checking authentication configuration...</div>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {isClaim ? (
                  <div className="rounded-lg border border-[#BDD4EB] bg-[#F4F8FC] p-3.5 text-xs leading-relaxed text-[#1E3A58]">
                    No environment admin secrets are configured yet. Create your administrator username and password now
                    to lock and activate the panel. You may also set{' '}
                    <span className="font-mono font-medium text-[#004C97]">ADMIN_USERNAME</span> and{' '}
                    <span className="font-mono font-medium text-[#004C97]">ADMIN_PASSWORD</span> in Settings Secrets at
                    any time.
                  </div>
                ) : null}

                <div>
                  <label htmlFor="admin-user" className="block text-xs font-semibold text-[#1E3A58] mb-1.5">
                    Administrator Username
                  </label>
                  <input
                    id="admin-user"
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter admin username"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#1E3A58] mb-1.5">
                    Password
                  </label>
                  <input
                    id="admin-pass"
                    type="password"
                    required
                    autoComplete={isClaim ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isClaim ? 'Minimum 8 characters' : 'Enter password'}
                    className={inputCls}
                  />
                </div>

                {isClaim ? (
                  <div>
                    <label htmlFor="admin-pass-confirm" className="block text-xs font-semibold text-[#1E3A58] mb-1.5">
                      Confirm Password
                    </label>
                    <input
                      id="admin-pass-confirm"
                      type="password"
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className={inputCls}
                    />
                  </div>
                ) : null}

                {authError ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#B91C1C]"
                  >
                    {authError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-lg bg-[#004C97] px-5 py-3 text-sm font-semibold text-white hover:bg-[#003A73] disabled:opacity-60 transition-colors"
                >
                  {authBusy
                    ? 'Verifying...'
                    : isClaim
                      ? 'Save Credentials & Open Panel'
                      : 'Sign In to Control Panel'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F8FC] text-[#0B223D]">
      <header className="sticky top-0 z-30 border-b border-[#D2E0EE] bg-white px-6 py-4">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 text-sm text-[#39536E] hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Portal
            </button>
            <span className="text-[#C5D5E6]" aria-hidden="true">
              /
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <img
                src={ASSETS.seal}
                alt="International Monetary Fund Seal"
                className="h-8 w-8 object-contain shrink-0"
              />
              <img
                src={ASSETS.logo}
                alt="International Monetary Fund"
                className="h-3.5 sm:h-4 w-auto max-w-[180px] sm:max-w-[230px] object-contain shrink-0"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-xs text-[#4B627B] font-mono">
              {smtpConfigured ? 'SMTP Relay Ready' : 'Write-Up Archive Mode'}
            </span>
            <button
              type="button"
              onClick={() => {
                setToken(null);
                setApplications([]);
                setEmails([]);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5D5E6] bg-white px-3.5 py-2 text-xs font-medium text-[#1E3A58] hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-xl bg-white border border-[#D2E0EE] p-5">
            <div className="text-xs text-[#4B627B]">Total Applications</div>
            <div className="mt-2 font-display text-4xl font-semibold text-[#0B223D] tabular-nums">
              {applications.length}
            </div>
          </div>
          <div className="rounded-xl bg-white border border-[#D2E0EE] p-5">
            <div className="text-xs text-[#4B627B]">Accepted</div>
            <div className="mt-2 font-display text-4xl font-semibold text-[#0F7A4D] tabular-nums">
              {acceptedTotal}
            </div>
          </div>
          <div className="rounded-xl bg-white border border-[#D2E0EE] p-5">
            <div className="text-xs text-[#4B627B]">On Processing</div>
            <div className="mt-2 font-display text-4xl font-semibold text-[#B45309] tabular-nums">
              {processingTotal}
            </div>
          </div>
          <div className="rounded-xl bg-white border border-[#D2E0EE] p-5">
            <div className="text-xs text-[#4B627B]">Declined</div>
            <div className="mt-2 font-display text-4xl font-semibold text-[#B91C1C] tabular-nums">
              {declinedTotal}
            </div>
          </div>
          <div className="rounded-xl bg-white border border-[#D2E0EE] p-5 col-span-2 lg:col-span-1">
            <div className="text-xs text-[#4B627B]">Dispatched Emails</div>
            <div className="mt-2 font-display text-4xl font-semibold text-[#004C97] tabular-nums">
              {emails.length}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-[#D2E0EE] pb-4">
          <button
            type="button"
            onClick={() => setActiveTab('applications')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'applications'
                ? 'bg-[#004C97] text-white'
                : 'bg-white border border-[#D2E0EE] text-[#1E3A58] hover:border-[#004C97]/50'
            }`}
          >
            Applications Queue
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('emails')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'emails'
                ? 'bg-[#004C97] text-white'
                : 'bg-white border border-[#D2E0EE] text-[#1E3A58] hover:border-[#004C97]/50'
            }`}
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            Email Write-Ups ({emails.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('adverts')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'adverts'
                ? 'bg-[#004C97] text-white'
                : 'bg-white border border-[#D2E0EE] text-[#1E3A58] hover:border-[#004C97]/50'
            }`}
          >
            <Megaphone className="h-4 w-4" aria-hidden="true" />
            Military News Adverts ({adverts.length})
          </button>
        </div>

        {actionError ? (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
            {actionError}
          </div>
        ) : null}

        {activeTab === 'applications' ? (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="h-4 w-4 text-[#7A91AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Case ID, name, service ID, email, or relation..."
                  className={`${inputCls} pl-10`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-white border border-[#D2E0EE]">
                  {(['All', 'Processing', 'Accepted', 'Declined'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        statusFilter === st ? 'bg-[#004C97] text-white' : 'text-[#39536E] hover:text-[#004C97]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
                  aria-label="Filter by request type"
                  className="rounded-lg bg-white border border-[#D2E0EE] px-3 py-2 text-xs text-[#0B223D] focus:border-[#004C97] focus:outline-none"
                >
                  <option value="All">All Types</option>
                  <option value="Retirement">Retirement Only</option>
                  <option value="Leave">Leave Only</option>
                  <option value="On Behalf">Spouse / Relation</option>
                </select>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-[#D2E0EE] overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#D2E0EE] bg-[#F4F8FC] text-xs font-semibold text-[#39536E]">
                      <th className="py-3.5 px-4">Case ID</th>
                      <th className="py-3.5 px-4">Applicant / Service Member</th>
                      <th className="py-3.5 px-4">Request</th>
                      <th className="py-3.5 px-4">Email</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6EEF6] text-sm">
                    {dataLoading ? (
                      <tr>
                        <td colSpan={6} className="py-12 px-4 text-center text-[#4B627B]">
                          Loading applications...
                        </td>
                      </tr>
                    ) : filteredApps.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 px-4 text-center text-[#4B627B]">
                          No applications match your current filter.
                        </td>
                      </tr>
                    ) : (
                      filteredApps.map((app) => (
                        <tr key={app.id} className="hover:bg-[#F4F8FC] transition-colors">
                          <td className="py-4 px-4 font-mono text-xs text-[#0B223D] tabular-nums whitespace-nowrap align-top">
                            <div className="font-medium">{app.caseId}</div>
                            <div className="text-[#6B8299] mt-1">{formatShortDate(app.createdAt)}</div>
                          </td>
                          <td className="py-4 px-4 align-top">
                            <div className="font-semibold text-[#0B223D]">
                              {app.rank} {app.personnelName}
                            </div>
                            <div className="text-xs text-[#4B627B] mt-0.5 font-mono">
                              {app.serviceNumber} · {app.missionZone}
                            </div>
                            {app.applicantMode === 'On Behalf' ? (
                              <div className="text-xs font-medium text-[#004C97] mt-1">
                                Filed by {app.representativeName} ({app.representativeRelation})
                              </div>
                            ) : null}
                          </td>
                          <td className="py-4 px-4 align-top whitespace-nowrap">
                            <div className="text-[#0B223D] font-medium">{app.applicationType}</div>
                            <div className="text-xs text-[#4B627B] mt-0.5">{app.subCategory}</div>
                            <div className="text-xs text-[#6B8299] mt-0.5 font-mono tabular-nums">
                              {app.startDate}
                              {app.endDate ? ` → ${app.endDate}` : ''}
                            </div>
                          </td>
                          <td className="py-4 px-4 align-top text-xs">
                            <div className="text-[#1E3A58]">{app.email}</div>
                            {app.representativeEmail ? (
                              <div className="text-[#4B627B] mt-0.5">CC: {app.representativeEmail}</div>
                            ) : null}
                            <div className="text-[#6B8299] mt-1">{app.emailDispatchStatus}</div>
                          </td>
                          <td className="py-4 px-4 align-top whitespace-nowrap">
                            <StatusIndicator status={app.status} compact />
                          </td>
                          <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openReviewModal(app, 'Accepted')}
                                className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-[#004C97] text-white hover:bg-[#003A73] transition-colors"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => openReviewModal(app, 'Processing')}
                                className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#F59E0B]/50 text-[#B45309] bg-[#FFFBEB] hover:bg-[#FEF3C7] transition-colors"
                              >
                                Process
                              </button>
                              <button
                                type="button"
                                onClick={() => openReviewModal(app, 'Declined')}
                                className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#FCA5A5] text-[#B91C1C] bg-[#FEF2F2] hover:bg-[#FEE2E2] transition-colors"
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteApp(app.id)}
                                aria-label={`Delete ${app.caseId}`}
                                className="p-1.5 rounded-md text-[#6B8299] hover:text-[#B91C1C] transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === 'emails' ? (
          <div className="rounded-2xl bg-white border border-[#D2E0EE] overflow-hidden shadow-xs">
            <div className="p-5 border-b border-[#D2E0EE] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#0B223D]">
                  Official Email Write-Up Dispatch Log
                </h2>
                <p className="text-xs text-[#4B627B] mt-0.5">
                  {smtpConfigured
                    ? 'Live SMTP relay is active. Messages are sent directly to applicants.'
                    : 'Write-ups are formatted and archived here. Add SMTP_HOST and SMTP_FROM secrets to send via live email server, or click Open in Mail App from any letter.'}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#D2E0EE] bg-[#F4F8FC] text-xs font-semibold text-[#39536E]">
                    <th className="py-3 px-5">Case ID</th>
                    <th className="py-3 px-5">Recipient</th>
                    <th className="py-3 px-5">Decision</th>
                    <th className="py-3 px-5">Delivery State</th>
                    <th className="py-3 px-5">Timestamp</th>
                    <th className="py-3 px-5 text-right">Letter</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6EEF6] text-sm">
                  {emails.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 px-5 text-center text-[#4B627B]">
                        No decision write-ups have been dispatched yet.
                      </td>
                    </tr>
                  ) : (
                    emails.map((em) => (
                      <tr key={em.id} className="hover:bg-[#F4F8FC] transition-colors">
                        <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#0B223D] whitespace-nowrap">
                          {em.caseId}
                        </td>
                        <td className="py-3.5 px-5 text-xs text-[#1E3A58]">
                          <div>{em.recipientEmail}</div>
                          {em.ccEmail ? <div className="text-[#4B627B]">CC: {em.ccEmail}</div> : null}
                        </td>
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <StatusIndicator status={em.statusApplied} compact />
                        </td>
                        <td className="py-3.5 px-5 text-xs text-[#4B627B]">{em.deliveryState}</td>
                        <td className="py-3.5 px-5 text-xs font-mono text-[#4B627B] tabular-nums whitespace-nowrap">
                          {formatDateTime(em.sentAt)}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={() => setPreviewEmail(em)}
                            className="text-xs font-semibold text-[#004C97] hover:underline whitespace-nowrap"
                          >
                            View Write-Up
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {activeTab === 'adverts' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleCreateAdvert}
              className="lg:col-span-5 rounded-2xl bg-white border border-[#D2E0EE] p-6 space-y-4 self-start shadow-xs"
            >
              <h2 className="font-display text-2xl font-semibold text-[#0B223D]">
                Activate New Military News Advert
              </h2>
              <div>
                <label className="block text-xs font-semibold text-[#1E3A58] mb-1.5">Headline *</label>
                <input
                  type="text"
                  required
                  value={newAdHeadline}
                  onChange={(e) => setNewAdHeadline(e.target.value)}
                  placeholder="Enter global military news headline"
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A58] mb-1.5">Region</label>
                  <input
                    type="text"
                    value={newAdRegion}
                    onChange={(e) => setNewAdRegion(e.target.value)}
                    placeholder="e.g. Geneva · Global"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E3A58] mb-1.5">Category</label>
                  <select
                    value={newAdCategory}
                    onChange={(e) => setNewAdCategory(e.target.value as MilitaryNewsAdvert['category'])}
                    className={inputCls}
                  >
                    <option value="Peacekeeping Mandate">Peacekeeping Mandate</option>
                    <option value="Defense Briefing">Defense Briefing</option>
                    <option value="Humanitarian Corridor">Humanitarian Corridor</option>
                    <option value="Personnel Welfare">Personnel Welfare</option>
                    <option value="Joint Operations">Joint Operations</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E3A58] mb-1.5">Dispatch Photograph</label>
                <select value={newAdImage} onChange={(e) => setNewAdImage(e.target.value)} className={inputCls}>
                  {ADVERT_IMAGE_CHOICES.map((c) => (
                    <option key={c.url} value={c.url}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1E3A58] mb-1.5">Summary &amp; Brief *</label>
                <textarea
                  rows={4}
                  required
                  value={newAdSummary}
                  onChange={(e) => setNewAdSummary(e.target.value)}
                  placeholder="Write the current worldwide military news update..."
                  className={inputCls}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#1E3A58]">
                <input
                  type="checkbox"
                  checked={newAdFeatured}
                  onChange={(e) => setNewAdFeatured(e.target.checked)}
                  className="accent-[#004C97]"
                />
                Feature as lead military news advert on home page
              </label>
              <button
                type="submit"
                disabled={savingAd}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#004C97] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#003A73] transition-colors"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {savingAd ? 'Publishing...' : 'Publish & Activate Advert'}
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {adverts.map((ad) => (
                <div
                  key={ad.id}
                  className="rounded-xl bg-white border border-[#D2E0EE] p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center shadow-xs"
                >
                  <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-[#E6EEF6]">
                    <SafeImage src={ad.imageUrl} alt={ad.headline} className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-[#4B627B]">
                      {ad.region} · {ad.category} · {ad.active ? 'Active' : 'Paused'}
                    </div>
                    <div className="font-semibold text-[#0B223D] mt-0.5 leading-snug">{ad.headline}</div>
                    <p className="text-xs text-[#4B627B] mt-1 line-clamp-2">{ad.summary}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleAdvert(ad)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                        ad.active
                          ? 'border-[#004C97] text-[#004C97] bg-[#EAF2FB] hover:bg-[#D8E7F7]'
                          : 'border-[#C5D5E6] text-[#39536E] hover:text-[#004C97]'
                      }`}
                    >
                      {ad.active ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAdvert(ad.id)}
                      aria-label="Delete advert"
                      className="p-2 rounded-md text-[#6B8299] hover:text-[#B91C1C] transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </main>

      {reviewApp ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B223D]/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveDecision}
            className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-[#D2E0EE] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#D2E0EE] p-6">
              <div>
                <div className="text-xs font-mono font-medium text-[#004C97]">
                  {reviewApp.caseId} · {reviewApp.applicationType} · {reviewApp.applicantMode}
                </div>
                <h2 className="font-display text-3xl font-semibold text-[#0B223D] mt-1">
                  Review: {reviewApp.rank} {reviewApp.personnelName}
                </h2>
                <p className="text-xs text-[#4B627B] mt-1">
                  Recipient: {reviewApp.email}
                  {reviewApp.representativeEmail ? ` · CC: ${reviewApp.representativeEmail}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewApp(null)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D2E0EE] text-[#4B627B] hover:text-[#004C97]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="rounded-xl bg-[#F4F8FC] border border-[#D2E0EE] p-4 text-xs leading-relaxed text-[#1E3A58]">
                <div className="font-mono font-medium text-[#004C97] mb-1">Applicant Justification</div>
                <p>{reviewApp.reason}</p>
                {reviewApp.applicantMode === 'On Behalf' ? (
                  <p className="mt-2 font-medium text-[#004C97]">
                    Submitted by {reviewApp.representativeName} ({reviewApp.representativeRelation})
                    {reviewApp.verificationNote ? ` — ${reviewApp.verificationNote}` : ''}
                  </p>
                ) : null}
              </div>

              <div>
                <div className="text-xs font-semibold text-[#1E3A58] mb-2">Application Decision</div>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleStatusChoice('Accepted')}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium border transition-colors ${
                      reviewStatus === 'Accepted'
                        ? 'bg-[#0F7A4D] text-white border-[#0F7A4D]'
                        : 'bg-white text-[#1E3A58] border-[#C5D5E6] hover:border-[#0F7A4D]'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChoice('Processing')}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium border transition-colors ${
                      reviewStatus === 'Processing'
                        ? 'bg-[#B45309] text-white border-[#B45309]'
                        : 'bg-white text-[#1E3A58] border-[#C5D5E6] hover:border-[#B45309]'
                    }`}
                  >
                    <Clock className="h-4 w-4" />
                    Processing
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChoice('Declined')}
                    className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium border transition-colors ${
                      reviewStatus === 'Declined'
                        ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                        : 'bg-white text-[#1E3A58] border-[#C5D5E6] hover:border-[#B91C1C]'
                    }`}
                  >
                    <XCircle className="h-4 w-4" />
                    Decline
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E3A58] mb-1.5">
                  Short Status Note (Shown in Pop-Up &amp; Tracker)
                </label>
                <input
                  type="text"
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Enter decision summary or instructions..."
                  className={inputCls}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold text-[#1E3A58]">
                    Official Email Write-Up Sent to Applicant
                  </label>
                  <button
                    type="button"
                    onClick={handleRegenerateWriteUp}
                    className="text-xs font-medium text-[#004C97] hover:underline"
                  >
                    Regenerate template
                  </button>
                </div>
                <textarea
                  rows={10}
                  value={reviewWriteUp}
                  onChange={(e) => setReviewWriteUp(e.target.value)}
                  className={`${inputCls} font-mono text-xs leading-relaxed`}
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#1E3A58]">
                <input
                  type="checkbox"
                  checked={sendEmailFlag}
                  onChange={(e) => setSendEmailFlag(e.target.checked)}
                  className="accent-[#004C97]"
                />
                Dispatch official write-up to {reviewApp.email}
                {reviewApp.representativeEmail ? ` and CC ${reviewApp.representativeEmail}` : ''}
              </label>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-[#D2E0EE]">
                <button
                  type="button"
                  onClick={() => setReviewApp(null)}
                  className="px-4 py-2 text-sm text-[#4B627B] hover:text-[#0B223D] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReview}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#004C97] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#003A73] disabled:opacity-60 transition-colors"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {savingReview
                    ? 'Saving & Dispatching...'
                    : `Save as ${reviewStatus}${sendEmailFlag ? ' & Send Email' : ''}`}
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : null}

      {previewEmail ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B223D]/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#D2E0EE] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#D2E0EE] pb-4">
              <div>
                <div className="text-xs font-mono font-medium text-[#004C97]">
                  {previewEmail.caseId} · {previewEmail.deliveryState}
                </div>
                <h3 className="font-display text-2xl font-semibold text-[#0B223D] mt-1">{previewEmail.subject}</h3>
                <p className="text-xs text-[#4B627B] mt-1">
                  To: {previewEmail.recipientEmail}
                  {previewEmail.ccEmail ? ` · CC: ${previewEmail.ccEmail}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewEmail(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D2E0EE] text-[#4B627B] hover:text-[#004C97]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-[#F4F8FC] border border-[#D2E0EE] p-5 font-mono text-xs leading-relaxed text-[#142D48]">
              {previewEmail.bodyText}
            </pre>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#4B627B]">{previewEmail.deliveryNote}</span>
              <a
                href={`mailto:${encodeURIComponent(previewEmail.recipientEmail)}?subject=${encodeURIComponent(
                  previewEmail.subject,
                )}&body=${encodeURIComponent(previewEmail.bodyText)}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#004C97] px-4 py-2 text-xs font-semibold text-white hover:bg-[#003A73] whitespace-nowrap shrink-0"
              >
                <Mail className="h-3.5 w-3.5" />
                Open in Mail App
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
