import { motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

export default function SwipeCard({ children, onSwipe, disabled }) {
  const reduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-10, 0, 10]);
  const aiOpacity = useTransform(x, [-140, -30], [1, 0]);
  const realOpacity = useTransform(x, [30, 140], [0, 1]);

  return (
    <div className="relative">
      <motion.div
        drag={disabled ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.65}
        dragMomentum={false}
        style={{ x, rotate: reduceMotion ? 0 : rotate }}
        onDragEnd={(_, info) => {
          if (info.offset.x < -90 || info.velocity.x < -600) onSwipe("ai");
          else if (info.offset.x > 90 || info.velocity.x > 600) onSwipe("human");
        }}
        className="pan-y relative"
      >
        {children}

        <motion.span
          style={{ opacity: aiOpacity }}
          className="pointer-events-none absolute left-4 top-4 rounded-xl border-2 border-rose-400/80 bg-black/40 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-rose-300"
        >
          AI
        </motion.span>
        <motion.span
          style={{ opacity: realOpacity }}
          className="pointer-events-none absolute right-4 top-4 rounded-xl border-2 border-emerald-400/80 bg-black/40 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300"
        >
          Real
        </motion.span>
      </motion.div>
    </div>
  );
}