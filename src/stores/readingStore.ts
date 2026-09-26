import { create } from 'zustand';
import type { BibleLocation, ReaderTab } from '../types/bible';

interface ReadingState {
  activeLocation: BibleLocation;
  activeTabId: string;
  tabs: ReaderTab[];
  setActiveLocation: (location: BibleLocation) => void;
  setTabs: (tabs: ReaderTab[], activeTabId: string) => void;
}

const initialTab: ReaderTab = {
  id: 'tab-1',
  bookValue: 'Gen',
  chapter: 1,
  verse: 1,
  version: 'kjv',
};

export const useReadingStore = create<ReadingState>(set => ({
  activeLocation: initialTab,
  activeTabId: initialTab.id,
  tabs: [initialTab],
  setActiveLocation: location => set({ activeLocation: location }),
  setTabs: (tabs, activeTabId) => {
    const active = tabs.find(tab => tab.id === activeTabId) || tabs[0] || initialTab;
    set({ tabs, activeTabId: active.id, activeLocation: active });
  },
}));
