import { COMPONENTS, MANEUVERS, type Maneuver, type GameComponent } from '../data/gameData';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ShipEntry {
  componentId: string;
  qty: number;
}

export interface AvailableRocket {
  componentId: string;
  name: string;
  thrust: number;
  mass: number;
  isIon: boolean;
  instanceIndex: number;
}

export interface ShipStats {
  totalMass: number;
  totalThrust: number;
  astronauts: number;
  totalCost: number;
  rocketCount: number;
  nonIonRocketCount: number;
}

// ─── Basic calculations ───────────────────────────────────────────────────────

export function calcTotalMass(components: ShipEntry[]): number {
  return components.reduce((sum, { componentId, qty }) => {
    const c = COMPONENTS[componentId];
    return sum + (c ? c.mass * qty : 0);
  }, 0);
}

export function calcShipStats(components: ShipEntry[]): ShipStats {
  let totalMass = 0, totalThrust = 0, astronauts = 0, totalCost = 0;
  let rocketCount = 0, nonIonRocketCount = 0;

  for (const { componentId, qty } of components) {
    const c = COMPONENTS[componentId];
    if (!c) continue;
    totalMass   += c.mass * qty;
    totalCost   += c.cost * qty;
    totalThrust += c.thrust * qty;
    astronauts  += c.astronauts * qty;
    if (c.category === 'rocket') {
      rocketCount += qty;
      if (!c.isIon) nonIonRocketCount += qty;
    }
  }
  return { totalMass, totalThrust, astronauts, totalCost, rocketCount, nonIonRocketCount };
}

/** thrust_required = mass × difficulty */
export function thrustRequired(mass: number, difficulty: number): number {
  return mass * difficulty;
}

// ─── Rocket helpers ───────────────────────────────────────────────────────────

export function getAvailableRockets(components: ShipEntry[]): AvailableRocket[] {
  const rockets: AvailableRocket[] = [];
  for (const { componentId, qty } of components) {
    const c = COMPONENTS[componentId];
    if (!c || c.category !== 'rocket' || c.isIon) continue;
    for (let i = 0; i < qty; i++) {
      rockets.push({ componentId, name: c.name, thrust: c.thrust, mass: c.mass, isIon: false, instanceIndex: i });
    }
  }
  return rockets;
}

export function getRocketsCapableOf(components: ShipEntry[], maneuver: Maneuver): AvailableRocket[] {
  if (maneuver.difficulty === 0) return [];
  const required = thrustRequired(calcTotalMass(components), maneuver.difficulty);
  return getAvailableRockets(components).filter(r => r.thrust >= required);
}

export function jettisonRocket(components: ShipEntry[], componentId: string, instanceIndex: number): ShipEntry[] {
  let removed = false;
  return components
    .map(entry => {
      if (entry.componentId !== componentId || removed) return entry;
      removed = true;
      return { ...entry, qty: entry.qty - 1 };
    })
    .filter(entry => entry.qty > 0);
}

// ─── Navigation helpers ───────────────────────────────────────────────────────

export function getManeuversFrom(location: string): Maneuver[] {
  return MANEUVERS.filter(m => m.from === location);
}

export function getManeuversTo(location: string): Maneuver[] {
  return MANEUVERS.filter(m => m.to === location);
}

// ─── Reverse planning ────────────────────────────────────────────────────────
//
// In reverse mode the user plans from destination back to start.
// At each reverse step they are asking: "what payload mass do I need at the
// PREVIOUS location so that I can carry the current payload through this maneuver?"
//
// The answer per the rulebook: pick a rocket whose thrust ≥ payload × difficulty,
// then the new (previous) payload mass = current payload + rocket mass.
//
// We expose all rocket options sorted by thrust ascending so the user can
// pick the minimum viable rocket or a larger one for margin.

export interface RocketOption {
  component: GameComponent;
  thrust: number;
  mass: number;
  combinedMass: number; // payload + this rocket's mass = mass at previous stage
  meetsRequirement: boolean;
  thrustRequired: number;
}

/**
 * Given a payload mass and maneuver, return every available rocket type
 * annotated with whether it meets the thrust requirement.
 * Used in reverse planning to show the user their options.
 */
export function getRocketOptionsForPayload(payloadMass: number, maneuver: Maneuver): RocketOption[] {
  const required = thrustRequired(payloadMass, maneuver.difficulty);

  const rocketComponents = Object.values(COMPONENTS).filter(
    c => c.category === 'rocket' && !c.isIon
  );

  return rocketComponents
    .map(c => ({
      component: c,
      thrust: c.thrust,
      mass: c.mass,
      combinedMass: payloadMass + c.mass,
      meetsRequirement: c.thrust >= required,
      thrustRequired: required,
    }))
    .sort((a, b) => a.thrust - b.thrust); // ascending thrust
}

// ─── Reverse planning step ───────────────────────────────────────────────────

export interface ReverseStep {
  maneuver: Maneuver;
  payloadMassAtDestination: number;
  rocketsChosen: Array<{ component: GameComponent; qty: number }>;
  payloadMassAtOrigin: number;   // payloadMassAtDestination + total rocket mass
  thrustRequired: number;        // (payloadAtOrigin) × difficulty
  combinedThrust: number;
}
