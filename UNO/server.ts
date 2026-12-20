import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import type {
  ApplicationStatus,
  ApplicationType,
  ApplicantMode,
  EmailDispatchRecord,
  MilitaryNewsAdvert,
  PersonnelApplication,
  PublicStatusNotice,
  RelationshipType,
} from './src/types';

interface AdminCredential {
  username: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

interface DatabaseSchema {
  adminCredential: AdminCredential | null;
  applications: PersonnelApplication[];
  emails: EmailDispatchRecord[];
  adverts: MilitaryNewsAdvert[];
}

interface SessionPayload {
  username: string;
  exp: number;
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR?.trim()
  ? path.resolve(process.env.DATA_DIR.trim())
  : path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'uno_database.json');
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const ALLOWED_STATUSES: ApplicationStatus[] = ['Processing', 'Accepted', 'Declined'];
const ALLOWED_TYPES: ApplicationType[] = ['Retirement', 'Leave'];
const ALLOWED_MODES: ApplicantMode[] = ['Self', 'On Behalf'];
const ALLOWED_RELATIONS: RelationshipType[] = [
  'Spouse',
  'Partner',
  'Parent',
  'Sibling',
  'Legal Relation',
  'Dependent',
  'Commanding Officer',
];

const DEFAULT_ADVERTS: MilitaryNewsAdvert[] = [
  {
    id: 'adv-2026-01',
    headline: 'Global Security Council Expands Peacekeeping Rotation & Family Leave Mandate',
    region: 'Worldwide · DPO Headquarters',
    category: 'Peacekeeping Mandate',
    summary:
      'Deployed military men and women—or authorized spouses, partners, and next of kin—may now submit expedited leave and retirement petitions digitally.',
    fullBrief:
      'Following the latest multilateral defense review, Peacekeeping Personnel Command has activated a streamlined digital review workflow for all active mission sectors. Service members deployed overseas, as well as verified spouses, domestic partners, and legal relatives acting on their behalf, can file retirement and compassionate leave applications with direct status notifications and written command decisions dispatched by email.',
    imageUrl: '/src/assets/images/peacekeepers_global_coalition_1797761969300.jpg',
    sourceLabel: 'UNO Defense Press Desk',
    publishedAt: '2026-12-19T14:00:00.000Z',
    active: true,
    priority: 'Featured',
  },
  {
    id: 'adv-2026-02',
    headline: 'Armed Humanitarian Escort Corridors Reopen Across Eastern Mission Sectors',
    region: 'East & Central Africa Sectors',
    category: 'Humanitarian Corridor',
    summary:
      'Multinational peacekeeping squads and armored units maintain 24-hour escort security for medical, food, and shelter relief convoys.',
    fullBrief:
      'Joint peacekeeping detachments deployed under international mandate have completed corridor clearance and checkpoint reinforcement across priority relief routes. Combined male and female infantry and logistics teams remain stationed along key transit points with armored vehicles, ensuring safe movement for humanitarian convoys and civilian communities.',
    imageUrl: '/src/assets/images/peacekeepers_checkpoint_ops_1797761966848.jpg',
    sourceLabel: 'Global Operations Wire',
    publishedAt: '2026-12-18T09:30:00.000Z',
    active: true,
    priority: 'Standard',
  },
  {
    id: 'adv-2026-03',
    headline: 'Annual Military Readiness & Transition Pension Update Announced for 2027',
    region: 'Geneva & Member States',
    category: 'Personnel Welfare',
    summary:
      'Retiring peacekeeping officers completing qualifying field tenure receive revised medical transition coverage and priority repatriation routing.',
    fullBrief:
      'The Joint Personnel Welfare Directorate confirmed updated retirement transition entitlements for service members concluding honorable deployments in 2027. Upon administrative approval, an official written authorization notice specifying final separation dates, medal verification, and transition benefits is dispatched directly to the applicant email address.',
    imageUrl: '/src/assets/images/military_briefing_room_1797761968981.jpg',
    sourceLabel: 'Command Welfare Bulletin',
    publishedAt: '2026-12-16T18:15:00.000Z',
    active: true,
    priority: 'Standard',
  },
  {
    id: 'adv-2026-04',
    headline: 'Female Peacekeeping Commanders Lead High-Altitude Deterrence Patrols',
    region: 'Northern & Mountain Sectors',
    category: 'Joint Operations',
    summary:
      'Integrated observation units reinforce ceasefire verification and community liaison operations across remote border terrain.',
    fullBrief:
      'Multinational observation posts have strengthened operational coverage with expanded rosters of commissioned female officers and tactical infantry specialists. Command emphasizes sustained mental health support, scheduled R&R leave approvals, and rapid emergency family communications across all forward positions.',
    imageUrl: '/src/assets/images/peacekeepers_female_officer_1797761969370.jpg',
    sourceLabel: 'International Force Dispatch',
    publishedAt: '2026-12-14T11:45:00.000Z',
    active: true,
    priority: 'Standard',
  },
];

function createDefaultApplications(): PersonnelApplication[] {
  return [
    {
      id: 'app-seed-101',
      caseId: 'UNO-2026-4812',
      applicationType: 'Leave',
      subCategory: 'Emergency Family Leave',
      applicantMode: 'On Behalf',
      personnelName: 'Captain Daniel Okonkwo',
      serviceNumber: 'UN-PC-77419',
      rank: 'Captain',
      nationality: 'Nigeria',
      missionZone: 'UNMISS — South Sudan',
      unitBranch: 'Infantry Stabilization Battalion',
      email: 'd.okonkwo.mission@example.org',
      phone: '+41 22 555 0142',
      yearsOfService: 11,
      startDate: '2027-01-12',
      endDate: '2027-02-02',
      reason: 'Spouse submitted verified emergency medical support petition for newborn recovery and family care.',
      representativeName: 'Amara Okonkwo',
      representativeRelation: 'Spouse',
      representativeEmail: 'amara.okonkwo@example.org',
      representativePhone: '+234 800 555 0198',
      verificationNote: 'Hospital advisory submitted through regional family liaison desk.',
      status: 'Accepted',
      adminNote: 'Approved for 21-day emergency family leave with priority airlift clearance.',
      decisionWriteUp:
        'OFFICIAL DISPATCH — UNO PERSONNEL COMMAND\n\nDear Captain Daniel Okonkwo (Service ID: UN-PC-77419),\n\nFollowing formal review by the Command Leave & Welfare Board, your Emergency Family Leave petition filed on your behalf by Amara Okonkwo (Spouse) has been APPROVED.\n\nAuthorized Sector: UNMISS — South Sudan\nLeave Window: Jan 12, 2027 to Feb 02, 2027\nClearance Code: UNO-AUTH-4812\n\nTravel orders and regional movement clearance have been routed to your sector adjutant. You are authorized to report to the staging airfield 24 hours prior to departure. Please check in with the Personnel Liaison Office upon return.\n\nRespectfully,\nUNO Personnel Command Administration',
      decidedBy: 'Command Administrator',
      decidedAt: '2026-12-18T16:20:00.000Z',
      emailDispatchStatus: 'Queued (SMTP Unconfigured)',
      emailDispatchedAt: '2026-12-18T16:20:00.000Z',
      createdAt: '2026-12-15T10:15:00.000Z',
      updatedAt: '2026-12-18T16:20:00.000Z',
    },
    {
      id: 'app-seed-102',
      caseId: 'UNO-2026-4907',
      applicationType: 'Retirement',
      subCategory: 'Full Honorable Service Retirement',
      applicantMode: 'Self',
      personnelName: 'Major Elena Markovic',
      serviceNumber: 'UN-PC-51904',
      rank: 'Major',
      nationality: 'Croatia',
      missionZone: 'UNIFIL — Southern Lebanon',
      unitBranch: 'Civil-Military Operations Corps',
      email: 'elena.markovic@example.org',
      phone: '+41 22 555 0177',
      yearsOfService: 22,
      startDate: '2027-03-01',
      endDate: '',
      reason: 'Completing 22 years of honorable peacekeeping and diplomatic field service across four mission zones.',
      representativeName: '',
      representativeRelation: '',
      representativeEmail: '',
      representativePhone: '',
      verificationNote: '',
      status: 'Processing',
      adminNote: 'Pension audit and service medal ledger currently under final verification by Geneva Finance Desk.',
      decisionWriteUp: '',
      decidedBy: '',
      decidedAt: null,
      emailDispatchStatus: 'Not Sent',
      emailDispatchedAt: null,
      createdAt: '2026-12-17T08:40:00.000Z',
      updatedAt: '2026-12-19T11:05:00.000Z',
    },
    {
      id: 'app-seed-103',
      caseId: 'UNO-2026-4755',
      applicationType: 'Leave',
      subCategory: 'Annual Rest & Recuperation (R&R)',
      applicantMode: 'On Behalf',
      personnelName: 'Sergeant Carlos Mendez',
      serviceNumber: 'UN-PC-83211',
      rank: 'Sergeant',
      nationality: 'Uruguay',
      missionZone: 'MONUSCO — Eastern DR Congo',
      unitBranch: 'Reconnaissance & Escort Platoon',
      email: 'c.mendez.ops@example.org',
      phone: '+41 22 555 0114',
      yearsOfService: 7,
      startDate: '2026-12-26',
      endDate: '2027-01-10',
      reason: 'Annual R&R window requested by partner ahead of seasonal family gathering.',
      representativeName: 'Sofia Delgado',
      representativeRelation: 'Partner',
      representativeEmail: 'sofia.delgado@example.org',
      representativePhone: '+598 99 555 0183',
      verificationNote: 'Awaiting alternate rotation shift coverage.',
      status: 'Declined',
      adminNote:
        'Deferred for the requested December dates due to minimum operational readiness threshold in Sector East. Eligible to reapply for February 2027 window.',
      decisionWriteUp:
        'OFFICIAL DISPATCH — UNO PERSONNEL COMMAND\n\nDear Sergeant Carlos Mendez (Service ID: UN-PC-83211),\n\nYour Annual R&R Leave request (Case ID: UNO-2026-4755) for Dec 26, 2026 to Jan 10, 2027 could not be approved at this time.\n\nReason: Active operational coverage requirements in MONUSCO — Eastern DR Congo require full squad readiness through mid-January. Your record remains in good standing and priority placement is reserved for the February 2027 rotation.\n\nRespectfully,\nUNO Personnel Command Administration',
      decidedBy: 'Command Administrator',
      decidedAt: '2026-12-16T13:10:00.000Z',
      emailDispatchStatus: 'Queued (SMTP Unconfigured)',
      emailDispatchedAt: '2026-12-16T13:10:00.000Z',
      createdAt: '2026-12-12T15:30:00.000Z',
      updatedAt: '2026-12-16T13:10:00.000Z',
    },
    {
      id: 'app-seed-104',
      caseId: 'UNO-2026-4962',
      applicationType: 'Retirement',
      subCategory: 'Medical Discharge & Disability Retirement',
      applicantMode: 'On Behalf',
      personnelName: 'Staff Sergeant Priya Nair',
      serviceNumber: 'UN-PC-64128',
      rank: 'Staff Sergeant',
      nationality: 'India',
      missionZone: 'MINUSCA — Central African Republic',
      unitBranch: 'Field Medical & Logistics Unit',
      email: 'priya.nair@example.org',
      phone: '+41 22 555 0192',
      yearsOfService: 14,
      startDate: '2027-02-01',
      endDate: '',
      reason: 'Orthopedic injury sustained during humanitarian convoy operations; medical board review attached.',
      representativeName: 'Rohan Nair',
      representativeRelation: 'Sibling',
      representativeEmail: 'rohan.nair@example.org',
      representativePhone: '+91 9800 555 0154',
      verificationNote: 'Field clinic evaluation packet on file.',
      status: 'Accepted',
      adminNote: 'Medical board endorsement verified. Full honorable retirement and rehabilitation grant authorized.',
      decisionWriteUp:
        'OFFICIAL DISPATCH — UNO PERSONNEL COMMAND\n\nDear Staff Sergeant Priya Nair (Service ID: UN-PC-64128),\n\nOn behalf of the International Peacekeeping Directorate, we confirm that your Medical Discharge & Disability Retirement application (Case ID: UNO-2026-4962), submitted with assistance from Rohan Nair (Sibling), has been APPROVED.\n\nEffective Separation Date: Feb 01, 2027\nAuthorized Zone: MINUSCA — Central African Republic\nEntitlement Tier: Full Honorable Service & Rehabilitation Benefit\n\nPlease accept our deepest gratitude for 14 years of distinguished service protecting humanitarian convoys and civilians. Transition counseling and pension documentation will be finalized through your designated home-state liaison office.\n\nRespectfully,\nUNO Personnel Command Administration',
      decidedBy: 'Command Administrator',
      decidedAt: '2026-12-19T10:05:00.000Z',
      emailDispatchStatus: 'Queued (SMTP Unconfigured)',
      emailDispatchedAt: '2026-12-19T10:05:00.000Z',
      createdAt: '2026-12-14T09:00:00.000Z',
      updatedAt: '2026-12-19T10:05:00.000Z',
    },
  ];
}

function createDefaultEmails(apps: PersonnelApplication[]): EmailDispatchRecord[] {
  return apps
    .filter((a) => a.decisionWriteUp && a.decidedAt)
    .map((a) => ({
      id: `eml-seed-${a.caseId}`,
      applicationId: a.id,
      caseId: a.caseId,
      recipientEmail: a.email,
      ccEmail: a.representativeEmail,
      subject: `UNO Personnel Command — ${a.applicationType} Application ${a.status} (${a.caseId})`,
      statusApplied: a.status,
      bodyText: a.decisionWriteUp,
      deliveryState:
        a.emailDispatchStatus === 'Sent via SMTP' || a.emailDispatchStatus === 'Send Failed'
          ? a.emailDispatchStatus
          : 'Queued (SMTP Unconfigured)',
      deliveryNote: 'Recorded in archive. Configure SMTP environment variables for live outbound relay.',
      sentBy: a.decidedBy || 'Command Administrator',
      sentAt: a.decidedAt || a.updatedAt,
    }));
}

function ensureDatabase(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const applications = createDefaultApplications();
    const initial: DatabaseSchema = {
      adminCredential: null,
      applications,
      emails: createDefaultEmails(applications),
      adverts: DEFAULT_ADVERTS,
    };
    saveDatabase(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      adminCredential: parsed.adminCredential ?? null,
      applications: Array.isArray(parsed.applications) ? parsed.applications : [],
      emails: Array.isArray(parsed.emails) ? parsed.emails : [],
      adverts: Array.isArray(parsed.adverts) && parsed.adverts.length > 0 ? parsed.adverts : DEFAULT_ADVERTS,
    };
  } catch {
    const applications = createDefaultApplications();
    const fallback: DatabaseSchema = {
      adminCredential: null,
      applications,
      emails: createDefaultEmails(applications),
      adverts: DEFAULT_ADVERTS,
    };
    saveDatabase(fallback);
    return fallback;
  }
}

