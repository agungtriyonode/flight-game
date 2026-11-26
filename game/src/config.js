// NUSA RUN — Island Courier: shared constants, palette and mission definitions.
// One job: every number the rest of the game agrees on lives here.

export const VIEW = { width: 1280, height: 800 };

export const WORLD = {
  width: 14400,
  seaLevel: 0,
  // Physics (arcade, tuned for a 2-3 minute sortie across the islands).
  maxThrottle: 1,
  engineAccel: 300, // px/s^2 at full throttle
  drag: 0.5, // speed-proportional drag
  climbCost: 220, // speed lost per second climbing vertically
  stallSpeed: 120, // below this the wing stops flying and the nose sinks
  flapStallSpeed: 92,
  pitchRate: 1.55, // rad/s at full authority
  turnBleed: 55, // speed lost per second while pitching hard
  sinkFactor: 1.15, // extra sink per px/s under stall speed
  noseDrop: 0.55, // rad/s the nose drops when stalled
  cruiseSpeed: 340,
  takeoffSpeed: 150,
  fuelMax: 100,
  fuelDrainIdle: 0.3, // per second
  fuelDrainFull: 0.55, // per second at full throttle
  damageMax: 100,
};

export const PALETTE = {
  skyTop: '#1d4e89',
  skyMid: '#5ea3d6',
  skyLow: '#cfe8f2',
  sunCore: '#fff3c4',
  sunGlow: 'rgba(255, 214, 120, 0.55)',
  seaDeep: '#0e4d6e',
  seaShallow: '#2e8fb5',
  seaFoam: 'rgba(255,255,255,0.55)',
  sand: '#e8d29a',
  grass: '#4f9e4d',
  grassDark: '#2f7a37',
  rock: '#6b6258',
  volcano: '#4a3f3a',
  lava: '#ff7a2a',
  cloud: 'rgba(255,255,255,0.92)',
  cloudShade: 'rgba(210,228,240,0.85)',
  panel: '#101820',
  panelEdge: '#2c3e50',
  gaugeFace: '#0b1520',
  gaugeLit: '#7dffb0',
  gaugeAmber: '#ffb347',
  gaugeRed: '#ff5a4e',
  hudText: '#eaf6ff',
  ring: '#ffd94d',
  ringNext: '#ffe98a',
  planeBody: '#e8452c',
  planeWing: '#f4f1e6',
  planeTrim: '#1f3a5f',
};

// Runways: flat strips carved into the terrain. x in world px, y = height above sea.
export const RUNWAYS = [
  { id: 'home', name: 'Tanjung Biru', x0: 900, x1: 1750, y: 62, heading: '09' },
  { id: 'karang', name: 'Pulau Karang', x0: 6050, x1: 6850, y: 56, heading: '09' },
  { id: 'api', name: 'Pulau Api', x0: 11200, x1: 12050, y: 72, heading: '09' },
];

// Islands: gaussian bumps that shape the terrain heightfield.
export const ISLANDS = [
  { cx: 1350, width: 1500, height: 210, peak: 0.55 },
  { cx: 6450, width: 1250, height: 175, peak: 0.5 },
  { cx: 11650, width: 1650, height: 260, peak: 0.62 },
  { cx: 13050, width: 900, height: 640, peak: 0.9, volcano: true },
];

// Missions: three sorties with different goals. Rings are {x, y, r} in world coords.
export const MISSIONS = [
  {
    id: 'ring-run',
    name: 'Ring Run',
    brief: 'Fly the ring course over all three islands. Clean lines, steady throttle.',
    rings: [
      { x: 2400, y: 560, r: 95 },
      { x: 4200, y: 700, r: 95 },
      { x: 5900, y: 480, r: 90 },
      { x: 8100, y: 760, r: 95 },
      { x: 10100, y: 520, r: 90 },
      { x: 12600, y: 640, r: 95 },
    ],
    landings: [],
    wind: 12,
    fuelStart: 100,
  },
  {
    id: 'island-hop',
    name: 'Island Hop',
    brief: 'Land at Pulau Karang, then at Pulau Api, then bring her home to Tanjung Biru.',
    rings: [
      { x: 3300, y: 600, r: 100 },
      { x: 8600, y: 640, r: 100 },
    ],
    landings: ['karang', 'api', 'home'],
    wind: 22,
    fuelStart: 100,
  },
  {
    id: 'storm-courier',
    name: 'Storm Courier',
    brief: 'Cargo run to Pulau Api in a gusting crosswind. Rings first, then land — fuel is tight.',
    rings: [
      { x: 2600, y: 620, r: 90 },
      { x: 5200, y: 780, r: 90 },
      { x: 7800, y: 540, r: 90 },
      { x: 10000, y: 720, r: 90 },
      { x: 11800, y: 500, r: 90 },
    ],
    landings: ['api'],
    wind: 55,
    fuelStart: 100,
  },
];

export const SCORE = {
  ring: 250,
  landingPerfect: 500,
  landingGood: 350,
  landingRough: 200,
  missionComplete: 1000,
};
