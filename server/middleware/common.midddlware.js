// Reverse geocode to get country code
const apiKey = 'eyJvcmciOiI1YjNjZTM1OTc4NTExMTAwMDFjZjYyNDgiLCJpZCI6IjMwM2FiNWUyOGJmMDQ3ZTU5NGI3MzVkNjk3NDg4MmYzIiwiaCI6Im11cm11cjY0In0='; // Replace with actual API key

export async function getCountryCode(lat, lon) {
  const url = `https://api.openrouteservice.org/geocode/reverse?api_key=${apiKey}&point.lat=${lat}&point.lon=${lon}`;
  const res = await fetch(url);
  const data = await res.json();


  if (data.features && data.features.length > 0) {
    const countryCode = data.features[0].properties.country_a;
    if (!countryCode) throw new Error(`Could not get country code for coordinates: ${lat}, ${lon}`);
    return countryCode;
  } else {
    throw new Error(`Could not get country code for coordinates: ${lat}, ${lon}`);
  }
}