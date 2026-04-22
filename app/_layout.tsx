import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ShipProvider, useShip } from '../utils/ShipContext';
import { Colors, FontSize, Spacing } from '../utils/theme';

function HeaderStats() {
  const { stats } = useShip();
  return (
    <View style={styles.headerStats}>
      <View style={styles.statPill}>
        <Text style={[styles.statVal, { color: Colors.orange }]}>{stats.totalMass}t</Text>
        <Text style={styles.statLbl}>mass</Text>
      </View>
      <View style={styles.statPill}>
        <Text style={[styles.statVal, { color: Colors.yellow }]}>{stats.totalThrust}</Text>
        <Text style={styles.statLbl}>thrust</Text>
      </View>
      <View style={styles.statPill}>
        <Text style={[styles.statVal, { color: Colors.red }]}>{stats.nonIonRocketCount}</Text>
        <Text style={styles.statLbl}>rockets</Text>
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ShipProvider>
        <Tabs
          screenOptions={{
            headerStyle: { backgroundColor: Colors.bgPanel },
            headerTintColor: Colors.textPrimary,
            tabBarStyle: { backgroundColor: Colors.bgPanel, borderTopColor: Colors.border },
            tabBarActiveTintColor: Colors.blue,
            tabBarInactiveTintColor: Colors.textMuted,
            tabBarLabelStyle: { fontSize: 10, letterSpacing: 0.5 },
          }}
        >
          <Tabs.Screen
            name="builder"
            options={{
              headerTitle: () => (
                <View style={styles.headerRow}>
                  <Text style={styles.headerTitle}>🛸 Ship Builder</Text>
                  <HeaderStats />
                </View>
              ),
              tabBarLabel: 'Builder',
              tabBarIcon: ({ color, size }) => <Ionicons name="construct-outline" size={size} color={color} />,
            }}
          />
          <Tabs.Screen
            name="planner"
            options={{
              headerTitle: () => (
                <View style={styles.headerRow}>
                  <Text style={styles.headerTitle}>🗺 Mission Planner</Text>
                  <HeaderStats />
                </View>
              ),
              tabBarLabel: 'Planner',
              tabBarIcon: ({ color, size }) => <Ionicons name="planet-outline" size={size} color={color} />,
            }}
          />
          <Tabs.Screen
            name="index"
            options={{ tabBarButton: () => null, tabBarStyle: { display: 'none' } }}
          />
        </Tabs>
      </ShipProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', flex: 1, paddingRight: Spacing.lg,
  },
  headerTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.textPrimary, letterSpacing: 0.3 },
  headerStats: { flexDirection: 'row', gap: Spacing.md },
  statPill: { alignItems: 'center' },
  statVal: { fontSize: FontSize.md, fontWeight: '700', lineHeight: 16 },
  statLbl: { fontSize: 9, color: Colors.textMuted, letterSpacing: 0.8 },
});
