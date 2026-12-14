import { jsPDF } from 'jspdf';

const TEMPLATE_URL = '/certificate-template.png';
const BASE_WIDTH = 1024;
const BASE_HEIGHT = 724;
const SCALE = 2;

// Coordinates measured directly from certificate-template.png (1024x724):
// Name underline sits at y = 398, spanning x = 44..519 (width 475px).
const NAME_X = 46;
const NAME_BASELINE_Y = 385;
const NAME_MAX_WIDTH = 468;

let cachedTemplate: HTMLImageElement | null = null;

function loadTemplateImage(): Promise<HTMLImageElement> {
  if (cachedTemplate && cachedTemplate.complete) {
    return Promise.resolve(cachedTemplate);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedTemplate = img;
      resolve(img);
    };
    img.onerror = () => reject(new Error('Failed to load certificate template image.'));
    img.src = TEMPLATE_URL;
  });
}

export async function renderCertificateCanvas(
  attendeeName: string,
  certificateId: string
): Promise<HTMLCanvasElement> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  const template = await loadTemplateImage();

  const canvas = document.createElement('canvas');
  canvas.width = BASE_WIDTH * SCALE;
  canvas.height = BASE_HEIGHT * SCALE;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize canvas 2D context.');
  }

  ctx.drawImage(template, 0, 0, canvas.width, canvas.height);

  // Auto-fit attendee name cleanly above the signature/name line
  const cleanName = attendeeName.trim();
  let fontSize = 34;
  ctx.fillStyle = '#111827';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  while (fontSize > 20) {
    ctx.font = `700 ${fontSize * SCALE}px "Plus Jakarta Sans", Arial, sans-serif`;
    if (ctx.measureText(cleanName).width <= NAME_MAX_WIDTH * SCALE) {
      break;
    }
    fontSize -= 1;
  }

  ctx.fillText(cleanName, NAME_X * SCALE, NAME_BASELINE_Y * SCALE);

  // Subtle Certificate ID in the clear bottom-center margin
  if (certificateId) {
    ctx.font = `500 ${11 * SCALE}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#6B7280';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Certificate ID: ${certificateId}`,
      (BASE_WIDTH / 2) * SCALE,
      702 * SCALE
    );
  }

  return canvas;
}

export async function renderCertificateDataUrl(
  attendeeName: string,
  certificateId: string
): Promise<string> {
  const canvas = await renderCertificateCanvas(attendeeName, certificateId);
  return canvas.toDataURL('image/png');
}

function sanitizeFilename(name: string): string {
  return (
    name
      .trim()
      .replace(/[^a-zA-Z0-9\s-_]/g, '')
      .replace(/\s+/g, '-') || 'Attendee'
  );
}

export async function downloadCertificatePng(
  attendeeName: string,
  certificateId: string
): Promise<void> {
  const dataUrl = await renderCertificateDataUrl(attendeeName, certificateId);
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `GDG-VITAP-Certificate-${sanitizeFilename(attendeeName)}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadCertificatePdf(
  attendeeName: string,
  certificateId: string
): Promise<void> {
  const dataUrl = await renderCertificateDataUrl(attendeeName, certificateId);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'px',
    format: [BASE_WIDTH, BASE_HEIGHT],
    hotfixes: ['px_scaling'],
  });
  pdf.addImage(dataUrl, 'PNG', 0, 0, BASE_WIDTH, BASE_HEIGHT, undefined, 'FAST');
  pdf.save(`GDG-VITAP-Certificate-${sanitizeFilename(attendeeName)}.pdf`);
}
