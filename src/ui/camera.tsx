import { useEffect, useRef, useState } from "react";

type Still = { takePhoto(): Promise<Blob> };
const TROUBLE: Record<string, string> = {
  NotAllowedError: "The camera is blocked for this site. Allow it in your browser's site settings, or use one of the buttons below.",
  NotFoundError: "No camera was found on this device.",
  NotReadableError: "Another app is using the camera. Close it and try again.",
};

// A viewfinder inside the page, with a card-shaped frame to line up with.
export function Camera({ title, onShot, onClose }: { title: string; onShot: (f: File) => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), video = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null);
  const [state, setState] = useState<"opening" | "live" | "taking">("opening"), [err, setErr] = useState("");
  useEffect(() => {
    let gone = false;
    const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; };
    box.current?.showModal();
    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new DOMException("", "NotFoundError");
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
        if (gone) { s.getTracks().forEach((t) => t.stop()); return; }
        stream.current = s;
        const track = s.getVideoTracks()[0], can = (track.getCapabilities?.() ?? {}) as { focusMode?: string[] };
        if (can.focusMode?.includes("continuous")) await track.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }).catch(() => undefined);
        track.onended = () => { if (!gone) setErr("The camera stopped. Close this and open it again."); };
        const v = video.current!;
        v.srcObject = s; await v.play();
        if (!gone) setState("live");
      } catch (e) { if (!gone) setErr(TROUBLE[(e as DOMException).name] ?? "The camera couldn't be opened."); }
    })();
    return () => { gone = true; stop(); };
  }, []);

  async function shoot() {
    const v = video.current, track = stream.current?.getVideoTracks()[0];
    if (!v || !track || state !== "live") return;
    setState("taking");
    let shot: Blob | null = null;
    // Where the phone allows it, take a real still: it is sharper than a video frame.
    const Still = (window as unknown as { ImageCapture?: new (t: MediaStreamTrack) => Still }).ImageCapture;
    if (Still) shot = await Promise.race([new Still(track).takePhoto().catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), 3000))]);
    if (!shot?.size) {
      const c = document.createElement("canvas");
      c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext("2d")!.drawImage(v, 0, 0);
      shot = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.94));
    }
    if (!shot) { setErr("That photo didn't work. Try again."); setState("live"); return; }
    onShot(new File([shot], "card.jpg", { type: shot.type || "image/jpeg" }));
  }
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onShot(f); };
  return (
    <dialog ref={box} className="cam" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="cam-top"><b>{title}</b><button type="button" onClick={onClose}>Close</button></div>
      <div className="cam-view">
        <video ref={video} playsInline muted hidden={!!err} />
        {err ? <div className="cam-err stack"><p role="alert">{err}</p><label className="btn main" style={{ position: "relative" }}>Use the camera app<input className="sr" type="file" accept="image/*" capture="environment" onChange={pick} /></label></div> : <span className="cam-frame" aria-hidden="true" />}
      </div>
      <div className="cam-foot">
        <p>{err ? "" : state === "opening" ? "Opening the camera" : state === "taking" ? "Hold still" : "Fit the card inside the frame"}</p>
        <button type="button" className="cam-shoot" aria-label="Take photo" disabled={state !== "live" || !!err} onClick={shoot} />
        <label className="cam-pick">Choose a photo<input className="sr" type="file" accept="image/*" onChange={pick} /></label>
      </div>
    </dialog>
  );
}
