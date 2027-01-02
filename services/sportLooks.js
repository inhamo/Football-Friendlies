// Each sport has its own colour, all dark enough for white words (4.5:1 or more).
export const SPORT_COLOR = {
  football: "#12633F", netball: "#7A2E8E", cricket: "#8F3A1D", rugby: "#14526B", hockey: "#8C1D4F", basketball: "#A8430C",
  volleyball: "#0F6872", tennis: "#1F55B0", athletics: "#A13A22", fitness: "#2F3F66", swimming: "#0B638F", padel: "#4A3F9F", boxing: "#8E1F2F",
};
export const sportColor = (sport) => SPORT_COLOR[sport] || SPORT_COLOR.football;
