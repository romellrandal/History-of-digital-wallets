// Approximate centre points (latitude, longitude in degrees) used to aim the camera
// and to place the numbered pins. These are rounded estimates, not official centroids.
// `pin` moves a pin slightly when it would sit on top of a neighbour.
window.GLOBE_PLACES = {
  usa:        { name: 'United States',    lat: 39.8,  lon: -98.6 },
  france:     { name: 'France',           lat: 46.6,  lon: 2.4 },
  hongkong:   { name: 'Hong Kong',        lat: 22.35, lon: 114.15 },
  japan:      { name: 'Japan',            lat: 36.5,  lon: 138.5 },
  kenya:      { name: 'Kenya',            lat: 0.2,   lon: 37.9 },
  china:      { name: 'China',            lat: 35.0,  lon: 104.0 },
  india:      { name: 'India',            lat: 22.5,  lon: 79.0 },
  brazil:     { name: 'Brazil',           lat: -10.5, lon: -52.5 },
  bahamas:    { name: 'The Bahamas',      lat: 24.5,  lon: -77.0 },
  elsalvador: { name: 'El Salvador',      lat: 13.8,  lon: -88.9 },
  eu:         { name: 'European Union',   lat: 50.0,  lon: 12.0, pin: { lat: 51.0, lon: 15.5 } },
  // Shown only in the "compare roads" view.
  uk:          { name: 'United Kingdom',  lat: 54.0,  lon: -2.5 },
  philippines: { name: 'Philippines',     lat: 12.5,  lon: 122.5 },
  nigeria:     { name: 'Nigeria',         lat: 9.1,   lon: 8.7 },
};
