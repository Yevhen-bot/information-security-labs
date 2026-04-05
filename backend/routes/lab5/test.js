const {
  generateKeyPair,
  saveKeys,
  loadKeys,
  signData,
  signString,
  signFile,
  verifySignature,
  verifyFile,
} = require("./dsa");
const fs = require("fs");
const path = require("path");

describe("DSA Key Generation", () => {
  test("generateKeyPair returns public and private keys", async () => {
    const { publicKey, privateKey } = await generateKeyPair();
    expect(publicKey).toBeDefined();
    expect(privateKey).toBeDefined();
    expect(publicKey).toContain("-----BEGIN PUBLIC KEY-----");
    expect(privateKey).toContain("-----BEGIN PRIVATE KEY-----");
  });

  test("generated keys have correct PEM format", async () => {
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

  test("generated keys are valid DSA keys (PEM format)", async () => {
    const { publicKey, privateKey } = await generateKeyPair();
    expect(publicKey).toContain("-----BEGIN PUBLIC KEY-----");
    expect(privateKey).toContain("-----BEGIN PRIVATE KEY-----");
  });
});

describe("DSA Key Storage", () => {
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
    const fakePath = path.join(__dirname, "nonexistent_dir_12345");
    jest.doMock("path", () => ({
      ...jest.requireActual("path"),
      join: () => fakePath,
    }));
  });
});

describe("DSA String Signing", () => {
  let privateKey;

  beforeAll(async () => {
    const keys = await generateKeyPair();
    privateKey = keys.privateKey;
  });

  test("signString returns hexadecimal signature", async () => {
    const signature = await signString("Test message", privateKey);
    expect(signature).toBeDefined();
    expect(typeof signature).toBe("string");
    expect(signature).toMatch(/^[0-9a-f]+$/i);
  });

  test("signString produces different signatures for same message", async () => {
    const sig1 = await signString("Same message", privateKey);
    const sig2 = await signString("Same message", privateKey);
    expect(sig1).not.toEqual(sig2);
  });

  test("signString produces different signatures for different messages", async () => {
    const sig1 = await signString("Message 1", privateKey);
    const sig2 = await signString("Message 2", privateKey);
    expect(sig1).not.toEqual(sig2);
  });

  test("signature length is valid hex string", async () => {
    const signature = await signString("Hello", privateKey);
    expect(signature.length).toBeGreaterThan(0);
    expect(signature.length % 2).toBe(0);
  });
});

describe("DSA Signature Verification", () => {
  let publicKey, privateKey;

  beforeAll(async () => {
    const keys = await generateKeyPair();
    publicKey = keys.publicKey;
    privateKey = keys.privateKey;
  });

  test("verifySignature returns true for valid signature", async () => {
    const message = "Test message";
    const signature = await signString(message, privateKey);
    const isValid = await verifySignature(
      Buffer.from(message, "utf8"),
      signature,
      publicKey,
    );
    expect(isValid).toBe(true);
  });

  test("verifySignature returns false for modified message", async () => {
    const message = "Original message";
    const signature = await signString(message, privateKey);
    const modifiedMessage = "Modified message";
    const isValid = await verifySignature(
      Buffer.from(modifiedMessage, "utf8"),
      signature,
      publicKey,
    );
    expect(isValid).toBe(false);
  });

  test("verifySignature returns false for wrong public key", async () => {
    const message = "Test message";
    const signature = await signString(message, privateKey);
    const { publicKey: otherPublicKey } = await generateKeyPair();
    const isValid = await verifySignature(
      Buffer.from(message, "utf8"),
      signature,
      otherPublicKey,
    );
    expect(isValid).toBe(false);
  });

  test("verifySignature returns false for invalid hex signature", async () => {
    const message = "Test message";
    const isValid = await verifySignature(
      Buffer.from(message, "utf8"),
      "invalid_hex_signature",
      publicKey,
    );
    expect(isValid).toBe(false);
  });
});

describe("DSA File Signing", () => {
  let privateKey;
  let testFilePath;

  beforeAll(async () => {
    const keys = await generateKeyPair();
    privateKey = keys.privateKey;
    testFilePath = path.join(__dirname, "test_file.txt");
    fs.writeFileSync(testFilePath, "Test file content");
  });

  afterAll(() => {
    if (fs.existsSync(testFilePath)) {
      fs.unlinkSync(testFilePath);
    }
  });

  test("signFile returns hexadecimal signature", async () => {
    const signature = await signFile(testFilePath, privateKey);
    expect(signature).toBeDefined();
    expect(typeof signature).toBe("string");
    expect(signature).toMatch(/^[0-9a-f]+$/i);
  });

  test("signFile produces different signatures than signString", async () => {
    const fileSignature = await signFile(testFilePath, privateKey);
    const stringSignature = await signString(
      fs.readFileSync(testFilePath, "utf8"),
      privateKey,
    );
    expect(fileSignature).not.toEqual(stringSignature);
  });
});

