import { CheckCircle2, Clock, Copy, Mail, Printer, X, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { ApplicationStatus, ApplicationType } from '../types';
import { ASSETS, formatDateTime } from '../data/unoContent';

export interface StatusPopupPayload {
  caseId: string;
  status: ApplicationStatus;
  applicationType: ApplicationType;
  subCategory: string;
  personnelName: string;
  missionZone: string;
  applicantMode: 'Self' | 'On Behalf';
  recipientEmail?: string;
  adminNote: string;
  decisionWriteUp?: string;
  emailDispatchStatus?: string;
  updatedAt?: string;
  titleOverride?: string;
}

interface StatusPopupModalProps {
  data: StatusPopupPayload | null;
  onClose: () => void;
}

export function StatusPopupModal({ data, onClose }: StatusPopupModalProps) {
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const isAccepted = data.status === 'Accepted';
  const isDeclined = data.status === 'Declined';

  const handleCopy = async () => {
    if (!data.decisionWriteUp) return;
    try {
      await navigator.clipboard.writeText(data.decisionWriteUp);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const mailtoHref =
    data.recipientEmail && data.decisionWriteUp
      ? `mailto:${encodeURIComponent(data.recipientEmail)}?subject=${encodeURIComponent(
          `UNO Personnel Command — ${data.applicationType} ${data.status} (${data.caseId})`,
        )}&body=${encodeURIComponent(data.decisionWriteUp)}`
      : null;

  const statusHeadline =
    data.titleOverride ||
    (isAccepted
      ? `Application Accepted & Authorized`
      : isDeclined
        ? `Application Declined`
        : `Application On Processing`);

  const accentBorder = isAccepted
    ? 'border-[#0F7A4D]/35'
    : isDeclined
      ? 'border-[#B91C1C]/35'
      : 'border-[#B45309]/35';

  const accentText = isAccepted
    ? 'text-[#0F7A4D]'
    : isDeclined
      ? 'text-[#B91C1C]'
      : 'text-[#B45309]';

  const accentBgSoft = isAccepted
    ? 'bg-[#ECFDF5]'
    : isDeclined
      ? 'bg-[#FEF2F2]'
      : 'bg-[#FFFBEB]';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B223D]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="status-popup-heading"
    >
      <div
        className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border ${accentBorder} shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#D2E0EE] p-6">
          <div className="flex items-start gap-4">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${accentBgSoft} ${accentText}`}>
              {isAccepted ? (
                <CheckCircle2 className="h-6 w-6" />
              ) : isDeclined ? (
                <XCircle className="h-6 w-6" />
              ) : (
                <Clock className="h-6 w-6" />
              )}
            </div>
            <div>
              <div className="text-xs font-mono text-[#4B627B] tabular-nums">
                {data.caseId} · {data.applicationType} · {data.applicantMode}
              </div>
              <h2
                id="status-popup-heading"
                className="mt-1 font-display text-3xl font-semibold tracking-tight text-[#0B223D]"
              >
                {statusHeadline}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close status popup"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D2E0EE] text-[#4B627B] hover:border-[#004C97] hover:text-[#004C97] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2.5 border-b border-[#E6EEF6] bg-[#F4F8FC] px-6 py-2.5">
          <img
            src={ASSETS.seal}
            alt="International Monetary Fund Seal"
            className="h-7 w-7 object-contain shrink-0"
          />
          <img
            src={ASSETS.logo}
            alt="International Monetary Fund"
            className="h-3 w-auto object-contain"
          />
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-[#D2E0EE] pb-5 text-sm">
            <div>
              <div className="text-xs text-[#4B627B]">Personnel</div>
              <div className="mt-0.5 font-semibold text-[#0B223D]">{data.personnelName}</div>
            </div>
            <div>
              <div className="text-xs text-[#4B627B]">Mission Sector</div>
              <div className="mt-0.5 font-semibold text-[#0B223D]">{data.missionZone}</div>
            </div>
            <div>
              <div className="text-xs text-[#4B627B]">Request Category</div>
              <div className="mt-0.5 font-medium text-[#1E3A58]">{data.subCategory}</div>
            </div>
            <div>
              <div className="text-xs text-[#4B627B]">Email Dispatch</div>
              <div className={`mt-0.5 font-semibold ${accentText}`}>
                {data.emailDispatchStatus || (data.status === 'Processing' ? 'Pending Final Review' : 'Logged')}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs text-[#4B627B] mb-1.5">Command Review Summary</div>
            <p className="text-sm leading-relaxed text-[#1E3A58]">{data.adminNote}</p>
          </div>

          {data.decisionWriteUp ? (
            <div className="rounded-xl bg-[#F4F8FC] border border-[#D2E0EE] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#D2E0EE]">
                <span className="text-xs font-mono font-medium text-[#004C97]">Official Email Write-Up</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#C5D5E6] bg-white text-[#0B223D] hover:border-[#004C97] hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? 'Copied' : 'Copy Letter'}
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#C5D5E6] bg-white text-[#0B223D] hover:border-[#004C97] hover:text-[#004C97] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </button>
                </div>
              </div>
              <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#142D48]">
                {data.decisionWriteUp}
              </pre>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-xs font-mono text-[#4B627B] tabular-nums">
              {data.updatedAt ? `Updated ${formatDateTime(data.updatedAt)}` : 'UNO Personnel Command'}
            </div>
            <div className="flex items-center gap-3">
              {mailtoHref ? (
                <a
                  href={mailtoHref}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#004C97]/35 text-[#004C97] hover:bg-[#EAF1F8] transition-colors whitespace-nowrap shrink-0"
                >
                  <Mail className="h-4 w-4" />
                  Open in Mail App
                </a>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 text-sm font-semibold rounded-lg bg-[#004C97] text-white hover:bg-[#003A73] transition-colors whitespace-nowrap shrink-0"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
