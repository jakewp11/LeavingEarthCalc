import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, Modal, FlatList, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useShip } from '../utils/ShipContext';
import { COMPONENTS, CATEGORIES, type ComponentCategory } from '../data/gameData';
import { StatCard, SectionHeader, QtyControl, ColorDot, PillButton, Divider } from '../components/UI';
import { Colors, Spacing, Radii, FontSize } from '../utils/theme';

const CATEGORY_ORDER: ComponentCategory[] = ['rocket', 'capsule', 'probe', 'supply'];

export default function BuilderScreen() {
  const { components, stats, addComponent, removeComponent, setQty, clearShip } = useShip();
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCat, setSelectedCat] = useState<ComponentCategory>('rocket');

  function confirmClear() {
    Alert.alert('Clear Ship', 'Remove all components?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearShip },
    ]);
  }

  // thrust-to-requirement ratio: how many difficulty-1 maneuvers the ship could do at current mass
  const thrustPerMass = stats.totalMass > 0 ? (stats.totalThrust / stats.totalMass).toFixed(1) : '—';
  const thrustColor = stats.totalThrust >= stats.totalMass * 8
    ? Colors.green : stats.totalThrust > 0 ? Colors.yellow : Colors.textMuted;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {/* ── Stats Bar ── */}
      <View style={styles.statsBar}>
        <View style={styles.statsRow}>
          <StatCard label="Total Mass" value={`${stats.totalMass}t`} highlight />
          <StatCard label="Total Thrust" value={`${stats.totalThrust}`} color={Colors.orange} highlight />
          <StatCard label="Thrust/Mass" value={thrustPerMass} color={thrustColor} />
          <StatCard label="Astronauts" value={stats.astronauts} color={Colors.blue} />
        </View>
        <View style={styles.costRow}>
          <Text style={styles.costLabel}>Build cost:</Text>
          <Text style={styles.costValue}>${stats.totalCost}M</Text>
          <Text style={styles.rocketNote}>
            {stats.nonIonRocketCount} rocket{stats.nonIonRocketCount !== 1 ? 's' : ''} available to jettison
          </Text>
        </View>
      </View>

      {/* ── Component List ── */}
      <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
        <SectionHeader
          title="Components"
          right={
            components.length > 0 && (
              <TouchableOpacity onPress={confirmClear}>
                <Text style={styles.clearText}>Clear all</Text>
              </TouchableOpacity>
            )
          }
        />

        {components.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🛸</Text>
            <Text style={styles.emptyTitle}>No components yet</Text>
            <Text style={styles.emptyBody}>Tap + Add Component below to start building</Text>
          </View>
        ) : (
          components.map(({ componentId, qty }) => {
            const c = COMPONENTS[componentId];
            if (!c) return null;
            const cat = CATEGORIES[c.category];
            return (
              <View key={componentId} style={styles.row}>
                <ColorDot color={cat.color} size={10} />
                <View style={styles.rowInfo}>
                  <Text style={styles.rowName}>{c.name}</Text>
                  <Text style={styles.rowMeta}>
                    {c.mass}t each
                    {c.thrust > 0 ? `  ·  ${c.thrust} thrust` : ''}
                    {c.astronauts > 0 ? `  ·  ${c.astronauts} astronaut${c.astronauts > 1 ? 's' : ''}` : ''}
                    {c.isIon ? '  ·  not jettisoned' : c.category === 'rocket' ? '  ·  jettisoned on use' : ''}
                    {'  ·  $' + c.cost + 'M'}
                  </Text>
                  <Text style={styles.rowTotalMass}>
                    Subtotal: {c.mass * qty}t  ·  thrust: {c.thrust * qty}
                  </Text>
                </View>
                <QtyControl
                  value={qty}
                  onDecrement={() => setQty(componentId, qty - 1)}
                  onIncrement={() => setQty(componentId, qty + 1)}
                />
                <TouchableOpacity onPress={() => removeComponent(componentId)} style={styles.removeBtn}>
                  <Ionicons name="close-circle" size={20} color={Colors.textDim} />
                </TouchableOpacity>
              </View>
            );
          })
        )}
        <View style={{ height: Spacing.xxl }} />
      </ScrollView>

      {/* ── Add Button ── */}
      <View style={styles.addBar}>
        <PillButton label="+ Add Component" onPress={() => setModalVisible(true)} style={{ width: '100%' }} />
      </View>

      {/* ── Add Modal ── */}
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet"
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modal}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Component</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Category tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}
            style={styles.catScroll} contentContainerStyle={styles.catContent}>
            {CATEGORY_ORDER.map(catId => {
              const cat = CATEGORIES[catId];
              const active = selectedCat === catId;
              return (
                <TouchableOpacity key={catId} onPress={() => setSelectedCat(catId)}
                  style={[styles.catChip, active && { borderColor: cat.color, backgroundColor: cat.color + '18' }]}>
                  <Text style={[styles.catChipText, active && { color: cat.color }]}>{cat.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <FlatList
            data={Object.values(COMPONENTS).filter(c => c.category === selectedCat)}
            keyExtractor={item => item.id}
            numColumns={2}
            contentContainerStyle={styles.grid}
            columnWrapperStyle={{ gap: Spacing.sm }}
            ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
            renderItem={({ item: c }) => {
              const existing = components.find(s => s.componentId === c.id);
              return (
                <TouchableOpacity
                  style={[styles.card, existing && styles.cardActive]}
                  onPress={() => { addComponent(c.id); setModalVisible(false); }}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cardName}>{c.name}</Text>
                  <Text style={styles.cardDesc} numberOfLines={2}>{c.description}</Text>
                  <View style={styles.cardStats}>
                    <Text style={styles.cardStat}>{c.mass}t</Text>
                    {c.thrust > 0 && <Text style={[styles.cardStat, { color: Colors.orange }]}>{c.thrust} thrust</Text>}
                    {c.astronauts > 0 && <Text style={[styles.cardStat, { color: Colors.blue }]}>{c.astronauts}👤</Text>}
                    <Text style={[styles.cardStat, { color: Colors.yellow }]}>¥{c.cost}</Text>
                  </View>
                  {existing && (
                    <View style={styles.existingBadge}>
                      <Text style={styles.existingBadgeText}>×{existing.qty}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  statsBar: {
    backgroundColor: Colors.bgPanel,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  statsRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  costLabel: { fontSize: FontSize.xs, color: Colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 },
  costValue: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.yellow },
  rocketNote: { fontSize: FontSize.xs, color: Colors.textMuted, marginLeft: 'auto' as any },
  list: { flex: 1 },
  listContent: { paddingBottom: Spacing.lg },
  empty: { alignItems: 'center', paddingVertical: Spacing.xxl * 2, paddingHorizontal: Spacing.xxl },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.md },
  emptyTitle: { fontSize: FontSize.lg, color: Colors.textSecondary, fontWeight: '600', marginBottom: Spacing.sm },
  emptyBody: { fontSize: FontSize.sm, color: Colors.textMuted, textAlign: 'center', lineHeight: 20 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    backgroundColor: Colors.bgPanel,
  },
  rowInfo: { flex: 1, minWidth: 0 },
  rowName: { fontSize: FontSize.md, fontWeight: '600', color: Colors.textPrimary },
  rowMeta: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  rowTotalMass: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2, fontWeight: '600' },
  removeBtn: { padding: Spacing.xs },
  clearText: { fontSize: FontSize.sm, color: Colors.red },
  addBar: {
    padding: Spacing.lg, paddingBottom: Spacing.xl,
    borderTopWidth: 1, borderTopColor: Colors.border,
    backgroundColor: Colors.bgPanel,
  },
  modal: { flex: 1, backgroundColor: Colors.bgPanel },
  modalHandle: {
    width: 36, height: 4, backgroundColor: Colors.border2, borderRadius: 2,
    alignSelf: 'center', marginTop: Spacing.md,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  modalTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textPrimary, letterSpacing: 0.5 },
  catScroll: { maxHeight: 52 },
  catContent: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.sm },
  catChip: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2,
    borderRadius: Radii.full, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.bgInset,
  },
  catChipText: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '600' },
  grid: { padding: Spacing.lg },
  card: {
    flex: 1, backgroundColor: Colors.bgInset, borderRadius: Radii.md,
    padding: Spacing.md, borderWidth: 1, borderColor: Colors.border, position: 'relative',
  },
  cardActive: { borderColor: Colors.blue, backgroundColor: Colors.blue + '12' },
  cardName: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textPrimary, marginBottom: 4 },
  cardDesc: { fontSize: FontSize.xs, color: Colors.textMuted, lineHeight: 16, marginBottom: Spacing.sm },
  cardStats: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  cardStat: { fontSize: FontSize.xs, color: Colors.textSecondary, fontWeight: '600' },
  existingBadge: {
    position: 'absolute', top: 6, right: 6,
    backgroundColor: Colors.blue, borderRadius: Radii.full,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  existingBadgeText: { fontSize: 10, color: '#fff', fontWeight: '700' },
});
