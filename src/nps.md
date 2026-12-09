display(
    parkMap = Plot.plot({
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
  
  Plot.dot(parksWithVisits, {
  x: "lon",
  y: "lat",

  //r: d => Math.sqrt(d.visits) * 2,
  r: d => Math.sqrt(d.visits) / 3,
  fill: "#25856b",
  fillOpacity: 0.8,
  stroke: "white",
  strokeWidth: 1.2,

  tip: true,

  title: d =>
    `${d.park}
2024 Recreation Visits: ${d.visits.toLocaleString()}`
})
  ]
})
);