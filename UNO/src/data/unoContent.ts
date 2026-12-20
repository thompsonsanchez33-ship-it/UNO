import type { LiveBroadcastChannel, MissionPhotoRecord } from '../types';

export const ASSETS = {
  logo: '/assets/aistudio/LOGOO_e902c8bf.png',
  seal: '/assets/aistudio/imf_db2635ee.png',
  emblem: '/src/assets/images/uno_emblem_bg_1797761966964.jpg',
  patrol: '/src/assets/images/peacekeepers_patrol_mission_1797761969154.jpg',
  femaleOfficer: '/src/assets/images/peacekeepers_female_officer_1797761969370.jpg',
  coalition: '/src/assets/images/peacekeepers_global_coalition_1797761969300.jpg',
  checkpoint: '/src/assets/images/peacekeepers_checkpoint_ops_1797761966848.jpg',
  briefingRoom: '/src/assets/images/military_briefing_room_1797761968981.jpg',
} as const;

export const MISSION_ZONES = [
  'UNIFIL — Southern Lebanon',
  'UNDOF — Golan Heights',
  'MFO — Sinai Peninsula',
  'MINUSCA — Central African Republic',
  'MONUSCO — Eastern DR Congo',
  'UNMISS — South Sudan',
  'UNFICYP — Cyprus Buffer Zone',
  'UNMIK — Kosovo Sector',
  'UNTSO — Middle East Observers',
  'UNISFA — Abyei Area',
  'MINURSO — Western Sahara',
  'Geneva Peacekeeping Directorate',
  'New York DPO Headquarters',
] as const;

export const MISSION_FILTER_ZONES = [
  'All Mission Zones',
  'UNDOF — Golan Heights',
  'MFO — Sinai Peninsula',
  'UNIFIL — Southern Lebanon',
  'UNMISS — South Sudan',
  'MONUSCO — Eastern DR Congo',
  'MINUSCA — Central African Republic',
  'Global Command',
] as const;

export const LEAVE_CATEGORIES = [
  'Annual Rest & Recuperation (R&R)',
  'Emergency Family Leave',
  'Medical & Rehabilitation Leave',
  'Humanitarian Compassionate Leave',
  'Spousal Reunion & Deployment Break',
  'Pre-Retirement Transition Leave',
] as const;

export const RETIREMENT_CATEGORIES = [
  'Full Honorable Service Retirement',
  'Early Voluntary Retirement',
  'Medical Discharge & Disability Retirement',
  'Post-Mission Long-Tenure Retirement',
  'Special Family-Requested Retirement',
] as const;

export const MILITARY_RANKS = [
  'Private First Class',
  'Corporal',
  'Sergeant',
  'Staff Sergeant',
  'Warrant Officer',
  'Second Lieutenant',
  'Lieutenant',
  'Captain',
  'Major',
  'Lieutenant Colonel',
  'Colonel',
  'Brigadier General',
  'Medical Corps Officer',
  'Logistics & Signals Specialist',
] as const;

