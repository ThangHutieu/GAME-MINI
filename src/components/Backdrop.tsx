/** Phông nền ngày hội: đèn lồng, cành mai và sóng nước. Chỉ để trang trí. */

const Blossom = ({ x, y, s, r = 0 }: { x: number; y: number; s: number; r?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    {[0, 72, 144, 216, 288].map((a) => (
      <g key={a} transform={`rotate(${a})`}>
        <path d="M0 0C-15-8-14-29 0-30C14-29 15-8 0 0Z" fill="#ffc91f" />
        <path d="M0 0C3-9 12-20 9-27C14-20 13-7 0 0Z" fill="#f29a0c" />
      </g>
    ))}
    {[20, 92, 164, 236, 308].map((a) => (
      <g key={a} transform={`rotate(${a})`}>
        <path d="M0 0V-11" stroke="#a3270f" strokeWidth="1.4" />
        <circle cy="-12" r="2" fill="#a3270f" />
      </g>
    ))}
    <circle r="3.5" fill="#a3270f" />
  </g>
);

const Bud = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="7" fill="#ffc91f" />
    <path d="M-7 1A7 7 0 0 0 7 1Q0 5-7 1Z" fill="#6d8f2a" />
  </g>
);

const Lantern = ({ className }: { className: string }) => (
  <svg className={`lantern ${className}`} viewBox="0 0 120 300">
    <path d="M60 0V84" stroke="#ffc91f" strokeWidth="2.5" />
    <ellipse cx="60" cy="140" rx="54" ry="46" fill="#ee3a2f" />
    <path d="M60 94C96 94 114 116 114 140S96 186 60 186C84 176 92 160 92 140S84 104 60 94Z" fill="#a80f1a" />
    <path d="M26 112C34 100 46 97 54 97C36 106 30 122 29 140C22 134 20 122 26 112Z" fill="#ff7a5c" />
    <g fill="none" stroke="#ffc91f" strokeWidth="1.8">
      <ellipse cx="60" cy="140" rx="54" ry="46" />
      <ellipse cx="60" cy="140" rx="32" ry="46" />
      <path d="M60 94V186" />
    </g>
    <rect x="38" y="84" width="44" height="13" rx="3" fill="#ffc91f" />
    <rect x="38" y="183" width="44" height="13" rx="3" fill="#f29a0c" />
    <path d="M60 196V216" stroke="#ffc91f" strokeWidth="2.5" />
    <circle cx="60" cy="220" r="7" fill="#ffc91f" />
    <path d="M53 226H67L72 288H48Z" fill="#ee3a2f" />
    <path d="M60 226H67L72 288H60Z" fill="#a80f1a" />
  </svg>
);

export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <Lantern className="lantern-a" />
      <Lantern className="lantern-b" />
      <svg className="branch" viewBox="0 0 420 420">
        <g fill="none" stroke="#5c0a12" strokeLinecap="round">
          <path d="M430 330C370 300 350 240 290 220S180 190 120 120" strokeWidth="13" />
          <path d="M290 220C250 250 210 262 160 258" strokeWidth="8" />
          <path d="M352 266C340 210 350 150 322 96" strokeWidth="8" />
          <path d="M205 186C200 150 212 120 204 84" strokeWidth="6" />
        </g>
        <Bud x={118} y={114} />
        <Bud x={204} y={76} />
        <Bud x={150} y={256} />
        <Bud x={320} y={86} />
        <Blossom x={170} y={166} s={1.15} r={12} />
        <Blossom x={262} y={208} s={1.5} r={-20} />
        <Blossom x={214} y={262} s={1} r={40} />
        <Blossom x={342} y={160} s={1.35} r={30} />
        <Blossom x={352} y={276} s={1.75} r={5} />
        <Blossom x={214} y={118} s={0.85} r={-10} />
      </svg>
      <svg className="waves">
        <defs>
          <pattern id="wave" width="96" height="96" patternUnits="userSpaceOnUse">
            {[[48, 48], [0, 72], [96, 72], [48, 96], [0, 120], [96, 120], [48, 144]].map(([cx, cy], i) => (
              <g key={i} stroke="#d8323a" strokeWidth="2">
                {[47, 34, 21, 8].map((r) => <circle key={r} cx={cx} cy={cy} r={r} fill="#9c0d18" />)}
              </g>
            ))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#wave)" />
      </svg>
    </div>
  );
}
