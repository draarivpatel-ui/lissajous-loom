#!/usr/bin/env python3
"""Run the synchronous core Node test files through JavaScriptCore with small compatibility shims.

This is a fallback validation tool for machines that do not have Node installed. It does not
replace the real Node test command. It covers the two runtime independent test files and leaves
static file system tests to Node.
"""

from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent
TESTS_DIR = ROOT / 'tests'
JSC = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc'

TEST_SHIM = '''let passed = 0;
let failed = 0;
export default function test(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === "function") {
      throw new Error("async tests are outside the JSC smoke harness");
    }
    passed += 1;
  } catch (error) {
    failed += 1;
    print("FAIL " + name + " :: " + (error && error.message ? error.message : error));
  }
}
export function summarizeTests() {
  print("JSC harness: " + passed + " passed, " + failed + " failed");
  if (failed > 0) {
    throw new Error(failed + " harness tests failed");
  }
}
'''

ASSERT_SHIM = '''function sameValue(a, b) {
  return Object.is(a, b);
}
function deepSame(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const akeys = Object.keys(a);
  const bkeys = Object.keys(b);
  if (akeys.length !== bkeys.length) return false;
  for (const key of akeys) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || !deepSame(a[key], b[key])) return false;
  }
  return true;
}
const assert = {
  equal(actual, expected, message) {
    if (!sameValue(actual, expected)) throw new Error(message || `expected ${actual} to equal ${expected}`);
  },
  notEqual(actual, expected, message) {
    if (sameValue(actual, expected)) throw new Error(message || `expected ${actual} to differ`);
  },
  deepEqual(actual, expected, message) {
    if (!deepSame(actual, expected)) throw new Error(message || "deep equality failed");
  },
  ok(value, message) {
    if (!value) throw new Error(message || "expected truthy value");
  },
  match(actual, pattern, message) {
    if (!pattern.test(actual)) throw new Error(message || `expected ${actual} to match ${pattern}`);
  },
  throws(fn, message) {
    try { fn(); } catch (error) { return; }
    throw new Error(message || "expected function to throw");
  }
};
export default assert;
'''

BUFFER_SHIM = '''const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function utf8Encode(text) {
  const encoded = unescape(encodeURIComponent(text));
  const bytes = new Uint8Array(encoded.length);
  for (let index = 0; index < encoded.length; index += 1) bytes[index] = encoded.charCodeAt(index);
  return bytes;
}
function utf8Decode(bytes) {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return decodeURIComponent(escape(text));
}
function encodeBase64Url(bytes) {
  let output = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index];
    const second = index + 1 < bytes.length ? bytes[index + 1] : 0;
    const third = index + 2 < bytes.length ? bytes[index + 2] : 0;
    output += alphabet[first >> 2];
    output += alphabet[((first & 3) << 4) | (second >> 4)];
    if (index + 1 < bytes.length) output += alphabet[((second & 15) << 2) | (third >> 6)];
    if (index + 2 < bytes.length) output += alphabet[third & 63];
  }
  return output;
}
function decodeBase64Url(text) {
  const clean = text.replace(/=+$/g, "");
  const values = new Map([...alphabet].map((character, index) => [character, index]));
  const output = [];
  const full = Math.floor(clean.length / 4) * 4;
  for (let index = 0; index < full; index += 4) {
    const n = (values.get(clean[index]) << 18) | (values.get(clean[index + 1]) << 12) | (values.get(clean[index + 2]) << 6) | values.get(clean[index + 3]);
    output.push((n >> 16) & 255, (n >> 8) & 255, n & 255);
  }
  const remainder = clean.length - full;
  if (remainder === 2) {
    output.push((values.get(clean[full]) << 2) | (values.get(clean[full + 1]) >> 4));
  } else if (remainder === 3) {
    const n = (values.get(clean[full]) << 18) | (values.get(clean[full + 1]) << 12) | (values.get(clean[full + 2]) << 6);
    output.push((n >> 16) & 255, (n >> 8) & 255);
  }
  return Uint8Array.from(output);
}
class SimpleBuffer {
  constructor(bytes) { this.bytes = bytes; }
  toString(encoding) {
    if (encoding === "base64url") return encodeBase64Url(this.bytes);
    return utf8Decode(this.bytes);
  }
}
export const Buffer = {
  from(input, encoding) {
    if (typeof input === "string") {
      return new SimpleBuffer(encoding === "base64url" ? decodeBase64Url(input) : utf8Encode(input));
    }
    return new SimpleBuffer(Uint8Array.from(input));
  },
  byteLength(input) {
    return utf8Encode(input).length;
  }
};
'''

SHIMS = {
    '__jsc_test_shim.mjs': TEST_SHIM,
    '__jsc_assert_shim.mjs': ASSERT_SHIM,
    '__jsc_buffer_shim.mjs': BUFFER_SHIM,
}


def rewrite_test(source_path, target_path):
    text = source_path.read_text()
    text = text.replace("from 'node:test'", "from './__jsc_test_shim.mjs'")
    text = text.replace("from 'node:assert/strict'", "from './__jsc_assert_shim.mjs'")
    text = text.replace("from 'node:buffer'", "from './__jsc_buffer_shim.mjs'")
    text += "\nimport { summarizeTests } from './__jsc_test_shim.mjs';\nsummarizeTests();\n"
    target_path.write_text(text)


def main():
    if not Path(JSC).exists():
        print('JavaScriptCore helper not found')
        return 2
    temporary = []
    failed = False
    try:
        for filename, content in SHIMS.items():
            path = TESTS_DIR / filename
            path.write_text(content)
            temporary.append(path)
        for source_name in ('harmonograph.test.mjs', 'svg-bookmark.test.mjs'):
            source = TESTS_DIR / source_name
            copy = TESTS_DIR / ('__jsc_' + source_name)
            rewrite_test(source, copy)
            temporary.append(copy)
            proc = subprocess.run(
                [JSC, '--module-file=' + str(copy)],
                text=True,
                capture_output=True,
                timeout=60,
                cwd=str(ROOT)
            )
            output = proc.stdout + proc.stderr
            print(source_name)
            print(output.strip())
            if proc.returncode != 0:
                failed = True
        return 1 if failed else 0
    finally:
        for path in temporary:
            try:
                path.unlink()
            except FileNotFoundError:
                pass


if __name__ == '__main__':
    sys.exit(main())
