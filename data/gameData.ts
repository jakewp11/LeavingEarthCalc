// ─── Component Definitions ────────────────────────────────────────────────────
// Source: components.csv (real base game data)
// Core mechanic: rockets are JETTISONED after use — they cannot be reused.
// thrust_required = ship_mass × difficulty

export type ComponentCategory = 'rocket' | 'capsule' | 'probe' | 'supply';

export interface GameComponent {
  id: string;
  name: string;
  category: ComponentCategory;
  mass: number;
  thrust: number;     // 0 for non-rockets
  cost: number;
  astronauts: number;
  isIon?: boolean;    // ion thruster: not jettisoned, fires once per year
  description?: string;
}

export const COMPONENTS: Record<string, GameComponent> = {
  juno:     { id: 'juno',     name: 'Juno Rocket',    category: 'rocket',  mass: 1,  thrust: 4,   cost: 1,  astronauts: 0, description: 'Small cheap rocket. Good for light payloads.' },
  atlas:    { id: 'atlas',    name: 'Atlas Rocket',   category: 'rocket',  mass: 4,  thrust: 27,  cost: 5,  astronauts: 0, description: 'Reliable medium-lift rocket.' },
  soyuz:    { id: 'soyuz',    name: 'Soyuz Rocket',   category: 'rocket',  mass: 9,  thrust: 80,  cost: 8,  astronauts: 0, description: 'Heavy-lift workhorse rocket.' },
  saturn:   { id: 'saturn',   name: 'Saturn Rocket',  category: 'rocket',  mass: 20, thrust: 200, cost: 15, astronauts: 0, description: 'Massive rocket for the heaviest payloads.' },
  ion:      { id: 'ion',      name: 'Ion Thruster',   category: 'rocket',  mass: 1,  thrust: 5,   cost: 10, astronauts: 0, isIon: true, description: 'Not jettisoned. Fires once per year.' },
  eagle:    { id: 'eagle',    name: 'Eagle Capsule',  category: 'capsule', mass: 1,  thrust: 0,   cost: 4,  astronauts: 2, description: 'Lightweight 2-astronaut capsule.' },
  vostok:   { id: 'vostok',   name: 'Vostok Capsule', category: 'capsule', mass: 2,  thrust: 0,   cost: 2,  astronauts: 1, description: 'Soviet single-astronaut capsule.' },
  apollo:   { id: 'apollo',   name: 'Apollo Capsule', category: 'capsule', mass: 3,  thrust: 0,   cost: 4,  astronauts: 3, description: 'Three-astronaut capsule.' },
  aldrin:   { id: 'aldrin',   name: 'Aldrin Capsule', category: 'capsule', mass: 3,  thrust: 0,   cost: 4,  astronauts: 8, description: 'Large 8-astronaut transport capsule.' },
  probe:    { id: 'probe',    name: 'Probe',          category: 'probe',   mass: 1,  thrust: 0,   cost: 2,  astronauts: 0, description: 'Unmanned probe for exploration.' },
  supplies: { id: 'supplies', name: 'Supplies',       category: 'supply',  mass: 1,  thrust: 0,   cost: 1,  astronauts: 0, description: 'Keeps one astronaut alive for one year.' },
  sample:   { id: 'sample',   name: 'Sample',         category: 'supply',  mass: 1,  thrust: 0,   cost: 0,  astronauts: 0, description: 'Collected sample for return to Earth.' },
};

// ─── Maneuver Definitions ─────────────────────────────────────────────────────
// Source: maneuvers.csv (real base game data)
// thrust_required = ship_total_mass × difficulty
// difficulty 0 = free maneuver (no rocket needed)

export interface Maneuver {
  id: string;
  from: string;
  to: string;
  difficulty: number;
}

