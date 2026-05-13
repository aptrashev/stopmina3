import { useLayoutEffect, useRef, useState } from 'react';
import { useCourseStore } from '../../store/useCourseStore';
import { generateCertificatePdf } from '../../utils/generatePdf';
import { declineLastName } from '../../utils/declineLastName';
import type { CertificateSlide as CertificateSlideType, Zone } from '../../types/slides';

const DEFAULT_ZONE: Zone = { x: 45, y: 75, w: 40, h: 8 };

interface Props {
  slide?: CertificateSlideType;
}

export function CertificateSlide({ slide }: Props = {}) {
  const user = useCourseStore((s) => s.user);
  const certRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [certSize, setCertSize] = useState({ w: 0, h: 0 });

  const firstName = user.firstName || (user.gender === 'F' ? 'Ученица' : 'Ученик');
  const lastName = declineLastName(user.lastName || '', user.gender);
  const fullName = `${firstName} ${lastName}`.trim();

  const image = slide?.image;
  const nameZone = slide?.nameZone ?? DEFAULT_ZONE;
  const nameColor = slide?.nameColor ?? '#3c1e0a';

  useLayoutEffect(() => {
    if (!certRef.current) return;
    const update = () => {
      if (certRef.current) {
        const r = certRef.current.getBoundingClientRect();
        setCertSize({ w: r.width, h: r.height });
      }
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(certRef.current);
    return () => obs.disconnect();
  }, []);

  const zoneW = (nameZone.w / 100) * certSize.w;
  const zoneH = (nameZone.h / 100) * certSize.h;
  const fontSizePx = computeFontSize(fullName, zoneW, zoneH);

  async function handlePdf() {
    setBusy(true);
    try {
      await generateCertificatePdf({ firstName, lastName, image, nameZone, nameColor });
    } catch (e) {
      console.error(e);
      alert('Не удалось сгенерировать PDF. Проверь интернет — шрифт грузится по сети.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-6 bg-neutral-900 p-6">
      <div
        ref={certRef}
        className="relative aspect-[297/210] w-full max-w-5xl overflow-hidden bg-[#fdf9f0]"
        style={{ boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}
      >
        {image && (
          <img
            src={`images/${image}`}
            alt=""
            draggable={false}
            crossOrigin="anonymous"
            className="absolute inset-0 h-full w-full select-none object-contain"
          />
        )}
        <div
          className="absolute flex items-center justify-center"
          style={{
            left: `${nameZone.x}%`,
            top: `${nameZone.y}%`,
            width: `${nameZone.w}%`,
            height: `${nameZone.h}%`,
            color: nameColor,
            fontSize: fontSizePx ? `${fontSizePx}px` : 0,
            fontWeight: 700,
            lineHeight: 1.15,
            whiteSpace: 'nowrap',
            textAlign: 'center',
          }}
        >
          <span>{fullName}</span>
        </div>
      </div>

      <button
        disabled={busy}
        onClick={handlePdf}
        className="rounded-xl bg-amber-500 px-6 py-3 font-semibold text-neutral-900 hover:bg-amber-400 disabled:opacity-50"
      >
        {busy ? 'Готовлю сертификат…' : 'Скачать сертификат'}
      </button>
    </div>
  );
}

function computeFontSize(text: string, zoneW: number, zoneH: number): number {
  if (zoneW <= 0 || zoneH <= 0 || !text) return 0;
  const byHeight = zoneH * 0.75;
  const avgCharWidthFactor = 0.55;
  const byWidth = (zoneW / Math.max(1, text.length * avgCharWidthFactor));
  return Math.max(8, Math.min(byHeight, byWidth));
}
