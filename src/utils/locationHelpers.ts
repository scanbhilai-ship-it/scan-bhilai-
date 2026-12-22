export interface GeoPoint {
  lat: number;
  lng: number;
}

// Default map center: Bhilai / Durg, Chhattisgarh
export const DEFAULT_BHILAI_CENTER: GeoPoint = {
  lat: 21.1938,
  lng: 81.3509,
};

export function buildGoogleMapsLink(lat: number, lng: number): string {
  return `https://www.google.com/maps?q=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

/**
 * Extracts latitude/longitude from common Google Maps URL formats so reopening
 * the interactive map centers on the previously chosen pin.
 */
export function parseCoordsFromMapsUrl(url: string): GeoPoint | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /[?&]q=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i,
    /[?&]ll=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i,
    /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/i,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match) {
      const lat = Number(match[1]);
      const lng = Number(match[2]);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
      ) {
        return { lat, lng };
      }
    }
  }
  return null;
}

export async function reverseGeocodeOsm(
  lat: number,
  lng: number
): Promise<string> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat.toFixed(6)
    )}&lon=${encodeURIComponent(lng.toFixed(6))}&zoom=18&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) return '';
    const data = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
    };
    const a = data.address || {};
    const shortParts = [
      a.shop || a.amenity || a.building || a.house_number,
      a.road || a.pedestrian || a.neighbourhood || a.suburb,
      a.city_district || a.town || a.city || a.county,
      a.state,
    ].filter((part): part is string => Boolean(part && part.trim()));

    const formatted =
      shortParts.length >= 2
        ? shortParts.join(', ')
        : data.display_name || '';

    return formatted.trim().slice(0, 250);
  } catch {
    return '';
  }
}

export interface SearchPlaceResult {
  label: string;
  lat: number;
  lng: number;
}

export async function searchPlaceOsm(query: string): Promise<SearchPlaceResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const biasedQuery = /bhilai|durg|chhattisgarh|cg\b/i.test(q)
      ? q
      : `${q}, Bhilai`;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=in&q=${encodeURIComponent(
      biasedQuery
    )}`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
      },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as Array<{
      display_name?: string;
      lat?: string;
      lon?: string;
    }>;
    return data
      .map((item) => ({
        label: (item.display_name || '').trim(),
        lat: Number(item.lat),
        lng: Number(item.lon),
      }))
      .filter(
        (item) =>
          Boolean(item.label) &&
          Number.isFinite(item.lat) &&
          Number.isFinite(item.lng)
      );
  } catch {
    return [];
  }
}

export function requestCurrentGpsPosition(): Promise<GeoPoint> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS location is not supported on this browser or device.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              'Location permission was denied. Please allow location access in your browser settings or use "Pick on Map".'
            )
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(
            new Error(
              'Unable to detect your GPS location right now. Please turn on device location or use "Pick on Map".'
            )
          );
        } else if (err.code === err.TIMEOUT) {
          reject(
            new Error(
              'GPS request timed out. Please try again or use "Pick on Map".'
            )
          );
        } else {
          reject(
            new Error(
              'Could not get your current location. Please use "Pick on Map" or paste a link manually.'
            )
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  });
}
