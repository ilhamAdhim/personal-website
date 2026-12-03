/**
 * Six small hairline illustrations, one per claim in the About paragraph.
 * Each is plain SVG with data-* hooks; AboutSection animates them on scroll.
 * Colors come from the theme tokens, so they follow day and night.
 */

const INK = "var(--color-ink)";
const MUTED = "var(--color-ink-muted)";
const SELECT = "var(--color-select)";
const FRAME = "var(--color-frame)";
const PANEL = "var(--color-panel)";
const CREASE = "var(--crease)";

const base = {
  viewBox: "0 0 400 300",
  fill: "none",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: "h-full w-full",
  "aria-hidden": true,
};

const Arrow = ({ id }: { id: string }) => (
  <path
    data-v={id}
    d="M0 0 L0 16.5 L4.4 12.6 L7.3 19 L10.1 17.8 L7.3 11.6 L12.8 11.6 Z"
    style={{ fill: SELECT, stroke: "#fff" }}
    strokeWidth={1.2}
  />
);

/** 1. The part people touch: a cursor taps a button and it answers. */
export const TouchVignette = () => (
  <svg {...base}>
    <rect
      x={130}
      y={22}
      width={140}
      height={256}
      rx={22}
      style={{ stroke: INK, fill: FRAME }}
      strokeWidth={1.3}
    />
    <line
      x1={182}
      y1={36}
      x2={218}
      y2={36}
      style={{ stroke: CREASE }}
      strokeWidth={3}
    />
    <rect
      x={146}
      y={56}
      width={108}
      height={64}
      rx={8}
      style={{ fill: PANEL, stroke: CREASE }}
    />
    <line
      x1={146}
      y1={136}
      x2={240}
      y2={136}
      style={{ stroke: CREASE }}
      strokeWidth={6}
    />
    <line
      x1={146}
      y1={152}
      x2={214}
      y2={152}
      style={{ stroke: CREASE }}
      strokeWidth={6}
    />
    <g data-v="touch-button">
      <rect
        x={146}
        y={214}
        width={108}
        height={36}
        rx={10}
        style={{ fill: SELECT }}
      />
      <path
        data-v="touch-label"
        d="M176 232 L224 232"
        stroke="#fff"
        strokeWidth={4}
      />
      <path
        data-v="touch-check"
        d="M190 232 L197 239 L211 225"
        stroke="#fff"
        strokeWidth={3.5}
        style={{ opacity: 0 }}
      />
    </g>
    <circle
      data-v="touch-ripple"
      cx={200}
      cy={232}
      r={12}
      style={{ stroke: SELECT, opacity: 0 }}
      strokeWidth={2}
    />
    <g data-v="touch-cursor" transform="translate(320 270)">
      <Arrow id="touch-arrow" />
    </g>
  </svg>
);

/** 2. Pixel-level detail: a button 1px off the grid gets nudged into place. */
export const PixelVignette = () => {
  const cells = [];
  for (let x = 40; x <= 360; x += 20)
    cells.push(<line key={`x${x}`} x1={x} y1={40} x2={x} y2={260} />);
  for (let y = 40; y <= 260; y += 20)
    cells.push(<line key={`y${y}`} x1={40} y1={y} x2={360} y2={y} />);
  return (
    <svg {...base}>
      <g style={{ stroke: CREASE, opacity: 0.45 }} strokeWidth={0.6}>
        {cells}
      </g>
      <line
        x1={100}
        y1={40}
        x2={100}
        y2={260}
        style={{ stroke: SELECT }}
        strokeDasharray="4 4"
      />
      <g data-v="pixel-box" transform="translate(6 0)">
        <rect
          x={140}
          y={120}
          width={140}
          height={60}
          rx={6}
          style={{ fill: FRAME, stroke: "#E5484D" }}
          strokeWidth={1.6}
          data-v="pixel-rect"
        />
        <line
          x1={170}
          y1={150}
          x2={250}
          y2={150}
          style={{ stroke: MUTED }}
          strokeWidth={5}
        />
      </g>
      <g data-v="pixel-redline" style={{ opacity: 0 }}>
        <line
          x1={100}
          y1={196}
          x2={140}
          y2={196}
          style={{ stroke: "#E5484D" }}
          strokeWidth={1.2}
        />
        <line
          x1={100}
          y1={190}
          x2={100}
          y2={202}
          style={{ stroke: "#E5484D" }}
          strokeWidth={1.2}
        />
        <line
          x1={140}
          y1={190}
          x2={140}
          y2={202}
          style={{ stroke: "#E5484D" }}
          strokeWidth={1.2}
        />
        <rect
          x={104}
          y={206}
          width={32}
          height={18}
          rx={4}
          style={{ fill: "#E5484D" }}
        />
        <text
          x={120}
          y={219}
          textAnchor="middle"
          fontSize={11}
          fontWeight={700}
          fill="#fff"
        >
          8px
        </text>
      </g>
      <g data-v="pixel-cursor" transform="translate(300 220)">
        <Arrow id="pixel-arrow" />
      </g>
    </svg>
  );
};

