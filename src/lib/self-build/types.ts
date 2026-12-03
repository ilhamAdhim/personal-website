export type CursorState =
  | "idle"
  | "tracing"
  | "typing"
  | "painting"
  | "swarming";

export type CursorKind = "builder" | "swarm";

export interface VirtualCursor {
  id: string;
  label: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  state: CursorState;
  scale: number;
  opacity: number;
  kind: CursorKind;
  /** Spring constants; builders get snappier values while working. */
  stiffness: number;
  damping: number;
  /** Task currently owning this cursor, or null when free. */
  taskId: number | null;
  /** Idle anchor as a fraction of the viewport (0..1), so resizes keep it on an edge. */
  anchorU: number;
  anchorV: number;
  /** Random phase for idle drift. */
  seed: number;
  /** performance.now() of the last "click" tap, for the ripple ring. */
  tapAt: number;
  /** Index into the swarm target list, or -1 when not part of the formation. */
  swarmIndex: number;
  /** Swarm cursors stream in: they stay parked until this time. */
  activateAt: number;
}

export type BuildMode = "wireframe" | "typewriter" | "paint-fill" | "fade-snap";

export interface PrimitiveRegistration {
  el: HTMLElement;
  mode: BuildMode;
  /** Milliseconds after the section is triggered. */
  delay: number;
  /** Registration order, used as a tie-breaker when delays are equal. */
  order: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface ViewportProfile {
  isMobile: boolean;
  builderCount: number;
  swarmMin: number;
  swarmMax: number;
  sampleStep: number;
  showTags: boolean;
}

/** One character box, relative to the element's top-left corner. */
export interface CharBox {
  right: number;
  line: number;
}

export interface LineBox {
  top: number;
  bottom: number;
}

export interface TypewriterLayout {
  width: number;
  height: number;
  chars: CharBox[];
  lines: LineBox[];
}

export interface BuildTask {
  id: number;
  reg: PrimitiveRegistration;
  /** When cursors are assigned and start travelling. */
  startAt: number;
  /** When the visible work (trace, type, paint, tap) begins. */
  workStart: number;
  cursorIds: string[];
  assigned: boolean;
  revealed: boolean;
  done: boolean;
  /** Typewriter only. */
  layout: TypewriterLayout | null;
  rate: number;
  /** Wireframe overlay opacity, 0..1. */
  overlayAlpha: number;
  /** Last measured rect in viewport coordinates. */
  rect: DOMRect | null;
}

export interface SwarmSource {
  el: HTMLElement;
  /** Target points relative to the element's top-left corner, in CSS px. */
  points: Point[];
}
