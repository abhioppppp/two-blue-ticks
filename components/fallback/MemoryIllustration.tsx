import { daylight, neutral } from "@/config/tokens";
import { ILLUSTRATION } from "@/content/ui";

/** Scene 1 in the illustrated version: drawn inside the memory card's window (components/ui/MemoryCard.tsx). */
export function MemoryIllustration() {
  return (
    <svg viewBox="0 0 320 200" className="h-full w-full" aria-hidden="true">
      <rect width="320" height="200" fill={daylight.flashback} />
      <rect y="150" width="320" height="50" fill="#dfe6ef" />
      {/* Your phone, seen from the side, with its key drawer */}
      <rect x="100" y="132" width="120" height="22" rx="10" fill="#e9ecee" stroke="#b9bfc4" strokeWidth="2" />
      <rect x="130" y="138" width="60" height="10" rx="3" fill={neutral.graphite} opacity="0.85" />
      {/* Two key pairs split along a zig-zag (D-58): white public halves fly up to the server, graphite private
          halves drop into the phone's drawer. */}
      <path d="M150 104 C 144 84 136 70 124 60 M172 104 C 184 80 196 66 210 58" fill="none" stroke="#7d848b" strokeWidth="2" strokeDasharray="4 4" />
      <KeyHalf x={112} y={40} side="public" />
      <KeyHalf x={198} y={36} side="public" />
      <KeyHalf x={140} y={108} side="private" />
      <KeyHalf x={164} y={108} side="private" />
      <text x="262" y="78" textAnchor="middle" fontSize="12" fontWeight="600" fill={neutral.ink}>
        {ILLUSTRATION.keysUp}
      </text>
      <text x="262" y="93" textAnchor="middle" fontSize="12" fill={neutral.inkSoft}>
        {ILLUSTRATION.keysUpNote}
      </text>
      <text x="160" y="176" textAnchor="middle" fontSize="12" fontWeight="600" fill={neutral.ink}>
        {ILLUSTRATION.keysStay}
      </text>
    </svg>
  );
}

/** Half of a key tile: the public half is white with a round tag hole, the private half graphite with a keyhole. */
function KeyHalf({ x, y, side }: { x: number; y: number; side: "public" | "private" }) {
  const pub = side === "public";
  const d = pub ? "M0 0 H12 L16 5 L12 10 L16 15 L12 20 H0 Z" : "M4 0 H16 V20 H4 L8 15 L4 10 L8 5 Z";
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={d} fill={pub ? "#ffffff" : neutral.graphite} stroke={pub ? "#a9b0b6" : neutral.graphite} strokeWidth="1.5" strokeLinejoin="round" />
      {pub ? <circle cx="5" cy="10" r="2.2" fill="none" stroke="#a9b0b6" strokeWidth="1.4" /> : <path d="M11 7.5 a1.8 1.8 0 1 1 0.01 0 M11 9 V13" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" fill="none" />}
    </g>
  );
}
