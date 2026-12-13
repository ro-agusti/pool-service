// Client-side invoice helpers: PDF download (jsPDF, loaded on demand) and the "Send by email"
// mailto link.

import type { InvoiceLine } from '$lib/database';
import { formatDate } from '$lib/utils/format';

/** Business details printed on the invoice (org_settings or the invoice's org_snapshot). */
export interface InvoiceOrg {
	business_name: string | null;
	abn: string | null;
	phone: string | null;
	email: string | null;
	address: string | null;
	suburb: string | null;
	state: string | null;
	postcode: string | null;
	logo_url: string | null;
}

export interface InvoiceDocument {
	org: InvoiceOrg | null;
	invoice: { invoice_number: string | number | null; status: string | null } | null;
	customer: { name: string | null; email: string | null } | null;
	property: { address: string | null; suburb: string | null } | null;
	/** 'YYYY-MM-DD' of the visit. */
	date: string;
	lines: InvoiceLine[];
	total: number;
}

/** The business address on one line. */
export function orgAddress(org: InvoiceOrg): string {
	return [org.address, org.suburb, org.state, org.postcode].filter(Boolean).join(', ');
}

/** mailto: link with the invoice subject and a short message to the customer. */
export function invoiceMailto(doc: InvoiceDocument): string {
	const number = doc.invoice?.invoice_number ? ` #${doc.invoice.invoice_number}` : '';
	const date = formatDate(doc.date, 'long');
	const subject = encodeURIComponent(`Invoice${number} — ${date}`);
	const body = encodeURIComponent(
		`Hi ${doc.customer?.name ?? ''},\n\nPlease find your invoice for the pool service on ${date}.\n\nTotal: $${doc.total.toFixed(2)}\n\nThank you,\n${doc.org?.business_name ?? ''}`
	);
	return `mailto:${doc.customer?.email ?? ''}?subject=${subject}&body=${body}`;
}

/** Loads an image URL as a PNG data URL plus its aspect ratio. */
async function loadImage(url: string): Promise<{ data: string; ratio: number }> {
	const img = new Image();
	img.crossOrigin = 'anonymous';
	await new Promise<void>((resolve, reject) => {
		img.onload = () => resolve();
		img.onerror = () => reject(new Error(`Could not load ${url}`));
		img.src = url;
	});
	const canvas = document.createElement('canvas');
	canvas.width = img.width;
	canvas.height = img.height;
	canvas.getContext('2d')!.drawImage(img, 0, 0);
	return { data: canvas.toDataURL('image/png'), ratio: img.width / img.height };
}

/** Builds the invoice PDF and downloads it. */
export async function downloadInvoicePdf(d: InvoiceDocument): Promise<void> {
	const { default: jsPDF } = await import('jspdf');
	const { default: autoTable } = await import('jspdf-autotable');

	const doc = new jsPDF();
	const pageW = doc.internal.pageSize.getWidth();
	const right = pageW - 15;
	const dark = () => doc.setTextColor(15, 23, 42);
	const muted = () => doc.setTextColor(100, 116, 139);

	// Logo (skipped if it can't be loaded)
	let headerY = 20;
	if (d.org?.logo_url) {
		try {
			const logo = await loadImage(d.org.logo_url);
			const logoH = 12;
			doc.addImage(logo.data, 'PNG', 15, 10, logo.ratio * logoH, logoH);
			headerY = 28;
		} catch {
			/* skip logo on error */
		}
	}

	doc.setFontSize(20);
	dark();
	doc.text('INVOICE', right, 20, { align: 'right' });

	// Business details (left)
	doc.setFontSize(11);
	dark();
	doc.text(d.org?.business_name ?? '', 15, headerY);
	let infoY = headerY + 6;
	doc.setFontSize(9);
	muted();
	const orgLines = [
		d.org?.abn ? `ABN: ${d.org.abn}` : null,
		d.org?.phone,
		d.org?.email,
		d.org?.address ? orgAddress(d.org) : null
	];
	for (const line of orgLines) {
		if (!line) continue;
		doc.text(line, 15, infoY);
		infoY += 5;
	}

	// Number, date, status (right)
	let metaY = 28;
	if (d.invoice?.invoice_number) {
		doc.setFontSize(10);
		dark();
		doc.text(`#${d.invoice.invoice_number}`, right, metaY, { align: 'right' });
		metaY += 6;
	}
	doc.setFontSize(9);
	muted();
	doc.text(`Date: ${formatDate(d.date, 'long')}`, right, metaY, { align: 'right' });
	metaY += 5;
	doc.text(`Status: ${d.invoice?.status ?? 'pending'}`, right, metaY, { align: 'right' });

	const dividerY = Math.max(infoY, metaY) + 5;
	doc.setDrawColor(226, 232, 240);
	doc.line(15, dividerY, right, dividerY);

	// Bill to
	let billY = dividerY + 8;
	doc.setFontSize(8);
	muted();
	doc.text('BILL TO', 15, billY);
	billY += 6;
	doc.setFontSize(10);
	dark();
	doc.text(d.customer?.name ?? '', 15, billY);
	billY += 5;
	doc.setFontSize(9);
	muted();
	if (d.customer?.email) {
		doc.text(d.customer.email, 15, billY);
		billY += 5;
	}
	if (d.property?.address) {
		const suburb = d.property.suburb ? `, ${d.property.suburb}` : '';
		doc.text(`${d.property.address}${suburb}`, 15, billY);
		billY += 5;
	}

	autoTable(doc, {
		startY: billY + 6,
		head: [['Description', 'Qty', 'Unit', 'Unit Price', 'Total']],
		body: d.lines.map((l) => [
			l.name,
			l.qty,
			l.unit,
			`$${l.unit_price.toFixed(2)}`,
			`$${l.total.toFixed(2)}`
		]),
		foot: [['', '', '', 'Total', `$${d.total.toFixed(2)}`]],
		headStyles: { fillColor: [14, 165, 233], textColor: 255, fontSize: 9 },
		footStyles: { fillColor: [248, 250, 252], textColor: [15, 23, 42], fontStyle: 'bold' },
		bodyStyles: { fontSize: 9 },
		columnStyles: {
			0: { cellWidth: 'auto' },
			1: { halign: 'right', cellWidth: 20 },
			2: { cellWidth: 20 },
			3: { halign: 'right', cellWidth: 25 },
			4: { halign: 'right', cellWidth: 25 }
		}
	});

	const customer = d.customer?.name?.replace(/\s+/g, '_') ?? 'invoice';
	const num = d.invoice?.invoice_number ? `_${d.invoice.invoice_number}` : '';
	doc.save(`invoice${num}_${customer}_${d.date}.pdf`);
}
