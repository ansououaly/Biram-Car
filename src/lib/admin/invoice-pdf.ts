import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from "pdf-lib";

import { formatDate, formatPrice } from "@/lib/format";
import type { InvoiceDossier } from "@/lib/admin/queries";
import { PAYMENT_STATUS_LABELS, RENTAL_STATUS_LABELS, SALE_STATUS_LABELS } from "@/lib/vehicles/labels";
import type { PaymentStatus } from "@/types/domain";

export type InvoiceCompany = {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  whatsapp: string | null;
};

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 40;
const BLUE = rgb(1 / 255, 57 / 255, 178 / 255);
const BRIGHT = rgb(1 / 255, 114 / 255, 252 / 255);
const SILVER = rgb(213 / 255, 216 / 255, 230 / 255);
const METAL = rgb(167 / 255, 169 / 255, 182 / 255);
const SHADOW = rgb(1 / 255, 24 / 255, 82 / 255);
const INK = rgb(18 / 255, 24 / 255, 43 / 255);
const MUTED = rgb(90 / 255, 99 / 255, 120 / 255);
const LINE = rgb(214 / 255, 224 / 255, 242 / 255);
const MIST = rgb(244 / 255, 247 / 255, 252 / 255);
const WHITE = rgb(1, 1, 1);

const BALANCE_COLOR = {
  unpaid: rgb(185 / 255, 28 / 255, 28 / 255),
  partial: rgb(194 / 255, 65 / 255, 12 / 255),
  settled: rgb(4 / 255, 120 / 255, 87 / 255),
  unknown: rgb(146 / 255, 64 / 255, 14 / 255),
} as const;

const BALANCE_LABEL = {
  unpaid: "Non payé",
  partial: "Partiel",
  settled: "Soldé",
  unknown: "Prix non renseigné",
} as const;

const STATUS_COLOR: Record<PaymentStatus, ReturnType<typeof rgb>> = {
  paid: BALANCE_COLOR.settled,
  pending: BALANCE_COLOR.unknown,
  refunded: rgb(190 / 255, 18 / 255, 60 / 255),
  cancelled: MUTED,
};

export async function buildInvoicePdf(input: {
  number: string;
  issuedOn: string;
  company: InvoiceCompany;
  dossier: InvoiceDossier;
  logo?: Uint8Array;
}) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedLogo(pdf, input.logo);
  const sheet = new Sheet(pdf, font, bold, input.number, logo);
  sheet.drawCover(input.company, input.issuedOn);
  sheet.drawParties(input.company, input.dossier);
  sheet.drawMeta(input.dossier, input.issuedOn);
  sheet.drawService(input.dossier);
  sheet.drawPayments(input.dossier);
  sheet.drawTotals(input.dossier);
  sheet.drawFooter(input.company.name);
  pdf.setTitle(`Facture ${input.number}`);
  pdf.setAuthor(pdfText(input.company.name));
  return pdf.save();
}

class Sheet {
  private page: PDFPage;
  private y: number;

  constructor(
    private pdf: PDFDocument,
    private font: PDFFont,
    private bold: PDFFont,
    private number: string,
    private logo: PDFImage | null,
  ) {
    this.page = pdf.addPage([PAGE_W, PAGE_H]);
    this.y = PAGE_H;
  }

  drawCover(company: InvoiceCompany, issuedOn: string) {
    const pad = 12;
    const logoW = this.logo ? 168 : 0;
    const logoH = this.logo ? (logoW * this.logo.height) / this.logo.width : 0;
    const plateW = this.logo ? logoW + pad * 2 : 0;
    const plateH = this.logo ? logoH + pad * 2 : 0;
    const band = this.logo ? plateH + 32 : 112;
    this.page.drawRectangle({ x: 0, y: PAGE_H - band, width: PAGE_W, height: band, color: BLUE });
    this.page.drawRectangle({ x: 0, y: PAGE_H - band - 5, width: PAGE_W, height: 5, color: METAL });

    if (this.logo) {
      const x = MARGIN;
      const y = PAGE_H - 14 - plateH;
      this.roundedRect(x + 1.5, y - 3.5, plateW, plateH, pad, SHADOW, 0.4);
      this.roundedRect(x, y, plateW, plateH, pad, WHITE, 1, METAL, 1.5);
      this.page.drawImage(this.logo, { x: x + pad, y: y + pad, width: logoW, height: logoH });
    } else {
      this.page.drawRectangle({ x: MARGIN, y: PAGE_H - 86, width: 46, height: 46, color: BRIGHT });
      const mark = pdfText(initials(company.name));
      const markSize = mark.length > 1 ? 14 : 18;
      const markWidth = this.bold.widthOfTextAtSize(mark, markSize);
      this.page.drawText(mark, {
        x: MARGIN + (46 - markWidth) / 2,
        y: PAGE_H - 70,
        size: markSize,
        font: this.bold,
        color: WHITE,
      });

      const name = splitName(company.name);
      const nameX = MARGIN + 58;
      const nameY = PAGE_H - 62;
      const lead = pdfText(name.lead);
      const accent = pdfText(name.accent);
      const nameSize = this.bold.widthOfTextAtSize(`${lead} ${accent}`.trim(), 18) > 250 ? 13 : 18;
      this.page.drawText(lead, { x: nameX, y: nameY, size: nameSize, font: this.bold, color: WHITE });
      if (accent) {
        const leadWidth = this.bold.widthOfTextAtSize(lead, nameSize);
        this.page.drawText(accent, {
          x: nameX + leadWidth + 5,
          y: nameY,
          size: nameSize,
          font: this.bold,
          color: SILVER,
        });
      }
    }

    const titleY = this.logo ? PAGE_H - 44 : PAGE_H - 56;
    this.drawRight("FACTURE", titleY, 16, this.bold, WHITE);
    this.drawRight(this.number, titleY - 18, 9, this.font, SILVER);
    this.drawRight(issuedOn, titleY - 32, 8, this.font, SILVER);
    this.y = PAGE_H - band - 28;
  }

