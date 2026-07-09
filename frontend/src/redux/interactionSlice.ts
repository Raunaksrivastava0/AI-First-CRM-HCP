import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export interface InteractionData {
  doctor_name: string;
  hospital: string;
  specialization: string;
  interaction_date: string;
  interaction_type: string;
  products: string[];
  summary: string;
  notes: string;
  outcome: string;
  sentiment: string;
  follow_up_date: string | null;
}

interface InteractionState {
  currentInteraction: InteractionData;
  loading: boolean;
  error: string | null;
}

const initialInteraction: InteractionData = {
  doctor_name: '',
  hospital: '',
  specialization: '',
  interaction_date: new Date().toISOString().split('T')[0],
  interaction_type: 'In-person',
  products: [],
  summary: '',
  notes: '',
  outcome: '',
  sentiment: 'Neutral',
  follow_up_date: null,
};

const initialState: InteractionState = {
  currentInteraction: initialInteraction,
  loading: false,
  error: null,
};

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    setCurrentInteraction: (state, action: PayloadAction<Partial<InteractionData>>) => {
      state.currentInteraction = { ...state.currentInteraction, ...action.payload };
    },
    updateInteractionField: (
      state,
      action: PayloadAction<{ field: keyof InteractionData; value: any }>
    ) => {
      const { field, value } = action.payload;
      if (field === 'products' && typeof value === 'string') {
        state.currentInteraction.products = value.split(',').map((p) => p.trim()).filter(Boolean);
      } else {
        (state.currentInteraction as any)[field] = value;
      }
    },
    resetCurrentInteraction: (state) => {
      state.currentInteraction = {
        ...initialInteraction,
        interaction_date: new Date().toISOString().split('T')[0],
      };
      state.error = null;
    },
    setInteractionLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setInteractionError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const {
  setCurrentInteraction,
  updateInteractionField,
  resetCurrentInteraction,
  setInteractionLoading,
  setInteractionError,
} = interactionSlice.actions;

export default interactionSlice.reducer;
