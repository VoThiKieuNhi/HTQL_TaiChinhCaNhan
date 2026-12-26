import { deflateSync, inflateSync } from 'node:zlib';
import { ApiError } from './ApiError.js';

const signature = Buffer.from('89504e470d0a1a0a', 'hex');
const badImage = () => new ApiError(400, 'Ảnh không hợp lệ. Vui lòng chọn lại ảnh.');
function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4); checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

// The browser converts selected JPEG/PNG/WebP to a 256px PNG. Verify and
// rebuild only its pixel stream, stripping metadata and bounding decompression.
export function sanitizeAvatar(dataUrl) {
  if (typeof dataUrl !== 'string' || dataUrl.length > 1400000 || !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(dataUrl)) throw badImage();
  const raw = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64');
  if (raw.length > 1048576 || raw.length < 45 || !raw.subarray(0, 8).equals(signature)) throw badImage();
  let offset = 8, header, ended = false;
  const compressed = [];
  while (offset + 12 <= raw.length) {
    const length = raw.readUInt32BE(offset);
    if (length > 1048576 || offset + length + 12 > raw.length) throw badImage();
    const name = raw.toString('ascii', offset + 4, offset + 8);
    const data = raw.subarray(offset + 8, offset + 8 + length);
    if (crc32(raw.subarray(offset + 4, offset + 8 + length)) !== raw.readUInt32BE(offset + 8 + length)) throw badImage();
    if (name === 'IHDR') { if (header || offset !== 8 || length !== 13) throw badImage(); header = data; }
    else if (name === 'IDAT') compressed.push(data);
    else if (name === 'IEND') { if (length) throw badImage(); ended = true; offset += 12; break; }
    else if (name[0] === name[0].toUpperCase()) throw badImage();
    offset += length + 12;
  }
  if (!header || !ended || offset !== raw.length || !compressed.length) throw badImage();
  const width = header.readUInt32BE(0), height = header.readUInt32BE(4), depth = header[8], type = header[9];
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[type];
  if (!width || !height || width > 256 || height > 256 || depth !== 8 || !channels || header[10] || header[11] || header[12]) throw badImage();
  const stride = width * channels + 1, expected = stride * height;
  let pixels;
  try { pixels = inflateSync(Buffer.concat(compressed), { maxOutputLength: expected }); } catch { throw badImage(); }
  if (pixels.length !== expected) throw badImage();
  for (let row = 0; row < height; row++) if (pixels[row * stride] > 4) throw badImage();
  const safe = Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
  return `data:image/png;base64,${safe.toString('base64')}`;
}
