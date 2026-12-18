export default function LoadingScreen() {
  return (
    <div
      role="status"
      aria-label="読み込み中"
      className="fixed inset-0 z-[99999] h-dvh w-full overflow-hidden bg-[#020b25] bg-[url('/images/loading.png')] bg-cover bg-center bg-no-repeat"
    >
      <div
        className="absolute bottom-[5%] left-1/2 flex -translate-x-1/2 items-center justify-center gap-[clamp(8px,1vw,18px)] whitespace-nowrap"
        aria-hidden="true"
      >
        <span className="loading-neon-line skew-x-[40deg]" />

        <span className="loading-neon-text">
          NOW LOADING
          <span className="loading-dot">.</span>
          <span className="loading-dot">.</span>
          <span className="loading-dot">.</span>
        </span>

        <span className="loading-neon-line skew-x-[-40deg]" />
      </div>
    </div>
  );
}
