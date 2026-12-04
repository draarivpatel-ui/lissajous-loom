import { MODES, ORIENTATIONS, PAPER_SIZES, TAU, INK_MODES, normalizeRecipe } from './harmonograph.js';
import { PALETTE_IDS } from './palette.js';

const BASE64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const BASE64URL_LOOKUP = new Map([...BASE64URL_ALPHABET].map((character, index) => [character, index]));
const PAPER_IDS = Object.keys(PAPER_SIZES);
const PAYLOAD_LENGTH = 20;
const MAX_PAYLOAD_CHARACTERS = 1200;

function quantize(value) {
  const quantized = Number(value.toFixed(5));
  return Object.is(quantized, -0) ? 0 : quantized;
}

export function bytesToBase64Url(bytes) {
  let output = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index];
    const second = index + 1 < bytes.length ? bytes[index + 1] : 0;
    const third = index + 2 < bytes.length ? bytes[index + 2] : 0;
    output += BASE64URL_ALPHABET[first >> 2];
    output += BASE64URL_ALPHABET[((first & 0x03) << 4) | (second >> 4)];
    if (index + 1 < bytes.length) {
      output += BASE64URL_ALPHABET[((second & 0x0f) << 2) | (third >> 6)];
    }
    if (index + 2 < bytes.length) {
      output += BASE64URL_ALPHABET[third & 0x3f];
    }
  }
  return output;
}

function base64Value(character) {
  if (!BASE64URL_LOOKUP.has(character)) {
    throw new TypeError('Bookmark uses characters outside base64url');
  }
  return BASE64URL_LOOKUP.get(character);
}

export function base64UrlToBytes(payload) {
  if (typeof payload !== 'string' || payload.length === 0) {
    throw new TypeError('Bookmark payload must be a non empty string');
  }
  if (payload.length > MAX_PAYLOAD_CHARACTERS) {
    throw new RangeError('Bookmark payload is too long');
  }
  if (!/^[A-Za-z0-9_-]+$/.test(payload)) {
    throw new TypeError('Bookmark payload is not canonical base64url');
  }
  if (payload.length % 4 === 1) {
    throw new TypeError('Bookmark payload has impossible base64url length');
  }
  const output = [];
  const fullGroups = Math.floor(payload.length / 4) * 4;
  for (let index = 0; index < fullGroups; index += 4) {
    const n = (base64Value(payload[index]) << 18) |
      (base64Value(payload[index + 1]) << 12) |
      (base64Value(payload[index + 2]) << 6) |
      base64Value(payload[index + 3]);
    output.push((n >> 16) & 255, (n >> 8) & 255, n & 255);
  }
  const remainder = payload.length - fullGroups;
  if (remainder === 2) {
    const first = base64Value(payload[fullGroups]);
    const second = base64Value(payload[fullGroups + 1]);
    if ((second & 0x0f) !== 0) {
      throw new TypeError('Bookmark has non zero base64url padding bits');
    }
    output.push((first << 2) | (second >> 4));
  } else if (remainder === 3) {
    const first = base64Value(payload[fullGroups]);
    const second = base64Value(payload[fullGroups + 1]);
    const third = base64Value(payload[fullGroups + 2]);
    if ((third & 0x03) !== 0) {
      throw new TypeError('Bookmark has non zero base64url padding bits');
    }
    const n = (first << 18) | (second << 12) | (third << 6);
    output.push((n >> 16) & 255, (n >> 8) & 255);
  }
  return Uint8Array.from(output);
}

function utf8Decode(bytes) {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  let text = '';
  for (const byte of bytes) {
    text += String.fromCharCode(byte);
  }
  return decodeURIComponent(escape(text));
}

function utf8EncodeLocal(text) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text);
  }
  const encoded = unescape(encodeURIComponent(text));
  const bytes = new Uint8Array(encoded.length);
  for (let index = 0; index < encoded.length; index += 1) {
    bytes[index] = encoded.charCodeAt(index);
  }
  return bytes;
}

function assertNumber(value, minimum, maximum, label) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum || value > maximum) {
    throw new RangeError(`Bookmark field ${label} is outside the safe range`);
  }
}

function assertInteger(value, minimum, maximum, label) {
  assertNumber(value, minimum, maximum, label);
  if (!Number.isInteger(value)) {
    throw new TypeError(`Bookmark field ${label} must be an integer`);
  }
}

function assertNumberArray(value, length, minimum, maximum, label) {
  if (!Array.isArray(value) || value.length !== length) {
    throw new TypeError(`Bookmark field ${label} must have exactly ${length} entries`);
  }
  for (const item of value) {
    assertNumber(item, minimum, maximum, label);
  }
}

function assertEnumIndex(value, allowed, label) {
  assertInteger(value, 0, allowed.length - 1, label);
}

