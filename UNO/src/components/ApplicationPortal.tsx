import { useState, type FormEvent } from 'react';
import { FileCheck2, Send, UserCheck, Users } from 'lucide-react';
import {
  LEAVE_CATEGORIES,
  MILITARY_RANKS,
  MISSION_ZONES,
  RETIREMENT_CATEGORIES,
} from '../data/unoContent';
import type {
  ApplicantMode,
  ApplicationType,
  PublicStatusNotice,
  RelationshipType,
} from '../types';

const RELATIONSHIPS: RelationshipType[] = [
  'Spouse',
  'Partner',
  'Parent',
  'Sibling',
  'Legal Relation',
  'Dependent',
  'Commanding Officer',
];

interface ApplicationPortalProps {
  onSubmitted: (notice: PublicStatusNotice, recipientEmail: string, personnelName: string) => void;
}

export function ApplicationPortal({ onSubmitted }: ApplicationPortalProps) {
  const [applicantMode, setApplicantMode] = useState<ApplicantMode>('Self');
  const [applicationType, setApplicationType] = useState<ApplicationType>('Leave');
  const [subCategory, setSubCategory] = useState<string>(LEAVE_CATEGORIES[0]);

  const [personnelName, setPersonnelName] = useState('');
  const [serviceNumber, setServiceNumber] = useState('');
  const [rank, setRank] = useState<string>(MILITARY_RANKS[7]);
  const [nationality, setNationality] = useState('');
  const [missionZone, setMissionZone] = useState<string>(MISSION_ZONES[0]);
  const [unitBranch, setUnitBranch] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [yearsOfService, setYearsOfService] = useState('8');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');

  const [representativeName, setRepresentativeName] = useState('');
  const [representativeRelation, setRepresentativeRelation] = useState<RelationshipType>('Spouse');
  const [representativeEmail, setRepresentativeEmail] = useState('');
  const [representativePhone, setRepresentativePhone] = useState('');
  const [verificationNote, setVerificationNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const categoryOptions = applicationType === 'Leave' ? LEAVE_CATEGORIES : RETIREMENT_CATEGORIES;

  const handleTypeChange = (next: ApplicationType) => {
    setApplicationType(next);
    setSubCategory(next === 'Leave' ? LEAVE_CATEGORIES[0] : RETIREMENT_CATEGORIES[0]);
  };

  const resetForm = () => {
    setPersonnelName('');
    setServiceNumber('');
    setNationality('');
    setUnitBranch('');
    setEmail('');
    setPhone('');
    setYearsOfService('8');
    setStartDate('');
    setEndDate('');
    setReason('');
    setRepresentativeName('');
    setRepresentativeEmail('');
    setRepresentativePhone('');
    setVerificationNote('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!personnelName.trim() || !serviceNumber.trim() || !email.trim() || !startDate || !reason.trim()) {
      setErrorMsg('Please complete all required personnel fields, contact email, date, and justification.');
      return;
    }
    if (applicantMode === 'On Behalf' && !representativeName.trim()) {
      setErrorMsg('Please enter the full name of the spouse, partner, or relation filing this request.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationType,
          subCategory,
          applicantMode,
          personnelName,
          serviceNumber,
          rank,
          nationality,
          missionZone,
          unitBranch,
          email,
          phone,
          yearsOfService: Number(yearsOfService) || 0,
          startDate,
          endDate: applicationType === 'Leave' ? endDate : '',
          reason,
          representativeName,
          representativeRelation,
          representativeEmail,
          representativePhone,
          verificationNote,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Could not submit application. Please check your entries.');
        return;
      }

      onSubmitted(json.application as PublicStatusNotice, email.trim(), personnelName.trim());
      resetForm();
    } catch {
      setErrorMsg('Network error while submitting your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full rounded-lg bg-white border border-[#C5D5E6] px-3.5 py-2.5 text-sm text-[#0B223D] placeholder-[#7A91AA] focus:border-[#004C97] focus:ring-2 focus:ring-[#004C97]/15 focus:outline-none transition-colors';
  const labelCls = 'block text-xs font-semibold text-[#1E3A58] mb-1.5';

  return (
    <section id="apply" className="relative py-20 lg:py-24 bg-[#F4F8FC] border-t border-[#D2E0EE]">
      <div className="mx-auto max-w-6xl px-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-mono font-medium text-[#004C97] mb-2">Personnel Petition Filing</p>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B223D] [text-wrap:balance]">
              Apply for Retirement or Mission Leave
            </h2>
            <p className="mt-3 text-base text-[#4B627B] leading-relaxed">
              Service members may file directly, or an authorized spouse, partner, or family relation may submit on
              their behalf. Every approved determination dispatches an official written notice to the applicant email.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#4B627B]">
            <FileCheck2 className="h-4 w-4 text-[#004C97]" aria-hidden="true" />
            <span>Immediate Case ID generation and live status tracking</span>
          </div>
        </div>

        {/* Interactive Mode & Request Type Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="rounded-xl bg-white border border-[#D2E0EE] p-5 shadow-xs">
            <div className="text-xs font-medium text-[#4B627B] mb-3">Who is submitting this request?</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setApplicantMode('Self')}
                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  applicantMode === 'Self'
                    ? 'bg-[#004C97] text-white'
                    : 'bg-[#F4F8FC] text-[#1E3A58] border border-[#D2E0EE] hover:border-[#004C97]/50'
                }`}
              >
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                Self Application
              </button>
              <button
                type="button"
                onClick={() => setApplicantMode('On Behalf')}
                className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  applicantMode === 'On Behalf'
                    ? 'bg-[#004C97] text-white'
                    : 'bg-[#F4F8FC] text-[#1E3A58] border border-[#D2E0EE] hover:border-[#004C97]/50'
                }`}
              >
                <Users className="h-4 w-4" aria-hidden="true" />
                Spouse / Relation
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#D2E0EE] p-5 shadow-xs">
            <div className="text-xs font-medium text-[#4B627B] mb-3">Request classification</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleTypeChange('Leave')}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  applicationType === 'Leave'
                    ? 'bg-[#004C97] text-white'
                    : 'bg-[#F4F8FC] text-[#1E3A58] border border-[#D2E0EE] hover:border-[#004C97]/50'
                }`}
              >
                Leave Request
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('Retirement')}
                className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  applicationType === 'Retirement'
                    ? 'bg-[#004C97] text-white'
                    : 'bg-[#F4F8FC] text-[#1E3A58] border border-[#D2E0EE] hover:border-[#004C97]/50'
                }`}
              >
                Retirement Petition
              </button>
            </div>
          </div>
        </div>

        {/* Main Application Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white border border-[#D2E0EE] p-6 sm:p-8 space-y-8 shadow-xs"
        >
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#0B223D] mb-5 pb-3 border-b border-[#E3ECF5]">
              01. Service Member Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <div>
                <label htmlFor="personnelName" className={labelCls}>
                  Full Name of Personnel *
                </label>
                <input
                  id="personnelName"
                  type="text"
                  required
                  value={personnelName}
                  onChange={(e) => setPersonnelName(e.target.value)}
                  placeholder="e.g. Major Alexei Petrov"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="serviceNumber" className={labelCls}>
                  Service / Peacekeeping ID *
                </label>
                <input
                  id="serviceNumber"
                  type="text"
                  required
                  value={serviceNumber}
                  onChange={(e) => setServiceNumber(e.target.value)}
                  placeholder="e.g. UN-PC-90421"
                  className={`${inputCls} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="rank" className={labelCls}>
                  Military Rank *
                </label>
                <select id="rank" value={rank} onChange={(e) => setRank(e.target.value)} className={inputCls}>
                  {MILITARY_RANKS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="nationality" className={labelCls}>
                  Contributing Nation
                </label>
                <input
                  id="nationality"
                  type="text"
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  placeholder="e.g. Canada, Kenya, India"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="missionZone" className={labelCls}>
                  Active Mission Zone *
                </label>
                <select
                  id="missionZone"
                  value={missionZone}
                  onChange={(e) => setMissionZone(e.target.value)}
                  className={inputCls}
                >
                  {MISSION_ZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="unitBranch" className={labelCls}>
                  Unit / Battalion / Branch
                </label>
                <input
                  id="unitBranch"
                  type="text"
                  value={unitBranch}
                  onChange={(e) => setUnitBranch(e.target.value)}
                  placeholder="e.g. Stabilization Infantry Corps"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="applicantEmail" className={labelCls}>
                  Official Notification Email *
                </label>
                <input
                  id="applicantEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Approval write-up will be sent here"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="applicantPhone" className={labelCls}>
                  Direct Contact Phone
                </label>
                <input
                  id="applicantPhone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+41 22 555 0100"
                  className={inputCls}
                />
              </div>

              <div>
                <label htmlFor="yearsOfService" className={labelCls}>
                  Years of Active Service
                </label>
                <input
                  id="yearsOfService"
                  type="number"
                  min={0}
                  max={60}
                  value={yearsOfService}
                  onChange={(e) => setYearsOfService(e.target.value)}
                  className={`${inputCls} tabular-nums`}
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-display text-2xl font-semibold text-[#0B223D] mb-5 pb-3 border-b border-[#E3ECF5]">
              02. {applicationType} Schedule &amp; Statement
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mb-5">
              <div className={applicationType === 'Leave' ? '' : 'lg:col-span-2'}>
                <label htmlFor="subCategory" className={labelCls}>
                  {applicationType} Category *
                </label>
                <select
                  id="subCategory"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  className={inputCls}
                >
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="startDate" className={labelCls}>
                  {applicationType === 'Leave' ? 'Requested Departure Date *' : 'Proposed Retirement Date *'}
                </label>
                <input
                  id="startDate"
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={inputCls}
                />
              </div>

              {applicationType === 'Leave' ? (
                <div>
                  <label htmlFor="endDate" className={labelCls}>
                    Requested Return Date
                  </label>
                  <input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
              ) : null}
            </div>

            <div>
              <label htmlFor="reason" className={labelCls}>
                Reason &amp; Supporting Statement *
              </label>
              <textarea
                id="reason"
                required
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  applicationType === 'Leave'
                    ? 'Explain the leave request details, family or medical context, and emergency contact notes.'
                    : 'Outline service tenure, mission deployments completed, and retirement transition details.'
                }
                className={inputCls}
              />
            </div>
          </div>

          {applicantMode === 'On Behalf' ? (
            <div className="pt-2">
              <h3 className="font-display text-2xl font-semibold text-[#0B223D] mb-2 pb-3 border-b border-[#E3ECF5]">
                03. Representative Details (Spouse, Partner, or Relation)
              </h3>
              <p className="text-xs text-[#4B627B] mb-5">
                A copy of the official approval or status email write-up will also be copied to the representative email
                address when provided.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-5">
                <div>
                  <label htmlFor="representativeName" className={labelCls}>
                    Representative Full Name *
                  </label>
                  <input
                    id="representativeName"
                    type="text"
                    required={applicantMode === 'On Behalf'}
                    value={representativeName}
                    onChange={(e) => setRepresentativeName(e.target.value)}
                    placeholder="Full legal name"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="representativeRelation" className={labelCls}>
                    Relationship *
                  </label>
                  <select
                    id="representativeRelation"
                    value={representativeRelation}
                    onChange={(e) => setRepresentativeRelation(e.target.value as RelationshipType)}
                    className={inputCls}
                  >
                    {RELATIONSHIPS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="representativeEmail" className={labelCls}>
                    Representative Email (CC)
                  </label>
                  <input
                    id="representativeEmail"
                    type="email"
                    value={representativeEmail}
                    onChange={(e) => setRepresentativeEmail(e.target.value)}
                    placeholder="spouse@example.org"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="representativePhone" className={labelCls}>
                    Representative Phone
                  </label>
                  <input
                    id="representativePhone"
                    type="tel"
                    value={representativePhone}
                    onChange={(e) => setRepresentativePhone(e.target.value)}
                    placeholder="+1 555 010 9900"
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="verificationNote" className={labelCls}>
                  Relationship / Supporting Document Note
                </label>
                <input
                  id="verificationNote"
                  type="text"
                  value={verificationNote}
                  onChange={(e) => setVerificationNote(e.target.value)}
                  placeholder="Marriage certificate ref, power of attorney, or liaison office note"
                  className={inputCls}
                />
              </div>
            </div>
          ) : null}

          {errorMsg ? (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          ) : null}

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-4 border-t border-[#E3ECF5]">
            <p className="text-xs text-[#4B627B] max-w-lg">
              All submitted applications enter the Command Control queue as{' '}
              <span className="text-[#B45309] font-semibold">Processing</span> and generate a unique tracking Case ID.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#004C97] px-7 py-3 text-sm font-semibold text-white hover:bg-[#003A73] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Submitting Application...' : `Submit ${applicationType} Application`}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
