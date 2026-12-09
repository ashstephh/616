
# National Parks Visitation in 2024

Explore national parks across the United States and compare their recreational visitation in 2024. Larger circles represent parks with more visitors. Hover over a circle to see the park name and visitation count.

## 1. Import libraries

```js
import * as d3 from "npm:d3";
import * as Plot from "@observablehq/plot";
import * as topojson from "npm:topojson-client";
```

## 2. Connect to the National Park Service API

```js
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
  throw new Error(
    "NPS API error: " + npsResponse.status
  );
}

const npsData = await npsResponse.json();
```

## 3. Retrieve and filter national parks

```js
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
```

## 4. Import 2024 visitation CSV

```js
const visitationData = await FileAttachment(
  "data/NPS Project Data - Sheet10 (1).csv"
).csv({typed: true});
```

## 5. Clean and combine the datasets

```js
const parksWithVisits = (() => {

  const lookup = new Map(
    visitationData.map(d => [
      d["Park Name"],
      Number(
        String(d["Recreational Visits 2024"]).replace(/,/g, "")
      )
    ])
  );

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

  return parks.map(park => {

    let visits;

    if (park.park === "Sequoia & Kings Canyon National Parks") {

      visits =
        lookup.get("Sequoia NP") +
        lookup.get("Kings Canyon NP");

    } else {

      const csvName = aliases[park.park];

      if (csvName) {

        visits = lookup.get(csvName);

      } else {

        const match = visitationData.find(d =>
          d["Park Name"].toLowerCase().startsWith(
            park.park
              .replace(" National Park", "")
              .toLowerCase()
          )
        );

        visits = match
          ? Number(
              String(match["Recreational Visits 2024"]).replace(/,/g, "")
            )
          : null;
      }
    }

    return {
      ...park,
      visits: Number.isFinite(visits) ? visits : null
    };

  });

})();
```

## 6. Load US state boundaries

```js
const us = await d3.json(
  "https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json"
);

const states = topojson.feature(
  us,
  us.objects.states
);
```

## 7. Display interactive national parks map

```js
display(
  Plot.plot({

    width: 900,
    height: 550,

    projection: "albers-usa",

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
        parksWithVisits.filter(d => d.visits !== null),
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
            `${d.park}
2024 Recreation Visits: ${d.visits.toLocaleString()}`
        }
      )

    ]

  })
);
```

## 8. Display cleaned visitation data

```js
display(
  Inputs.table(
    parksWithVisits,
    {
      columns: [
        "park",
        "parkCode",
        "visits"
      ],
      header: {
        park: "National Park",
        parkCode: "Park Code",
        visits: "2024 Recreational Visits"
      }
    }
  )
);
```

```js
display(

Plot.plot({
  title: "Total Annual Recreation Visits by Region",
  width: 800,
  height: 500,
  marginLeft: 90,

  x: {
    label: "Region"
  },

  y: {
    label: "Total Recreation Visits",
    grid: true,
    tickFormat: "~s"
  },

  marks: [
    Plot.barY(
      [
        {
          Region: "Alaska Region",
          Visits: d3.sum(
            nps_region.filter(d => d.Region === "Alaska Region"),
            d => Number(String(d["Recreation Visits"]).replaceAll(",", ""))
          )
        },
        {
          Region: "Intermountain Region",
          Visits: d3.sum(
            nps_region.filter(d => d.Region === "Intermountain Region"),
            d => Number(String(d["Recreation Visits"]).replaceAll(",", ""))
          )
        },
        {
          Region: "Pacific West",
          Visits: d3.sum(
            nps_region.filter(d => d.Region === "Pacific West"),
            d => Number(String(d["Recreation Visits"]).replaceAll(",", ""))
          )
        }
      ],
      {
        x: "Region",
        y: "Visits",
        fill: "Region",
        tip: true
      }
    ),
    Plot.ruleY([0])
  ]
})
);
```