export const MANEUVERS: Maneuver[] = [
  { id: 'earth_suborbital',        from: 'Earth',                  to: 'Suborbital Space',       difficulty: 3 },
  { id: 'earth_orbit',             from: 'Earth',                  to: 'Earth Orbit',            difficulty: 8 },
  { id: 'suborbital_orbit',        from: 'Suborbital Space',       to: 'Earth Orbit',            difficulty: 5 },
  { id: 'orbit_lunar_flyby',       from: 'Earth Orbit',            to: 'Lunar Fly-By',           difficulty: 1 },
  { id: 'orbit_lunar_orbit',       from: 'Earth Orbit',            to: 'Lunar Orbit',            difficulty: 3 },
  { id: 'orbit_mars_flyby',        from: 'Earth Orbit',            to: 'Mars Fly-By',            difficulty: 3 },
  { id: 'orbit_mars_orbit',        from: 'Earth Orbit',            to: 'Mars Orbit',             difficulty: 5 },
  { id: 'orbit_inner',             from: 'Earth Orbit',            to: 'Inner Planets Transfer', difficulty: 3 },
  { id: 'orbit_outer',             from: 'Earth Orbit',            to: 'Outer',                  difficulty: 6 },
  { id: 'orbit_earth',             from: 'Earth Orbit',            to: 'Earth',                  difficulty: 0 },
  { id: 'lunar_flyby_moon',        from: 'Lunar Fly-By',           to: 'Moon',                   difficulty: 4 },
  { id: 'lunar_flyby_orbit',       from: 'Lunar Fly-By',           to: 'Earth Orbit',            difficulty: 1 },
  { id: 'lunar_flyby_lunar_orbit', from: 'Lunar Fly-By',           to: 'Lunar Orbit',            difficulty: 2 },
  { id: 'lunar_orbit_moon',        from: 'Lunar Orbit',            to: 'Moon',                   difficulty: 2 },
  { id: 'lunar_orbit_earth_orbit', from: 'Lunar Orbit',            to: 'Earth Orbit',            difficulty: 3 },
  { id: 'moon_lunar_orbit',        from: 'Moon',                   to: 'Lunar Orbit',            difficulty: 2 },
  { id: 'inner_venus_flyby',       from: 'Inner Planets Transfer', to: 'Venus Fly-By',           difficulty: 2 },
  { id: 'inner_venus_orbit',       from: 'Inner Planets Transfer', to: 'Venus Orbit',            difficulty: 3 },
  { id: 'inner_ceres',             from: 'Inner Planets Transfer', to: 'Ceres',                  difficulty: 5 },
  { id: 'inner_mars_orbit',        from: 'Inner Planets Transfer', to: 'Mars Orbit',             difficulty: 4 },
  { id: 'inner_earth_orbit',       from: 'Inner Planets Transfer', to: 'Earth Orbit',            difficulty: 3 },
  { id: 'venus_flyby_orbit',       from: 'Venus Fly-By',           to: 'Venus Orbit',            difficulty: 1 },
  { id: 'venus_flyby_venus',       from: 'Venus Fly-By',           to: 'Venus',                  difficulty: 1 },
  { id: 'venus_orbit_inner',       from: 'Venus Orbit',            to: 'Inner Planets Transfer', difficulty: 3 },
  { id: 'venus_orbit_outer',       from: 'Venus Orbit',            to: 'Outer',                  difficulty: 9 },
  { id: 'venus_orbit_venus',       from: 'Venus Orbit',            to: 'Venus',                  difficulty: 0 },
  { id: 'venus_venus_orbit',       from: 'Venus',                  to: 'Venus Orbit',            difficulty: 6 },
  { id: 'mars_flyby_orbit',        from: 'Mars Fly-By',            to: 'Mars Orbit',             difficulty: 3 },
  { id: 'mars_flyby_mars',         from: 'Mars Fly-By',            to: 'Mars',                   difficulty: 3 },
  { id: 'mars_orbit_mars',         from: 'Mars Orbit',             to: 'Mars',                   difficulty: 0 },
  { id: 'mars_orbit_phobos',       from: 'Mars Orbit',             to: 'Phobos',                 difficulty: 1 },
  { id: 'mars_orbit_outer',        from: 'Mars Orbit',             to: 'Outer',                  difficulty: 5 },
  { id: 'mars_orbit_inner',        from: 'Mars Orbit',             to: 'Inner Planets Transfer', difficulty: 4 },
  { id: 'mars_orbit_earth_orbit',  from: 'Mars Orbit',             to: 'Earth Orbit',            difficulty: 5 },
  { id: 'mars_mars_orbit',         from: 'Mars',                   to: 'Mars Orbit',             difficulty: 3 },
  { id: 'phobos_mars_orbit',       from: 'Phobos',                 to: 'Mars Orbit',             difficulty: 1 },
  { id: 'ceres_outer',             from: 'Ceres',                  to: 'Outer',                  difficulty: 3 },
  { id: 'ceres_inner',             from: 'Ceres',                  to: 'Inner Planets Transfer', difficulty: 5 },
  { id: 'mercury_flyby_orbit',     from: 'Mercury Fly-By',         to: 'Mercury Orbit',          difficulty: 2 },
  { id: 'mercury_flyby_mercury',   from: 'Mercury Fly-By',         to: 'Mercury',                difficulty: 4 },
  { id: 'mercury_orbit_mercury',   from: 'Mercury Orbit',          to: 'Mercury',                difficulty: 2 },
  { id: 'mercury_orbit_inner',     from: 'Mercury Orbit',          to: 'Inner Planets Transfer', difficulty: 7 },
  { id: 'mercury_mercury_orbit',   from: 'Mercury',                to: 'Mercury Orbit',          difficulty: 2 },
];

export const ALL_LOCATIONS: string[] = Array.from(
  new Set(MANEUVERS.flatMap(m => [m.from, m.to]))
).sort();

export const CATEGORIES: Record<ComponentCategory, { label: string; color: string }> = {
  rocket:  { label: 'Rockets',  color: '#e85d3f' },
  capsule: { label: 'Capsules', color: '#4a9eff' },
  probe:   { label: 'Probes',   color: '#a78bfa' },
  supply:  { label: 'Supplies', color: '#fbbf24' },
};
