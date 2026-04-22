import React, { useState, useMemo } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Modal, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useShip } from '../utils/ShipContext';
import { COMPONENTS, ALL_LOCATIONS, type Maneuver, type GameComponent } from '../data/gameData';
import {
  thrustRequired,
  getManeuversTo,
  type ReverseStep,
} from '../utils/shipCalc';
import { Colors, Spacing, Radii, FontSize } from '../utils/theme';

// ─── Location picker modal ────────────────────────────────────────────────────

function LocationModal({
  visible, title, onSelect, onClose,
}: { visible: boolean; title: string; onSelect: (loc: string) => void; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.modal}>
        <View style={styles.modalHandle} />
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: Spacing.md, gap: Spacing.sm }}>
          {ALL_LOCATIONS.map(loc => (
            <TouchableOpacity key={loc} style={styles.locationRow} onPress={() => onSelect(loc)} activeOpacity={0.75}>
              <Text style={styles.locationRowText}>{loc}</Text>
              <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          ))}
          <View style={{ height: Spacing.xxl }} />
        </ScrollView>
      </View>
    </Modal>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function PlannerScreen() {
  const { components: shipComponents, addComponent, setQty } = useShip();

  const [revDestination, setRevDestination] = useState<string | null>(null);
  const [revSteps, setRevSteps] = useState<ReverseStep[]>([]);
  const [rocketSelections, setRocketSelections] = useState<Record<string, number>>({});

  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [reverseRocketModalVisible, setReverseRocketModalVisible] = useState(false);
  const [pendingManeuver, setPendingManeuver] = useState<Maneuver | null>(null);

  const revCurrentLocation = revSteps.length > 0
    ? revSteps[revSteps.length - 1].maneuver.from
    : revDestination;

  const initialPayloadMass = useMemo(() => {
    return shipComponents.reduce((sum, { componentId, qty }) => {
      const c = COMPONENTS[componentId];
      if (!c || (c.category === 'rocket' && !c.isIon)) return sum;
      return sum + c.mass * qty;
    }, 0);
  }, [shipComponents]);

  const revManeuversAvailable = useMemo(() => {
    if (!revCurrentLocation) return [];
    return getManeuversTo(revCurrentLocation);
  }, [revCurrentLocation]);

  const allRocketTypes = useMemo(
    () => Object.values(COMPONENTS).filter(c => c.category === 'rocket' && !c.isIon),
    []
  );

  // Live thrust stats for the multi-rocket picker, recalculated as user changes qtys.
  // thrust_needed = (payload_at_dest + total_rocket_mass) × difficulty, so every
  // rocket added both contributes thrust and increases the mass being moved.
  const multiRocketStats = useMemo(() => {
    if (!pendingManeuver) return null;
    const payloadAtDest = revSteps.length === 0
      ? initialPayloadMass
      : revSteps[revSteps.length - 1].payloadMassAtOrigin;

    let totalRocketMass = 0;
    let combinedThrust = 0;
    for (const [componentId, qty] of Object.entries(rocketSelections)) {
      const c = COMPONENTS[componentId];
      if (!c || qty <= 0) continue;
      totalRocketMass += c.mass * qty;
      combinedThrust += c.thrust * qty;
    }

    const payloadAtOrigin = payloadAtDest + totalRocketMass;
    const thrustNeeded = thrustRequired(payloadAtOrigin, pendingManeuver.difficulty);
    const sufficient = combinedThrust >= thrustNeeded;
    return { payloadAtDest, combinedThrust, payloadAtOrigin, thrustNeeded, sufficient };
  }, [pendingManeuver, rocketSelections, revSteps, initialPayloadMass]);

  // ── Handlers ───────────────────────────────────────────────────────────────

  function handleRevSelectManeuver(m: Maneuver) {
    setPendingManeuver(m);
    setRocketSelections({});
    if (m.difficulty === 0) {
      commitReverseStep(m, {});
    } else {
      setReverseRocketModalVisible(true);
    }
  }

  function commitReverseStep(maneuver: Maneuver, selections: Record<string, number>) {
    const payloadAtDest = revSteps.length === 0
      ? initialPayloadMass
      : revSteps[revSteps.length - 1].payloadMassAtOrigin;

    let totalRocketMass = 0;
    let combinedThrust = 0;
    const rocketsChosen: Array<{ component: GameComponent; qty: number }> = [];

    for (const [componentId, qty] of Object.entries(selections)) {
      const c = COMPONENTS[componentId];
      if (!c || qty <= 0) continue;
      totalRocketMass += c.mass * qty;
      combinedThrust += c.thrust * qty;
      rocketsChosen.push({ component: c, qty });
    }

    const payloadAtOrigin = payloadAtDest + totalRocketMass;
    const needed = maneuver.difficulty > 0 ? thrustRequired(payloadAtOrigin, maneuver.difficulty) : 0;

    const step: ReverseStep = {
      maneuver,
      payloadMassAtDestination: payloadAtDest,
      rocketsChosen,
      payloadMassAtOrigin: payloadAtOrigin,
      thrustRequired: needed,
      combinedThrust,
    };

    setRevSteps(prev => [...prev, step]);

    // Sync rockets to Builder
    for (const { component, qty } of rocketsChosen) {
      for (let i = 0; i < qty; i++) addComponent(component.id);
    }

    setPendingManeuver(null);
    setRocketSelections({});
    setReverseRocketModalVisible(false);
  }

  function undoRevStep() {
    const lastStep = revSteps[revSteps.length - 1];
    if (!lastStep) return;

    // Remove rockets that were synced to Builder for this step
    for (const { component, qty } of lastStep.rocketsChosen) {
      const entry = shipComponents.find(e => e.componentId === component.id);
      const newQty = (entry?.qty ?? 0) - qty;
      setQty(component.id, newQty);
    }

    setRevSteps(prev => prev.slice(0, -1));
  }

  function resetReverse() {
    Alert.alert('Reset Plan', 'Clear all reverse planning steps?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => { setRevSteps([]); setRevDestination(null); } },
    ]);
  }

  function closeRocketModal() {
    setReverseRocketModalVisible(false);
    setPendingManeuver(null);
    setRocketSelections({});
  }

  const currentPayload = revSteps.length === 0
    ? initialPayloadMass
    : revSteps[revSteps.length - 1].payloadMassAtOrigin;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ReversePlanner
        destination={revDestination}
        steps={revSteps}
        currentLocation={revCurrentLocation}
        currentPayload={currentPayload}
        initialPayload={initialPayloadMass}
        maneuversAvailable={revManeuversAvailable}
        onOpenLocationModal={() => setLocationModalVisible(true)}
        onSelectManeuver={handleRevSelectManeuver}
        onUndo={undoRevStep}
        onReset={resetReverse}
      />

      <LocationModal
        visible={locationModalVisible}
        title="Choose Final Destination"
        onSelect={(loc) => {
          setLocationModalVisible(false);
          setRevDestination(loc);
          setRevSteps([]);
        }}
        onClose={() => setLocationModalVisible(false)}
      />

      {/* Multi-rocket picker modal */}
      <Modal
        visible={reverseRocketModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeRocketModal}
      >
        <View style={styles.modal}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>Choose Rockets</Text>
              {pendingManeuver && (
                <Text style={styles.modalSub}>
                  {pendingManeuver.from} → {pendingManeuver.to}  ·  D{pendingManeuver.difficulty}
                </Text>
              )}
            </View>
            <TouchableOpacity onPress={closeRocketModal}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Live thrust status — updates as rockets are added */}
          {multiRocketStats && (
            <View style={[styles.thrustStatus, multiRocketStats.sufficient && styles.thrustStatusSufficient]}>
              <View style={styles.thrustStatusCol}>
                <Text style={[styles.thrustStatusVal, { color: multiRocketStats.sufficient ? Colors.green : Colors.textPrimary }]}>
                  {multiRocketStats.combinedThrust}
                </Text>
                <Text style={styles.thrustStatusLabel}>combined thrust</Text>
              </View>
              <View style={styles.thrustStatusDivider} />
              <View style={styles.thrustStatusCol}>
                <Text style={[styles.thrustStatusVal, { color: Colors.yellow }]}>
                  {multiRocketStats.thrustNeeded}
                </Text>
                <Text style={styles.thrustStatusLabel}>thrust needed</Text>
              </View>
              <View style={styles.thrustStatusDivider} />
              <View style={styles.thrustStatusCol}>
                <Text style={[styles.thrustStatusVal, { color: Colors.textSecondary }]}>
                  {multiRocketStats.payloadAtOrigin}t
                </Text>
                <Text style={styles.thrustStatusLabel}>mass at origin</Text>
              </View>
            </View>
          )}

          <ScrollView contentContainerStyle={{ padding: Spacing.md, gap: Spacing.sm }}>
            {allRocketTypes.map(rocket => (
              <MultiRocketRow
                key={rocket.id}
                rocket={rocket}
                qty={rocketSelections[rocket.id] ?? 0}
                onChangeQty={(qty) => setRocketSelections(prev => ({ ...prev, [rocket.id]: qty }))}
              />
            ))}

            <TouchableOpacity
              style={[styles.confirmBtn, multiRocketStats?.sufficient && styles.confirmBtnSufficient]}
              onPress={() => pendingManeuver && commitReverseStep(pendingManeuver, rocketSelections)}
              activeOpacity={0.8}
            >
              <Ionicons
                name={multiRocketStats?.sufficient ? 'checkmark-circle' : 'alert-circle-outline'}
                size={18}
                color={multiRocketStats?.sufficient ? Colors.bg : Colors.textMuted}
              />
              <Text style={[styles.confirmBtnText, multiRocketStats?.sufficient && styles.confirmBtnTextSufficient]}>
                {multiRocketStats?.sufficient ? 'Confirm Rockets' : 'Confirm (thrust insufficient)'}
              </Text>
            </TouchableOpacity>

            <View style={{ height: Spacing.xxl }} />
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Multi-rocket row ─────────────────────────────────────────────────────────

