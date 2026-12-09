
import * as d3 from "npm:d3";
import * as Plot from "@observablehq/plot";
import * as topojson from "npm:topojson-client";

// 1. NPS API
const api = "GPmnJ9MjRnmpKgBLCrWcBdrpcGczc9wCTnqHd8Gb";

const npsResponse = await fetch(
  "https://developer.nps.gov/api/v1/parks?limit=600",
  {
    headers: {
      "X-Api-Key": api
    }
  }
);

if (!npsResponse.ok) {
  throw new Error("NPS API error: " + npsResponse.status);
}

const npsData = await npsResponse.json();

// 2. Load CSV files
const visitationData = await FileAttachment(
  "data/NPS Project Data - Sheet10 (1).csv"
).csv();

const nps_region = await FileAttachment(
  "src/nps_region.csv"
).csv();

// 3. Clean visitation data
const normalize = s => String(s || "")
  .toLowerCase()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]/g, "");

const lookup = new Map(
  visitationData.map(d => [
    normalize(d["Park Name"]),
    Number(String(d["Recreational Visits 2024"]).replace(/,/g, ""))
  ])
);

// 4. Park name aliases
const aliases = {
  "Denali National Park & Preserve": "Denali NP & PRES",
  "Gates Of The Arctic National Park & Preserve": "Gates of the Arctic NP & PRES",
  "Glacier Bay National Park & Preserve": "Glacier Bay NP & PRES",
  "Great Sand Dunes National Park & Preserve": "Great Sand Dunes NP & PRES",
  "Haleakalā National Park": "Haleakala NP",
  "Hawaiʻi Volcanoes National Park": "Hawaii Volcanoes NP",
  "Katmai National Park & Preserve": "Katmai NP & PRES",
  "Lake Clark National Park & Preserve": "Lake Clark NP & PRES",
  "New River Gorge National Park & Preserve": "New River Gorge NP & PRES",
  "Redwood National and State Parks": "Redwood NP",
  "Wrangell - St Elias National Park & Preserve": "Wrangell-St. Elias NP & PRES"
};

// 5. Retrieve national parks
const parks = npsData.data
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

// 6. Combine park and visitation data
const parksWithVisits = parks.map(park => {

  let visits;

  if (park.park === "Sequoia & Kings Canyon National Parks") {
    visits =
      lookup.get(normalize("Sequoia NP")) +
      lookup.get(normalize("Kings Canyon NP"));
  } else {
    const csvName = aliases[park.park];

    if (csvName) {
      visits = lookup.get(normalize(csvName));
    } else {
      visits = lookup.get(normalize(park.park)) ??
        lookup.get(normalize(
          park.park.replace(" National Park", "")
        ));
    }
  }

  return {
    ...park,
    visits: Number.isFinite(visits) ? visits : null
  };

});

// 7. Load US map boundaries
const us = await d3.json(
  "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json"
);

const states = topojson.feature(
  us,
  us.objects.states
);

// 8. Interactive national parks map
display(
  Plot.plot({
    title: "National Parks Visitation in 2024",
    subtitle: "Larger circles represent parks with more recreational visits",
    width: 900,
    height: 550,
    projection: {
      type: "albers-usa"
    },
    style: {
      background: "#dcecf2",
      color: "#40534b"
    },
    marks: [
      Plot.geo(states, {
        fill: "#e5eadc",
        stroke: "#ffffff",
        strokeWidth: 1
      }),
      Plot.dot(
        parksWithVisits.filter(d =>
          Number.isFinite(d.visits) && d.visits > 0
        ),
        {
          x: "lon",
          y: "lat",
          r: d => Math.sqrt(d.visits) / 3,
          fill: "#25856b",
          fillOpacity: 0.8,
          stroke: "white",
          strokeWidth: 1.2,
          tip: true,
          title: d =>
            `${d.park}\n2024 Recreation Visits: ${d.visits.toLocaleString()}`
        }
      )
    ]
  })
);

// 9. Cleaned national parks visitation table
display(
  Inputs.table(
    parksWithVisits,
    {
      columns: ["park", "parkCode", "visits"],
      header: {
        park: "National Park",
        parkCode: "Park Code",
        visits: "2024 Recreational Visits"
      }
    }
  )
);

// 10. Clean regional visitation data
const regionalTotals = d3.rollups(
  nps_region,
  rows => d3.sum(rows, d =>
    Number(
      String(d["Recreation Visits"]).replace(/,/g, "")
    ) || 0
  ),
  d => d.Region
).map(([Region, Visits]) => ({
  Region,
  Visits
})).filter(d =>
  [
    "Alaska Region",
    "Intermountain Region",
    "Pacific West"
  ].includes(d.Region)
);

// 11. Regional visitation bar chart
display(
  Plot.plot({
    title: "Total Annual Recreation Visits by Region",
    subtitle: "National Park Service, 2024",
    width: 800,
    height: 500,
    marginLeft: 90,
    x: {
      label: null
    },
    y: {
      label: "Total Recreation Visits",
      grid: true,
      tickFormat: "~s"
    },
    color: {
      legend: false
    },
    marks: [
      Plot.barY(
        regionalTotals,
        {
          x: "Region",
          y: "Visits",
          fill: "#25856b",
          tip: true
        }
      ),
      Plot.ruleY([0])
    ]
  })
);
