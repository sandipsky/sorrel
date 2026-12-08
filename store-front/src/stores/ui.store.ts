import { create } from 'zustand';

/** The site-wide overlays. Only one is open at a time. Page-level drawers and modals keep their own state. */
export type IOverlay = 'cart' | 'menu' | 'search';

export interface IToastAction {
  label: string;
  /** An app path: rendered as a router link. */
  href?: string;
  onClick?: () => void;
}

export interface IToast {
  id: number;
  message: string;
  action?: IToastAction;
  /** ms before it leaves. Default 3200, as in the mockup. */
  duration?: number;
}

interface IUIState {
  overlay: IOverlay | null;
  open: (overlay: IOverlay) => void;
  close: () => void;
  toasts: IToast[];
  toast: (toast: Omit<IToast, 'id'>) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

/** Which overlay is open, and the toast queue (plan §6.1). Select single values: useUI((s) => s.overlay). */
export const useUI = create<IUIState>()((set) => ({
  overlay: null,
  open: (overlay) => set({ overlay }),
  close: () => set({ overlay: null }),
  toasts: [],
  toast: (toast) => set((s) => ({ toasts: [...s.toasts.slice(-2), { ...toast, id: nextId++ }] })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** Shows a short message in the toast region. Callable from anywhere, including mutation callbacks. */
export const toast = (message: string, options: Omit<IToast, 'id' | 'message'> = {}) =>
  useUI.getState().toast({ message, ...options });

/** Opens the bag drawer: what every "Add to bag" does once the server has the line. */
export const openCart = () => useUI.getState().open('cart');
