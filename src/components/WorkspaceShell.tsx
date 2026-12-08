import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import {
  formatReadableDate,
  getHolidayStatus,
  getLiveBellState,
} from '../lib/bellAndCalendar';
import type { PortalSession, SchoolConfig } from '../types/school';
import { SoftwareInstallControl } from './SoftwareInstallControl';

const CREST_IMG = '/src/assets/images/edusync_crest_1796747939800.jpg';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

interface WorkspaceShellProps {
  schoolConfig: SchoolConfig;
  session: PortalSession;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  selectedDate: string;
  onChangeDate: (dateStr: string) => void;
  onLogoutPortal: () => void;
  toastMessage: string | null;
  children: React.ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  schoolConfig,
  session,
  navItems,
  activeTab,
  onSelectTab,
  selectedDate,
  onChangeDate,
  onLogoutPortal,
  toastMessage,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [crestFailed, setCrestFailed] = useState(false);

  const holiday = getHolidayStatus(selectedDate);
  const liveBell = getLiveBellState(selectedDate);
  const activeNavLabel = navItems.find((n) => n.id === activeTab)?.label || 'Overview';

  const roleHeading =
    session.role === 'principal'
      ? 'Principal Domain'
      : session.role === 'teacher'
      ? `Teacher · ${session.sectionId}`
      : `Student · ${session.sectionId}`;

  return (
    <div className="min-h-screen bg-[#F8F6EE] text-[#2E3A2F] flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#2E3A2F] text-[#F8F6EE] border-r border-[#232D24] z-30">
        <div className="p-5 flex items-center gap-3 border-b border-[#F8F6EE]/10">
          <div className="w-9 h-9 rounded-md overflow-hidden bg-[#F8F6EE] shrink-0 flex items-center justify-center">
            {!crestFailed ? (
              <img
                src={CREST_IMG}
                alt="EduSync Crest"
                referrerPolicy="no-referrer"
                onError={() => setCrestFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <BookOpen className="w-4 h-4 text-[#2E3A2F]" />
            )}
          </div>
          <div className="min-w-0">
            <div className="font-editorial text-lg font-semibold leading-tight text-[#F8F6EE] truncate">
              EduSync
            </div>
            <div className="text-[11px] text-[#D9C9B2] truncate">{schoolConfig.schoolName}</div>
          </div>
        </div>

        <div className="px-5 py-4 border-b border-[#F8F6EE]/10">
          <div className="text-xs text-[#D9C9B2]">{roleHeading}</div>
          <div className="text-sm font-semibold text-[#F8F6EE] truncate mt-0.5">
            {session.displayName}
          </div>
          <div className="text-[11px] font-mono text-[#D9C9B2]/80 mt-0.5">{session.portalId}</div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#6B7F5B]/30 text-[#F8F6EE]'
                    : 'text-[#D9C9B2] hover:bg-[#F8F6EE]/8 hover:text-[#F8F6EE]'
                }`}
              >
                <span className={isActive ? 'text-[#F8F6EE]' : 'text-[#D9C9B2]/80'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#F8F6EE]/10 space-y-3">
          <div>
            <label
              htmlFor="sidebar-date-picker"
              className="block text-[11px] text-[#D9C9B2] mb-1.5"
            >
              Active School Date
            </label>
            <input
              id="sidebar-date-picker"
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && onChangeDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#243025] border border-[#F8F6EE]/15 rounded text-[#F8F6EE]"
            />
          </div>

          <SoftwareInstallControl variant="sidebar" />

          <button
            type="button"
            onClick={onLogoutPortal}
            className="w-full py-2 px-3 rounded-md border border-[#F8F6EE]/20 text-xs font-medium text-[#F8F6EE] hover:bg-[#F8F6EE]/10 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Switch Portal User</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2E3A2F]/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#2E3A2F] text-[#F8F6EE] flex flex-col h-full z-10">
            <div className="p-4 flex items-center justify-between border-b border-[#F8F6EE]/10">
              <span className="font-editorial text-lg font-semibold">EduSync</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-[#D9C9B2] hover:text-[#F8F6EE] cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-4 py-3 border-b border-[#F8F6EE]/10">
              <div className="text-xs text-[#D9C9B2]">{roleHeading}</div>
              <div className="text-sm font-semibold">{session.displayName}</div>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium whitespace-nowrap cursor-pointer ${
                    item.id === activeTab
                      ? 'bg-[#6B7F5B]/30 text-[#F8F6EE]'
                      : 'text-[#D9C9B2] hover:bg-[#F8F6EE]/10'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-[#F8F6EE]/10 space-y-3">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && onChangeDate(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#243025] border border-[#F8F6EE]/15 rounded text-[#F8F6EE]"
              />
              <SoftwareInstallControl variant="sidebar" />
              <button
                type="button"
                onClick={onLogoutPortal}
                className="w-full py-2 px-3 rounded-md border border-[#F8F6EE]/20 text-xs font-medium text-[#F8F6EE] flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Switch Portal User</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Clean Top Bar Contract: Breadcrumb left, date & live bell status right */}
        <header className="sticky top-0 z-20 bg-[#F8F6EE]/95 backdrop-blur-sm border-b border-[#D9C9B2] px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#2E3A2F] hover:bg-[#EFECE2] rounded-md cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#5C665B] hidden sm:inline whitespace-nowrap shrink-0">
                {roleHeading}
              </span>
              <span className="text-[#D9C9B2] hidden sm:inline">/</span>
              <span className="font-semibold text-[#2E3A2F] truncate">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-5 text-xs shrink-0">
            <div className="hidden md:flex items-center gap-2 text-[#5C665B] whitespace-nowrap">
              <Calendar className="w-3.5 h-3.5 text-[#6B7F5B]" />
              <span>{formatReadableDate(selectedDate)}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  holiday.isHoliday
                    ? 'font-medium text-[#C96F4F]'
                    : 'font-mono text-[#2E3A2F] tabular-nums'
                }
              >
                {holiday.isHoliday ? holiday.reason : liveBell.label}
              </span>
            </div>

            <button
              type="button"
              onClick={onLogoutPortal}
              className="px-3.5 py-1.5 text-xs font-medium text-[#2E3A2F] border border-[#D9C9B2] bg-[#FDFCF8] rounded-md hover:bg-[#EFECE2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Global Save Toast */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-40 max-w-sm bg-[#2E3A2F] text-[#F8F6EE] px-4 py-3 rounded-md shadow-lg border border-[#6B7F5B]/40 flex items-center gap-2.5 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-[#D9C9B2] shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-8 max-w-[1380px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