  drawParties(company: InvoiceCompany, dossier: InvoiceDossier) {
    const left = [company.name, ...companyLines(company)];
    const right = [dossier.customer, dossier.email, dossier.phone];
    const leftLines = left.flatMap((line, index) => wrap(line, index === 0 ? this.bold : this.font, 10, 248));
    const rightLines = right.flatMap((line, index) => wrap(line, index === 0 ? this.bold : this.font, 10, 247));
    const height = 30 + Math.max(leftLines.length, rightLines.length) * 14;
    this.ensure(height);
    const top = this.y;
    this.drawColumn("Entreprise", left, MARGIN, top, 248);
    this.drawColumn("Client", right, MARGIN + 268, top, 247);
    this.y = top - height - 16;
  }

  drawMeta(dossier: InvoiceDossier, issuedOn: string) {
    const period =
      dossier.startDate && dossier.endDate
        ? `${formatDate(dossier.startDate)} - ${formatDate(dossier.endDate)}${dossier.days != null ? ` · ${dossier.days} jour${dossier.days > 1 ? "s" : ""}` : ""}`
        : "—";
    const status =
      dossier.kind === "rental"
        ? RENTAL_STATUS_LABELS[dossier.status as keyof typeof RENTAL_STATUS_LABELS]
        : SALE_STATUS_LABELS[dossier.status as keyof typeof SALE_STATUS_LABELS];
    const items = [
      ["Prestation", dossier.kind === "rental" ? "Location" : "Vente"],
      ["Véhicule", `${dossier.vehicle} · ${dossier.vehicleYear}`],
      ["Période", period],
      ["Statut du dossier", status],
      ["Date d'émission", issuedOn],
      ["Situation", BALANCE_LABEL[dossier.balance]],
    ];
    this.ensure(78);
    this.page.drawRectangle({ x: MARGIN, y: this.y - 72, width: PAGE_W - MARGIN * 2, height: 72, color: MIST });
    items.forEach((item, index) => {
      const column = index % 3;
      const row = Math.floor(index / 3);
      const x = MARGIN + 12 + column * 170;
      const y = this.y - 22 - row * 32;
      this.page.drawText(pdfText(item[0].toUpperCase()), { x, y, size: 7, font: this.bold, color: BRIGHT });
      const value = wrap(item[1], this.font, 9, 156)[0] ?? "";
      const valueColor = item[0] === "Situation" ? BALANCE_COLOR[dossier.balance] : INK;
      this.page.drawText(value, { x, y: y - 13, size: 9, font: this.bold, color: valueColor });
    });
    this.y -= 88;
  }

  drawService(dossier: InvoiceDossier) {
    const description =
      dossier.kind === "rental"
        ? `Location de ${dossier.vehicle} · ${dossier.vehicleYear}`
        : `Vente de ${dossier.vehicle} · ${dossier.vehicleYear}`;
    const detail = serviceDetail(dossier);
    const amount = dossier.expected == null ? "Non renseigné" : formatPrice(dossier.expected);
    this.sectionTitle("Désignation");
    this.tableHeader(["Désignation", "Montant"], [0, 390]);
    const lines = wrap(`${description}. ${detail}`, this.font, 9, 370);
    const rowHeight = Math.max(28, 16 + lines.length * 12);
    this.ensure(rowHeight);
    const top = this.y;
    this.page.drawRectangle({ x: MARGIN, y: top - rowHeight, width: PAGE_W - MARGIN * 2, height: rowHeight, color: WHITE });
    this.page.drawRectangle({ x: MARGIN, y: top - rowHeight, width: PAGE_W - MARGIN * 2, height: rowHeight, borderColor: LINE, borderWidth: 0.6 });
    lines.forEach((line, index) => {
      this.page.drawText(line, { x: MARGIN + 10, y: top - 16 - index * 12, size: 9, font: this.font, color: INK });
    });
    this.drawRight(amount, top - 16, 9, this.bold, BLUE, 10);
    this.y = top - rowHeight - 18;
  }

