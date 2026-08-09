/**
 * Client-side approximation of the Android app's ExifUtils.isOriginalCameraPhoto().
 * A post image is accepted when it is a supported image file that still carries
 * real camera EXIF (Make / Model / DateTimeOriginal) or came from a camera-like
 * source (DCIM / Camera path). Screenshots and downloaded images are skipped.
 */

const CAMERA_TAGS = new Set([0x010f, 0x0110, 0x9003]); // Make, Model, DateTimeOriginal

const JPEG_SIGNATURE = [0xff, 0xd8];
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];
const SUPPORTED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "heic", "heif"]);

export function isSupportedImageFile(file: File): boolean {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (SUPPORTED_EXTENSIONS.has(ext)) return true;
  return file.type.startsWith("image/");
}

function hasMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  const jpeg = bytes[0] === JPEG_SIGNATURE[0] && bytes[1] === JPEG_SIGNATURE[1];
  const png =
    bytes[0] === PNG_SIGNATURE[0] &&
    bytes[1] === PNG_SIGNATURE[1] &&
    bytes[2] === PNG_SIGNATURE[2] &&
    bytes[3] === PNG_SIGNATURE[3];
  const webp =
    bytes.length >= 12 &&
    ascii(bytes, 0, 4) === "RIFF" &&
    ascii(bytes, 8, 12) === "WEBP";
  return jpeg || png || webp;
}

function hasCameraExif(bytes: Uint8Array): boolean {
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    const marker = (bytes[offset] << 8) | bytes[offset + 1];
    if ((marker & 0xff00) !== 0xff00) break;
    const len = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (len < 2) break;
    if (marker === 0xffe1) {
      const app1 = bytes.subarray(offset + 4, offset + 2 + len);
      if (app1.length >= 6 && ascii(app1, 0, 6) === "Exif\u0000\u0000") {
        return parseTiff(app1.subarray(6));
      }
    }
    offset += 2 + len;
  }
  return false;
}

function parseTiff(tiff: Uint8Array): boolean {
  if (tiff.length < 8) return false;
  const byteOrder = ascii(tiff, 0, 2);
  if (byteOrder !== "II" && byteOrder !== "MM") return false;
  const little = byteOrder === "II";
  const read16 = (o: number): number =>
    little ? tiff[o]! | (tiff[o + 1]! << 8) : (tiff[o]! << 8) | tiff[o + 1]!;
  const read32 = (o: number): number =>
    little
      ? (tiff[o]! | (tiff[o + 1]! << 8) | (tiff[o + 2]! << 16) | (tiff[o + 3]! << 24)) >>> 0
      : ((tiff[o]! << 24) | (tiff[o + 1]! << 16) | (tiff[o + 2]! << 8) | tiff[o + 3]!) >>> 0;
  if (read16(2) !== 42) return false;
  const ifd0 = read32(4);
  if (ifd0 > tiff.length - 2) return false;
  const count = read16(ifd0);
  const entries = Math.min(count, 128);
  for (let i = 0; i < entries; i++) {
    const base = ifd0 + 2 + i * 12;
    if (base + 12 > tiff.length) break;
    if (!CAMERA_TAGS.has(read16(base))) continue;
    const type = read16(base + 2);
    const value = read32(base + 8);
    if (type === 2 && value > 0) return true;
  }
  return false;
}

function hasCameraLikeSource(file: File): boolean {
  const path = [file.name, (file as File & { webkitRelativePath?: string }).webkitRelativePath ?? ""]
    .join("/")
    .toLowerCase()
    .replace(/\\/g, "/");
  return (
    path.includes("/dcim/") ||
    path.includes("dcim/camera") ||
    path.includes("/camera/") ||
    path.endsWith("/camera")
  );
}

export function hasCameraEvidence(file: File, bytes: Uint8Array): boolean {
  if (!isSupportedImageFile(file) && !hasMagicBytes(bytes)) return false;
  return hasCameraExif(bytes) || hasCameraLikeSource(file);
}

export function readFileBytes(file: File): Promise<Uint8Array> {
  return file.arrayBuffer().then((buffer) => new Uint8Array(buffer));
}

function ascii(bytes: Uint8Array, start: number, end: number): string {
  let out = "";
  for (let i = start; i < end && i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]!);
  }
  return out;
}
