import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from '../redux/store';
import { toggleSidebar } from '../redux/uiSlice';
import { 
  Activity, 
  Clipboard, 
  Calendar, 
  Settings, 
  Brain, 
  Menu, 
  X,
  Stethoscope
} from 'lucide-react';

interface SidebarItem {
  name: string;
  path: string;
  icon: React.ReactNode;
}

export const Sidebar: React.FC = () => {
  const sidebarOpen = useSelector((state: RootState) => state.ui.sidebarOpen);
  const dispatch = useDispatch();

  const menuItems: SidebarItem[] = [
    {
      name: 'Dashboard',
      path: '/',
      icon: <Activity className="w-5 h-5" />,
    },
    {
      name: 'Log Interaction',
      path: '/log',
      icon: <Clipboard className="w-5 h-5" />,
    },
    {
      name: 'Interaction History',
      path: '/history',
      icon: <Calendar className="w-5 h-5" />,
    },
    {
      name: 'AI Assistant',
      path: '/assistant',
      icon: <Brain className="w-5 h-5" />,
    },
    {
      name: 'Settings',
      path: '/settings',
      icon: <Settings className="w-5 h-5" />,
    },
  ];

  return (
    <>
      {/* Mobile Menu Toggle Button */}
      <button
        onClick={() => dispatch(toggleSidebar())}
        className="fixed top-4 left-4 z-40 p-2 bg-white rounded-lg border border-border-subtle shadow-sm md:hidden text-txt-primary cursor-pointer hover:bg-brand-extra-light transition-colors"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Sidebar Wrapper */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-30 flex flex-col w-64 bg-white border-r border-border-subtle transition-transform duration-300 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between h-20 px-6 border-b border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-brand-primary text-white">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-base font-bold text-txt-primary tracking-tight">ClinicalFlow</h1>
              <p className="text-xxs font-medium text-brand-primary uppercase tracking-wider">HCP Portal</p>
            </div>
          </div>
          <button
            onClick={() => dispatch(toggleSidebar())}
            className="p-1 rounded-lg hover:bg-bg-secondary text-txt-muted md:hidden cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Links */}
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {menuItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-brand-extra-light text-brand-primary'
                    : 'text-txt-secondary hover:bg-bg-main hover:text-txt-primary'
                }`
              }
            >
              {item.icon}
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>

        {/* Agent Badge/Footer */}
        <div className="p-4 mx-4 mb-6 rounded-2xl bg-bg-main border border-border-subtle">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-brand-light text-brand-primary">
              <Brain className="w-4.5 h-4.5" />
            </div>
            <div>
              <p className="text-xs font-bold text-txt-primary">LangGraph Agent</p>
              <p className="text-xxs font-medium text-txt-muted">V1.0 Active</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
