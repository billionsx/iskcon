/** Проверенная пара координат только для отображения и ссылок интерфейса. */
export type PlaceCoordinates = [number, number];

export function validPlaceCoordinates(lat: unknown, lng: unknown): PlaceCoordinates | null {
  if (typeof lat !== "number" || typeof lng !== "number" || !Number.isFinite(lat) || !Number.isFinite(lng)
      || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
}

export function placeDistanceKm(a: PlaceCoordinates, b: PlaceCoordinates): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]), dLng = toRad(b[1] - a[1]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, s))));
}
