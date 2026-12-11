import { create } from 'zustand';

interface ReaderChromeState {
  /** When true the phone reader keeps the nav/tabs pinned out of view. */
  locked: boolean;
  setLocked: (locked: boolean) => void;
  toggleLocked: () => void;
  reset: () => void;
}

/**
 * SiteNav owns the scroll-driven hide/show behaviour; the reader owns the
 * lock control. A tiny shared store is the cleanest way for the two to agree
 * without threading a prop through the whole app shell.
 */
export const useReaderChromeStore = create<ReaderChromeState>(set => ({
  locked: false,
  setLocked: locked => set({ locked }),
  toggleLocked: () => set(state => ({ locked: !state.locked })),
  reset: () => set({ locked: false }),
}));
