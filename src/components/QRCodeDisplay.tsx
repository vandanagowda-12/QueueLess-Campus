import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface Props {
  value: string;
  size?: number;
  label?: string;
  displayText?: string;
}

export const QRCodeDisplay: React.FC<Props> = ({
  value,
  size = 180,
  label,
  displayText,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color: {
        dark: '#0F172A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError('Unable to render QR verification code.');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  if (error) {
    return (
      <div className="p-4 border border-red-200 bg-red-50 rounded-xl text-xs text-red-700">
        {error}
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center gap-2 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
      {dataUrl ? (
        <img
          src={dataUrl}
          alt={label || `Verification QR ${displayText || value}`}
          width={size}
          height={size}
          className="rounded-lg"
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className="bg-slate-100 rounded-lg animate-pulse"
        />
      )}
      <p className="font-mono-num text-xs text-slate-600 tracking-wide">
        {displayText || value}
      </p>
    </div>
  );
};