  drawPayments(dossier: InvoiceDossier) {
    this.sectionTitle("Versements");
    const columns = [0, 36, 120, 210, 300, 400];
    this.tableHeader(["N°", "Date", "Statut", "Versement", "Cumul", "Reste"], columns);

    if (dossier.installments.length === 0) {
      this.ensure(28);
      this.page.drawText(pdfText("Aucun versement enregistré."), {
        x: MARGIN + 10,
        y: this.y - 16,
        size: 9,
        font: this.font,
        color: MUTED,
      });
      this.y -= 34;
      return;
    }

    dossier.installments.forEach((payment, index) => {
      const rowHeight = payment.counted ? 22 : 32;
      this.ensure(rowHeight);
      const top = this.y;
      if (index % 2 === 0) {
        this.page.drawRectangle({
          x: MARGIN,
          y: top - rowHeight,
          width: PAGE_W - MARGIN * 2,
          height: rowHeight,
          color: MIST,
        });
      }
      const baseline = top - 15;
      const cells = [
        String(index + 1),
        formatDate(payment.paidAt ?? payment.createdAt),
        PAYMENT_STATUS_LABELS[payment.status],
        formatPrice(payment.amount),
        payment.cumulative == null ? "—" : formatPrice(payment.cumulative),
        payment.remaining == null ? "—" : formatPrice(payment.remaining),
      ];
      cells.forEach((cell, cellIndex) => {
        const color = cellIndex === 2 ? STATUS_COLOR[payment.status] : INK;
        const face = cellIndex >= 3 ? this.bold : this.font;
        this.page.drawText(pdfText(cell), {
          x: MARGIN + 8 + columns[cellIndex],
          y: baseline,
          size: 8,
          font: face,
          color,
        });
      });
      if (!payment.counted) {
        this.page.drawText("Hors cumul", {
          x: MARGIN + 8 + columns[2],
          y: baseline - 11,
          size: 7,
          font: this.bold,
          color: BALANCE_COLOR.unknown,
        });
      }
      this.y = top - rowHeight;
    });
    this.y -= 16;
  }

  drawTotals(dossier: InvoiceDossier) {
    const remainder = dossier.expected == null ? null : Math.max(dossier.expected - dossier.received, 0);
    const rows = [
      ["Dû", dossier.expected == null ? "Non renseigné" : formatPrice(dossier.expected), INK],
      ["Cumul encaissé", formatPrice(dossier.received), BALANCE_COLOR.settled],
      ["Reste à payer", remainder == null ? "Non calculé" : formatPrice(remainder), BALANCE_COLOR[dossier.balance]],
    ] as const;
    const height = 28 + rows.length * 22;
    this.ensure(height);
    const boxX = PAGE_W - MARGIN - 250;
    const top = this.y;
    this.page.drawRectangle({ x: boxX, y: top - height, width: 250, height, color: MIST });
    this.page.drawRectangle({ x: boxX, y: top - height, width: 4, height, color: BRIGHT });
    this.page.drawText("SITUATION", { x: boxX + 16, y: top - 18, size: 8, font: this.bold, color: BRIGHT });
    rows.forEach((row, index) => {
      const y = top - 40 - index * 22;
      this.page.drawText(pdfText(row[0]), { x: boxX + 16, y, size: 9, font: this.font, color: MUTED });
      const width = this.bold.widthOfTextAtSize(pdfText(row[1]), 10);
      this.page.drawText(pdfText(row[1]), { x: boxX + 234 - width, y, size: 10, font: this.bold, color: row[2] });
    });
    this.y = top - height - 20;
  }

  drawFooter(companyName: string) {
    this.ensure(42);
    this.page.drawRectangle({ x: MARGIN, y: this.y - 1, width: PAGE_W - MARGIN * 2, height: 1, color: LINE });
    this.page.drawText(pdfText(companyName), { x: MARGIN, y: this.y - 16, size: 8, font: this.bold, color: BLUE });
    this.page.drawText("Document établi à partir du dossier enregistré.", {
      x: MARGIN,
      y: this.y - 28,
      size: 8,
      font: this.font,
      color: MUTED,
    });
  }

