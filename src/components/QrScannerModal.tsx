import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle2, QrCode, X } from 'lucide-react';
import type { QueueState } from '../types';
import { validateQrToken } from '../lib/queue';

export function QrScannerModal({ queue, onClose, onValidated }: { queue: QueueState; onClose: () => void; onValidated: (value: string) => void }) {
  const scanner = useRef<Html5Qrcode | null>(null);
  const [manualValue, setManualValue] = useState('');
  const [feedback, setFeedback] = useState<{ valid: boolean; message: string } | null>(null);
  const [cameraMessage, setCameraMessage] = useState('Requesting camera access…');
  const handled = useRef(false);

  useEffect(() => {
    let mounted = true;
    const instance = new Html5Qrcode('queueless-camera-preview');
    scanner.current = instance;
    void instance.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 230, height: 230 }, aspectRatio: 1 }, (text) => {
      if (!mounted || handled.current) return;
      handled.current = true;
      void instance.stop().catch(() => undefined);
      const result = validateQrToken(queue, text);
      setFeedback({ valid: result.valid, message: result.message });
      if (result.valid) onValidated(text);
    }, () => undefined).then(() => { if (mounted) setCameraMessage('Point the camera at a QueueLess QR pass.'); }).catch(() => { if (mounted) setCameraMessage('Camera unavailable or permission denied. Enter the token QR value below.'); });
    return () => { mounted = false; if (instance.isScanning) void instance.stop().catch(() => undefined); };
  }, [queue, onValidated]);

  const submitManual = () => {
    const result = validateQrToken(queue, manualValue);
    setFeedback({ valid: result.valid, message: result.message });
    if (result.valid) { handled.current = true; onValidated(manualValue); }
  };

  return <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><div role="dialog" aria-modal="true" aria-labelledby="qr-scan-title" className="w-full max-w-[480px] rounded-t-[26px] bg-white p-5 shadow-soft sm:rounded-[26px] sm:p-6"><div className="flex items-start justify-between"><div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.15em] text-brand-500"><QrCode size={14} />Staff check-in</div><h2 id="qr-scan-title" className="mt-1 text-lg font-extrabold text-ink">Scan a token QR</h2><p className="mt-1 text-[10px] text-slate-400">Validate an active token at its assigned service desk.</p></div><button onClick={onClose} aria-label="Close scanner" className="rounded-lg p-2 text-slate-400 hover:bg-slate-50"><X size={17} /></button></div><div className="mt-4 overflow-hidden rounded-2xl bg-slate-950"><div id="queueless-camera-preview" className="min-h-[240px]" /></div><div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500"><Camera size={13} className="text-brand-500" />{cameraMessage}</div><div className="my-4 flex items-center gap-3 text-[9px] font-bold uppercase tracking-widest text-slate-300"><span className="h-px flex-1 bg-slate-100" />OR ENTER PASS ID<span className="h-px flex-1 bg-slate-100" /></div><div className="flex gap-2"><input value={manualValue} onChange={(event) => setManualValue(event.target.value)} placeholder="queueless://token/…" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-brand-300 focus:ring-4 focus:ring-brand-50" /><button onClick={submitManual} disabled={!manualValue.trim()} className="rounded-xl bg-brand-500 px-4 py-2.5 text-[10px] font-bold text-white hover:bg-brand-600 disabled:bg-slate-200">Validate</button></div>{feedback && <div role="status" className={`mt-3 flex items-center gap-2 rounded-xl p-3 text-[10px] font-semibold ${feedback.valid ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{feedback.valid && <CheckCircle2 size={14} />}{feedback.message}</div>}<div className="mt-3 text-[9px] leading-4 text-slate-400">Demo-only validation checks the local queue and blocks repeat scans. It is not a cryptographic authorization mechanism.</div></div></div>;
}