function saveDatabase(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

let db = ensureDatabase();

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const envUser = process.env.ADMIN_USERNAME?.trim() || '';
  const envPass = process.env.ADMIN_PASSWORD?.trim() || '';
  if (envUser && envPass) {
    return { username: envUser, password: envPass };
  }
  return null;
}

function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_FROM?.trim());
}

function signSessionToken(username: string): string {
  const payload: SessionPayload = {
    username,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  if (!timingSafeStringMatch(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed.username || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  return authHeader.slice(7).trim();
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in to the Admin Control Panel.' });
    return;
  }
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  (req as Request & { adminUser?: string }).adminUser = session.username;
  next();
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function isSafeUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function maskPersonnelName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'Personnel Member';
  if (parts.length === 1) return `${parts[0].slice(0, 2)}***`;
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

function generateCaseId(): string {
  const num = crypto.randomInt(1000, 9999);
  const candidate = `UNO-2026-${num}`;
  if (db.applications.some((a) => a.caseId === candidate)) {
    return `UNO-2026-${Date.now().toString().slice(-4)}`;
  }
  return candidate;
}

export function buildOfficialWriteUp(
  app: PersonnelApplication,
  newStatus: ApplicationStatus,
  adminNote: string,
): string {
  const behalfClause =
    app.applicantMode === 'On Behalf' && app.representativeName
      ? ` filed on your behalf by ${app.representativeName} (${app.representativeRelation || 'Authorized Relation'})`
      : '';

  if (newStatus === 'Accepted') {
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
        adminNote ? `Command Review Remarks: ${adminNote}` : 'Command Review Remarks: All service obligations, clearance audits, and honorable transition records have been verified.',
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
      adminNote ? `Command Review Remarks: ${adminNote}` : 'Command Review Remarks: Relief roster confirmed and regional travel clearance issued.',
      '',
      'Please coordinate movement timing with your sector adjutant 24 hours prior to departure and notify the Personnel Liaison Office upon returning to active duty.',
      '',
      'Respectfully,',
      'Office of the Personnel Administrator',
      'UNO Peacekeeping Personnel Command',
    ].join('\n');
  }

  if (newStatus === 'Declined') {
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
      `Reason & Command Guidance: ${adminNote || 'Current deployment staffing levels or missing supporting documentation prevented approval during this review window. You may submit an updated petition with supplemental records.'}`,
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
    adminNote ? `Reviewer Note: ${adminNote}` : 'Reviewer Note: Supporting service records and deployment roster schedules are being verified.',
    '',
    'A follow-up official dispatch will be sent to this email address once a final decision is authorized.',
    '',
    'Respectfully,',
    'Office of the Personnel Administrator',
    'UNO Peacekeeping Personnel Command',
  ].join('\n');
}

function buildEmailHtml(subject: string, bodyText: string, status: ApplicationStatus, caseId: string): string {
  const escapedBody = bodyText
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('\n', '<br />');
  const escapedSubject = subject.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const badgeColor = status === 'Accepted' ? '#0F7A4D' : status === 'Declined' ? '#B91C1C' : '#B45309';

  return `
  <div style="background:#F4F8FC;padding:32px 20px;font-family:Arial,Helvetica,sans-serif;color:#0B223D;">
    <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #D2E0EE;border-radius:12px;overflow:hidden;">
      <div style="padding:22px 28px;background:#004C97;color:#FFFFFF;display:flex;justify-content:space-between;align-items:center;">
        <div style="font-size:17px;font-weight:700;letter-spacing:0.05em;color:#FFFFFF;">UNO PERSONNEL COMMAND</div>
        <div style="background:${badgeColor};color:#FFFFFF;font-size:12px;font-weight:700;padding:4px 10px;border-radius:4px;">${status}</div>
      </div>
      <div style="padding:28px;">
        <div style="font-size:12px;color:#4B627B;margin-bottom:6px;">Case Reference: ${caseId}</div>
        <h2 style="margin:0 0 18px 0;font-size:19px;color:#0B223D;">${escapedSubject}</h2>
        <div style="font-size:14px;line-height:1.7;color:#1E3A58;">${escapedBody}</div>
      </div>
      <div style="padding:16px 28px;background:#F4F8FC;border-top:1px solid #D2E0EE;font-size:12px;color:#4B627B;">
        Official automated communication from UNO Peacekeeping Personnel Command Administration.
      </div>
    </div>
  </div>`;
}

async function dispatchDecisionEmail(
  app: PersonnelApplication,
  status: ApplicationStatus,
  bodyText: string,
  sentBy: string,
): Promise<EmailDispatchRecord> {
  const subject = `UNO Personnel Command — ${app.applicationType} Application ${status} (${app.caseId})`;
  const ccEmail = app.representativeEmail && isValidEmail(app.representativeEmail) ? app.representativeEmail : '';
  let deliveryState: EmailDispatchRecord['deliveryState'] = 'Queued (SMTP Unconfigured)';
  let deliveryNote = 'Full official write-up saved in Dispatch Log. Configure SMTP environment variables to enable live outbound email relay.';

  if (isSmtpConfigured()) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST?.trim(),
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true' || Number(process.env.SMTP_PORT) === 465,
        auth:
          process.env.SMTP_USER && process.env.SMTP_PASS
            ? {
                user: process.env.SMTP_USER.trim(),
                pass: process.env.SMTP_PASS.trim(),
              }
            : undefined,
      });

      await transporter.sendMail({
        from: process.env.SMTP_FROM?.trim(),
        to: app.email,
        cc: ccEmail || undefined,
        subject,
        text: bodyText,
        html: buildEmailHtml(subject, bodyText, status, app.caseId),
      });

      deliveryState = 'Sent via SMTP';
      deliveryNote = `Delivered directly to ${app.email}${ccEmail ? ` (CC: ${ccEmail})` : ''}.`;
    } catch (err) {
      deliveryState = 'Send Failed';
      deliveryNote = err instanceof Error ? `SMTP dispatch error: ${err.message}` : 'SMTP relay failed to send message.';
    }
  }

  const record: EmailDispatchRecord = {
    id: `eml-${crypto.randomUUID().slice(0, 8)}`,
    applicationId: app.id,
    caseId: app.caseId,
    recipientEmail: app.email,
    ccEmail,
    subject,
    statusApplied: status,
    bodyText,
    deliveryState,
    deliveryNote,
    sentBy,
    sentAt: new Date().toISOString(),
  };

  db.emails.unshift(record);
  if (db.emails.length > 200) db.emails = db.emails.slice(0, 200);
  return record;
}

