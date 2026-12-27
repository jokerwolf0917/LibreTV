import { describe, expect, it, vi } from 'vitest';

// A small synthetic gzip-like buffer exercises the decompression guard without
// allocating hundreds of megabytes just to produce an oversized fixture.
const gunzipSync = vi.hoisted(() => vi.fn());
vi.mock('node:zlib', () => ({ gunzipSync }));

import { MAX_XMLTV_DECOMPRESSED_BYTES, parseXmltv } from './xmltv';

const gzipHeader = Buffer.from([0x1f, 0x8b]);

describe('XMLTV gzip decompression limit', () => {
  it('passes a hard decompression bound to the native gzip decoder', () => {
    gunzipSync.mockReturnValueOnce(Buffer.from('<tv/>'));
    expect(parseXmltv(gzipHeader).size).toBe(0);
    expect(gunzipSync).toHaveBeenLastCalledWith(gzipHeader, {
      maxOutputLength: MAX_XMLTV_DECOMPRESSED_BYTES,
    });
  });

  it('rejects output beyond the bound rather than trying to parse it', () => {
    gunzipSync.mockImplementationOnce(() => {
      throw Object.assign(new Error('Cannot create buffer'), { code: 'ERR_BUFFER_TOO_LARGE' });
    });
    expect(() => parseXmltv(gzipHeader)).toThrow('节目单解压后超过上限');
  });
});
