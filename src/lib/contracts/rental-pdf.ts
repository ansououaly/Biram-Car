import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import { RENTAL_CONTRACT_ARTICLES, RENTAL_CONTRACT_VERSION } from "@/lib/contracts/rental";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";

export type RentalContractCompany = {
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
};

export type RentalContractReservation = {
  customer: string;
  email: string;
  phone: string;
  vehicle: string;
  startDate: string;
  endDate: string;
  dailyPrice: number | null;
  acceptedAt: string;
  version: string;
};

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 40;
const NAVY = rgb(11 / 255, 31 / 255, 58 / 255);
const ORANGE = rgb(232 / 255, 106 / 255, 23 / 255);
const INK = rgb(18 / 255, 24 / 255, 43 / 255);
const MUTED = rgb(90 / 255, 99 / 255, 120 / 255);
const WHITE = rgb(1, 1, 1);

export async function buildRentalContractPdf(input: {
  company: RentalContractCompany;
  reservation?: RentalContractReservation;
}) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const page = new Page(pdf, font, bold);
  const reserved = input.reservation;

  page.band(reserved ? "CONTRAT DE LOCATION" : "CONDITIONS DE LOCATION");
  page.line(pdfText(input.company.name), 12, bold, NAVY);
  page.line(`Version ${reserved?.version ?? RENTAL_CONTRACT_VERSION}`, 9, font, MUTED);
  const contact = [input.company.phone, input.company.email, input.company.address].filter(Boolean).join(" · ");
  if (contact) {
    page.line(pdfText(contact), 9, font, MUTED);
  }
  page.gap(8);

  if (reserved) {
    page.line("Réservation enregistrée", 11, bold, ORANGE);
    page.line(pdfText(`Locataire : ${reserved.customer}`), 10, font, INK);
    page.line(pdfText(`${reserved.email} · ${reserved.phone}`), 10, font, INK);
    page.line(pdfText(`Véhicule : ${reserved.vehicle}`), 10, font, INK);
    page.line(
      pdfText(`Période : ${formatDate(reserved.startDate)} - ${formatDate(reserved.endDate)}`),
      10,
      font,
      INK,
    );
    if (reserved.dailyPrice != null) {
      page.line(pdfText(`Prix : ${formatPrice(reserved.dailyPrice)} / jour`), 10, font, INK);
    }
    page.line(pdfText(`Accepté le ${formatDateTime(reserved.acceptedAt)}`), 10, bold, INK);
    page.gap(8);
    page.paragraph(
      "Ce document est établi à partir de la réservation enregistrée. L'heure d'acceptation est celle du serveur.",
    );
  } else {
    page.paragraph(
      "Ces conditions présentent le contrat de location Biram Car. Elles ne constituent pas une réservation. Le contrat d'une demande reprend le véhicule, les dates et le locataire après l'enregistrement.",
    );
  }

  for (const article of RENTAL_CONTRACT_ARTICLES) {
    page.gap(8);
    page.line(pdfText(article.title), 11, bold, NAVY);
    for (const paragraph of article.paragraphs) {
      page.paragraph(paragraph);
    }
  }

  page.gap(12);
  page.line("Biram Car — location de véhicule sans chauffeur.", 8, font, MUTED);
  pdf.setTitle(reserved ? `Contrat de location ${reserved.customer}` : "Conditions de location Biram Car");
  pdf.setAuthor(pdfText(input.company.name));
  return pdf.save();
}

class Page {
  private page: PDFPage;
  private y: number;

  constructor(
    private pdf: PDFDocument,
    private font: PDFFont,
    private bold: PDFFont,
  ) {
    this.page = pdf.addPage([PAGE_W, PAGE_H]);
    this.y = PAGE_H - 36;
  }

  band(title: string) {
    this.page.drawRectangle({ x: 0, y: PAGE_H - 28, width: PAGE_W, height: 28, color: NAVY });
    this.page.drawRectangle({ x: 0, y: PAGE_H - 32, width: PAGE_W, height: 4, color: ORANGE });
    this.page.drawText(pdfText(title), { x: MARGIN, y: PAGE_H - 19, size: 11, font: this.bold, color: WHITE });
    this.y = PAGE_H - 52;
  }

  line(text: string, size: number, font: PDFFont, color: ReturnType<typeof rgb>) {
    this.ensure(size + 6);
    this.page.drawText(pdfText(text), { x: MARGIN, y: this.y, size, font, color });
    this.y -= size + 5;
  }

  paragraph(text: string) {
    for (const row of wrap(text, this.font, 10, PAGE_W - MARGIN * 2)) {
      this.line(row, 10, this.font, INK);
    }
  }

  gap(amount: number) {
    this.y -= amount;
  }

  private ensure(height: number) {
    if (this.y - height >= 48) {
      return;
    }

    this.page = this.pdf.addPage([PAGE_W, PAGE_H]);
    this.page.drawRectangle({ x: 0, y: PAGE_H - 22, width: PAGE_W, height: 22, color: NAVY });
    this.y = PAGE_H - 40;
  }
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

  return lines;
}
