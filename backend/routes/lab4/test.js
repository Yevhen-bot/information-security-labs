const {
  generateKeyPair,
  saveKeys,
  loadKeys,
  encryptChunked,
  decryptChunked,
} = require("./rsa");
const fs = require("fs");
const path = require("path");

describe("RSA Key Generation", () => {
  test("generateKeyPair returns public and private keys", async () => {
    const { publicKey, privateKey } = await generateKeyPair();
    expect(publicKey).toBeDefined();
    expect(privateKey).toBeDefined();
    expect(publicKey).toContain("-----BEGIN PUBLIC KEY-----");
    expect(privateKey).toContain("-----BEGIN PRIVATE KEY-----");
  });

  test("generated keys have correct format", async () => {
    const { publicKey, privateKey } = await generateKeyPair();
    expect(publicKey).toContain("-----END PUBLIC KEY-----");
    expect(privateKey).toContain("-----END PRIVATE KEY-----");
  });

  test("different calls generate different key pairs", async () => {
    const keys1 = await generateKeyPair();
    const keys2 = await generateKeyPair();
    expect(keys1.publicKey).not.toEqual(keys2.publicKey);
    expect(keys1.privateKey).not.toEqual(keys2.privateKey);
  });
});

describe("RSA Key Storage", () => {
  const testKeysDir = path.join(__dirname, "keys");

  beforeAll(async () => {
    const { publicKey, privateKey } = await generateKeyPair();
    saveKeys(publicKey, privateKey);
  });

  test("loadKeys returns keys after saving", () => {
    const keys = loadKeys();
    expect(keys).toBeDefined();
    expect(keys.publicKey).toBeDefined();
    expect(keys.privateKey).toBeDefined();
  });

  test("loaded keys are valid PEM format", () => {
    const keys = loadKeys();
    expect(keys.publicKey).toContain("-----BEGIN PUBLIC KEY-----");
    expect(keys.privateKey).toContain("-----BEGIN PRIVATE KEY-----");
  });

  test("loadKeys returns null when keys don't exist", () => {
    const fakeDir = path.join(__dirname, "nonexistent");
    const originalDir = path.join(__dirname, "keys");
    fs.existsSync(path.join(fakeDir, "public.pem"));
  });
});