function payloadFromHash(text) {
  if (typeof text !== 'string' || text.length === 0) {
    throw new TypeError('Bookmark must be a string');
  }
  const marker = text.indexOf('#ll=');
  const payload = marker >= 0 ? text.slice(marker + 4) : text;
  if (payload.length === 0 || payload.length > MAX_PAYLOAD_CHARACTERS || /\s/.test(payload)) {
    throw new TypeError('Bookmark payload is missing or malformed');
  }
  if (payload.includes('#') || payload.includes('?') || payload.includes('&')) {
    throw new TypeError('Bookmark payload contains unexpected delimiters');
  }
  return payload;
}

export function encodeBookmark(input) {
  const recipe = normalizeRecipe(input);
  const payload = [
    1,
    recipe.seed,
    MODES.indexOf(recipe.mode),
    recipe.frequencies.map(quantize),
    recipe.phases.map(quantize),
    recipe.damping.map(quantize),
    recipe.amplitudes.map(quantize),
    quantize(recipe.duration),
    recipe.samples,
    quantize(recipe.taper),
    recipe.folds,
    PAPER_IDS.indexOf(recipe.paper),
    ORIENTATIONS.indexOf(recipe.orientation),
    quantize(recipe.marginMm),
    quantize(recipe.lineWidthMm),
    recipe.palette,
    INK_MODES.indexOf(recipe.inkMode),
    quantize(recipe.rotation),
    [
      quantize(recipe.guilloche.baseRadius),
      quantize(recipe.guilloche.ringModulation),
      quantize(recipe.guilloche.waveMix)
    ],
    recipe.name
  ];
  return `#ll=${bytesToBase64Url(utf8EncodeLocal(JSON.stringify(payload)))}`;
}

export function decodeBookmark(bookmark) {
  const payload = payloadFromHash(bookmark);
  const bytes = base64UrlToBytes(payload);
  let decoded;
  try {
    decoded = JSON.parse(utf8Decode(bytes));
  } catch (error) {
    throw new TypeError('Bookmark payload is not valid UTF-8 JSON');
  }
  if (!Array.isArray(decoded) || decoded.length !== PAYLOAD_LENGTH) {
    throw new TypeError('Bookmark payload schema is invalid');
  }
  if (decoded[0] !== 1) {
    throw new TypeError('Bookmark version is unsupported');
  }
  assertInteger(decoded[1], 0, 999999, 'seed');
  assertEnumIndex(decoded[2], MODES, 'mode');
  assertNumberArray(decoded[3], 4, 0.25, 12, 'frequencies');
  assertNumberArray(decoded[4], 4, 0, TAU, 'phases');
  assertNumberArray(decoded[5], 4, 0, 0.12, 'damping');
  assertNumberArray(decoded[6], 4, 0.05, 1.25, 'amplitudes');
  assertNumber(decoded[7], 8, 90, 'duration');
  assertInteger(decoded[8], 512, 16000, 'samples');
  assertNumber(decoded[9], 0, 0.95, 'taper');
  assertInteger(decoded[10], 1, 12, 'folds');
  assertEnumIndex(decoded[11], PAPER_IDS, 'paper');
  assertEnumIndex(decoded[12], ORIENTATIONS, 'orientation');
  assertNumber(decoded[13], 6, 30, 'marginMm');
  assertNumber(decoded[14], 0.08, 1.2, 'lineWidthMm');
  if (typeof decoded[15] !== 'string' || !PALETTE_IDS.includes(decoded[15])) {
    throw new TypeError('Bookmark palette is unknown');
  }
  assertEnumIndex(decoded[16], INK_MODES, 'inkMode');
  assertNumber(decoded[17], -360, 360, 'rotation');
  assertNumberArray(decoded[18], 3, 0, 0.82, 'guilloche');
  if (decoded[18][0] < 0.3 || decoded[18][1] < 0.02 || decoded[18][2] > 0.8) {
    throw new RangeError('Bookmark guilloche values are outside the safe range');
  }
  if (typeof decoded[19] !== 'string' || decoded[19].length > 48 || /[^\x20-\x7e]/.test(decoded[19])) {
    throw new TypeError('Bookmark name is not printable ASCII');
  }

  return normalizeRecipe({
    version: 1,
    seed: decoded[1],
    mode: MODES[decoded[2]],
    frequencies: decoded[3],
    phases: decoded[4],
    damping: decoded[5],
    amplitudes: decoded[6],
    duration: decoded[7],
    samples: decoded[8],
    taper: decoded[9],
    folds: decoded[10],
    paper: PAPER_IDS[decoded[11]],
    orientation: ORIENTATIONS[decoded[12]],
    marginMm: decoded[13],
    lineWidthMm: decoded[14],
    palette: decoded[15],
    inkMode: INK_MODES[decoded[16]],
    rotation: decoded[17],
    guilloche: {
      baseRadius: decoded[18][0],
      ringModulation: decoded[18][1],
      waveMix: decoded[18][2]
    },
    name: decoded[19]
  });
}

export function isValidBookmark(bookmark) {
  try {
    decodeBookmark(bookmark);
    return true;
  } catch (error) {
    return false;
  }
}
