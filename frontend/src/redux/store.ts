import { configureStore } from '@reduxjs/toolkit';
import uiReducer from './uiSlice';
import interactionReducer from './interactionSlice';
import chatReducer from './chatSlice';
import historyReducer from './historySlice';

export const store = configureStore({
  reducer: {
    ui: uiReducer,
    interaction: interactionReducer,
    chat: chatReducer,
    history: historyReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export type AppStore = typeof store;
