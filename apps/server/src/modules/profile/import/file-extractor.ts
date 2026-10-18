import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

export function validateUploadFile(filePath: string, originalName: string, mimeType: string): Buffer {
  const ext = path.extname(originalName).toLowerCase();
  if (ext !== '.pdf' && ext !== '.docx') {
    throw new Error(`Unsupported file extension '${ext}'. Only PDF and DOCX files are allowed.`);
  }

  const buffer = fs.readFileSync(filePath);
  if (buffer.length > 10 * 1024 * 1024) {
    throw new Error('File size exceeds the 10MB limit.');
  }

  if (ext === '.pdf' || mimeType === 'application/pdf') {
    const isPdfHeader =
      buffer.length >= 4 &&
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46; // %PDF
    if (!isPdfHeader) {
      throw new Error('Uploaded file is not a valid PDF document (invalid file header).');
    }
  } else if (
    ext === '.docx' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    const isZipHeader =
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04; // PK\x03\x04
    if (!isZipHeader) {
      throw new Error('Uploaded file is not a valid DOCX document (invalid file header).');
    }
  }

  return buffer;
}

export async function extractDocumentRawText(
  filePath: string,
  ext: string,
  buffer: Buffer
): Promise<string> {
  if (ext === '.pdf') {
    const data = await pdfParse(buffer);
    return data.text || '';
  } else if (ext === '.docx') {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value || '';
  }
  throw new Error(`Unsupported document extension: ${ext}`);
}
