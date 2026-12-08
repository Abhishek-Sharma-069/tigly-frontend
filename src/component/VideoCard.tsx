import { useEffect, useRef, useState } from "react";

export default function VideoCard({ stream, muted = false, label }: {
  stream: MediaStream | null; muted?: boolean; label: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let current = true;
    video.srcObject = stream;
    setBlocked(false);
    if (stream) void video.play().catch(() => { if (current) setBlocked(true); });
    return () => { current = false; video.srcObject = null; };
  }, [stream]);
  return <figure><figcaption>{label}</figcaption><video ref={ref} muted={muted} playsInline autoPlay />
    {!stream && <span className="placeholder">Waiting for video</span>}
    {blocked && <button className="action playback" onClick={() => ref.current?.play().then(() => setBlocked(false)).catch(() => setBlocked(true))}>Play video and audio</button>}
  </figure>;
}
