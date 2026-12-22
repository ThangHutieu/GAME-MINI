import { useState } from "react";
import DiceGame from "./components/DiceGame";
import WheelGame from "./components/WheelGame";
import Backdrop from "./components/Backdrop";
import { Dices, FerrisWheel } from "lucide-react";
import { motion, AnimatePresence, MotionConfig } from "motion/react";

const tabs = [
  { id: "dice", label: "Đổ Xí Ngầu", Icon: Dices, Game: DiceGame },
  { id: "wheel", label: "Vòng Quay", Icon: FerrisWheel, Game: WheelGame },
] as const;

export default function App() {
  const [activeTab, setActiveTab] = useState<"dice" | "wheel">("dice");
  const { Game } = tabs.find((t) => t.id === activeTab)!;

  return (
    <MotionConfig reducedMotion="user">
      <Backdrop />
      <div className="page">
        <header className="topbar">
          <div>
            <h1>Trò Chơi May Mắn</h1>
            <p>Thử vận may với Xí Ngầu 3D hoặc Vòng Quay.</p>
          </div>
          <nav className="tabs" aria-label="Chọn trò chơi">
            {tabs.map(({ id, label, Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)} aria-pressed={activeTab === id}>
                {activeTab === id && <motion.span layoutId="tab-indicator" className="tab-pill" />}
                <Icon aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </header>

        <AnimatePresence mode="wait">
          <motion.main
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            <Game />
          </motion.main>
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
