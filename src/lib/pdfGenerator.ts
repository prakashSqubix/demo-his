import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * PDF Generation Utility
 * Converts HTML elements to PDF for print-ready output with proper multi-page support
 */

export interface PDFOptions {
  filename?: string;
  orientation?: 'portrait' | 'landscape';
  format?: 'a4' | 'letter';
  quality?: number;
  scale?: number;
}

/**
 * Generate PDF from HTML element with proper multi-page handling
 * @param element - HTML element to convert to PDF
 * @param options - PDF generation options
 * @returns Promise that resolves when PDF is generated
 */
export async function generatePDF(
  element: HTMLElement,
  options: PDFOptions = {}
): Promise<void> {
  const {
    filename = 'document.pdf',
    orientation = 'portrait',
    format = 'a4',
    quality = 1,
    scale = 2,
  } = options;

  try {
    // Convert HTML to canvas with high quality
    const canvas = await html2canvas(element, {
      scale: scale,
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: '#ffffff',
      imageTimeout: 0,
      // Ensure images are loaded properly
      onclone: (clonedDoc) => {
        const clonedElement = clonedDoc.querySelector(
          `[data-pdf-element="true"]`
        ) as HTMLElement;
        if (clonedElement) {
          clonedElement.style.display = 'block';
        }
      },
    });

    // Get PDF dimensions based on format
    const pdfWidth = format === 'a4' ? 210 : 215.9; // mm
    const pdfHeight = format === 'a4' ? 297 : 279.4; // mm

    // Calculate image dimensions to fit PDF width
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    // Create PDF
    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: format,
      compress: true,
    });

    // Convert canvas to image
    const imgData = canvas.toDataURL('image/png', quality);

    // Add image to PDF with proper multi-page handling
    if (imgHeight <= pdfHeight) {
      // Single page - fits completely
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    } else {
      // Multiple pages needed
      let heightLeft = imgHeight;
      let position = 0;

      // First page
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      // Additional pages
      while (heightLeft > 0) {
        position -= pdfHeight; // Move up by one page height
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }
    }

    // Save PDF
    pdf.save(filename);
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF');
  }
}

/**
 * Generate PDF and return as Blob (for preview or upload)
 * @param element - HTML element to convert to PDF
 * @param options - PDF generation options
 * @returns Promise that resolves with PDF Blob
 */
export async function generatePDFBlob(
  element: HTMLElement,
  options: PDFOptions = {}
): Promise<Blob> {
  const {
    orientation = 'portrait',
    format = 'a4',
    quality = 1,
    scale = 2,
  } = options;

  try {
    const canvas = await html2canvas(element, {
      scale: scale,
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: '#ffffff',
      imageTimeout: 0,
    });

    const pdfWidth = format === 'a4' ? 210 : 215.9;
    const pdfHeight = format === 'a4' ? 297 : 279.4;
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;

    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: format,
      compress: true,
    });

    const imgData = canvas.toDataURL('image/png', quality);

    if (imgHeight <= pdfHeight) {
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
    } else {
      let heightLeft = imgHeight;
      let position = 0;

      // First page
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
      heightLeft -= pdfHeight;

      // Additional pages
      while (heightLeft > 0) {
        position -= pdfHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;
      }
    }

    return pdf.output('blob');
  } catch (error) {
    console.error('Error generating PDF blob:', error);
    throw new Error('Failed to generate PDF blob');
  }
}
