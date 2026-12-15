import { useEffect, useRef, useState } from "react";
import { Ic } from "../art";
import { useCare } from "./common";

export function Camera({ pick, selfie = false }: { pick: (file: File) => void; selfie?: boolean }) {
  const { t } = useCare();
  const [open, setOpen] = useState(false),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!open) return;
    let closed = false,
      stream: MediaStream | undefined;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Error();
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: selfie ? "user" : "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
        if (closed || !video.current) {
          stop();
          return;
        }
        video.current.srcObject = stream;
        await video.current.play();
        if (!closed) setReady(true);
      } catch {
        if (!closed) {
          setError("Camera unavailable. Allow access or choose an image.");
          setOpen(false);
        }
      }
    }
    void start();
    const close = () => setOpen(false);
    window.addEventListener("pagehide", close);
    return () => {
      closed = true;
      stop();
      window.removeEventListener("pagehide", close);
    };
  }, [open, selfie]);
  function capture() {
    const v = video.current;
    if (!v?.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")!.drawImage(v, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!video.current) return;
        if (blob) pick(new File([blob], "prescription.jpg", { type: "image/jpeg" }));
        else setError("Camera unavailable. Allow access or choose an image.");
        setOpen(false);
      },
      "image/jpeg",
      0.92,
    );
  }
  return (
    <>
      {open ? (
        <>
          <video
            ref={video}
            muted
            autoPlay
            playsInline
            className="w-full rounded-2xl max-h-[55vh] bg-black"
          />
          <div className="row wrap">
            <button type="button" className="primary" disabled={!ready} onClick={capture}>
              <Ic n="camera" />
              {t("Capture")}
            </button>
            <button type="button" onClick={() => setOpen(false)}>
              {t("Cancel")}
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className="wide"
          onClick={() => {
            setError("");
            setReady(false);
            setOpen(true);
          }}
        >
          <Ic n="camera" />
          {t("Take a photo")}
        </button>
      )}
      {error && (
        <>
          <p role="alert">{t(error)}</p>
          <label className="pick">
            {t("Take a photo")} · {t("Retry")}
            <input
              type="file"
              accept="image/jpeg,image/png"
              capture="environment"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) pick(f);
              }}
            />
          </label>
        </>
      )}
    </>
  );
}
