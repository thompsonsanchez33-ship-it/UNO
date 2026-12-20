export type ApplicationType = 'Retirement' | 'Leave';
export type ApplicantMode = 'Self' | 'On Behalf';
export type ApplicationStatus = 'Processing' | 'Accepted' | 'Declined';

export type RelationshipType =
  | 'Spouse'
  | 'Partner'
  | 'Parent'
  | 'Sibling'
  | 'Legal Relation'
  | 'Dependent'
  | 'Commanding Officer';

export interface PersonnelApplication {
  id: string;
  caseId: string;
  applicationType: ApplicationType;
  subCategory: string;
  applicantMode: ApplicantMode;
  personnelName: string;
  serviceNumber: string;
  rank: string;
  nationality: string;
  missionZone: string;
  unitBranch: string;
  email: string;
  phone: string;
  yearsOfService: number;
  startDate: string;
  endDate: string;
  reason: string;
  representativeName: string;
  representativeRelation: RelationshipType | '';
  representativeEmail: string;
  representativePhone: string;
  verificationNote: string;
  status: ApplicationStatus;
  adminNote: string;
  decisionWriteUp: string;
  decidedBy: string;
  decidedAt: string | null;
  emailDispatchStatus: 'Not Sent' | 'Sent via SMTP' | 'Queued (SMTP Unconfigured)' | 'Send Failed';
  emailDispatchedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmailDispatchRecord {
  id: string;
  applicationId: string;
  caseId: string;
  recipientEmail: string;
  ccEmail: string;
  subject: string;
  statusApplied: ApplicationStatus;
  bodyText: string;
  deliveryState: 'Sent via SMTP' | 'Queued (SMTP Unconfigured)' | 'Send Failed';
  deliveryNote: string;
  sentBy: string;
  sentAt: string;
}

export interface MilitaryNewsAdvert {
  id: string;
  headline: string;
  region: string;
  missionZone?: string;
  category: 'Peacekeeping Mandate' | 'Defense Briefing' | 'Humanitarian Corridor' | 'Personnel Welfare' | 'Joint Operations';
  summary: string;
  fullBrief: string;
  imageUrl: string;
  sourceLabel: string;
  publishedAt: string;
  active: boolean;
  priority: 'Featured' | 'Standard';
}

export interface PublicStatusNotice {
  caseId: string;
  applicationType: ApplicationType;
  subCategory: string;
  missionZone: string;
  rank: string;
  applicantMode: ApplicantMode;
  status: ApplicationStatus;
  maskedName: string;
  updatedAt: string;
  adminNote: string;
  hasWriteUp: boolean;
  emailDispatchStatus: PersonnelApplication['emailDispatchStatus'];
}

export interface PublicSummaryResponse {
  metrics: {
    totalApplications: number;
    acceptedCount: number;
    processingCount: number;
    declinedCount: number;
    activeMissions: number;
    emailsDispatched: number;
  };
  recentNotices: PublicStatusNotice[];
  adverts: MilitaryNewsAdvert[];
}

export interface AdminAuthStatus {
  configured: boolean;
  source: 'env' | 'claimed' | 'unconfigured';
  authenticated: boolean;
  username?: string;
  smtpConfigured: boolean;
}

export interface LiveBroadcastChannel {
  id: string;
  name: string;
  region: string;
  missionZones: string[];
  focus: string;
  embedUrl: string;
  imageUrl: string;
  anchorNote: string;
  highlights: string[];
}

export interface MissionPhotoRecord {
  id: string;
  title: string;
  missionCode: string;
  region: string;
  missionZones: string[];
  personnelCount: string;
  caption: string;
  mandate: string;
  imageUrl: string;
}
