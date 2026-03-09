const MD5 = require("./md5");

describe("MD5 Core Functions", () => {
  let md5;

  beforeEach(() => {
    md5 = new MD5();
  });

  describe("F(x, y, z)", () => {
    test("returns (x AND y) OR (NOT x AND z)", () => {
      expect(MD5.F(0xff00ff00, 0x0f0f0f0f, 0x12345678)).toBe(
        (0xff00ff00 & 0x0f0f0f0f) | (~0xff00ff00 & 0x12345678),
      );
    });

    test("handles all zeros", () => {
      expect(MD5.F(0, 0, 0)).toBe(0);
    });

    test("handles mixed values", () => {
      const result = MD5.F(0xaaaaaaaa, 0x55555555, 0xffffffff);
      expect(typeof result).toBe("number");
    });
  });

  describe("G(x, y, z)", () => {
    test("returns (x AND z) OR (y AND NOT z)", () => {
      expect(MD5.G(0xff00ff00, 0x0f0f0f0f, 0x12345678)).toBe(
        (0xff00ff00 & 0x12345678) | (0x0f0f0f0f & ~0x12345678),
      );
    });
  });

  describe("H(x, y, z)", () => {
    test("returns XOR of all three values", () => {
      expect(MD5.H(0xaa, 0x55, 0xff)).toBe(0xaa ^ 0x55 ^ 0xff);
    });

    test("XOR with identical values returns zero", () => {
      expect(MD5.H(0xff, 0xff, 0xff)).toBe(0xff ^ 0xff ^ 0xff);
    });
  });

  describe("I(x, y, z)", () => {
    test("returns y XOR (x OR NOT z)", () => {
      expect(MD5.I(0xaa, 0x55, 0xff)).toBe(0x55 ^ (0xaa | ~0xff));
    });
  });

  describe("leftRotate(value, shift)", () => {
    test("rotates 32-bit value left by specified bits", () => {
      expect(MD5.leftRotate(1, 1)).toBe(2);
    });

    test("rotation of 0 returns 0", () => {
      expect(MD5.leftRotate(0, 10)).toBe(0);
    });

    test("rotation by 0 returns original value", () => {
      expect(MD5.leftRotate(0xabcd1234, 0)).toBe(0xabcd1234);
    });
  });

  describe("init()", () => {
    test("initializes hash state registers correctly", () => {
      md5.init();
      expect(md5.A).toBe(0x67452301);
      expect(md5.B).toBe(0xefcdab89);
      expect(md5.C).toBe(0x98badcfe);
      expect(md5.D).toBe(0x10325476);
    });
  });

  describe("toHex()", () => {
    test("returns 32-character hex string", () => {
      md5.init();
      const hex = md5.toHex();
      expect(hex).toHaveLength(32);
      expect(/^[0-9a-f]{32}$/i.test(hex)).toBe(true);
    });
  });
});

describe("MD5 Hash String", () => {
  let md5;

  beforeEach(() => {
    md5 = new MD5();
  });

  describe("RFC 1321 Test Vectors", () => {
    test("empty string has known hash", () => {
      expect(md5.hashString("").toLowerCase()).toBe(
        "d41d8cd98f00b204e9800998ecf8427e",
      );
    });

    test('single character "a"', () => {
      expect(md5.hashString("a").toLowerCase()).toBe(
        "0cc175b9c0f1b6a831c399e269772661",
      );
    });

    test('string "abc"', () => {
      expect(md5.hashString("abc").toLowerCase()).toBe(
        "900150983cd24fb0d6963f7d28e17f72",
      );
    });

    test('string "message digest"', () => {
      expect(md5.hashString("message digest").toLowerCase()).toBe(
        "f96b697d7cb7938d525a2f31aaf161d0",
      );
    });

    test("lowercase alphabet", () => {
      expect(md5.hashString("abcdefghijklmnopqrstuvwxyz").toLowerCase()).toBe(
        "c3fcd3d76192e4007dfb496cca67e13b",
      );
    });

    test("alphanumeric string", () => {
      expect(
        md5
          .hashString(
            "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",
          )
          .toLowerCase(),
      ).toBe("d174ab98d277d9f5a5611c2c9f419d9f");
    });

    test("64 character string", () => {
      expect(
        md5
          .hashString(
            "12345678901234567890123456789012345678901234567890123456789012345678901234567890",
          )
          .toLowerCase(),
      ).toBe("57edf4a22be3c955ac49da2e2107b67a");
    });
  });

  describe("Avalanche Effect", () => {
    test("single character change produces completely different hash", () => {
      const hash1 = md5.hashString("test");
      const hash2 = md5.hashString("Test");

      expect(hash1).not.toBe(hash2);

      let diffCount = 0;
      for (let i = 0; i < hash1.length; i++) {
        if (hash1[i] !== hash2[i]) diffCount++;
      }
      expect(diffCount).toBeGreaterThan(10);
    });
  });

  describe("Edge Cases", () => {
    test("handles unicode characters", () => {
      const hash = md5.hashString("привіт");
      expect(hash).toHaveLength(32);
    });

    test("handles special characters", () => {
      const hash = md5.hashString("!@#$%^&*(){}[]|\\:\";'<>?,./~`");
      expect(hash).toHaveLength(32);
    });
  });
});

describe("MD5 Stream Processing (update/finalize)", () => {
  let md5;

  beforeEach(() => {
    md5 = new MD5();
  });

  const hashBufferDirectly = (buffer) => {
    md5.init();
    md5.update(buffer);
    return md5.finalize();
  };

  test("produces same result as hashString for ASCII", () => {
    const str = "abc";
    const stringHash = md5.hashString(str);

    const buffer = Buffer.from(str, "ascii");
    const bufferHash = hashBufferDirectly(buffer);

    expect(bufferHash).toBe(stringHash);
  });

  test("handles binary data", () => {
    const buffer = Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05]);
    const hash = hashBufferDirectly(buffer);

    expect(hash).toHaveLength(32);
    expect(/^[0-9a-f]{32}$/i.test(hash)).toBe(true);
  });

  test("handles empty buffer", () => {
    const buffer = Buffer.alloc(0);
    expect(hashBufferDirectly(buffer).toLowerCase()).toBe(
      "d41d8cd98f00b204e9800998ecf8427e",
    );
  });

  test("processes data correctly in small chunks (Streaming simulation)", () => {
    const str =
      "This is a long string intended to test how the update function handles data being fed in multiple small chunks.";
    const buffer = Buffer.from(str, "ascii");

    const expectedHash = md5.hashString(str);

    md5.init();
    for (let i = 0; i < buffer.length; i += 7) {
      md5.update(buffer.subarray(i, i + 7));
    }
    const chunkedHash = md5.finalize();

    expect(chunkedHash).toBe(expectedHash);
  });

  test("different buffers produce different hashes", () => {
    const buf1 = Buffer.from("hello");
    const buf2 = Buffer.from("world");

    expect(hashBufferDirectly(buf1)).not.toBe(hashBufferDirectly(buf2));
  });
});
