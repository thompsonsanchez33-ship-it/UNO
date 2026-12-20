import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Filter, Globe2, Pause, Play, Radio, Tv, X } from 'lucide-react';
import {
  LIVE_BROADCAST_CHANNELS,
  MISSION_FILTER_ZONES,
  MISSION_GALLERY,
  formatShortDate,
} from '../data/unoContent';
import type { MilitaryNewsAdvert, MissionPhotoRecord } from '../types';
import { SafeImage } from './SafeImage';

interface LiveNewsAndGalleryProps {
  adverts: MilitaryNewsAdvert[];
}

function advertMatchesZone(ad: MilitaryNewsAdvert, selectedZone: string): boolean {
  if (selectedZone === 'All Mission Zones') return true;
  if (selectedZone === 'Global Command') {
    return (
      !ad.missionZone ||
      ad.region.toLowerCase().includes('global') ||
      ad.region.toLowerCase().includes('worldwide') ||
      ad.region.toLowerCase().includes('geneva') ||
      ad.region.toLowerCase().includes('dpo')
    );
  }
  const zoneKey = selectedZone.toLowerCase();
  const shortKeyword = zoneKey.split('—')[0].trim();
  const placeKeyword = (zoneKey.split('—')[1] || '').trim();
  const haystack = `${ad.missionZone || ''} ${ad.region} ${ad.headline} ${ad.summary} ${ad.fullBrief}`.toLowerCase();
  return (
    haystack.includes(shortKeyword) ||
    (placeKeyword.length > 0 && haystack.includes(placeKeyword.split(' ')[0]))
  );
}