function toPublicNotice(app: PersonnelApplication): PublicStatusNotice {
  return {
    caseId: app.caseId,
    applicationType: app.applicationType,
    subCategory: app.subCategory,
    missionZone: app.missionZone,
    rank: app.rank,
    applicantMode: app.applicantMode,
    status: app.status,
    maskedName: maskPersonnelName(app.personnelName),
    updatedAt: app.updatedAt,
    adminNote: app.adminNote || (app.status === 'Processing' ? 'Under active personnel command review.' : ''),
    hasWriteUp: Boolean(app.decisionWriteUp),
    emailDispatchStatus: app.emailDispatchStatus,
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Public summary for dashboard metrics, recent status pop-ups, and active adverts
  app.get('/api/public/summary', (_req, res) => {
    const apps = db.applications;
    const acceptedCount = apps.filter((a) => a.status === 'Accepted').length;
    const processingCount = apps.filter((a) => a.status === 'Processing').length;
    const declinedCount = apps.filter((a) => a.status === 'Declined').length;
    const activeAdverts = db.adverts.filter((ad) => ad.active);

    res.json({
      metrics: {
        totalApplications: apps.length,
        acceptedCount,
        processingCount,
        declinedCount,
        activeMissions: 12,
        emailsDispatched: db.emails.length,
      },
      recentNotices: apps
        .slice()
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 8)
        .map(toPublicNotice),
      adverts: activeAdverts,
    });
  });

  // Public submission for Self or Spouse/Partner/Relation applications
  app.post('/api/applications', (req, res) => {
    const body = req.body ?? {};
    const applicationType = cleanText(body.applicationType, 20) as ApplicationType;
    const applicantMode = cleanText(body.applicantMode, 20) as ApplicantMode;

    if (!ALLOWED_TYPES.includes(applicationType)) {
      res.status(400).json({ error: 'Application type must be Retirement or Leave.' });
      return;
    }
    if (!ALLOWED_MODES.includes(applicantMode)) {
      res.status(400).json({ error: 'Applicant mode must be Self or On Behalf.' });
      return;
    }

    const personnelName = cleanText(body.personnelName, 120);
    const serviceNumber = cleanText(body.serviceNumber, 60).toUpperCase();
    const rank = cleanText(body.rank, 80);
    const nationality = cleanText(body.nationality, 80);
    const missionZone = cleanText(body.missionZone, 120);
    const unitBranch = cleanText(body.unitBranch, 120);
    const email = cleanText(body.email, 160).toLowerCase();
    const phone = cleanText(body.phone, 40);
    const subCategory = cleanText(body.subCategory, 120);
    const startDate = cleanText(body.startDate, 20);
    const endDate = cleanText(body.endDate, 20);
    const reason = cleanText(body.reason, 2000);
    const yearsOfServiceRaw = Number(body.yearsOfService);
    const yearsOfService = Number.isFinite(yearsOfServiceRaw)
      ? Math.max(0, Math.min(60, Math.round(yearsOfServiceRaw)))
      : 0;

    if (!personnelName || !serviceNumber || !rank || !missionZone || !subCategory || !startDate || !reason) {
      res.status(400).json({ error: 'Please complete all required personnel and request fields.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid applicant email address for official correspondence.' });
      return;
    }
    if (applicationType === 'Leave' && endDate && endDate < startDate) {
      res.status(400).json({ error: 'Leave return date must be after the start date.' });
      return;
    }

    let representativeName = '';
    let representativeRelation: RelationshipType | '' = '';
    let representativeEmail = '';
    let representativePhone = '';
    let verificationNote = '';

    if (applicantMode === 'On Behalf') {
      representativeName = cleanText(body.representativeName, 120);
      const relInput = cleanText(body.representativeRelation, 40) as RelationshipType;
      representativeEmail = cleanText(body.representativeEmail, 160).toLowerCase();
      representativePhone = cleanText(body.representativePhone, 40);
      verificationNote = cleanText(body.verificationNote, 600);

      if (!representativeName || !ALLOWED_RELATIONS.includes(relInput)) {
        res.status(400).json({ error: 'Please specify the representative full name and relationship.' });
        return;
      }
      if (representativeEmail && !isValidEmail(representativeEmail)) {
        res.status(400).json({ error: 'Please provide a valid representative email address.' });
        return;
      }
      representativeRelation = relInput;
    }

    const now = new Date().toISOString();
    const record: PersonnelApplication = {
      id: `app-${crypto.randomUUID().slice(0, 10)}`,
      caseId: generateCaseId(),
      applicationType,
      subCategory,
      applicantMode,
      personnelName,
      serviceNumber,
      rank,
      nationality: nationality || 'Member State',
      missionZone,
      unitBranch: unitBranch || 'Peacekeeping Contingent',
      email,
      phone,
      yearsOfService,
      startDate,
      endDate: applicationType === 'Leave' ? endDate : '',
      reason,
      representativeName,
      representativeRelation,
      representativeEmail,
      representativePhone,
      verificationNote,
      status: 'Processing',
      adminNote: 'Received and logged in the Command Personnel Review Queue.',
      decisionWriteUp: '',
      decidedBy: '',
      decidedAt: null,
      emailDispatchStatus: 'Not Sent',
      emailDispatchedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    db.applications.unshift(record);
    saveDatabase(db);

    res.status(201).json({
      application: toPublicNotice(record),
      caseId: record.caseId,
    });
  });

  // Public case lookup (safe: hides full email/phone unless matching email provided)
  app.get('/api/applications/lookup', (req, res) => {
    const caseId = cleanText(req.query.caseId, 40).toUpperCase();
    const emailQuery = cleanText(req.query.email, 160).toLowerCase();
    if (!caseId) {
      res.status(400).json({ error: 'Please enter a valid Case ID (for example: UNO-2026-4812).' });
      return;
    }
    const found = db.applications.find((a) => a.caseId.toUpperCase() === caseId);
    if (!found) {
      res.status(404).json({ error: `No application found for Case ID ${caseId}.` });
      return;
    }

    const emailMatches =
      Boolean(emailQuery) &&
      (found.email.toLowerCase() === emailQuery ||
        (found.representativeEmail && found.representativeEmail.toLowerCase() === emailQuery));

    res.json({
      notice: toPublicNotice(found),
      verified: emailMatches,
      decisionWriteUp: emailMatches ? found.decisionWriteUp : '',
      personnelName: emailMatches ? found.personnelName : maskPersonnelName(found.personnelName),
      startDate: found.startDate,
      endDate: found.endDate,
      representativeRelation: found.representativeRelation,
      decidedAt: found.decidedAt,
      createdAt: found.createdAt,
    });
  });

  // Admin auth status
  app.get('/api/admin/status', (req, res) => {
    const envCreds = getEnvAdminCredentials();
    const token = extractBearerToken(req);
    const session = token ? verifySessionToken(token) : null;

    res.json({
      configured: Boolean(envCreds || db.adminCredential),
      source: envCreds ? 'env' : db.adminCredential ? 'claimed' : 'unconfigured',
      authenticated: Boolean(session),
      username: session?.username,
      smtpConfigured: isSmtpConfigured(),
    });
  });

  // One-time first-run admin setup/claim (only available when env vars unset & no credential saved)
  app.post('/api/admin/claim', (req, res) => {
    if (getEnvAdminCredentials() || db.adminCredential) {
      res.status(403).json({ error: 'Admin credentials are already configured.' });
      return;
    }
    const username = cleanText(req.body?.username, 64);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username.length < 3) {
      res.status(400).json({ error: 'Admin username must be at least 3 characters.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    db.adminCredential = {
      username,
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    saveDatabase(db);

    const token = signSessionToken(username);
    res.status(201).json({
      token,
      username,
      smtpConfigured: isSmtpConfigured(),
    });
  });

  // Admin login
  app.post('/api/admin/login', (req, res) => {
    const username = cleanText(req.body?.username, 64);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    if (envCreds) {
      const userOk = timingSafeStringMatch(username, envCreds.username);
      const passOk = timingSafeStringMatch(password, envCreds.password);
      if (!userOk || !passOk) {
        res.status(401).json({ error: 'Invalid administrator username or password.' });
        return;
      }
      const token = signSessionToken(envCreds.username);
      res.json({ token, username: envCreds.username, smtpConfigured: isSmtpConfigured() });
      return;
    }

    if (!db.adminCredential) {
      res.status(400).json({ error: 'Administrator account has not been claimed yet.' });
      return;
    }

    const userOk = timingSafeStringMatch(username, db.adminCredential.username);
    const computed = hashPassword(password, db.adminCredential.salt).hash;
    const passOk = timingSafeStringMatch(computed, db.adminCredential.hash);

    if (!userOk || !passOk) {
      res.status(401).json({ error: 'Invalid administrator username or password.' });
      return;
    }

    const token = signSessionToken(db.adminCredential.username);
    res.json({ token, username: db.adminCredential.username, smtpConfigured: isSmtpConfigured() });
  });

  // Protected Admin Routes
  app.get('/api/admin/applications', requireAdmin, (_req, res) => {
    const sorted = db.applications
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ applications: sorted, smtpConfigured: isSmtpConfigured() });
  });

  app.get('/api/admin/emails', requireAdmin, (_req, res) => {
    res.json({ emails: db.emails, smtpConfigured: isSmtpConfigured() });
  });

  app.patch('/api/admin/applications/:id', requireAdmin, async (req, res) => {
    const id = cleanText(req.params.id, 60);
    const target = db.applications.find((a) => a.id === id);
    if (!target) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }

    const nextStatus = cleanText(req.body?.status, 20) as ApplicationStatus;
    if (!ALLOWED_STATUSES.includes(nextStatus)) {
      res.status(400).json({ error: 'Status must be Accepted, Declined, or Processing.' });
      return;
    }

    const adminNote = cleanText(req.body?.adminNote, 1000);
    const customWriteUp = cleanText(req.body?.decisionWriteUp, 6000);
    const sendEmail = req.body?.sendEmail !== false;
    const adminUser = (req as Request & { adminUser?: string }).adminUser || 'Command Administrator';

    const writeUp = customWriteUp || buildOfficialWriteUp(target, nextStatus, adminNote);
    const now = new Date().toISOString();

    target.status = nextStatus;
    target.adminNote = adminNote || target.adminNote;
    target.decisionWriteUp = writeUp;
    target.decidedBy = adminUser;
    target.decidedAt = now;
    target.updatedAt = now;

    let emailRecord: EmailDispatchRecord | null = null;
    if (sendEmail) {
      emailRecord = await dispatchDecisionEmail(target, nextStatus, writeUp, adminUser);
      target.emailDispatchStatus = emailRecord.deliveryState;
      target.emailDispatchedAt = emailRecord.sentAt;
    }

    saveDatabase(db);

    res.json({
      application: target,
      emailRecord,
    });
  });

  app.delete('/api/admin/applications/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    const idx = db.applications.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    db.applications.splice(idx, 1);
    saveDatabase(db);
    res.json({ ok: true });
  });

  app.get('/api/admin/adverts', requireAdmin, (_req, res) => {
    res.json({ adverts: db.adverts });
  });

  app.post('/api/admin/adverts', requireAdmin, (req, res) => {
    const headline = cleanText(req.body?.headline, 180);
    const region = cleanText(req.body?.region, 100) || 'Global Command';
    const category = cleanText(req.body?.category, 60) as MilitaryNewsAdvert['category'];
    const summary = cleanText(req.body?.summary, 420);
    const fullBrief = cleanText(req.body?.fullBrief, 2400) || summary;
    const imageUrl = cleanText(req.body?.imageUrl, 300) || '/src/assets/images/peacekeepers_patrol_mission_1797761969154.jpg';
    const sourceLabel = cleanText(req.body?.sourceLabel, 80) || 'UNO Defense Press Desk';
    const priority = req.body?.priority === 'Featured' ? 'Featured' : 'Standard';

    if (!headline || !summary) {
      res.status(400).json({ error: 'Headline and summary are required.' });
      return;
    }
    if (!isSafeUrl(imageUrl)) {
      res.status(400).json({ error: 'Image URL must be a relative path or http/https URL.' });
      return;
    }

    const allowedCats: MilitaryNewsAdvert['category'][] = [
      'Peacekeeping Mandate',
      'Defense Briefing',
      'Humanitarian Corridor',
      'Personnel Welfare',
      'Joint Operations',
    ];
    const safeCategory = allowedCats.includes(category) ? category : 'Defense Briefing';

    const advert: MilitaryNewsAdvert = {
      id: `adv-${crypto.randomUUID().slice(0, 8)}`,
      headline,
      region,
      category: safeCategory,
      summary,
      fullBrief,
      imageUrl,
      sourceLabel,
      publishedAt: new Date().toISOString(),
      active: true,
      priority,
    };

    db.adverts.unshift(advert);
    saveDatabase(db);
    res.status(201).json({ advert });
  });

  app.patch('/api/admin/adverts/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    const target = db.adverts.find((a) => a.id === id);
    if (!target) {
      res.status(404).json({ error: 'News advert not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') {
      target.active = req.body.active;
    }
    if (req.body?.priority === 'Featured' || req.body?.priority === 'Standard') {
      target.priority = req.body.priority;
    }
    saveDatabase(db);
    res.json({ advert: target });
  });

  app.delete('/api/admin/adverts/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 60);
    const idx = db.adverts.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'News advert not found.' });
      return;
    }
    db.adverts.splice(idx, 1);
    saveDatabase(db);
    res.json({ ok: true });
  });

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      env: process.env.NODE_ENV || 'development',
      smtpConfigured: isSmtpConfigured(),
    });
  });

  // Return JSON 404 for unknown API routes instead of SPA index.html
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    if (!fs.existsSync(indexHtml)) {
      throw new Error(`Production frontend build missing at ${indexHtml}. Run "npm run build" before starting.`);
    }
    app.use(express.static(distDir, { index: 'index.html' }));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtml);
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`UNO Personnel Command server running on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