/** 3. Motion that explains: an ease-out curve drives a toggle. */
export const MotionVignette = () => (
  <svg {...base}>
    <line x1={40} y1={240} x2={200} y2={240} style={{ stroke: CREASE }} />
    <line x1={40} y1={240} x2={40} y2={80} style={{ stroke: CREASE }} />
    <path
      data-v="motion-curve"
      d="M40 240 C75 80 98 80 200 80"
      pathLength={1}
      strokeDasharray="1 1"
      style={{ stroke: SELECT, strokeDashoffset: 1 }}
      strokeWidth={2}
    />
    <circle
      data-v="motion-dot"
      cx={40}
      cy={240}
      r={5}
      style={{ fill: SELECT }}
    />
    <text x={40} y={262} fontSize={11} style={{ fill: MUTED }}>
      ease-out, 240ms
    </text>
    <rect
      x={236}
      y={134}
      width={124}
      height={56}
      rx={28}
      data-v="motion-track"
      style={{ fill: PANEL, stroke: CREASE }}
    />
    <circle
      data-v="motion-knob"
      cx={264}
      cy={162}
      r={22}
      style={{ fill: FRAME, stroke: INK }}
      strokeWidth={1.3}
    />
  </svg>
);

/** 4. Performance budgets: three metrics fill up and stop under their line. */
export const BudgetVignette = () => (
  <svg {...base}>
    {[
      { y: 70, label: "JS", w: 0.62 },
      { y: 140, label: "LCP", w: 0.56 },
      { y: 210, label: "CLS", w: 0.3 },
    ].map((bar) => (
      <g key={bar.label}>
        <text
          x={40}
          y={bar.y + 4}
          fontSize={13}
          fontWeight={700}
          style={{ fill: INK }}
        >
          {bar.label}
        </text>
        <rect
          x={90}
          y={bar.y - 12}
          width={250}
          height={24}
          rx={6}
          style={{ fill: PANEL }}
        />
        <rect
          data-v="budget-bar"
          data-w={bar.w}
          x={90}
          y={bar.y - 12}
          width={0}
          height={24}
          rx={6}
          style={{ fill: SELECT }}
        />
        <line
          x1={90 + 250 * 0.8}
          y1={bar.y - 20}
          x2={90 + 250 * 0.8}
          y2={bar.y + 20}
          stroke="#E5484D"
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
        <path
          data-v="budget-check"
          d={`M350 ${bar.y} l6 6 l12 -12`}
          style={{ stroke: "#30A46C", opacity: 0 }}
          strokeWidth={3}
        />
      </g>
    ))}
    <text x={290} y={262} fontSize={11} textAnchor="middle" fill="#E5484D">
      budget
    </text>
  </svg>
);

/** 5. The stack: three keycaps drop in. */
export const StackVignette = ({ names }: { names: string[] }) => (
  <svg {...base}>
    {names.map((name, i) => (
      <g key={name} transform={`translate(${40 + i * 112} 110)`}>
        <g data-v="stack-key">
          <rect
            x={0}
            y={10}
            width={96}
            height={80}
            rx={14}
            style={{ fill: CREASE, opacity: 0.5 }}
          />
          <rect
            x={0}
            y={0}
            width={96}
            height={80}
            rx={14}
            style={{ fill: i === 0 ? SELECT : FRAME, stroke: INK }}
            strokeWidth={1.3}
          />
          <text
            x={48}
            y={46}
            textAnchor="middle"
            fontSize={14}
            fontWeight={700}
            style={{ fill: i === 0 ? "#fff" : INK }}
          >
            {name}
          </text>
        </g>
      </g>
    ))}
  </svg>
);

/** 6. Between design and engineering: a split view, with me on the divider. */
export const BetweenVignette = ({ me }: { me: string }) => (
  <svg {...base}>
    <rect
      x={30}
      y={40}
      width={340}
      height={220}
      rx={12}
      style={{ fill: FRAME, stroke: INK }}
      strokeWidth={1.3}
    />
    <rect
      x={56}
      y={74}
      width={90}
      height={60}
      rx={6}
      style={{ fill: PANEL, stroke: CREASE }}
    />
    <circle
      cx={170}
      cy={104}
      r={18}
      style={{ stroke: SELECT }}
      strokeWidth={1.5}
    />
    <rect
      x={56}
      y={150}
      width={130}
      height={14}
      rx={7}
      style={{ fill: CREASE }}
    />
    <rect
      x={56}
      y={176}
      width={90}
      height={14}
      rx={7}
      style={{ fill: CREASE, opacity: 0.6 }}
    />
    {[80, 102, 124, 146, 168, 190].map((y, i) => (
      <line
        key={y}
        x1={226 + (i % 3) * 12}
        y1={y}
        x2={226 + (i % 3) * 12 + 60 + ((i * 17) % 50)}
        y2={y}
        style={{ stroke: i % 2 ? MUTED : SELECT }}
        strokeWidth={4}
      />
    ))}
    <g data-v="between-divider">
      <line
        x1={200}
        y1={40}
        x2={200}
        y2={260}
        style={{ stroke: SELECT }}
        strokeWidth={2}
      />
      <rect
        x={192}
        y={136}
        width={16}
        height={28}
        rx={8}
        style={{ fill: SELECT }}
      />
      <g transform="translate(206 152)">
        <Arrow id="between-arrow" />
        <rect
          x={14}
          y={18}
          width={me.length * 7.4 + 14}
          height={18}
          rx={9}
          style={{ fill: "#F24E1E", stroke: "#fff" }}
        />
        <text x={21} y={31} fontSize={11} fontWeight={700} fill="#fff">
          {me}
        </text>
      </g>
    </g>
    <text x={40} y={284} fontSize={11} style={{ fill: MUTED }}>
      Design
    </text>
    <text
      x={360}
      y={284}
      fontSize={11}
      textAnchor="end"
      style={{ fill: MUTED }}
    >
      Code
    </text>
  </svg>
);
