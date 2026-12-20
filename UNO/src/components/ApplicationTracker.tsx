import { useState, type FormEvent } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { formatShortDate } from '../data/unoContent';
import type { ApplicationStatus, PublicStatusNotice } from '../types';
import { StatusIndicator } from './StatusBadge';
import type { StatusPopupPayload } from './StatusPopupModal';

interface ApplicationTrackerProps {
  recentNotices: PublicStatusNotice[];
  onOpenPopup: (payload: StatusPopupPayload) => void;
}

export function ApplicationTracker({ recentNotices, onOpenPopup }: ApplicationTrackerProps) {
  const [caseId, setCaseId] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [filter, setFilter] = useState<'All' | ApplicationStatus>('All');

  const filteredNotices =
    filter === 'All' ? recentNotices : recentNotices.filter((n) => n.status === filter);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!caseId.trim()) {
      setErrorMsg('Please enter your Case ID (for example: UNO-2026-4812).');
      return;
    }

    setLoading(true);
    try {
      const qs = new URLSearchParams({ caseId: caseId.trim() });
      if (email.trim()) qs.set('email', email.trim());
      const res = await fetch(`/api/applications/lookup?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Case ID not found.');
        return;
      }

      const notice = json.notice as PublicStatusNotice;
      onOpenPopup({
        caseId: notice.caseId,
        status: notice.status,
        applicationType: notice.applicationType,
        subCategory: notice.subCategory,
        personnelName: json.personnelName || notice.maskedName,
        missionZone: notice.missionZone,
        applicantMode: notice.applicantMode,
        recipientEmail: json.verified ? email.trim() : undefined,
        adminNote: notice.adminNote,
        decisionWriteUp: json.verified ? json.decisionWriteUp : undefined,
        emailDispatchStatus: notice.emailDispatchStatus,
        updatedAt: notice.updatedAt,
      });
    } catch {
      setErrorMsg('Unable to look up that Case ID right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="track" className="relative py-20 lg:py-24 bg-white border-t border-[#D2E0EE]">
      <div className="mx-auto max-w-6xl px-6 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <p className="text-xs font-mono font-medium text-[#004C97] mb-2">Decision Status Verification</p>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B223D] [text-wrap:balance]">
              Track Application Status &amp; Pop-Up Notices
            </h2>
            <p className="mt-3 text-base text-[#4B627B] leading-relaxed">
              Enter your Case ID to open an immediate official status pop-up. Include the applicant or representative
              email address to unlock the full written approval or review letter.
            </p>
          </div>

          <form
            onSubmit={handleLookup}
            className="lg:col-span-7 rounded-2xl bg-[#F4F8FC] border border-[#D2E0EE] p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lookup-case-id" className="block text-xs font-semibold text-[#1E3A58] mb-1.5">
                  Case Reference ID *
                </label>
                <input
                  id="lookup-case-id"
                  type="text"
                  value={caseId}
                  onChange={(e) => setCaseId(e.target.value)}
                  placeholder="UNO-2026-4812"
                  className="w-full rounded-lg bg-white border border-[#C5D5E6] px-3.5 py-2.5 text-sm font-mono text-[#0B223D] placeholder-[#7A91AA] focus:border-[#004C97] focus:ring-2 focus:ring-[#004C97]/15 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lookup-email" className="block text-xs font-semibold text-[#1E3A58] mb-1.5">
                  Applicant Email (Unlocks Full Letter)
                </label>
                <input
                  id="lookup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.org"
                  className="w-full rounded-lg bg-white border border-[#C5D5E6] px-3.5 py-2.5 text-sm text-[#0B223D] placeholder-[#7A91AA] focus:border-[#004C97] focus:ring-2 focus:ring-[#004C97]/15 focus:outline-none"
                />
              </div>
            </div>

            {errorMsg ? (
              <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs text-[#B91C1C]">
                {errorMsg}
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-[#4B627B]">
                Sample IDs:{' '}
                <button
                  type="button"
                  onClick={() => setCaseId('UNO-2026-4812')}
                  className="font-mono font-medium text-[#004C97] hover:underline"
                >
                  UNO-2026-4812
                </button>{' '}
                ·{' '}
                <button
                  type="button"
                  onClick={() => setCaseId('UNO-2026-4907')}
                  className="font-mono font-medium text-[#004C97] hover:underline"
                >
                  UNO-2026-4907
                </button>{' '}
                ·{' '}
                <button
                  type="button"
                  onClick={() => setCaseId('UNO-2026-4755')}
                  className="font-mono font-medium text-[#004C97] hover:underline"
                >
                  UNO-2026-4755
                </button>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg bg-[#004C97] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#003A73] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                {loading ? 'Checking...' : 'Open Status Pop-Up'}
              </button>
            </div>
          </form>
        </div>

        {/* Public Decision Bulletin Table */}
        <div className="rounded-2xl bg-white border border-[#D2E0EE] overflow-hidden shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 border-b border-[#D2E0EE]">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#0B223D]">
                Recent Application Decisions Bulletin
              </h3>
              <p className="text-xs text-[#4B627B] mt-0.5">
                Click any row to open the Accepted, Declined, or Processing status pop-up notice.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F4F8FC] border border-[#D2E0EE] self-start">
              {(['All', 'Accepted', 'Processing', 'Declined'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab
                      ? 'bg-[#004C97] text-white'
                      : 'text-[#39536E] hover:text-[#004C97]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#D2E0EE] bg-[#F4F8FC] text-xs font-semibold text-[#39536E]">
                  <th className="py-3 px-5">Case ID</th>
                  <th className="py-3 px-5">Personnel</th>
                  <th className="py-3 px-5">Type</th>
                  <th className="py-3 px-5">Mission Sector</th>
                  <th className="py-3 px-5">Status</th>
                  <th className="py-3 px-5">Updated</th>
                  <th className="py-3 px-5 text-right">Notice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6EEF6] text-sm">
                {filteredNotices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 px-5 text-center text-[#4B627B]">
                      No applications match the selected status filter yet.
                    </td>
                  </tr>
                ) : (
                  filteredNotices.map((item) => (
                    <tr
                      key={item.caseId}
                      onClick={() =>
                        onOpenPopup({
                          caseId: item.caseId,
                          status: item.status,
                          applicationType: item.applicationType,
                          subCategory: item.subCategory,
                          personnelName: item.maskedName,
                          missionZone: item.missionZone,
                          applicantMode: item.applicantMode,
                          adminNote: item.adminNote,
                          emailDispatchStatus: item.emailDispatchStatus,
                          updatedAt: item.updatedAt,
                        })
                      }
                      className="cursor-pointer hover:bg-[#F4F8FC] transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono text-xs font-medium text-[#0B223D] tabular-nums whitespace-nowrap">
                        {item.caseId}
                      </td>
                      <td className="py-3.5 px-5 text-[#0B223D] font-medium whitespace-nowrap">
                        {item.rank} {item.maskedName}
                      </td>
                      <td className="py-3.5 px-5 text-[#39536E] whitespace-nowrap">
                        {item.applicationType} · {item.applicantMode}
                      </td>
                      <td className="py-3.5 px-5 text-[#4B627B] max-w-[240px] truncate">
                        {item.missionZone}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <StatusIndicator status={item.status} compact />
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-[#4B627B] tabular-nums whitespace-nowrap">
                        {formatShortDate(item.updatedAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#004C97]">
                          Pop-Up
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
