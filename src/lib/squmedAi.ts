import Tesseract from 'tesseract.js';
import jsQR from 'jsqr';
import { QR as AadharQR } from '@xone-labs/aadharjs';

export interface ExtractionResult {
  text: string;
  fields: {
    idNumber: string | null;
    name: string | null;
    dob: string | null;
    gender: string | null;
    address: string | null;
    type: 'AADHAAR' | 'PAN' | 'UNKNOWN';
  };
}

export interface ExtractionResponse {
  ok: boolean;
  result?: ExtractionResult;
  error?: string;
}

// Regex patterns from pan-aadhaar-ocr (and enhanced for other fields)
const PATTERNS = {
  PAN: {
    NUMBER: /[A-Z]{5}[0-9]{4}[A-Z]{1}/,
    // PAN cards often have date below name, format DD/MM/YYYY
    DOB: /\d{2}[\/\-]\d{2}[\/\-]\d{4}/, 
  },
  AADHAAR: {
    // pan-aadhaar-ocr uses /\d{4}\s?\d{4}\s?\d{4}/ which matches 12 digit with optional spaces
    NUMBER: /\d{4}\s?\d{4}\s?\d{4}/,
    DOB: /DOB\s*:\s*(\d{2}\/\d{2}\/\d{4})|(\d{2}\/\d{2}\/\d{4})/i,
    GENDER: /(MALE|FEMALE|TRANSGENDER)/i,
    // Basic address capture (very rough, looking for Pin code)
    PINCODE: /\b\d{6}\b/
  }
};

// Helper: Get raw ImageData for QR scanning (no thresholding)
const getRawImageData = (imageSource: string): Promise<ImageData> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => {
            // Limit size for performance, but usually QR needs good res
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) { reject(new Error("Canvas context init failed")); return; }
            
            // Max width 1500 for QR to be safe
            const targetWidth = Math.min(img.width, 1500); 
            const scale = targetWidth / img.width;
            const targetHeight = img.height * scale;

            canvas.width = targetWidth;
            canvas.height = targetHeight;

            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
            resolve(ctx.getImageData(0, 0, targetWidth, targetHeight));
        };
        img.onerror = reject;
        img.src = imageSource;
    });
};

// Helper to preprocess image (Resize & Binarize) to improve OCR accuracy
// Replicates the logic of sharp().resize(1000).threshold(150)
const preprocessImage = (imageSource: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      // 1. Resize to ~1000px width (maintaining aspect ratio)
      const targetWidth = 1000;
      const scale = targetWidth / img.width;
      const targetHeight = img.height * scale;

      canvas.width = targetWidth;
      canvas.height = targetHeight;

      // Draw original image resized
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      // 2. Binarize (Thresholding)
      const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
      const data = imageData.data;
      const threshold = 150; // Value from pan-aadhaar-ocr

      for (let i = 0; i < data.length; i += 4) {
        // Convert to grayscale: 0.2126 * R + 0.7152 * G + 0.0722 * B
        const avg = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        // Threshold
        const val = avg > threshold ? 255 : 0;
        
        data[i] = val;     // R
        data[i + 1] = val; // G
        data[i + 2] = val; // B
        // Alpha (data[i+3]) remains unchanged
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/jpeg'));
    };
    img.onerror = (err) => reject(err);
    img.src = imageSource;
  });
};

const formatAadharAddress = (addr: any) => {
    if (!addr) return '';
    // Handle both old XML style (some libs return just string) and new object
    if (typeof addr === 'string') return addr as string;
    
    // Construct address from components
    const parts = [
        addr.house, addr.street, addr.landmark, addr.loc, 
        addr.po, addr.dist, addr.subdist, addr.state, addr.pincode
    ].filter(Boolean); // Remove null/undefined/empty
    
    return parts.join(', ');
};

/**
 * Extract details from an identity card image using Tesseract.js
 * Mimics the logic of pan-aadhaar-ocr but runs in browser.
 */
