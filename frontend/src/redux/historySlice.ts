import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { InteractionData } from './interactionSlice';

export interface SavedInteraction extends InteractionData {
  id: number;
  created_at: string;
  updated_at: string;
}

export interface Followup {
  id: number;
  doctor_name: string;
  hospital: string;
  follow_up_date: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  reason: string;
}

export interface SentimentTrendItem {
  date: string;
  sentiment: string;
}

export interface DoctorInsight {
  doctor_name: string;
  summary: string;
  sentiment_trend: SentimentTrendItem[];
  overall_sentiment: string;
  frequently_discussed_products: string[];
  common_objections: string[];
  next_recommended_action: string;
}

interface HistoryFilters {
  doctor_name: string;
  hospital: string;
}

interface HistoryState {
  interactions: SavedInteraction[];
  followups: Followup[];
  currentInsight: DoctorInsight | null;
  filters: HistoryFilters;
  searchQuery: string;
  loading: boolean;
  selectedInteraction: SavedInteraction | null;
}

const initialState: HistoryState = {
  interactions: [],
  followups: [],
  currentInsight: null,
  filters: {
    doctor_name: '',
    hospital: '',
  },
  searchQuery: '',
  loading: false,
  selectedInteraction: null,
};

const historySlice = createSlice({
  name: 'history',
  initialState,
  reducers: {
    setInteractions: (state, action: PayloadAction<SavedInteraction[]>) => {
      state.interactions = action.payload;
    },
    addInteractionToHistory: (state, action: PayloadAction<SavedInteraction>) => {
      state.interactions.unshift(action.payload);
    },
    updateInteractionInHistory: (state, action: PayloadAction<SavedInteraction>) => {
      state.interactions = state.interactions.map((item) =>
        item.id === action.payload.id ? action.payload : item
      );
      if (state.selectedInteraction && state.selectedInteraction.id === action.payload.id) {
        state.selectedInteraction = action.payload;
      }
    },
    deleteInteractionFromHistory: (state, action: PayloadAction<number>) => {
      state.interactions = state.interactions.filter((item) => item.id !== action.payload);
    },
    setFollowups: (state, action: PayloadAction<Followup[]>) => {
      state.followups = action.payload;
    },
    setCurrentInsight: (state, action: PayloadAction<DoctorInsight | null>) => {
      state.currentInsight = action.payload;
    },
    setFilters: (state, action: PayloadAction<Partial<HistoryFilters>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    setHistoryLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setSelectedInteraction: (state, action: PayloadAction<SavedInteraction | null>) => {
      state.selectedInteraction = action.payload;
    },
  },
});

export const {
  setInteractions,
  addInteractionToHistory,
  updateInteractionInHistory,
  deleteInteractionFromHistory,
  setFollowups,
  setCurrentInsight,
  setFilters,
  setSearchQuery,
  setHistoryLoading,
  setSelectedInteraction,
} = historySlice.actions;

export default historySlice.reducer;
