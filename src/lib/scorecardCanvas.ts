/**
 * Privacy-by-design scorecard PNG generator (Last Bench Chaos classroom theme).
 * Intentionally accepts ONLY topic title, score, total, optional previous score, and date.
 * Notes, transcripts, quotes, and doubts can NEVER enter this image.
 */
export interface ScorecardImageInput {
  topicTitle: string;
  score: number;
  total: number;
  previousScore?: number | null;
  dateLabel?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawScorecardToCanvas(
  canvas: HTMLCanvasElement,
  input: ScorecardImageInput,
): void {
  const width = 1200;
  const height = 630;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const bodyFont = '"Nunito", "Inter", system-ui, sans-serif';
  const chalkFont = '"Gochi Hand", "Nunito", cursive';

  // Chalkboard green background frame
  ctx.fillStyle = "#17483A";
  ctx.fillRect(0, 0, width, height);

  // Subtle wood border at bottom
  ctx.fillStyle = "#7D4E24";
  ctx.fillRect(0, height - 22, width, 22);

  // Notebook exam sheet card
  ctx.fillStyle = "#FFFDF4";
  drawRoundedRect(ctx, 58, 48, width - 116, height - 112, 18);
  ctx.fill();

  // Horizontal blue ruled lines
  ctx.strokeStyle = "rgba(36, 64, 179, 0.14)";
  ctx.lineWidth = 1.5;
  for (let y = 110; y < height - 80; y += 44) {
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(width - 64, y);
    ctx.stroke();
  }

  // Vertical red margin line
  ctx.strokeStyle = "rgba(229, 56, 59, 0.45)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(148, 48);
  ctx.lineTo(148, height - 64);
  ctx.stroke();

  // Brand & date header
  ctx.fillStyle = "#E5383B";
  ctx.font = `800 22px ${bodyFont}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("LAST BENCH CHAOS · CLASS TEST", 180, 86);

  const dateText =
    input.dateLabel ??
    new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  ctx.fillStyle = "#525952";
  ctx.textAlign = "right";
  ctx.fillText(dateText, width - 104, 86);

  // Double red underline
  ctx.strokeStyle = "#E5383B";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(180, 128);
  ctx.lineTo(width - 104, 128);
  ctx.stroke();

  // Topic title in ink blue
  ctx.textAlign = "left";
  ctx.fillStyle = "#2440B3";
  ctx.font = `700 62px ${chalkFont}`;
  const trimmedTitle =
    input.topicTitle.length > 30 ? `${input.topicTitle.slice(0, 27)}…` : input.topicTitle;
  ctx.fillText(trimmedTitle, 180, 168);

  // Giant red-pen score + oval circle
  ctx.fillStyle = "#E5383B";
  ctx.font = `700 144px ${chalkFont}`;
  const scoreText = `${input.score}/${input.total}`;
  ctx.fillText(scoreText, 198, 286);

  ctx.save();
  ctx.strokeStyle = "#E5383B";
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(314, 354, 164, 102, -0.06, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Progression badge if retested
  if (typeof input.previousScore === "number" && input.previousScore !== input.score) {
    ctx.fillStyle = "#FFD84D";
    drawRoundedRect(ctx, 184, 480, 232, 46, 8);
    ctx.fill();
    ctx.fillStyle = "#1F2421";
    ctx.font = `800 22px ${bodyFont}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      `Retest: ${input.previousScore}/${input.total} → ${input.score}/${input.total}`,
      300,
      504,
    );
  }

  // Slammed rubber stamp on right
  const isTopper = input.score === input.total;
  const isPass = !isTopper && input.score >= Math.ceil(input.total * 0.6);
  const stampLabel = isTopper ? "TOPPER" : isPass ? "PASS" : "SEE ME AFTER CLASS";
  const stampColor = isTopper ? "#1A7F37" : isPass ? "#2440B3" : "#E5383B";

  ctx.save();
  ctx.translate(width - 332, 356);
  ctx.rotate(-0.14);
  ctx.font = `700 ${isTopper || isPass ? 56 : 36}px ${chalkFont}`;
  const tw = ctx.measureText(stampLabel).width;
  const sw = tw + 64;
  const sh = 96;
  ctx.fillStyle = isTopper
    ? "rgba(26, 127, 55, 0.08)"
    : isPass
      ? "rgba(36, 64, 179, 0.08)"
      : "rgba(229, 56, 59, 0.08)";
  ctx.strokeStyle = stampColor;
  ctx.lineWidth = 7;
  drawRoundedRect(ctx, -sw / 2, -sh / 2, sw, sh, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = stampColor;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(stampLabel, 0, 4);
  ctx.restore();

  // Privacy footer
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#525952";
  ctx.font = `600 19px ${bodyFont}`;
  ctx.fillText("Teach the Backbencher · No notes or transcript shared", width - 104, 520);
}

export async function renderScorecardPng(input: ScorecardImageInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  drawScorecardToCanvas(canvas, input);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Could not export scorecard image."));
          return;
        }
        resolve(blob);
      },
      "image/png",
      1,
    );
  });
}

export async function shareOrDownloadScorecard(
  blob: Blob,
  topicTitle: string,
): Promise<"shared" | "downloaded"> {
  const safeName =
    topicTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "scorecard";
  const filename = `teach-the-backbencher-${safeName}.png`;
  const file = new File([blob], filename, { type: "image/png" });

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: `Teach the Backbencher — ${topicTitle}`,
        files: [file],
      });
      return "shared";
    } catch {
      // Fall through to download if user cancels or share fails
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}
