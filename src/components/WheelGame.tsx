import { useState, useRef, useEffect } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import confetti from "canvas-confetti";
import { Settings, Plus, Trash2, RotateCcw, ImagePlus } from "lucide-react";
import { playWheelSpin, playWinSound } from "../lib/audio";

/** Màu ô và màu chữ đi kèm, xếp để hai ô cạnh nhau luôn khác màu. */
const sliceColors = [
  { fill: "#ffc91f", ink: "#4a0710" },
  { fill: "#1d4aa0", ink: "#ffffff" },
  { fill: "#ff9db0", ink: "#4a0710" },
  { fill: "#0b7d68", ink: "#ffffff" },
  { fill: "#ffffff", ink: "#4a0710" },
  { fill: "#7a1c63", ink: "#ffffff" },
  { fill: "#ff8a2b", ink: "#4a0710" },
  { fill: "#8fd0ea", ink: "#4a0710" },
];

function sliceColor(i: number, total: number) {
  // Ô cuối nằm cạnh ô đầu: tránh trùng màu khi số ô chia 8 dư 1.
  const isClash = i > 0 && i === total - 1 && i % sliceColors.length === 0;
  return sliceColors[isClash ? 4 : i % sliceColors.length];
}

function shorten(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 2).trimEnd()}...` : text;
}

const SPIN_MS = 4500;

function getCoordinatesForPercent(percent: number) {
  const x = Math.cos(2 * Math.PI * percent);
  const y = Math.sin(2 * Math.PI * percent);
  return [x, y];
}

interface Option {
  id: string;
  text: string;
  image?: string;
}

const defaultOptions: Option[] = [
  { id: "1", text: "100" },
  { id: "2", text: "200" },
  { id: "3", text: "500" },
  { id: "4", text: "Trượt" },
  { id: "5", text: "1000" },
  { id: "6", text: "Chia đôi" },
  { id: "7", text: "x2" },
  { id: "8", text: "Thêm lượt" },
];

export default function WheelGame() {
  const [initialOptions, setInitialOptions] = useState<Option[]>([]);
  const [options, setOptions] = useState<Option[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState<Option | null>(null);
  const [showSettings, setShowSettings] = useState(true);
  const [newOptionText, setNewOptionText] = useState("");
  const [newOptionImage, setNewOptionImage] = useState<string | undefined>(undefined);

  const spinTimer = useRef<number | undefined>(undefined);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(spinTimer.current), []);

  useEffect(() => {
    let initial = defaultOptions;
    let active = defaultOptions;
    try {
      const savedInitial = localStorage.getItem("wheel_initial_options");
      const savedActive = localStorage.getItem("wheel_active_options");
      if (savedInitial) {
        initial = JSON.parse(savedInitial);
        active = savedActive ? JSON.parse(savedActive) : initial;
      }
    } catch {
      // Trình duyệt chặn lưu trữ hoặc dữ liệu hỏng: dùng danh sách mặc định.
    }
    setInitialOptions(initial);
    setOptions(active);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem("wheel_initial_options", JSON.stringify(initialOptions));
      localStorage.setItem("wheel_active_options", JSON.stringify(options));
    } catch {
      // Không lưu được thì vẫn chơi bình thường.
    }
  }, [initialOptions, options, isLoaded]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_SIZE = 120;
        let width = img.width;
        let height = img.height;
        
        if (width > height) {
          if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE; }
        } else {
          if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE; }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);
        setNewOptionImage(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const spinWheel = () => {
    if (isSpinning || options.length === 0) return;
    
    playWheelSpin(SPIN_MS); // Trigger mechanical ticking sound for duration of spin
    
    setIsSpinning(true);
    setWinner(null);

    const winningIndex = Math.floor(Math.random() * options.length);
    const winningOption = options[winningIndex];

    const slicePercent = 1 / options.length;
    const startPercent = winningIndex * slicePercent;
    const textPercent = startPercent + slicePercent / 2;
    const textAngle = textPercent * 360;

    const randomOffset = (Math.random() - 0.5) * (360 / options.length) * 0.8;
    
    let targetR = 270 - textAngle + randomOffset;
    if (targetR < 0) targetR += 360;

    const currentMod = rotation % 360;
    let delta = targetR - currentMod;
    if (delta < 0) delta += 360;

    const nextRotation = rotation + delta + 360 * 6;

    setRotation(nextRotation);

    spinTimer.current = window.setTimeout(() => {
      playWinSound(); // Trigger happy win chime
      setWinner(winningOption);
      setIsSpinning(false);
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ["#ffc91f", "#ffffff", "#ff9db0", "#8fd0ea"],
        disableForReducedMotion: true
      });
    }, SPIN_MS);
  };

  const handleClaimReward = () => {
    if (winner) {
      setOptions(prev => prev.filter(o => o.id !== winner.id));
      setWinner(null);
    }
  };

  const handleAddOption = (e: FormEvent) => {
    e.preventDefault();
    if (!newOptionText.trim() && !newOptionImage) return;
    const newOpt = { 
      id: Math.random().toString(), 
      text: newOptionText.trim() || "Thưởng", 
      image: newOptionImage 
    };
    setOptions(prev => [...prev, newOpt]);
    setInitialOptions(prev => [...prev, newOpt]);
    setNewOptionText("");
    setNewOptionImage(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveOption = (id: string) => {
    setOptions(prev => prev.filter(o => o.id !== id));
    setInitialOptions(prev => prev.filter(o => o.id !== id));
  };

  const handleReset = () => {
    setOptions(initialOptions);
    setWinner(null);
    setRotation(0);
  };

  const renderSlices = () => {
    if (options.length === 0) {
      return (
        <>
          <circle r="100" fill="#ffe9ec" />
          <text y="-40" fill="#4a0710" fontSize="13" textAnchor="middle">Trống</text>
        </>
      );
    }

    if (options.length === 1) {
      const { fill, ink } = sliceColor(0, 1);
      return (
        <>
          <circle r="100" fill={fill} />
          {options[0].image && (
            <>
              <clipPath id="clip-only"><circle cy="-66" r="20" /></clipPath>
              <image href={options[0].image} x="-20" y="-86" width="40" height="40" clipPath="url(#clip-only)" preserveAspectRatio="xMidYMid slice" />
            </>
          )}
          <text y={options[0].image ? "-30" : "-48"} fill={ink} fontSize="16" textAnchor="middle" dominantBaseline="central">
            {shorten(options[0].text, 18)}
          </text>
        </>
      );
    }

    const slicePercent = 1 / options.length;
    const fontSize = options.length > 20 ? 5 : options.length > 12 ? 7 : 11;

    return options.map((opt, i) => {
      const [startX, startY] = getCoordinatesForPercent(i * slicePercent);
      const [endX, endY] = getCoordinatesForPercent((i + 1) * slicePercent);
      const textAngle = (i + 0.5) * slicePercent * 360;
      const { fill, ink } = sliceColor(i, options.length);
      // Ảnh nhỏ lại khi có nhiều ô để không tràn sang ô bên cạnh.
      const imageR = Math.min(13, 72 * Math.sin(Math.PI * slicePercent) * 0.85);
      const maxChars = Math.floor((opt.image ? 38 : 66) / (fontSize * 0.5));

      return (
        <g key={opt.id}>
          <path
            d={`M0 0L${startX * 100} ${startY * 100}A100 100 0 0 1 ${endX * 100} ${endY * 100}Z`}
            fill={fill}
            stroke="#4a0710"
            strokeWidth="0.8"
          />
          <g transform={`rotate(${textAngle})`}>
            <text x={opt.image ? 57 : 92} fill={ink} fontSize={fontSize} textAnchor="end" dominantBaseline="central">
              {shorten(opt.text, maxChars)}
            </text>
            {opt.image && (
              <>
                <clipPath id={`clip-${opt.id}`}><circle cx="76" r={imageR} /></clipPath>
                <image
                  href={opt.image}
                  x={76 - imageR}
                  y={-imageR}
                  width={imageR * 2}
                  height={imageR * 2}
                  clipPath={`url(#clip-${opt.id})`}
                  preserveAspectRatio="xMidYMid slice"
                />
              </>
            )}
          </g>
        </g>
      );
    });
  };

  return (
    <div className={`wheel-game ${showSettings ? "" : "solo"}`}>
      <div className="wheel-side">
        <div className="wheel">
          {/* Vành và bóng đèn đứng yên, chỉ mặt vòng quay chuyển động */}
          <svg className={`wheel-rim ${isSpinning ? "spinning" : ""}`} viewBox="-120 -120 240 240" aria-hidden="true">
            <circle cx="4" cy="7" r="116" fill="#7d0711" />
            <circle r="116" fill="#ffc91f" />
            <circle r="116" fill="none" stroke="#f29a0c" strokeWidth="2.5" />
            <circle r="102.5" fill="#4a0710" />
            {Array.from({ length: 24 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 15 + 7.5}) translate(0 -109)`}>
                <circle cy="0.8" r="3.9" fill="#c4161f" />
                <circle className="bulb" r="3" fill="#ffffff" />
              </g>
            ))}
          </svg>
          <motion.div
            className="wheel-face"
            initial={false}
            animate={{ rotate: rotation }}
            transition={{ duration: SPIN_MS / 1000, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <svg viewBox="-100 -100 200 200" role="img" aria-label={`Vòng quay có ${options.length} ô`}>
              {renderSlices()}
            </svg>
          </motion.div>
          <svg className="wheel-pointer" viewBox="0 0 48 60" aria-hidden="true">
            <path d="M24 58L5 24A20 20 0 1 1 43 24Z" fill="#ffffff" stroke="#4a0710" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="24" cy="19" r="7.5" fill="#c4161f" />
          </svg>
          <button className="hub" onClick={spinWheel} disabled={isSpinning || options.length === 0} aria-label="Quay vòng quay">
            Quay
          </button>
        </div>

        <div className="wheel-actions">
          <button className="tool" onClick={handleReset} disabled={isSpinning} title="Khôi phục vòng quay" aria-label="Khôi phục vòng quay">
            <RotateCcw aria-hidden="true" />
          </button>
          <button className="play" onClick={spinWheel} disabled={isSpinning || options.length === 0}>
            {isSpinning ? "Đang quay..." : "Quay Ngay"}
          </button>
          <button
            className="tool"
            onClick={() => setShowSettings(!showSettings)}
            title="Cài đặt vòng quay"
            aria-label="Cài đặt vòng quay"
            aria-expanded={showSettings}
          >
            <Settings aria-hidden="true" />
          </button>
        </div>
      </div>

      {showSettings && (
        <motion.section className="prizes" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} aria-label="Cài đặt Vòng Quay">
          <div className="prizes-head">
            <h2>Cài đặt Vòng Quay</h2>
            <span>{options.length} ô</span>
          </div>

          <form onSubmit={handleAddOption}>
            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} hidden />
            <button
              type="button"
              className="add-image"
              onClick={() => fileInputRef.current?.click()}
              title="Thêm hình ảnh"
              aria-label="Thêm hình ảnh"
            >
              {newOptionImage ? <img src={newOptionImage} alt="Ảnh đã chọn" /> : <ImagePlus aria-hidden="true" />}
            </button>
            <input
              id="new-option"
              type="text"
              value={newOptionText}
              onChange={(e) => setNewOptionText(e.target.value)}
              placeholder="Thêm lựa chọn..."
              aria-label="Tên lựa chọn mới"
              disabled={isSpinning}
            />
            <button type="submit" className="add" disabled={isSpinning || (!newOptionText.trim() && !newOptionImage)} title="Thêm" aria-label="Thêm lựa chọn">
              <Plus aria-hidden="true" />
            </button>
          </form>
          {newOptionImage && (
            <button
              type="button"
              className="drop-image"
              onClick={() => {
                setNewOptionImage(undefined);
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
            >
              Bỏ ảnh đã chọn
            </button>
          )}

          <ul>
            {options.map((opt, i) => (
              <li key={opt.id}>
                <span className="swatch" style={{ backgroundColor: sliceColor(i, options.length).fill }}>
                  {opt.image && <img src={opt.image} alt="" />}
                </span>
                <span className="name">{opt.text}</span>
                <button onClick={() => handleRemoveOption(opt.id)} disabled={isSpinning} title="Xóa" aria-label={`Xóa ${opt.text}`}>
                  <Trash2 aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          {options.length === 0 && <p className="empty">Vòng quay đang trống.</p>}
        </motion.section>
      )}

      {/* Kết quả rút ra từ bao lì xì. Đưa ra body để phủ kín cả trang. */}
      {winner &&
        createPortal(
          <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="winner-name">
            <motion.div className="envelope" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <motion.div
                className="slip"
                initial={{ y: "55%" }}
                animate={{ y: 0 }}
                transition={{ delay: 0.15, type: "spring", stiffness: 140, damping: 15 }}
              >
                <h2>Bạn Quay Trúng</h2>
                {winner.image && <img src={winner.image} alt="" />}
                <p id="winner-name">{winner.text}</p>
              </motion.div>
              <div className="pocket">
                <span className="seal" aria-hidden="true">Lộc</span>
                <button className="play" onClick={handleClaimReward} autoFocus>
                  Nhận & Loại Ô Này
                </button>
              </div>
            </motion.div>
          </div>,
          document.body,
        )}
    </div>
  );
}