  private drawColumn(title: string, lines: string[], x: number, top: number, width: number) {
    this.page.drawText(pdfText(title.toUpperCase()), { x, y: top - 12, size: 8, font: this.bold, color: BRIGHT });
    const wrapped = lines.flatMap((line) => wrap(line, this.font, 10, width));
    wrapped.forEach((line, index) => {
      this.page.drawText(line, { x, y: top - 30 - index * 14, size: 10, font: index === 0 ? this.bold : this.font, color: INK });
    });
  }

  private sectionTitle(title: string) {
    this.ensure(22);
    this.page.drawText(pdfText(title.toUpperCase()), { x: MARGIN, y: this.y - 12, size: 8, font: this.bold, color: BRIGHT });
    this.y -= 20;
  }

  private tableHeader(labels: string[], offsets: number[]) {
    this.ensure(22);
    const top = this.y;
    this.page.drawRectangle({ x: MARGIN, y: top - 20, width: PAGE_W - MARGIN * 2, height: 20, color: BLUE });
    labels.forEach((label, index) => {
      this.page.drawText(pdfText(label), {
        x: MARGIN + 8 + offsets[index],
        y: top - 14,
        size: 8,
        font: this.bold,
        color: WHITE,
      });
    });
    this.y = top - 20;
  }

  private roundedRect(
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
    color: ReturnType<typeof rgb>,
    opacity = 1,
    borderColor?: ReturnType<typeof rgb>,
    borderWidth = 0,
  ) {
    const r = Math.min(radius, width / 2, height / 2);
    const path = [
      `M ${r} 0`,
      `H ${width - r}`,
      `Q ${width} 0 ${width} ${r}`,
      `V ${height - r}`,
      `Q ${width} ${height} ${width - r} ${height}`,
      `H ${r}`,
      `Q 0 ${height} 0 ${height - r}`,
      `V ${r}`,
      `Q 0 0 ${r} 0`,
      "Z",
    ].join(" ");
    this.page.drawSvgPath(path, {
      x,
      y: y + height,
      color,
      opacity,
      borderColor,
      borderWidth: borderWidth > 0 ? borderWidth : undefined,
    });
  }

  private drawRight(text: string, y: number, size: number, font: PDFFont, color: ReturnType<typeof rgb>, rightPad = 0) {
    const value = pdfText(text);
    const width = font.widthOfTextAtSize(value, size);
    this.page.drawText(value, { x: PAGE_W - MARGIN - rightPad - width, y, size, font, color });
  }

  private ensure(height: number) {
    if (this.y - height >= 46) {
      return;
    }

    this.page = this.pdf.addPage([PAGE_W, PAGE_H]);
    this.page.drawRectangle({ x: 0, y: PAGE_H - 28, width: PAGE_W, height: 28, color: BLUE });
    this.page.drawText(pdfText(`Facture ${this.number}`), {
      x: MARGIN,
      y: PAGE_H - 18,
      size: 9,
      font: this.bold,
      color: WHITE,
    });
    this.y = PAGE_H - 52;
  }
}

function companyLines(company: InvoiceCompany) {
  const lines = [
    company.phone ? `Téléphone ${company.phone}` : null,
    company.email,
    company.address,
    company.whatsapp ? `WhatsApp ${company.whatsapp}` : null,
  ].filter((line): line is string => Boolean(line));

  return lines.length > 0 ? lines : ["Coordonnées non renseignées."];
}

function serviceDetail(dossier: InvoiceDossier) {
  if (dossier.kind === "rental") {
    if (dossier.dailyPrice == null || dossier.days == null || dossier.expected == null) {
      return "Le prix par jour n'est pas renseigné. Le reste ne peut pas être calculé.";
    }

    return `${formatPrice(dossier.dailyPrice)} × ${dossier.days} jour${dossier.days > 1 ? "s" : ""} = ${formatPrice(dossier.expected)}`;
  }

  if (dossier.expected == null) {
    return "Le prix de vente n'est pas renseigné. Le reste ne peut pas être calculé.";
  }

  return `Prix de vente = ${formatPrice(dossier.expected)}`;
}

async function embedLogo(pdf: PDFDocument, bytes: Uint8Array | undefined) {
  if (!bytes || bytes.byteLength === 0) {
    return null;
  }

  try {
    return await pdf.embedJpg(bytes);
  } catch {
    return null;
  }
}

function splitName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length < 2) {
    return { lead: name.trim(), accent: "" };
  }

  return { lead: parts.slice(0, -1).join(" "), accent: parts[parts.length - 1] ?? "" };
}

function initials(name: string) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "");

  return letters.join("").toUpperCase() || "B";
}

function pdfText(value: string) {
  return value
    .replace(/[\u202F\u00A0]/g, " ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\u0000-\u00FF]/g, "");
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number) {
  const words = pdfText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;

    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
      continue;
    }

    if (current) {
      lines.push(current);
    }

    current = word;
  }

  if (current) {
    lines.push(current);
  }

  return lines.length > 0 ? lines : [""];
}
