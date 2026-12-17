import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, SearchCheck } from 'lucide-react';

interface Props {
  onVerifyCode: (code: string) => void;
  title?: string;
}

export const QRScannerWidget: React.FC<Props> = ({
  onVerifyCode,
  title = 'Scan Token QR Code',
}) => {
  const containerIdRef = useRef(`ql-qr-reader-${Math.random().toString(36).slice(2, 8)}`);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError(
        'Camera scanning is not supported in this browser/preview context. Use manual token verification below.'
      );
      return;
    }

    try {
      const devices = await Html5Qrcode.getCameras();
      if (!devices || devices.length === 0) {
        setCameraError(
          'No camera device was detected on this system. Use manual token verification below.'
        );
        return;
      }

      const preferredCamera =
        devices.find((d) => /back|rear|environment/i.test(d.label))?.id || devices[0].id;

      const scanner = new Html5Qrcode(containerIdRef.current);
      scannerRef.current = scanner;
      setCameraActive(true);

      await scanner.start(
        preferredCamera,
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          const scanned = decodedText.trim();
          if (!scanned) return;
          setManualCode(scanned);
          onVerifyCode(scanned);
          void stopCamera();
        },
        () => {
          // Frame decode misses are normal during active scanning
        }
      );
    } catch (err) {
      await stopCamera();
      const msg = (err as Error)?.message?.toLowerCase() || '';
      if (msg.includes('permission') || msg.includes('notallowed') || msg.includes('denied')) {
        setCameraError(
          'Camera permission was denied. Allow camera access or use manual token verification below.'
        );
      } else if (msg.includes('notfound') || msg.includes('device') || msg.includes('requested device')) {
        setCameraError(
          'No accessible camera hardware found in this preview. Use manual token verification below.'
        );
      } else {
        setCameraError(
          'Unable to start camera scanner in this preview environment. Manual token verification is active below.'
        );
      }
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onVerifyCode(manualCode.trim());
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Point the camera at a student digital ticket QR code or verify by token ID below.
          </p>
        </div>
        {!cameraActive ? (
          <button
            type="button"
            onClick={() => void startCamera()}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#0F3D8A] text-white text-xs font-semibold hover:bg-[#0C3170] transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-4 h-4" />
            <span>Start Camera Scan</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void stopCamera()}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-100 text-slate-800 text-xs font-semibold hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            <CameraOff className="w-4 h-4" />
            <span>Stop Camera</span>
          </button>
        )}
      </div>

      <div
        id={containerIdRef.current}
        className={`w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50 ${
          cameraActive ? 'min-h-[260px]' : 'hidden'
        }`}
      />

      {!cameraActive && !cameraError && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-8 px-4 text-center">
          <Camera className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-700">Camera preview is idle</p>
          <p className="text-xs text-slate-500 mt-1">
            Tap &ldquo;Start Camera Scan&rdquo; to request camera access, or enter a token ID below.
          </p>
        </div>
      )}

      {cameraError && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-800">
          {cameraError}
        </div>
      )}

      <form onSubmit={handleManualSubmit} className="pt-2 border-t border-slate-100">
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          Manual Token ID / QR Code Entry
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Enter token ID (e.g. CNT-102) or verification code"
            className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#0F3D8A]/30 focus:border-[#0F3D8A]"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0"
          >
            <SearchCheck className="w-4 h-4" />
            <span>Verify Token</span>
          </button>
        </div>
      </form>
    </div>
  );
};
