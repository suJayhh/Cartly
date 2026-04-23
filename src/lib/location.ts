// Browser geolocation API
export async function detectLocation(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      () => resolve(null),
      { timeout: 5000, maximumAge: 300000 }
    );
  });
}

// Canadian postal code validation
export function isValidPostalCode(code: string): boolean {
  return /^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/i.test(code);
}

// Format postal code (M1B4S9 → M1B 4S9)
export function formatPostalCode(code: string): string {
  const cleaned = code.replace(/[ -]/g, '').toUpperCase();
  if (cleaned.length !== 6) return code.toUpperCase();
  return `${cleaned.slice(0, 3)} ${cleaned.slice(3)}`;
}

// Simple distance calculation (Haversine formula)
export function calculateDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}
