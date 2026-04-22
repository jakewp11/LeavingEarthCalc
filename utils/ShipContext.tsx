import React, { createContext, useContext, useReducer, useMemo } from 'react';
import { type ShipEntry } from '../utils/shipCalc';
import { calcShipStats } from '../utils/shipCalc';

interface ShipState {
  components: ShipEntry[];
}

type ShipAction =
  | { type: 'ADD_COMPONENT';    componentId: string }
  | { type: 'REMOVE_COMPONENT'; componentId: string }
  | { type: 'SET_QTY';          componentId: string; qty: number }
  | { type: 'CLEAR_SHIP' };

function shipReducer(state: ShipState, action: ShipAction): ShipState {
  switch (action.type) {
    case 'ADD_COMPONENT': {
      const existing = state.components.find(c => c.componentId === action.componentId);
      if (existing) {
        return {
          ...state,
          components: state.components.map(c =>
            c.componentId === action.componentId ? { ...c, qty: c.qty + 1 } : c
          ),
        };
      }
      return { ...state, components: [...state.components, { componentId: action.componentId, qty: 1 }] };
    }
    case 'REMOVE_COMPONENT':
      return { ...state, components: state.components.filter(c => c.componentId !== action.componentId) };
    case 'SET_QTY': {
      if (action.qty <= 0) {
        return { ...state, components: state.components.filter(c => c.componentId !== action.componentId) };
      }
      return {
        ...state,
        components: state.components.map(c =>
          c.componentId === action.componentId ? { ...c, qty: action.qty } : c
        ),
      };
    }
    case 'CLEAR_SHIP':
      return { components: [] };
    default:
      return state;
  }
}

interface ShipContextValue {
  components: ShipEntry[];
  stats: ReturnType<typeof calcShipStats>;
  addComponent:    (id: string) => void;
  removeComponent: (id: string) => void;
  setQty:          (id: string, qty: number) => void;
  clearShip:       () => void;
}

const ShipContext = createContext<ShipContextValue | null>(null);

export function ShipProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(shipReducer, { components: [] });
  const stats = useMemo(() => calcShipStats(state.components), [state.components]);

  const value: ShipContextValue = {
    components: state.components,
    stats,
    addComponent:    (id) => dispatch({ type: 'ADD_COMPONENT', componentId: id }),
    removeComponent: (id) => dispatch({ type: 'REMOVE_COMPONENT', componentId: id }),
    setQty:          (id, qty) => dispatch({ type: 'SET_QTY', componentId: id, qty }),
    clearShip:       () => dispatch({ type: 'CLEAR_SHIP' }),
  };

  return <ShipContext.Provider value={value}>{children}</ShipContext.Provider>;
}

export function useShip() {
  const ctx = useContext(ShipContext);
  if (!ctx) throw new Error('useShip must be used within ShipProvider');
  return ctx;
}