export const LIVE_BROADCAST_CHANNELS: LiveBroadcastChannel[] = [
  {
    id: 'un-web-tv',
    name: 'Global Defense & Security Council Feed',
    region: 'New York & Geneva',
    missionZones: ['Global Command', 'UNIFIL — Southern Lebanon', 'UNDOF — Golan Heights', 'MFO — Sinai Peninsula'],
    focus: 'Live diplomatic & peacekeeping mandate briefings',
    embedUrl: 'https://www.youtube.com/embed/21X5lGlDOfg?autoplay=0&rel=0&modestbranding=1',
    imageUrl: ASSETS.briefingRoom,
    anchorNote: 'Continuous coverage of multinational peacekeeping policy, troop rotations, and government security resolutions.',
    highlights: [
      'Security Council session reviews force rotation schedules for Q1 2027',
      'New welfare directive streamlines spouse-assisted leave and retirement filing',
      'Multinational logistics command confirms armored convoy corridor readiness',
    ],
  },
  {
    id: 'dw-world',
    name: 'Euro-Atlantic Military Affairs Stream',
    region: 'Berlin & Brussels · Levant Desk',
    missionZones: ['UNIFIL — Southern Lebanon', 'UNDOF — Golan Heights', 'Global Command'],
    focus: 'International defense coalitions & Levant observation news',
    embedUrl: 'https://www.youtube.com/embed/live_stream?channel=UCknLrEdhRCp1aegoMqRaCZg',
    imageUrl: ASSETS.coalition,
    anchorNote: 'Monitoring European and partner defense ministries, UNIFIL maritime patrols, and Golan Heights buffer observations.',
    highlights: [
      'Joint peacekeeping brigade concludes cold-weather field interoperability exercise',
      'UNIFIL and UNDOF observation posts complete scheduled communications upgrade',
      'Updated veterans transition pensions take effect for retiring officers',
    ],
  },
  {
    id: 'france24-en',
    name: 'World Government & Operations Live',
    region: 'Paris · Sinai & East Africa',
    missionZones: ['MFO — Sinai Peninsula', 'UNMISS — South Sudan', 'MONUSCO — Eastern DR Congo', 'Global Command'],
    focus: '24/7 government policy and global field reporting',
    embedUrl: 'https://www.youtube.com/embed/live_stream?channel=UCQfwfsi5VrQ8yKZ-UWmAEFg',
    imageUrl: ASSETS.patrol,
    anchorNote: 'Live field correspondents reporting on peacekeeping escorts, Sinai observation stations, and humanitarian delivery corridors.',
    highlights: [
      'Sinai sector patrol units complete joint air-ground checkpoint inspection',
      'Female engagement officers lead community protection briefings at forward bases',
      'Government envoys endorse cross-border observation mechanism renewal',
    ],
  },
  {
    id: 'field-dispatches',
    name: 'Sector Field Operations Briefing',
    region: 'Sub-Saharan & Levant Sectors',
    missionZones: ['MINUSCA — Central African Republic', 'UNMISS — South Sudan', 'MONUSCO — Eastern DR Congo', 'MFO — Sinai Peninsula', 'UNDOF — Golan Heights'],
    focus: 'Direct checkpoint, patrol, and observation reports',
    embedUrl: '',
    imageUrl: ASSETS.checkpoint,
    anchorNote: 'Verified visual briefing covering active convoy escorts, base security, and personnel welfare updates across deployed zones.',
    highlights: [
      'Checkpoint Alpha reports uninterrupted humanitarian supply flow for 14 consecutive days',
      'Observation Post 7 rotates duty squads following scheduled R&R approvals',
      'Family liaison offices confirm rapid processing of verified spouse leave petitions',
    ],
  },
];

export const MISSION_GALLERY: MissionPhotoRecord[] = [
  {
    id: 'gal-patrol',
    title: 'Multinational Armored Patrol',
    missionCode: 'SECTOR EAST · UN-412',
    region: 'East Africa Corridor · UNMISS & MONUSCO',
    missionZones: ['UNMISS — South Sudan', 'MONUSCO — Eastern DR Congo', 'Global Command'],
    personnelCount: '1,420 Deployed',
    caption:
      'Men and women from contributing member states conduct armed deterrence patrols alongside white armored personnel carriers to protect civilian settlements and supply roads.',
    mandate: 'Protection of Civilians & Ceasefire Monitoring',
    imageUrl: ASSETS.patrol,
  },
  {
    id: 'gal-officer',
    title: 'High-Altitude Observation Post',
    missionCode: 'UNDOF · RIDGE 04',
    region: 'Golan Heights & Southern Lebanon',
    missionZones: ['UNDOF — Golan Heights', 'UNIFIL — Southern Lebanon', 'Global Command'],
    personnelCount: '680 Deployed',
    caption:
      'Commissioned peacekeeping officers oversee perimeter security, radio relay monitoring, and early-warning coordination across elevated demarcation zones along the Golan Heights and Blue Line.',
    mandate: 'Perimeter Security & Strategic Observation',
    imageUrl: ASSETS.femaleOfficer,
  },
  {
    id: 'gal-coalition',
    title: 'Global Coalition Readiness Parade',
    missionCode: 'UNIFIL · JOINT FORCE HQ',
    region: 'Multinational Staging Base',
    missionZones: ['UNIFIL — Southern Lebanon', 'MINUSCA — Central African Republic', 'Global Command'],
    personnelCount: '3,850 Deployed',
    caption:
      'Troops drawn from diverse contributing nations assemble prior to rapid-deployment rotation supported by white utility aviation and armored transport units.',
    mandate: 'Rapid Deployment & Strategic Airlift',
    imageUrl: ASSETS.coalition,
  },
  {
    id: 'gal-checkpoint',
    title: 'Humanitarian Aid Corridor Escort',
    missionCode: 'MFO · SINAI CORRIDOR BRAVO',
    region: 'Sinai Peninsula & Transit Valley',
    missionZones: ['MFO — Sinai Peninsula', 'MINUSCA — Central African Republic', 'Global Command'],
    personnelCount: '940 Deployed',
    caption:
      'Armed peacekeeping teams staff secured transit checkpoints across the Sinai corridor ensuring safe passage for food, water, and medical relief convoys serving displaced communities.',
    mandate: 'Safe Humanitarian Passage & Convoy Escort',
    imageUrl: ASSETS.checkpoint,
  },
];

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
