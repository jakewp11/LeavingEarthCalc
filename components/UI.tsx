import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, type ViewStyle } from 'react-native';
import { Colors, Spacing, Radii, FontSize } from '../utils/theme';

export function StatCard({ label, value, color, highlight, style }: {
  label: string; value: string | number;
  color?: string; highlight?: boolean; style?: ViewStyle;
}) {
  return (
    <View style={[styles.statCard, highlight && styles.statCardHL, style]}>
      <Text style={[styles.statValue, { color: color ?? Colors.textPrimary }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function SectionHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {right}
    </View>
  );
}

export function QtyControl({ value, onDecrement, onIncrement, min = 0 }: {
  value: number; onDecrement: () => void; onIncrement: () => void; min?: number;
}) {
  return (
    <View style={styles.qtyRow}>
      <TouchableOpacity onPress={onDecrement} disabled={value <= min}
        style={[styles.qtyBtn, value <= min && { opacity: 0.3 }]}>
        <Text style={styles.qtyBtnText}>−</Text>
      </TouchableOpacity>
      <Text style={styles.qtyValue}>{value}</Text>
      <TouchableOpacity onPress={onIncrement} style={styles.qtyBtn}>
        <Text style={styles.qtyBtnText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

export function ColorDot({ color, size = 8 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

export function Divider({ style }: { style?: ViewStyle }) {
  return <View style={[styles.divider, style]} />;
}

export function PillButton({ label, onPress, color, outline, style }: {
  label: string; onPress: () => void; color?: string; outline?: boolean; style?: ViewStyle;
}) {
  const bg = color ?? Colors.blue;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75}
      style={[styles.pill, outline ? { backgroundColor: 'transparent', borderWidth: 1, borderColor: bg } : { backgroundColor: bg }, style]}>
      <Text style={[styles.pillText, { color: outline ? bg : '#fff' }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  statCard: {
    backgroundColor: Colors.bgPanel,
    padding: Spacing.md,
    alignItems: 'center',
    flex: 1,
  },
  statCardHL: { backgroundColor: Colors.bgCard },
  statValue: { fontSize: FontSize.xl, fontWeight: '700' },
  statLabel: { fontSize: FontSize.xs, color: Colors.textMuted, letterSpacing: 0.8, textTransform: 'uppercase', marginTop: 2 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
    backgroundColor: Colors.bgCard,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  sectionTitle: { fontSize: FontSize.xs, color: Colors.textSecondary, letterSpacing: 1.2, textTransform: 'uppercase', fontWeight: '600' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  qtyBtn: {
    width: 28, height: 28, borderRadius: Radii.sm,
    backgroundColor: Colors.bgInset, borderWidth: 1, borderColor: Colors.border2,
    alignItems: 'center', justifyContent: 'center',
  },
  qtyBtnText: { color: Colors.textSecondary, fontSize: 16, lineHeight: 20 },
  qtyValue: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textPrimary, minWidth: 22, textAlign: 'center' },
  divider: { height: 1, backgroundColor: Colors.border },
  pill: {
    borderRadius: Radii.full,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    alignItems: 'center',
  },
  pillText: { fontSize: FontSize.md, fontWeight: '700', letterSpacing: 0.5 },
});
