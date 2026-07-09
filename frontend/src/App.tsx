import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './redux/store';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import LogInteraction from './pages/LogInteraction';
import InteractionHistory from './pages/InteractionHistory';
import AgentChat from './pages/AgentChat';
import Settings from './pages/Settings';

export const App: React.FC = () => {
  return (
    <Provider store={store}>
      <Router>
        <DashboardLayout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/log" element={<LogInteraction />} />
            <Route path="/history" element={<InteractionHistory />} />
            <Route path="/assistant" element={<AgentChat />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </DashboardLayout>
      </Router>
    </Provider>
  );
};

export default App;
