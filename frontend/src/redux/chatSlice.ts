import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { InteractionData } from './interactionSlice';

export interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

interface ChatState {
  messages: ChatMessage[];
  loading: boolean;
  sessionId: string;
  extractedData: Partial<InteractionData> | null;
}

const generateSessionId = () => Math.random().toString(36).substring(2, 15);

const initialState: ChatState = {
  messages: [
    {
      sender: 'ai',
      text: "Hello! I am your AI Assistant. Describe your meeting with the healthcare professional, and I'll extract all details and log it for you.",
      timestamp: new Date().toISOString(),
    },
  ],
  loading: false,
  sessionId: generateSessionId(),
  extractedData: null,
};

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    addMessage: (state, action: PayloadAction<ChatMessage>) => {
      state.messages.push(action.payload);
    },
    setChatLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setExtractedData: (state, action: PayloadAction<Partial<InteractionData> | null>) => {
      state.extractedData = action.payload;
    },
    clearChat: (state) => {
      state.messages = [
        {
          sender: 'ai',
          text: "Hello! I am your AI Assistant. Describe your meeting with the healthcare professional, and I'll extract all details and log it for you.",
          timestamp: new Date().toISOString(),
        },
      ];
      state.extractedData = null;
      state.sessionId = generateSessionId();
      state.loading = false;
    },
  },
});

export const { addMessage, setChatLoading, setExtractedData, clearChat } = chatSlice.actions;
export default chatSlice.reducer;