function MultiRocketRow({ rocket, qty, onChangeQty }: {
  rocket: GameComponent; qty: number; onChangeQty: (qty: number) => void;
}) {
  return (
    <View style={styles.multiRocketRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rocketCardName}>{rocket.name}</Text>
        <Text style={styles.rocketCardMeta}>{rocket.thrust} thrust  ·  {rocket.mass}t  ·  ${rocket.cost}M</Text>
      </View>
      <View style={styles.qtyControl}>
        <TouchableOpacity
          style={[styles.qtyBtn, qty === 0 && styles.qtyBtnDisabled]}
          onPress={() => qty > 0 && onChangeQty(qty - 1)}
          activeOpacity={0.7}
        >
          <Ionicons name="remove" size={16} color={qty === 0 ? Colors.textMuted : Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.qtyValue}>{qty}</Text>
        <TouchableOpacity style={styles.qtyBtn} onPress={() => onChangeQty(qty + 1)} activeOpacity={0.7}>
          <Ionicons name="add" size={16} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Reverse Planner UI ───────────────────────────────────────────────────────

function ReversePlanner({ destination, steps, currentLocation, currentPayload, initialPayload,
  maneuversAvailable, onOpenLocationModal, onSelectManeuver, onUndo, onReset,
}: {
  destination: string | null; steps: ReverseStep[]; currentLocation: string | null;
  currentPayload: number; initialPayload: number; maneuversAvailable: Maneuver[];
  onOpenLocationModal: () => void; onSelectManeuver: (m: Maneuver) => void;
  onUndo: () => void; onReset: () => void;
}) {
  return (
    <>
      <View style={styles.statusBar}>
        <View style={styles.statusLeft}>
          <Text style={styles.statusLabel}>PLANNING BACKWARDS FROM</Text>
          <TouchableOpacity onPress={onOpenLocationModal} style={styles.locationBtn}>
            <Text style={styles.locationBtnText}>{destination ?? 'Choose destination…'}</Text>
            <Ionicons name="chevron-down" size={14} color={Colors.blue} />
          </TouchableOpacity>
        </View>
        {destination && (
          <View style={styles.statusRight}>
            <View style={styles.statusStat}>
              <Text style={[styles.statusValue, { color: Colors.yellow }]}>{currentPayload}t</Text>
              <Text style={styles.statusStatLabel}>payload now</Text>
            </View>
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {!destination && (
          <InfoBanner icon="arrow-back-circle-outline" color={Colors.blue}
            text="Reverse planning works like the rulebook: choose your final destination, then plan backwards. Each step adds the rocket mass needed for that maneuver to your required payload." />
        )}

        {destination && initialPayload === 0 && (
          <InfoBanner icon="warning-outline" color={Colors.yellow}
            text="Add your payload components (capsules, probes, supplies) in the Builder tab first. Your non-rocket ship components become the starting payload mass." />
        )}

        {steps.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>PLAN (most recent origin first)</Text>
              <TouchableOpacity onPress={onUndo} style={styles.undoBtn}>
                <Ionicons name="arrow-undo" size={14} color={Colors.blue} />
                <Text style={styles.undoBtnText}>Undo</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.stepCard}>
              <View style={styles.stepLeft}>
                <View style={[styles.stepDot, { backgroundColor: Colors.green }]} />
                <View style={styles.stepConnector} />
              </View>
              <View style={styles.stepBody}>
                <Text style={styles.stepRoute}>🏁 {destination} (final destination)</Text>
                <Text style={styles.stepMeta}>Payload at destination: {initialPayload}t</Text>
              </View>
            </View>

            {[...steps].reverse().map((step, idx) => (
              <ReverseStepCard key={idx} step={step} />
            ))}

            <View style={styles.planSummary}>
              <Text style={styles.planSummaryTitle}>TOTAL SHIP REQUIRED AT LAUNCH</Text>
              <Text style={styles.planSummaryMass}>{steps[steps.length - 1].payloadMassAtOrigin}t</Text>
              <Text style={styles.planSummaryNote}>
                This is the total mass your ship must be at {steps[steps.length - 1].maneuver.from} before the first maneuver.
              </Text>
            </View>
          </View>
        )}

        {destination && (
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>
                {steps.length === 0
                  ? 'WHAT MANEUVER ARRIVES AT YOUR DESTINATION?'
                  : `WHAT MANEUVER ARRIVES AT ${(currentLocation ?? '').toUpperCase()}?`}
              </Text>
              {steps.length > 0 && (
                <TouchableOpacity onPress={onReset}>
                  <Text style={styles.resetText}>Reset</Text>
                </TouchableOpacity>
              )}
            </View>

            {maneuversAvailable.length === 0 ? (
              <View style={styles.noManeuvers}>
                <Text style={styles.noManeuversText}>
                  No maneuvers lead to {currentLocation}. This may be your origin.
                </Text>
              </View>
            ) : (
              maneuversAvailable.map(m => (
                <TouchableOpacity key={m.id} style={styles.maneuverCard}
                  onPress={() => onSelectManeuver(m)} activeOpacity={0.8}>
                  <View style={[styles.maneuverDot, { backgroundColor: Colors.blue }]} />
                  <View style={styles.maneuverInfo}>
                    <Text style={styles.maneuverTo}>{m.from} → {m.to}</Text>
                    <Text style={styles.maneuverDetail}>
                      {m.difficulty > 0
                        ? `D${m.difficulty}  ·  Base thrust: ${thrustRequired(currentPayload, m.difficulty)}+ (increases with rocket mass)`
                        : 'Free maneuver'}
                    </Text>
                  </View>
                  <DifficultyBadge difficulty={m.difficulty} />
                  <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        <View style={{ height: Spacing.xxl }} />
      </ScrollView>
    </>
  );
}

// ─── Small sub-components ─────────────────────────────────────────────────────

function ReverseStepCard({ step }: { step: ReverseStep }) {
  const hasRockets = step.rocketsChosen.length > 0;
  const rocketSummary = step.rocketsChosen
    .map(r => r.qty === 1 ? r.component.name : `${r.component.name} ×${r.qty}`)
    .join(', ');

  return (
    <View style={styles.stepCard}>
      <View style={styles.stepLeft}>
        <View style={[styles.stepDot, { backgroundColor: Colors.blue }]} />
        <View style={styles.stepConnector} />
      </View>
      <View style={styles.stepBody}>
        <Text style={styles.stepRoute}>{step.maneuver.from} → {step.maneuver.to}</Text>
        {hasRockets ? (
          <Text style={styles.stepMeta}>
            Rockets: <Text style={{ color: Colors.orange }}>{rocketSummary}</Text>
            {`  ·  Thrust: ${step.combinedThrust} / ${step.thrustRequired} needed`}
            {'  ·  '}Mass at origin: <Text style={{ color: Colors.yellow }}>{step.payloadMassAtOrigin}t</Text>
          </Text>
        ) : (
          <Text style={[styles.stepMeta, { color: Colors.green }]}>Free maneuver — no rocket needed</Text>
        )}
      </View>
    </View>
  );
}

function DifficultyBadge({ difficulty }: { difficulty: number }) {
  const color = difficulty === 0 ? Colors.green
    : difficulty <= 2 ? Colors.blue
    : difficulty <= 4 ? Colors.yellow
    : difficulty <= 6 ? Colors.orange
    : Colors.red;
  return (
    <View style={[styles.diffBadge, { borderColor: color + '80', backgroundColor: color + '18' }]}>
      <Text style={[styles.diffBadgeText, { color }]}>{difficulty === 0 ? 'FREE' : `D${difficulty}`}</Text>
    </View>
  );
}

function InfoBanner({ icon, color, text }: { icon: string; color: string; text: string }) {
  return (
    <View style={[styles.infoBanner, { borderColor: color + '40', backgroundColor: color + '12' }]}>
      <Ionicons name={icon as any} size={16} color={color} />
      <Text style={[styles.infoBannerText, { color: Colors.textSecondary }]}>{text}</Text>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },

  statusBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.bgPanel,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
  },
  statusLeft: {},
  statusRight: { flexDirection: 'row', gap: Spacing.xl },
  statusLabel: { fontSize: FontSize.xs, color: Colors.textMuted, letterSpacing: 0.8, textTransform: 'uppercase' },
  locationBtn: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, marginTop: 3 },
  locationBtnText: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.blue },
  statusStat: { alignItems: 'center' },
  statusValue: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.textPrimary },
  statusStatLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 1 },

  scroll: { padding: Spacing.md, gap: Spacing.md },

  infoBanner: {
    flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start',
    borderRadius: Radii.md, padding: Spacing.md, borderWidth: 1,
  },
  infoBannerText: { flex: 1, fontSize: FontSize.sm, lineHeight: 18 },

  section: {
    backgroundColor: Colors.bgPanel, borderRadius: Radii.lg,
    borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
  },
  sectionHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    backgroundColor: Colors.bgCard,
  },
  sectionTitle: { fontSize: FontSize.xs, color: Colors.textMuted, letterSpacing: 1.2, fontWeight: '700' },
  undoBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  undoBtnText: { fontSize: FontSize.sm, color: Colors.blue, fontWeight: '600' },
  resetText: { fontSize: FontSize.sm, color: Colors.red },

  maneuverCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md + 2,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    backgroundColor: Colors.bgPanel,
  },
  maneuverDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  maneuverInfo: { flex: 1 },
  maneuverTo: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textPrimary },
  maneuverDetail: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },

  noManeuvers: { padding: Spacing.xl, alignItems: 'center' },
  noManeuversText: { color: Colors.textMuted, fontSize: FontSize.sm, textAlign: 'center' },

  stepCard: {
    flexDirection: 'row', paddingLeft: Spacing.lg, paddingRight: Spacing.lg,
    paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  stepLeft: { alignItems: 'center', marginRight: Spacing.md, width: 24 },
  stepDot: { width: 10, height: 10, borderRadius: 5, marginTop: 4 },
  stepConnector: { width: 2, flex: 1, backgroundColor: Colors.border, marginTop: 3 },
  stepBody: { flex: 1, paddingVertical: Spacing.xs },
  stepRoute: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textPrimary },
  stepMeta: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 3, lineHeight: 16 },

  planSummary: {
    padding: Spacing.lg, alignItems: 'center',
    borderTopWidth: 1, borderTopColor: Colors.border,
    backgroundColor: Colors.bgCard,
  },
  planSummaryTitle: { fontSize: FontSize.xs, color: Colors.textMuted, letterSpacing: 1, textTransform: 'uppercase' },
  planSummaryMass: { fontSize: 36, fontWeight: '800', color: Colors.yellow, marginVertical: Spacing.sm },
  planSummaryNote: { fontSize: FontSize.xs, color: Colors.textMuted, textAlign: 'center', lineHeight: 16 },

  locationRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.bgPanel, borderRadius: Radii.md,
    padding: Spacing.md, borderWidth: 1, borderColor: Colors.border,
  },
  locationRowText: { fontSize: FontSize.md, color: Colors.textPrimary, fontWeight: '600' },

  diffBadge: {
    borderWidth: 1, borderRadius: Radii.sm,
    paddingHorizontal: Spacing.sm, paddingVertical: 3, minWidth: 36, alignItems: 'center',
  },
  diffBadgeText: { fontSize: FontSize.xs, fontWeight: '800', letterSpacing: 0.5 },

  modal: { flex: 1, backgroundColor: Colors.bgPanel },
  modalHandle: { width: 36, height: 4, backgroundColor: Colors.border2, borderRadius: 2, alignSelf: 'center', marginTop: Spacing.md },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: Spacing.lg, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textPrimary },
  modalSub: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 3 },

  // Live thrust status bar
  thrustStatus: {
    flexDirection: 'row', alignItems: 'center',
    margin: Spacing.md, borderRadius: Radii.md,
    backgroundColor: Colors.bgCard,
    borderWidth: 1, borderColor: Colors.border,
    overflow: 'hidden',
  },
  thrustStatusSufficient: {
    borderColor: Colors.green + '60',
    backgroundColor: Colors.green + '10',
  },
  thrustStatusCol: { flex: 1, alignItems: 'center', paddingVertical: Spacing.md },
  thrustStatusVal: { fontSize: FontSize.xl, fontWeight: '800' },
  thrustStatusLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2, letterSpacing: 0.5 },
  thrustStatusDivider: { width: 1, height: 36, backgroundColor: Colors.border },

  // Multi-rocket row
  multiRocketRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgInset, borderRadius: Radii.md,
    padding: Spacing.md, borderWidth: 1, borderColor: Colors.border,
  },
  rocketCardName: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textPrimary },
  rocketCardMeta: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 3 },

  qtyControl: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  qtyBtn: {
    width: 32, height: 32, borderRadius: Radii.sm,
    backgroundColor: Colors.bgCard, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  qtyBtnDisabled: { opacity: 0.35 },
  qtyValue: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textPrimary, minWidth: 24, textAlign: 'center' },

  // Confirm button
  confirmBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    marginTop: Spacing.md, padding: Spacing.lg,
    borderRadius: Radii.md, borderWidth: 1,
    borderColor: Colors.border, backgroundColor: Colors.bgCard,
  },
  confirmBtnSufficient: {
    borderColor: Colors.green + '80',
    backgroundColor: Colors.green,
  },
  confirmBtnText: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textMuted },
  confirmBtnTextSufficient: { color: Colors.bg },
});
