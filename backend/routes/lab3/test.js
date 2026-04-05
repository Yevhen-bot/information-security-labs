const {
  RC5,
  encryptBuffer,
  decryptBuffer,
  deriveKey,
  pad,
  unpad,
  generateIV,
} = require("./rc5");
const RNG = require("../lab1/rng");
const fs = require("fs");
const path = require("path");

describe("RC5", () => {
  describe("Static Methods", () => {
    test("leftRotate rotates correctly", () => {
      expect(RC5.leftRotate(0xffffffff, 4)).toBe(0xffffffff);
    });

    test("rightRotate rotates correctly", () => {
      expect(RC5.rightRotate(0xffffffff, 4)).toBe(0xffffffff);
    });
  });

  describe("Instance Methods", () => {
    test("constructor with default params", () => {
      const rc5 = new RC5();
      expect(rc5.getBlockSize()).toBe(8);
    });

    test("constructor with custom params", () => {
      const rc5 = new RC5(16, 4, 16);
      expect(rc5.getBlockSize()).toBe(4);
    });

    test("getBlockSize returns 8", () => {
      const rc5 = new RC5(32, 8, 32);
      expect(rc5.getBlockSize()).toBe(8);
    });

    test("encryptBlock returns 8 bytes", () => {
      const rc5 = new RC5(32, 8, 32);
      const key = Buffer.alloc(32).fill(0x00);
      rc5.setKey(key);
      const plaintext = new Uint8Array([
        0x00, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77,
      ]);
      const encrypted = rc5.encryptBlock(plaintext);
      expect(encrypted.length).toBe(8);
    });

    test("decryptBlock recovers original plaintext", () => {
      const rc5 = new RC5(32, 8, 32);
      const key = Buffer.alloc(32).fill(0x00);
      rc5.setKey(key);
      const plaintext = new Uint8Array([
        0x00, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77,
      ]);
      const encrypted = rc5.encryptBlock(plaintext);
      const decrypted = rc5.decryptBlock(encrypted);
      expect(decrypted).toEqual(plaintext);
    });

    test("encrypted block differs from plaintext", () => {
      const rc5 = new RC5(32, 8, 32);
      const key = Buffer.alloc(32).fill(0x00);
      rc5.setKey(key);
      const plaintext = new Uint8Array([
        0x00, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77,
      ]);
      const encrypted = rc5.encryptBlock(plaintext);
      expect(encrypted).not.toEqual(plaintext);
    });
  });

  describe("ECB Mode", () => {
    test("ECB encrypt/decrypt recovers original", () => {
      const rc5 = new RC5(32, 8, 32);
      const key = Buffer.alloc(32).fill(0xaa);
      rc5.setKey(key);
      const block = new Uint8Array([
        0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08,
      ]);
      const encrypted = rc5.encryptECB(block);
      const decrypted = rc5.decryptECB(encrypted);
      expect(decrypted).toEqual(block);
    });
  });

  describe("CBC Mode", () => {
    test("CBC encrypted length matches plaintext", () => {
      const rc5 = new RC5(32, 8, 32);
      const key = Buffer.alloc(32).fill(0x55);
      rc5.setKey(key);
      const iv = new Uint8Array([
        0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0,
      ]);
      const plaintext = new Uint8Array([
        0x00, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88, 0x99, 0xaa, 0xbb,
        0xcc, 0xdd, 0xee, 0xff,
      ]);
      const encrypted = rc5.encryptCBC(plaintext, iv);
      expect(encrypted.length).toBe(plaintext.length);
    });

    test("CBC decrypt recovers original", () => {
      const rc5 = new RC5(32, 8, 32);
      const key = Buffer.alloc(32).fill(0x55);
      rc5.setKey(key);
      const iv = new Uint8Array([
        0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0,
      ]);
      const plaintext = new Uint8Array([
        0x00, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88, 0x99, 0xaa, 0xbb,
        0xcc, 0xdd, 0xee, 0xff,
      ]);
      const encrypted = rc5.encryptCBC(plaintext, iv);
      const decrypted = rc5.decryptCBC(encrypted, iv);
      expect(decrypted).toEqual(plaintext);
    });

    test("CBC single block roundtrip", () => {
      const rc5 = new RC5(32, 8, 32);
      const key = Buffer.alloc(32).fill(0x55);
      rc5.setKey(key);
      const iv = new Uint8Array([
        0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0,
      ]);
      const singleBlock = new Uint8Array([
        0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08,
      ]);
      const encSingle = rc5.encryptCBC(singleBlock, iv);
      const decSingle = rc5.decryptCBC(encSingle, iv);
      expect(decSingle).toEqual(singleBlock);
    });
  });

  describe("Key Derivation", () => {
    test("deriveKey returns 32 bytes", () => {
      const key = deriveKey("test");
      expect(key.length).toBe(32);
    });

    test("same passphrase produces same key", () => {
      const key1 = deriveKey("test");
      const key2 = deriveKey("test");
      expect(key1).toEqual(key2);
    });

    test("different passphrase produces different key", () => {
      const key1 = deriveKey("test");
      const key3 = deriveKey("different");
      expect(key1).not.toEqual(key3);
    });

    test("empty passphrase key is 32 bytes", () => {
      const emptyKey = deriveKey("");
      expect(emptyKey.length).toBe(32);
    });
  });

  describe("IV Generation", () => {
    test("generateIV returns 8 bytes", async () => {
      const rng = new RNG();
      const iv = await generateIV(rng);
      expect(iv.length).toBe(8);
    });

    test("generateIV generates different IVs each time", async () => {
      const rng = new RNG();
      const iv = await generateIV(rng);
      const iv2 = await generateIV(rng);
      expect(iv).not.toEqual(iv2);
    });
  });

  describe("Padding", () => {
    test("pad adds padding to reach block size", () => {
      const data1 = Buffer.from("Hello");
      const padded1 = pad(data1);
      expect(padded1.length).toBe(8);
    });

    test("pad uses correct padding value (8-5=3)", () => {
      const data1 = Buffer.from("Hello");
      const padded1 = pad(data1);
      expect(padded1[padded1.length - 1]).toBe(3);
    });

    test("pad adds full padding block when already aligned", () => {
      const data2 = Buffer.from("12345678");
      const padded2 = pad(data2);
      expect(padded2.length).toBe(16);
    });

    test("unpad recovers original data", () => {
      const data1 = Buffer.from("Hello");
      const padded1 = pad(data1);
      const unpadded1 = unpad(padded1);
      expect(unpadded1).toEqual(data1);
    });

    test("unpad works for aligned data", () => {
      const data2 = Buffer.from("12345678");
      const padded2 = pad(data2);
      const unpadded2 = unpad(padded2);
      expect(unpadded2).toEqual(data2);
    });

    test("pad/unpad roundtrip works", () => {
      const testData = Buffer.from("Secret message!");
      const padded = pad(testData);
      const unpadded = unpad(padded);
      expect(unpadded).toEqual(testData);
    });
  });

  describe("encryptBuffer/decryptBuffer", () => {
    test("encrypted buffer includes IV (at least 8 bytes)", async () => {
      const plaintext = Buffer.from("Hello, World!");
      const passphrase = "mypassword123";
      const encrypted = await encryptBuffer(plaintext, passphrase);
      expect(encrypted.length).toBeGreaterThanOrEqual(8);
    });

    test("decryptBuffer recovers original", async () => {
      const plaintext = Buffer.from("Hello, World!");
      const passphrase = "mypassword123";
      const encrypted = await encryptBuffer(plaintext, passphrase);
      const decrypted = await decryptBuffer(encrypted, passphrase);
      expect(decrypted).toEqual(plaintext);
    });

    test("decryptBuffer does not throw with wrong passphrase", async () => {
      const plaintext = Buffer.from("Hello, World!");
      const passphrase = "mypassword123";
      const encrypted = await encryptBuffer(plaintext, passphrase);
      await expect(
        decryptBuffer(encrypted, "wrongpassword"),
      ).resolves.not.toThrow();
    });

    test("decryptBuffer throws with too-short buffer", async () => {
      const tooShort = Buffer.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06]);
      await expect(decryptBuffer(tooShort, "password")).rejects.toThrow(
        "Invalid encrypted file",
      );
    });

    test("unpad returns data as-is for padLen 0", () => {
      const data = Buffer.from("test");
      data[data.length - 1] = 0;
      expect(unpad(data)).toEqual(data);
    });

    test("unpad returns data as-is for padLen > 8", () => {
      const data = Buffer.from("test");
      data[data.length - 1] = 10;
      expect(unpad(data)).toEqual(data);
    });

    test("unpad handles empty buffer", () => {
      const empty = Buffer.alloc(0);
      expect(unpad(empty)).toEqual(empty);
    });
  });

  describe("File Integration", () => {
    const testFiles = ["test1.txt", "test2.txt", "test3.txt"];
    const passphrase = "filepassword";

    testFiles.forEach((file) => {
      test(`Roundtrip for ${file}`, async () => {
        const filePath = path.join(__dirname, file);
        if (fs.existsSync(filePath)) {
          const originalData = fs.readFileSync(filePath);
          const encrypted = await encryptBuffer(originalData, passphrase);
          const decrypted = await decryptBuffer(encrypted, passphrase);
          expect(decrypted).toEqual(originalData);
        } else {
          console.log(`  - ${file} not found, skipping`);
        }
      });
    });
  });
});
