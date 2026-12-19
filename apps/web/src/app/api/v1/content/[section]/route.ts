import { NextRequest, NextResponse } from 'next/server';
import { noStoreJsonHeaders, publicJsonHeaders } from '@/lib/api-cache';
import { cmsProvider } from '@/lib/cms';
import { getPublicDestinations } from '@/lib/destinations.server';
import { getLandingLetters } from '@/lib/letters';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ section: string }> }
) {
  const { section } = await params;
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get('locale') || 'es';

  const ok = (body: unknown) => NextResponse.json(body, { headers: publicJsonHeaders() });

  try {
    switch (section.toLowerCase()) {
      case 'hero': {
        const settings = await cmsProvider.getSiteSettings(locale);
        return ok({ success: true, section: 'hero', data: settings });
      }

      case 'characters': {
        const characters = await cmsProvider.getCharacters(locale);
        return ok({ success: true, section: 'characters', total: characters.length, data: characters });
      }

      case 'books': {
        const books = await cmsProvider.getBooks(locale);
        return ok({ success: true, section: 'books', total: books.length, data: books });
      }

      case 'letters': {
        const letters = getLandingLetters(await cmsProvider.getLetters(locale));
        return ok({ success: true, section: 'letters', total: letters.length, data: letters });
      }

      case 'globe':
      case 'locations': {
        const locations = await getPublicDestinations(locale === 'en' ? 'en' : 'es');
        const milestones = await cmsProvider.getNarrativeMilestones(locale);
        return ok({
          success: true,
          section: 'globe',
          data: { locations, milestones },
        });
      }

      case 'radar': {
        const locations = await getPublicDestinations(locale === 'en' ? 'en' : 'es');
        const milestones = await cmsProvider.getNarrativeMilestones(locale);
        return ok({
          success: true,
          section: 'radar',
          data: { locations, milestones },
        });
      }

      case 'trail':
      case 'waypoints': {
        const waypoints = await cmsProvider.getTrailWaypoints(locale);
        return ok({ success: true, section: 'trail', total: waypoints.length, data: waypoints });
      }

      case 'videos': {
        const videos = await cmsProvider.getVideos(locale);
        return ok({ success: true, section: 'videos', total: videos.length, data: videos });
      }

      case 'wallpapers': {
        const wallpapers = await cmsProvider.getWallpapers(locale);
        return ok({ success: true, section: 'wallpapers', total: wallpapers.length, data: wallpapers });
      }

      case 'universe':
      case 'roadmap': {
        const roadmap = await cmsProvider.getUniverseRoadmap(locale);
        return ok({ success: true, section: 'universe', total: roadmap.length, data: roadmap });
      }

      case 'collaborations': {
        const collabs = await cmsProvider.getCollaborations(locale);
        return ok({ success: true, section: 'collaborations', total: collabs.length, data: collabs });
      }

      case 'seasonal':
      case 'events': {
        const activeEvent = await cmsProvider.getActiveEvent(locale);
        const allEvents = await cmsProvider.getSeasonalEvents(locale);
        return ok({
          success: true,
          section: 'seasonal',
          activeEvent,
          allEvents,
        });
      }

      case 'all': {
        const [
          settings,
          characters,
          books,
          letters,
          locations,
          milestones,
          waypoints,
          videos,
          wallpapers,
          universe,
          collaborations,
          activeEvent,
        ] = await Promise.all([
          cmsProvider.getSiteSettings(locale),
          cmsProvider.getCharacters(locale),
          cmsProvider.getBooks(locale),
          cmsProvider.getLetters(locale).then(getLandingLetters),
          getPublicDestinations(locale === 'en' ? 'en' : 'es'),
          cmsProvider.getNarrativeMilestones(locale),
          cmsProvider.getTrailWaypoints(locale),
          cmsProvider.getVideos(locale),
          cmsProvider.getWallpapers(locale),
          cmsProvider.getUniverseRoadmap(locale),
          cmsProvider.getCollaborations(locale),
          cmsProvider.getActiveEvent(locale),
        ]);

        return ok({
          success: true,
          section: 'all',
          data: {
            settings,
            characters,
            books,
            letters,
            locations,
            milestones,
            waypoints,
            videos,
            wallpapers,
            universe,
            collaborations,
            activeEvent,
          },
        });
      }

      default:
        return NextResponse.json(
          {
            success: false,
            error: `Unknown section '${section}'. Valid sections: hero, characters, books, letters, globe, radar, trail, videos, wallpapers, universe, collaborations, seasonal, all`,
          },
          { status: 404, headers: noStoreJsonHeaders() },
        );
    }
  } catch {
    return NextResponse.json(
      { success: false, error: 'Internal error' },
      { status: 500, headers: noStoreJsonHeaders() },
    );
  }
}
