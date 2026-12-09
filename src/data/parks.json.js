
const api = process.env.NPS_API_KEY;

if (!api) {
  throw new Error("NPS_API_KEY environment variable is missing.");
}

const response = await fetch(
  "https://developer.nps.gov/api/v1/parks?limit=600",
  {
    headers: {
      "X-Api-Key": api
    }
  }
);

if (!response.ok) {
  throw new Error(
    `NPS API error: ${response.status} - ${await response.text()}`
  );
}

const result = await response.json();

const parks = result.data
  .filter(d =>
    [
      "National Park",
      "National Park & Preserve",
      "National Parks",
      "National and State Parks"
    ].includes(d.designation) ||
    d.parkCode === "npsa"
  )
  .map(d => ({
    park: d.fullName,
    parkCode: d.parkCode,
    lat: Number(d.latitude),
    lon: Number(d.longitude)
  }))
  .filter(d =>
    Number.isFinite(d.lat) &&
    Number.isFinite(d.lon)
  );

process.stdout.write(JSON.stringify(parks));