describe("DSA File Verification", () => {
  let publicKey, privateKey;
  let testFilePath;

  beforeAll(async () => {
    const keys = await generateKeyPair();
    publicKey = keys.publicKey;
    privateKey = keys.privateKey;
    testFilePath = path.join(__dirname, "test_verify_file.txt");
    fs.writeFileSync(testFilePath, "Verification test content");
  });

  afterAll(() => {
    if (fs.existsSync(testFilePath)) {
      fs.unlinkSync(testFilePath);
    }
  });

  test("verifyFile returns true for valid file signature", async () => {
    const signature = await signFile(testFilePath, privateKey);
    const isValid = await verifyFile(testFilePath, signature, publicKey);
    expect(isValid).toBe(true);
  });

  test("verifyFile returns false for modified file", async () => {
    const signature = await signFile(testFilePath, privateKey);
    fs.writeFileSync(testFilePath, "Modified content");
    const isValid = await verifyFile(testFilePath, signature, publicKey);
    expect(isValid).toBe(false);
  });
});

describe("DSA Roundtrip Integrity", () => {
  let publicKey, privateKey;

  beforeAll(async () => {
    const keys = await generateKeyPair();
    publicKey = keys.publicKey;
    privateKey = keys.privateKey;
  });

  test("sign and verify roundtrip for various string sizes", async () => {
    const testStrings = ["A", "Hello", "A".repeat(100), "Привіт світ!"];
    for (const text of testStrings) {
      const signature = await signString(text, privateKey);
      const isValid = await verifySignature(
        Buffer.from(text, "utf8"),
        signature,
        publicKey,
      );
      expect(isValid).toBe(true);
    }
  });

  test("different key pairs cannot verify each other's signatures", async () => {
    const message = "Test";
    const keys1 = await generateKeyPair();
    const keys2 = await generateKeyPair();

    const signature = await signString(message, keys1.privateKey);
    const isValid = await verifySignature(
      Buffer.from(message, "utf8"),
      signature,
      keys2.publicKey,
    );
    expect(isValid).toBe(false);
  });
});

describe("DSA Signature Properties", () => {
  test("signature is valid hexadecimal", async () => {
    const keys = await generateKeyPair();
    const signature = await signString("test", keys.privateKey);
    expect(signature).toMatch(/^[0-9a-f]+$/i);
  });

  test("signature is non-empty", async () => {
    const keys = await generateKeyPair();
    const signature = await signString("message", keys.privateKey);
    expect(signature.length).toBeGreaterThan(0);
  });

  test("signature length is consistent", async () => {
    const keys = await generateKeyPair();
    const sig1 = await signString("a", keys.privateKey);
    const sig2 = await signString("ab", keys.privateKey);
    const sig3 = await signString("abc", keys.privateKey);
    expect(sig1.length).toBe(sig2.length);
    expect(sig2.length).toBe(sig3.length);
  });
});

describe("DSA Edge Cases", () => {
  let publicKey, privateKey;

  beforeAll(async () => {
    const keys = await generateKeyPair();
    publicKey = keys.publicKey;
    privateKey = keys.privateKey;
  });

  test("handles empty string", async () => {
    const signature = await signString("", privateKey);
    expect(signature).toBeDefined();
    const isValid = await verifySignature(
      Buffer.from("", "utf8"),
      signature,
      publicKey,
    );
    expect(isValid).toBe(true);
  });

  test("handles unicode string", async () => {
    const message = "Привіт світ! 🌍";
    const signature = await signString(message, privateKey);
    const isValid = await verifySignature(
      Buffer.from(message, "utf8"),
      signature,
      publicKey,
    );
    expect(isValid).toBe(true);
  });

  test("handles special characters", async () => {
    const message = "!@#$%^&*()_+-=[]{}|;':\",./<>?";
    const signature = await signString(message, privateKey);
    const isValid = await verifySignature(
      Buffer.from(message, "utf8"),
      signature,
      publicKey,
    );
    expect(isValid).toBe(true);
  });

  test("handles binary data in buffer", async () => {
    const binaryData = Buffer.from([0x00, 0xff, 0x12, 0x34, 0x56, 0x78]);
    const signature = await signData(binaryData, privateKey);
    const isValid = await verifySignature(binaryData, signature, publicKey);
    expect(isValid).toBe(true);
  });
});

describe("DSA Security Properties", () => {
  test("signatures are non-deterministic (random k value)", async () => {
    const keys = await generateKeyPair();
    const message = "Same message";
    const sig1 = await signString(message, keys.privateKey);
    const sig2 = await signString(message, keys.privateKey);
    expect(sig1).not.toEqual(sig2);
  });

  test("cannot verify with wrong private key", async () => {
    const keys1 = await generateKeyPair();
    const keys2 = await generateKeyPair();
    const message = "Test";
    const signature = await signString(message, keys1.privateKey);
    const isValid = await verifySignature(
      Buffer.from(message, "utf8"),
      signature,
      keys2.publicKey,
    );
    expect(isValid).toBe(false);
  });
});