export const extractIdentityDetails = async (
  imageSource: string, 
  type: 'Aadhar Card' | 'PAN Card'
): Promise<ExtractionResponse> => {
  try {
    const fields: ExtractionResult['fields'] = {
      idNumber: null,
      name: null,
      dob: null,
      gender: null,
      address: null,
      type: 'UNKNOWN'
    };

    let cleanText = "";

    // 1. Try QR Scan for Aadhar
    if (type === 'Aadhar Card') {
        fields.type = 'AADHAAR';
        try {
            const rawImage = await getRawImageData(imageSource);
            // jsQR expects Uint8ClampedArray (r,g,b,a)
            const code = jsQR(rawImage.data, rawImage.width, rawImage.height);
            
            if (code) {
                console.log("QR Code Found!", code.data);
                // Try decoding Aadhar secure QR
                const decoded = AadharQR.decode(code.data);
                
                if (decoded) {
                    // console.log("Decoded Aadhar QR:", decoded);
                    fields.name = decoded.name || null;
                    
                    // Decode DOB
                    // AadharJS might return YYYY-MM-DD or DD-MM-YYYY depending on version
                    // We'll trust it or simple validation
                    fields.dob = decoded.dob ? decoded.dob.replace(/-/g, '/') : null;
                    
                    fields.gender = decoded.gender || null;
                    
                    // Address
                    if (decoded.address) {
                        if (typeof decoded.address === 'object') {
                            const a = decoded.address;
                             // Map standard fields if possible (checking type definition)
                             // Address interface: { address: string, city: string, state: string, pincode: number, country: string } -> simplified in new version?
                             // Or detailed? Let's assume detailed components might be in 'address' string or separate.
                             // Actually user shared interface: { address: string; city: string; state: string; pincode: number; country: string; }
                             // The 'address' field in Address object is likely the street part.
                             const parts = [a.address, a.city, a.state, a.pincode, a.country].filter(Boolean);
                             fields.address = parts.join(', ');
                        } else {
                            fields.address = String(decoded.address);
                        }
                    } else {
                         // Fallback if signature has it?
                    }

                    // Aadhar number is masked in secure QR usually.
                    // We still need OCR to find the printed 12-digit number.
                }
            } else {
                console.log("No QR Code found in image.");
            }
        } catch (e) {
            console.warn("QR Scanning/Decoding failed or skipped:", e);
        }
    } else {
        fields.type = 'PAN';
    }

    // 2. Run OCR (Always run to find ID Number and fallback fields)
    // Preprocess image to improve accuracy (Resize + Threshold)
    const processedImage = await preprocessImage(imageSource);

    // Perform OCR
    const { data: { text } } = await Tesseract.recognize(
      processedImage,
      'eng',
      { 
        logger: _m => {}, // silence logger
      }
    );

    cleanText = text;
    // Split into non-empty lines and clean them
    const lines = cleanText.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    // ... (Keep existing Heuristic Logic for ID Number & Fallbacks) ...
    // Note: We only overwrite fields if they are null (meaning QR didn't catch them)
    // EXCEPT ID Number, which we always want from OCR.

    if (type === 'PAN Card') {
      
      // 1. ID Number
      const numMatch = cleanText.match(PATTERNS.PAN.NUMBER);
      fields.idNumber = numMatch ? numMatch[0] : null;

      // 2. DOB
      const dobMatch = cleanText.match(PATTERNS.PAN.DOB);
      fields.dob = dobMatch ? dobMatch[0] : null;

      // 3. Name (Heuristic for PAN)
      // Only run if we don't have name (logic is same)
      const noiseWords = ['INCOME', 'TAX', 'DEPARTMENT', 'GOVT', 'INDIA', 'PERMANENT', 'ACCOUNT', 'NUMBER', 'SIGNATURE', 'GOVERNMENT'];
      
      let candidateLines = lines;
      if (fields.dob) {
         const dobIndex = lines.findIndex(l => l.includes(fields.dob!) || PATTERNS.PAN.DOB.test(l));
         if (dobIndex !== -1) {
             candidateLines = lines.slice(0, dobIndex);
         }
      }

      candidateLines = candidateLines.filter(line => {
          const upper = line.toUpperCase();
          const isNoise = noiseWords.some(w => upper.includes(w));
          return !isNoise && line.length > 3 && /^[A-Z\s\.]+$/i.test(line); 
      });

      if (candidateLines.length > 0) {
          fields.name = candidateLines[0];
      }

    } else if (type === 'Aadhar Card') {
      
      // 1. ID Number (OCR is primary source for unmasked number on card)
      // Only set if not already set (which it isn't from QR)
      if (!fields.idNumber) {
          const numMatch = cleanText.match(PATTERNS.AADHAAR.NUMBER);
          fields.idNumber = numMatch ? numMatch[0] : null;
      }

      // 2. Falback for other fields if QR failed
      if (!fields.dob) {
          const dobMatch = cleanText.match(PATTERNS.AADHAAR.DOB);
          fields.dob = dobMatch ? (dobMatch[1] || dobMatch[0]) : null;
      }

      if (!fields.gender) {
          const genderMatch = cleanText.match(PATTERNS.AADHAAR.GENDER);
          fields.gender = genderMatch ? genderMatch[0].toUpperCase() : null;
      }

      // Name & Address heuristics (only if null)
      if (!fields.name) {
          const noiseWords = ['GOVERNMENT', 'INDIA', 'OF', 'MALE', 'FEMALE', 'DOB', 'YEAR', 'BIRTH', 'AADHAAR', 'VID', 'ISSUE', 'DATE'];
          
          let candidateLines = lines;
          // Filter robustly...
          const limitIndex = lines.findIndex(l => 
              (fields.dob && l.includes(fields.dob)) || 
              (fields.gender && l.includes(fields.gender)) ||
              (fields.idNumber && l.includes(fields.idNumber))
          );
          
          if (limitIndex > 0) {
              candidateLines = lines.slice(0, limitIndex);
          }

          candidateLines = candidateLines.filter(line => {
              const upper = line.toUpperCase();
              const isNoise = noiseWords.some(w => upper.includes(w));
              const hasNumbers = /\d/.test(line);
              return !isNoise && !hasNumbers && line.length > 2 && /^[a-zA-Z\s\.]+$/.test(line); 
          });

          if (candidateLines.length > 0) {
              fields.name = candidateLines[candidateLines.length - 1];
          }
      }

      if (!fields.address) {
          // 5. Address (Heuristic) OCR Fallback
          const pinRegex = /\b\d{6}\b/;
          const pinMatch = cleanText.match(pinRegex);
          
          if (pinMatch) {
              const pin = pinMatch[0];
              // default
              let foundAddr = `Pincode: ${pin}`;
              
              const pinIndex = lines.findIndex(l => l.includes(pin));
              const addressStartKeywords = ['Address', 'To', 'S/O', 'W/O', 'C/O', 'D/O'];
              
              let addressStartIndex = -1;
              for (let i = pinIndex; i >= 0; i--) {
                  if (addressStartKeywords.some(kw => lines[i].includes(kw) || lines[i].startsWith(kw))) {
                      addressStartIndex = i;
                      break;
                  }
              }

              if (addressStartIndex !== -1 && pinIndex !== -1 && pinIndex >= addressStartIndex) {
                  const addrLines = lines.slice(addressStartIndex, pinIndex + 1);
                  let fullAddr = addrLines.join(', ');
                  fullAddr = fullAddr.replace(/^(Address|To)\s*[:;-]?\s*/i, '');
                  foundAddr = fullAddr;
              } else if (pinIndex !== -1) {
                  const start = Math.max(0, pinIndex - 2);
                  foundAddr = lines.slice(start, pinIndex + 1).join(', ');
              }
              fields.address = foundAddr;
          }
      }
    }

    console.log('Full Extracted Text:', cleanText);
    console.log('Extracted Data:', fields);

    return {
      ok: true,
      result: {
        text: cleanText,
        fields
      }
    };

  } catch (error: any) {
    console.error('OCR Extraction failed:', error);
    return {
      ok: false,
      error: error.message || 'Failed to extract details'
    };
  }
};

// Deprecated: kept for reference or specific backwards compat if needed, 
// but we will update the consumer to use extractIdentityDetails
export const extractAadhaarDetails = async (base64Image: string) => {
    return extractIdentityDetails(base64Image, 'Aadhar Card');
};
