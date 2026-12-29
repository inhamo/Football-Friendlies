import React from "react";

// OpenStreetMap with one pin. Look only: nothing to edit.
export default function PlaceMap({ latitude, longitude, height = 190 }) {
  const d = 0.006;
  const box = [longitude - d * 1.4, latitude - d, longitude + d * 1.4, latitude + d].map((n) => n.toFixed(5)).join("%2C");
  return React.createElement("iframe", {
    title: "Map",
    src: `https://www.openstreetmap.org/export/embed.html?bbox=${box}&layer=mapnik&marker=${latitude}%2C${longitude}`,
    loading: "lazy",
    style: { width: "100%", height, border: 0, display: "block", borderRadius: 14 },
  });
}
