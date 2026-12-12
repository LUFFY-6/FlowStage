import type { CSSProperties, ReactNode } from "react";

export interface SoftAuroraProps {
  speed?: number;
  scale?: number;
  brightness?: number;
  color1?: string;
  color2?: string;
  noiseFrequency?: number;
  noiseAmplitude?: number;
  bandHeight?: number;
  bandSpread?: number;
  octaveDecay?: number;
  layerOffset?: number;
  colorSpeed?: number;
  spectrum?: number;
  tilt?: number;
  enableMouseInteraction?: boolean;
  mouseInfluence?: number;
  clickPulse?: boolean;
  className?: string;
  style?: CSSProperties;
}

export default function SoftAurora(props: SoftAuroraProps): ReactNode;
