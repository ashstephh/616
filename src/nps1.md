
## 6. Data Cleaning Code for Further Analysis

The following code illustrates how the visitation dataset was cleaned and matched with National Park Service park names.

```js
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

const visits = parks.map(park => {
  let parkVisits;

  if (park.park === "Sequoia & Kings Canyon National Parks") {
    parkVisits =
      lookup.get("Sequoia NP") +
      lookup.get("Kings Canyon NP");
  } else {
    const csvName = aliases[park.park];

    if (csvName) {
      parkVisits = lookup.get(csvName);
    } else {
      const match = visitationData.find(d =>
        d["Park Name"].toLowerCase().startsWith(
          park.park.replace(" National Park", "").toLowerCase()
        )
      );

      parkVisits = match
        ? Number(
            String(match["Recreational Visits 2024"]).replace(/,/g, "")
          )
        : null;
    }
  }

  return {
    ...park,
    visits: Number.isFinite(parkVisits) ? parkVisits : null
  };
});
```