export function LiveNewsAndGallery({ adverts }: LiveNewsAndGalleryProps) {
  const [selectedZone, setSelectedZone] = useState<string>('All Mission Zones');
  const [activeChannelId, setActiveChannelId] = useState(LIVE_BROADCAST_CHANNELS[0].id);
  const [watchMode, setWatchMode] = useState<'briefing' | 'embed'>('briefing');
  const [briefingPaused, setBriefingPaused] = useState(false);
  const [selectedAdvert, setSelectedAdvert] = useState<MilitaryNewsAdvert | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<MissionPhotoRecord | null>(null);

  const filteredChannels = useMemo(() => {
    if (selectedZone === 'All Mission Zones') return LIVE_BROADCAST_CHANNELS;
    const matches = LIVE_BROADCAST_CHANNELS.filter((ch) => ch.missionZones.includes(selectedZone));
    return matches.length > 0 ? matches : LIVE_BROADCAST_CHANNELS;
  }, [selectedZone]);

  const filteredAdverts = useMemo(
    () => adverts.filter((ad) => advertMatchesZone(ad, selectedZone)),
    [adverts, selectedZone],
  );

  const filteredPhotos = useMemo(() => {
    if (selectedZone === 'All Mission Zones') return MISSION_GALLERY;
    return MISSION_GALLERY.filter((p) => p.missionZones.includes(selectedZone));
  }, [selectedZone]);

  // Keep active channel synchronized when user changes mission zone filter
  useEffect(() => {
    if (!filteredChannels.some((ch) => ch.id === activeChannelId)) {
      setActiveChannelId(filteredChannels[0].id);
    }
  }, [filteredChannels, activeChannelId]);

  const activeChannel =
    filteredChannels.find((ch) => ch.id === activeChannelId) || filteredChannels[0];

  const featuredAd = filteredAdverts.find((a) => a.priority === 'Featured') || filteredAdverts[0];
  const secondaryAds = filteredAdverts.filter((a) => a.id !== featuredAd?.id).slice(0, 3);

  const marqueeItems = adverts.length > 0 ? [...adverts, ...adverts] : [];

  return (
    <>
      {/* Active Worldwide Current Military News Advert Strip (deep blue banner) */}
      <section className="relative bg-[#004C97] text-white overflow-hidden">
        <div className="mx-auto max-w-6xl px-6 py-3 flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-white whitespace-nowrap shrink-0">
            <Radio className="h-3.5 w-3.5 text-[#A8D1FF]" aria-hidden="true" />
            Worldwide Military News
          </div>
          <div className="flex-1 overflow-hidden">
            <div className="flex w-max items-center gap-10 animate-dispatch-marquee">
              {marqueeItems.map((ad, idx) => (
                <button
                  key={`${ad.id}-${idx}`}
                  type="button"
                  onClick={() => setSelectedAdvert(ad)}
                  className="inline-flex items-center gap-2 text-xs text-white/95 hover:text-[#CFE5FF] transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="text-[#BFD9F5]">{ad.region}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium">{ad.headline}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Live Watchable Military & Government News Broadcast + Active Adverts */}
      <section id="news" className="relative py-20 lg:py-24 bg-[#F4F8FC]">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-mono font-medium text-[#004C97] mb-2">Global Defense Broadcast Hub</p>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B223D] [text-wrap:balance]">
                Live Military &amp; Government News Feed
              </h2>
              <p className="mt-3 text-base text-[#4B627B] leading-relaxed">
                Follow live international defense broadcasts, peacekeeping briefings, and worldwide operational advisories
                filtered by active deployment sector.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 self-start lg:self-end">
              {/* Mission Zone Filter Dropdown */}
              <div className="relative flex items-center">
                <Filter
                  className="pointer-events-none h-3.5 w-3.5 text-[#004C97] absolute left-3"
                  aria-hidden="true"
                />
                <select
                  aria-label="Filter broadcasts and gallery by mission zone"
                  value={selectedZone}
                  onChange={(e) => setSelectedZone(e.target.value)}
                  className="rounded-lg bg-white border border-[#C5D5E6] pl-8 pr-8 py-2 text-xs font-semibold text-[#0B223D] focus:border-[#004C97] focus:ring-2 focus:ring-[#004C97]/15 focus:outline-none cursor-pointer"
                >
                  {MISSION_FILTER_ZONES.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-white border border-[#D2E0EE]">
                <button
                  type="button"
                  onClick={() => setWatchMode('briefing')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    watchMode === 'briefing'
                      ? 'bg-[#004C97] text-white'
                      : 'text-[#39536E] hover:text-[#004C97]'
                  }`}
                >
                  Command Visual Feed
                </button>
                <button
                  type="button"
                  onClick={() => setWatchMode('embed')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    watchMode === 'embed'
                      ? 'bg-[#004C97] text-white'
                      : 'text-[#39536E] hover:text-[#004C97]'
                  }`}
                >
                  Live Video Stream
                </button>
              </div>
            </div>
          </div>

          {selectedZone !== 'All Mission Zones' ? (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#EAF2FB] border border-[#C5D9EE] px-4 py-2.5 text-xs text-[#1E3A58]">
              <span>
                Showing live broadcasts, dispatches, and mission photography for{' '}
                <strong className="text-[#004C97]">{selectedZone}</strong> ({filteredChannels.length} feeds ·{' '}
                {filteredPhotos.length} mission photos)
              </span>
              <button
                type="button"
                onClick={() => setSelectedZone('All Mission Zones')}
                className="font-semibold text-[#004C97] hover:underline whitespace-nowrap shrink-0"
              >
                Show all zones
              </button>
            </div>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 flex flex-col rounded-2xl overflow-hidden bg-white border border-[#D2E0EE] shadow-xs">
              <div className="relative aspect-video w-full bg-[#0B223D] overflow-hidden">
                {watchMode === 'embed' && activeChannel.embedUrl ? (
                  <iframe
                    key={activeChannel.id}
                    src={activeChannel.embedUrl}
                    title={activeChannel.name}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <>
                    <SafeImage
                      src={activeChannel.imageUrl}
                      alt={activeChannel.name}
                      className={`h-full w-full object-cover transition-transform duration-1000 ${
                        briefingPaused ? 'scale-100' : 'scale-105'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B223D]/90 via-[#0B223D]/35 to-transparent" />
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 rounded-md bg-[#004C97]/90 px-3 py-1.5 text-xs font-mono text-white">
                        <Tv className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{activeChannel.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setBriefingPaused((p) => !p)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-white/95 px-3 py-1.5 text-xs font-semibold text-[#0B223D] hover:bg-white transition-colors whitespace-nowrap shrink-0"
                      >
                        {briefingPaused ? (
                          <>
                            <Play className="h-3.5 w-3.5 text-[#004C97]" />
                            Resume
                          </>
                        ) : (
                          <>
                            <Pause className="h-3.5 w-3.5 text-[#004C97]" />
                            Pause
                          </>
                        )}
                      </button>
                    </div>
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="text-xs font-medium text-[#A8D1FF] mb-1">
                        {activeChannel.region} · {activeChannel.focus}
                      </div>
                      <p className="text-sm sm:text-base font-medium text-white max-w-2xl leading-snug">
                        {activeChannel.anchorNote}
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="p-5 border-t border-[#D2E0EE] flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-[#004C97] mb-2">Current Briefing Points</div>
                  <ul className="space-y-2 text-sm text-[#1E3A58]">
                    {activeChannel.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <ChevronRight className="h-4 w-4 text-[#004C97] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                {watchMode === 'embed' && !activeChannel.embedUrl ? (
                  <p className="text-xs text-[#4B627B]">
                    This field briefing desk runs as a visual dispatch stream. Switch to another channel above for an
                    external live video stream.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col gap-3">
              {filteredChannels.map((ch) => {
                const isSelected = ch.id === activeChannel.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setActiveChannelId(ch.id)}
                    className={`flex items-start gap-3.5 rounded-xl p-3.5 text-left transition-colors border flex-1 ${
                      isSelected
                        ? 'bg-[#EAF2FB] border-[#004C97] shadow-xs'
                        : 'bg-white border-[#D2E0EE] hover:border-[#7BA5D1]'
                    }`}
                  >
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-[#E6EEF6]">
                      <SafeImage src={ch.imageUrl} alt={ch.name} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm font-semibold leading-snug ${isSelected ? 'text-[#004C97]' : 'text-[#0B223D]'}`}>
                        {ch.name}
                      </div>
                      <div className="mt-1 text-xs text-[#4B627B]">{ch.region}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {featuredAd ? (
            <div className="mt-12">
              <div className="flex items-center justify-between gap-4 mb-6">
                <h3 className="font-display text-3xl font-semibold text-[#0B223D]">
                  Active Worldwide Military News Adverts
                </h3>
                <span className="text-xs font-mono text-[#4B627B] tabular-nums">
                  {filteredAdverts.length} Active Dispatches
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <article
                  onClick={() => setSelectedAdvert(featuredAd)}
                  className="lg:col-span-6 group cursor-pointer rounded-2xl overflow-hidden bg-white border border-[#D2E0EE] hover:border-[#004C97] transition-colors flex flex-col shadow-xs"
                >
                  <div className="relative h-60 w-full overflow-hidden">
                    <SafeImage
                      src={featuredAd.imageUrl}
                      alt={featuredAd.headline}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#4B627B] mb-2">
                        {featuredAd.category} · {featuredAd.region} · {formatShortDate(featuredAd.publishedAt)}
                      </div>
                      <h4 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B223D] leading-tight group-hover:text-[#004C97] transition-colors">
                        {featuredAd.headline}
                      </h4>
                      <p className="mt-3 text-sm text-[#39536E] leading-relaxed">{featuredAd.summary}</p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#004C97]">
                      Read full military dispatch
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                </article>

                <div className="lg:col-span-6 flex flex-col gap-4">
                  {secondaryAds.map((ad) => (
                    <article
                      key={ad.id}
                      onClick={() => setSelectedAdvert(ad)}
                      className="group cursor-pointer rounded-xl bg-white border border-[#D2E0EE] hover:border-[#004C97] transition-colors p-4 flex gap-4 items-center flex-1 shadow-xs"
                    >
                      <div className="h-24 w-28 sm:w-32 shrink-0 overflow-hidden rounded-lg bg-[#E6EEF6]">
                        <SafeImage
                          src={ad.imageUrl}
                          alt={ad.headline}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-[#4B627B] mb-1">
                          {ad.category} · {formatShortDate(ad.publishedAt)}
                        </div>
                        <h4 className="text-base font-semibold text-[#0B223D] leading-snug group-hover:text-[#004C97] transition-colors line-clamp-2">
                          {ad.headline}
                        </h4>
                        <p className="mt-1.5 text-xs text-[#4B627B] line-clamp-2">{ad.summary}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          ) : selectedZone !== 'All Mission Zones' ? (
            <div className="mt-10 rounded-xl bg-white border border-[#D2E0EE] p-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#4B627B]">
                No sector-specific military news adverts match <strong className="text-[#0B223D]">{selectedZone}</strong> yet.
              </p>
              <button
                type="button"
                onClick={() => setSelectedZone('All Mission Zones')}
                className="text-xs font-semibold text-[#004C97] hover:underline"
              >
                Reset mission zone filter
              </button>
            </div>
          ) : null}
        </div>
      </section>

      {/* Worldwide UNO Military Personnel Mission Gallery */}
      <section id="missions" className="relative py-20 lg:py-24 bg-white border-t border-[#D2E0EE]">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-mono font-medium text-[#004C97] mb-2">Global Peacekeeping Forces</p>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#0B223D] [text-wrap:balance]">
                Worldwide UNO Military Personnel on Mission
              </h2>
              <p className="mt-3 text-base text-[#4B627B] leading-relaxed">
                Men and women from contributing nations serving under international peacekeeping mandates—conducting
                armed security patrols, protecting humanitarian relief corridors, and maintaining observation posts.
              </p>
            </div>
            <div className="flex items-center gap-3 self-start md:self-end">
              <select
                aria-label="Filter mission gallery by deployment sector"
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                className="rounded-lg bg-[#F4F8FC] border border-[#C5D5E6] px-3.5 py-2 text-xs font-semibold text-[#0B223D] focus:border-[#004C97] focus:outline-none cursor-pointer"
              >
                {MISSION_FILTER_ZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
              <div className="hidden lg:flex items-center gap-1.5 text-xs text-[#4B627B] whitespace-nowrap">
                <Globe2 className="h-4 w-4 text-[#004C97]" aria-hidden="true" />
                <span>Click photo for mandate</span>
              </div>
            </div>
          </div>

          {filteredPhotos.length === 0 ? (
            <div className="rounded-2xl bg-[#F4F8FC] border border-[#D2E0EE] p-10 text-center space-y-3">
              <p className="text-sm text-[#4B627B]">
                No archived mission photographs match <strong className="text-[#0B223D]">{selectedZone}</strong>.
              </p>
              <button
                type="button"
                onClick={() => setSelectedZone('All Mission Zones')}
                className="px-4 py-2 rounded-lg bg-[#004C97] text-white text-xs font-semibold hover:bg-[#003A73]"
              >
                View All Mission Sectors
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredPhotos.map((photo) => (
                <figure
                  key={photo.id}
                  onClick={() => setSelectedPhoto(photo)}
                  className="group cursor-pointer rounded-2xl overflow-hidden bg-white border border-[#D2E0EE] hover:border-[#004C97] transition-colors shadow-xs"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden">
                    <SafeImage
                      src={photo.imageUrl}
                      alt={photo.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B223D]/85 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                      <div>
                        <div className="text-xs font-mono text-[#A8D1FF]">{photo.missionCode}</div>
                        <figcaption className="font-display text-2xl sm:text-3xl font-semibold text-white leading-tight">
                          {photo.title}
                        </figcaption>
                      </div>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="text-xs text-[#004C97] font-medium mb-2 tabular-nums">
                      {photo.region} · {photo.personnelCount}
                    </div>
                    <p className="text-sm text-[#39536E] leading-relaxed">{photo.caption}</p>
                  </div>
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Military News Advert Detail Modal */}
      {selectedAdvert ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B223D]/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#D2E0EE] shadow-2xl">
            <div className="relative h-56 w-full overflow-hidden">
              <SafeImage src={selectedAdvert.imageUrl} alt={selectedAdvert.headline} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B223D]/70 via-transparent to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedAdvert(null)}
                aria-label="Close dispatch"
                className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-lg bg-white/95 text-[#0B223D] hover:text-[#004C97]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="text-xs text-[#004C97] font-mono">
                {selectedAdvert.sourceLabel} · {selectedAdvert.region} · {formatShortDate(selectedAdvert.publishedAt)}
              </div>
              <h3 className="font-display text-3xl font-semibold text-[#0B223D] leading-tight">
                {selectedAdvert.headline}
              </h3>
              <p className="text-sm leading-relaxed text-[#2C4763]">{selectedAdvert.fullBrief}</p>
              <div className="pt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedAdvert(null)}
                  className="px-5 py-2 rounded-lg bg-[#004C97] text-white text-sm font-semibold hover:bg-[#003A73] transition-colors"
                >
                  Close Dispatch
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mission Photo Dossier Modal */}
      {selectedPhoto ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B223D]/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-[#D2E0EE] shadow-2xl">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0B223D]">
              <SafeImage src={selectedPhoto.imageUrl} alt={selectedPhoto.title} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setSelectedPhoto(null)}
                aria-label="Close photograph"
                className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-lg bg-white/95 text-[#0B223D] hover:text-[#004C97]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <div className="text-xs font-mono text-[#004C97]">
                {selectedPhoto.missionCode} · {selectedPhoto.region} · {selectedPhoto.personnelCount}
              </div>
              <h3 className="font-display text-3xl font-semibold text-[#0B223D]">{selectedPhoto.title}</h3>
              <p className="text-xs text-[#4B627B]">Mandate: {selectedPhoto.mandate}</p>
              <p className="text-sm leading-relaxed text-[#2C4763]">{selectedPhoto.caption}</p>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