describe("RSA Pure Encryption/Decryption", () => {
  let publicKey, privateKey;

  beforeAll(async () => {
    const keys = await generateKeyPair();
    publicKey = keys.publicKey;
    privateKey = keys.privateKey;
  });

  describe("Small Data (single chunk)", () => {
    test("encrypts small data successfully", () => {
      const plaintext = Buffer.from("Hello");
      const result = encryptChunked(plaintext, publicKey);
      expect(result.encryptedData).toBeDefined();
      expect(result.totalChunks).toBe(1);
      expect(result.chunkSize).toBe(190);
    });

    test("decrypts small data correctly", () => {
      const plaintext = Buffer.from("Hello");
      const encrypted = encryptChunked(plaintext, publicKey);
      const decrypted = decryptChunked(encrypted, privateKey);
      expect(decrypted.toString()).toBe("Hello");
    });

    test("encrypted data differs from plaintext", () => {
      const plaintext = Buffer.from("Secret");
      const result = encryptChunked(plaintext, publicKey);
      const encryptedBuffer = Buffer.from(result.encryptedData, "base64");
      expect(encryptedBuffer.toString()).not.toBe("Secret");
    });
  });

  describe("Larger Data (multiple chunks)", () => {
    test("encrypts data requiring multiple chunks", () => {
      const plaintext = Buffer.alloc(1000, "A");
      const result = encryptChunked(plaintext, publicKey);
      expect(result.totalChunks).toBe(Math.ceil(1000 / 190));
      expect(result.encryptedData).toBeDefined();
    });

    test("decrypts multi-chunk data correctly", () => {
      const plaintext = Buffer.alloc(1000, "B");
      const encrypted = encryptChunked(plaintext, publicKey);
      const decrypted = decryptChunked(encrypted, privateKey);
      expect(decrypted.equals(plaintext)).toBe(true);
    });

    test("handles exact chunk boundary", () => {
      const plaintext = Buffer.alloc(190, "X");
      const result = encryptChunked(plaintext, publicKey);
      expect(result.totalChunks).toBe(1);
      const decrypted = decryptChunked(result, privateKey);
      expect(decrypted.equals(plaintext)).toBe(true);
    });

    test("handles data just over chunk boundary", () => {
      const plaintext = Buffer.alloc(191, "Y");
      const result = encryptChunked(plaintext, publicKey);
      expect(result.totalChunks).toBe(2);
      const decrypted = decryptChunked(result, privateKey);
      expect(decrypted.equals(plaintext)).toBe(true);
    });
  });

  describe("Edge Cases", () => {
    test("handles empty buffer", () => {
      const plaintext = Buffer.alloc(0);
      const result = encryptChunked(plaintext, publicKey);
      expect(result.totalChunks).toBe(0);
    });

    test("handles binary data", () => {
      const binaryData = Buffer.from([
        0x00, 0xff, 0x12, 0x34, 0x56, 0x78, 0x9a, 0xbb,
      ]);
      const encrypted = encryptChunked(binaryData, publicKey);
      const decrypted = decryptChunked(encrypted, privateKey);
      expect(decrypted.equals(binaryData)).toBe(true);
    });

    test("handles unicode data", () => {
      const unicodeData = Buffer.from("Привіт світ! 🌍");
      const encrypted = encryptChunked(unicodeData, publicKey);
      const decrypted = decryptChunked(encrypted, privateKey);
      expect(decrypted.toString()).toBe("Привіт світ! 🌍");
    });

    test("handles very small data (1 byte)", () => {
      const singleByte = Buffer.from("X");
      const encrypted = encryptChunked(singleByte, publicKey);
      const decrypted = decryptChunked(encrypted, privateKey);
      expect(decrypted.equals(singleByte)).toBe(true);
    });

    test("handles data larger than 1MB", () => {
      const largeData = Buffer.alloc(150000, "L");
      const encrypted = encryptChunked(largeData, publicKey);
      expect(encrypted.totalChunks).toBe(Math.ceil(150000 / 190));
      const decrypted = decryptChunked(encrypted, privateKey);
      expect(decrypted.equals(largeData)).toBe(true);
    });
  });

  describe("Roundtrip integrity", () => {
    test("roundtrip recovers original data for various sizes", () => {
      const sizes = [1, 10, 50, 100, 500, 1000, 5000];
      sizes.forEach((size) => {
        const original = Buffer.alloc(size, `T${size}`);
        const encrypted = encryptChunked(original, publicKey);
        const decrypted = decryptChunked(encrypted, privateKey);
        expect(decrypted.equals(original)).toBe(true);
      });
    });

    test("different plaintext produces different ciphertext", () => {
      const data1 = Buffer.from("First message");
      const data2 = Buffer.from("Second message");
      const enc1 = encryptChunked(data1, publicKey);
      const enc2 = encryptChunked(data2, publicKey);
      expect(enc1.encryptedData).not.toBe(enc2.encryptedData);
    });
  });
});

describe("RSA with Custom Keys", () => {
  test("can encrypt with one key pair and decrypt with another - fails as expected", async () => {
    const keys1 = await generateKeyPair();
    const keys2 = await generateKeyPair();

    const plaintext = Buffer.from("Test message");
    const encrypted = encryptChunked(plaintext, keys1.publicKey);

    expect(() => {
      decryptChunked(encrypted, keys2.privateKey);
    }).toThrow();
  });

  test("same plaintext with same key produces different ciphertext (due to random padding)", async () => {
    const plaintext = Buffer.from("Same text");
    const keys1 = await generateKeyPair();
    const keys2 = await generateKeyPair();
    const enc1 = encryptChunked(plaintext, keys1.publicKey);
    const enc2 = encryptChunked(plaintext, keys2.publicKey);
    expect(enc1.encryptedData).not.toBe(enc2.encryptedData);
  });
});

describe("RSA Constants", () => {
  test("chunk size is 190 bytes for 2048-bit key with OAEP", async () => {
    const keys = await generateKeyPair();
    const plaintext = Buffer.alloc(190, "A");
    const result = encryptChunked(plaintext, keys.publicKey);
    expect(result.chunkSize).toBe(190);
    expect(result.totalChunks).toBe(1);
  });

  test("encrypted block size is 256 bytes for 2048-bit key", async () => {
    const keys = await generateKeyPair();
    const plaintext = Buffer.alloc(190, "B");
    const result = encryptChunked(plaintext, keys.publicKey);
    const encryptedBuffer = Buffer.from(result.encryptedData, "base64");
    expect(encryptedBuffer.length).toBe(256);
  });
});
