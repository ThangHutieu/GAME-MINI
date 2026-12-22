import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import { Dices } from "lucide-react";
import { playDiceRoll, playWinSound } from "../lib/audio";

const ROLL_MS = 2200;

const targetRotations: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  6: { x: 0, y: 180 },
  2: { x: 0, y: -90 },
  5: { x: 0, y: 90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
};

/** Vị trí các chấm trên lưới 3x3 (đánh số 1-9) của từng mặt. */
const faces: { value: number; transform: string; dots: number[] }[] = [
  { value: 1, transform: "rotateY(0deg)", dots: [5] },
  { value: 6, transform: "rotateY(180deg)", dots: [1, 3, 4, 6, 7, 9] },
  { value: 2, transform: "rotateY(90deg)", dots: [1, 9] },
  { value: 5, transform: "rotateY(-90deg)", dots: [1, 3, 5, 7, 9] },
  { value: 3, transform: "rotateX(90deg)", dots: [1, 5, 9] },
  { value: 4, transform: "rotateX(-90deg)", dots: [1, 3, 7, 9] },
];

type Rotation = { x: number; y: number; z: number };

const Dice3D = ({ rotation, rollCount, tilt }: { rotation: Rotation; rollCount: number; tilt: string }) => (
  <div className="die">
    <div className="die-shadow" />
    <motion.div
      className="die-hop"
      animate={rollCount ? { y: ["0%", "-95%", "0%", "-32%", "0%", "-8%", "0%"] } : undefined}
      transition={{ duration: 1.7, times: [0, 0.22, 0.48, 0.64, 0.8, 0.9, 1], ease: "easeInOut" }}
    >
      <div className="die-tilt" style={{ transform: tilt }}>
        <motion.div
          className="die-cube"
          initial={false}
          animate={{ rotateX: rotation.x, rotateY: rotation.y, rotateZ: rotation.z }}
          transition={{ duration: ROLL_MS / 1000, ease: [0.17, 0.67, 0.13, 1.04] }}
        >
          {faces.map(({ value, transform }) => (
            <div
              key={`core-${value}`}
              className="die-core"
              style={{ transform: `${transform} translateZ(calc(var(--s) * 0.485))` }}
            />
          ))}
          {faces.map(({ value, transform, dots }) => (
            <div
              key={value}
              className={`die-face ${value === 1 || value === 4 ? "red" : ""} ${value === 1 ? "one" : ""}`}
              style={{ transform: `${transform} translateZ(calc(var(--s) / 2))` }}
            >
              {dots.map((d) => (
                <i key={d} style={{ gridArea: `${Math.ceil(d / 3)} / ${((d - 1) % 3) + 1}` }} />
              ))}
            </div>
          ))}
        </motion.div>
      </div>
    </motion.div>
  </div>
);

/** Đĩa sứ men lam nhìn từ trên xuống. */
const Plate = () => (
  <svg className="plate-art" viewBox="-200 -200 400 400" aria-hidden="true">
    <defs>
      <radialGradient id="well" cx="42%" cy="36%" r="70%">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#d5e2f4" />
      </radialGradient>
    </defs>
    <circle cx="9" cy="14" r="197" fill="#7d0711" />
    <circle r="198" fill="#f8fbff" />
    <circle r="193" fill="none" stroke="#1d4aa0" strokeWidth="5" />
    <circle r="185" fill="none" stroke="#1d4aa0" strokeWidth="1.5" />
    {Array.from({ length: 16 }, (_, i) => (
      <g key={i} transform={`rotate(${i * 22.5})`}>
        <path d="M0-143C-14-150-17-165 0-179C17-165 14-150 0-143Z" fill="#1d4aa0" />
        <path d="M0-148C-7-153-8-162 0-170C8-162 7-153 0-148Z" fill="#9fc0ee" />
        <g transform="rotate(11.25)" fill="none" stroke="#1d4aa0" strokeWidth="3" strokeLinecap="round">
          <path d="M-13-150C-16-164-2-169 1-160C2-154-6-152-6-157" />
          <path d="M13-172C16-158 5-150-2-148" />
        </g>
      </g>
    ))}
    <circle r="137" fill="#1d4aa0" />
    <circle r="132" fill="url(#well)" />
    <path d="M-118-40A125 125 0 0 1-20-123" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
  </svg>
);

const randomDirection = () => (Math.random() > 0.5 ? 1 : -1);

/** Quay tiếp nhiều vòng rồi dừng đúng ở mặt `value`. */
function nextRotation(current: Rotation, value: number, dir: Rotation): Rotation {
  const base = targetRotations[value];
  const spinsX = (Math.floor(Math.random() * 4) + 4) * 360;
  const spinsY = (Math.floor(Math.random() * 4) + 4) * 360;
  const spinsZ = (Math.floor(Math.random() * 2) + 2) * 360;
  return {
    x: current.x - (current.x % 360) + base.x + spinsX * dir.x,
    y: current.y - (current.y % 360) + base.y + spinsY * dir.y,
    z: current.z - (current.z % 360) + spinsZ * dir.z,
  };
}

export default function DiceGame() {
  const [isRolling, setIsRolling] = useState(false);
  const [result, setResult] = useState<[number, number] | null>(null);
  const [rollCount, setRollCount] = useState(0);
  const [rot1, setRot1] = useState<Rotation>({ x: -15, y: -25, z: 0 });
  const [rot2, setRot2] = useState<Rotation>({ x: 25, y: 15, z: 0 });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const rollDice = () => {
    if (isRolling) return;

    playDiceRoll();
    setIsRolling(true);
    setResult(null);
    setRollCount((n) => n + 1);

    const v1 = Math.floor(Math.random() * 6) + 1;
    const v2 = Math.floor(Math.random() * 6) + 1;
    const dir = { x: randomDirection(), y: randomDirection(), z: randomDirection() };

    setRot1(nextRotation(rot1, v1, dir));
    setRot2(nextRotation(rot2, v2, { x: -dir.x, y: -dir.y, z: -dir.z }));

    timer.current = window.setTimeout(() => {
      playWinSound();
      setResult([v1, v2]);
      setIsRolling(false);
      confetti({
        particleCount: 80,
        spread: 80,
        origin: { y: 0.7 },
        colors: ["#ffc91f", "#ffffff", "#ff9db0"],
        disableForReducedMotion: true,
      });
    }, ROLL_MS);
  };

  return (
    <div className="dice-game">
      <div className="plate">
        <Plate />
        <div className="dice-pair">
          <Dice3D rotation={rot1} rollCount={rollCount} tilt="rotateX(-10deg) rotateY(16deg) rotateZ(-9deg)" />
          <Dice3D rotation={rot2} rollCount={rollCount} tilt="rotateX(-10deg) rotateY(-14deg) rotateZ(7deg)" />
        </div>
      </div>

      <div className="dice-panel">
        <div className="score" aria-live="polite">
          {result ? (
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
              <span className="score-label">Kết quả</span>
              <strong>{result[0] + result[1]} Điểm</strong>
              <span className="score-sum">
                {result[0]} + {result[1]}
              </span>
            </motion.div>
          ) : (
            <p>{isRolling ? "Xí ngầu đang lăn..." : "Bấm nút để đổ hai viên xí ngầu."}</p>
          )}
        </div>
        <button className="play" onClick={rollDice} disabled={isRolling}>
          <Dices aria-hidden="true" className={isRolling ? "animate-spin" : ""} />
          {isRolling ? "Đang đổ..." : "Đổ Xí Ngầu"}
        </button>
      </div>
    </div>
  );
}
