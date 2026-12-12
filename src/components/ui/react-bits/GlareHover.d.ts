import type { CSSProperties, ReactNode } from "react";

export interface GlareHoverProps {
  width?: string;
  height?: string;
  background?: string;
  borderRadius?: string;
  borderColor?: string;
  children?: ReactNode;
  glareColor?: string;
  glareOpacity?: number;
  glareAngle?: number;
  glareSize?: number;
  softness?: number;
  variant?: "streak" | "twin" | "sheen";
  blendMode?: string;
  rimGlint?: boolean;
  mode?: "hover" | "follow" | "click" | "loop";
  transitionDuration?: number;
  interval?: number;
  playOnce?: boolean;
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
}

export default function GlareHover(props: GlareHoverProps): ReactNode;
