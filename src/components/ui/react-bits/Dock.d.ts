import type { CSSProperties, ReactNode } from "react";

export interface DockMenuRow {
  label?: string;
  icon?: ReactNode;
  shortcut?: string;
  checked?: boolean;
  disabled?: boolean;
  separator?: boolean;
  items?: DockMenuRow[];
  onClick?: () => void;
}

export interface DockItem {
  icon?: ReactNode;
  label?: string;
  onClick?: () => void;
  active?: boolean;
  badge?: string | number | boolean;
  separator?: boolean;
  menu?: DockMenuRow[];
  className?: string;
}

export interface DockProps {
  items: DockItem[];
  position?: "bottom" | "top" | "left" | "right";
  theme?: "dark" | "light";
  baseItemSize?: number;
  magnification?: number;
  distance?: number;
  panelHeight?: number;
  gap?: number;
  roundness?: number;
  spring?: { mass?: number; stiffness?: number; damping?: number };
  bounce?: boolean;
  autoHide?: boolean;
  tiles?: boolean;
  showLabels?: boolean;
  showIndicators?: boolean;
  showBadges?: boolean;
  badgeColor?: string;
  accentColor?: string;
  className?: string;
  style?: CSSProperties;
}

export default function Dock(props: DockProps): ReactNode;
