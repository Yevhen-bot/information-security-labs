const MD5 = require("../lab2/md5");
const RNG = require("../lab1/rng");

class RC5 {
  //   #w = 32;
  #r = 8;
  #b = 32;
  #bb = 8; // #w*2/8
  #P = 0xb7e15163;
  #Q = 0x9e3779b9;
  #S = [];
  #t;

  constructor(w = 32, r = 8, b = 32) {
    // this.#w = w;
    this.#r = r;
    this.#b = b;
    this.#bb = (2 * w) / 8;
    this.#t = 2 * (r + 1);
  }

  static leftRotate(a, b) {
    return ((a << b) | (a >>> (32 - b))) >>> 0;
  }

  static rightRotate(a, b) {
    return ((a >>> b) | (a << (32 - b))) >>> 0;
  }

  setKey(key) {
    this.#S = new Uint32Array(this.#t);

    for (let i = 0; i < this.#t; i++) {
      this.#S[i] = (this.#P + i * this.#Q) >>> 0;
    }

    const keyWords = new Uint32Array(Math.ceil(this.#b / 4));
    for (let i = 0; i < this.#b; i++) {
      const wordIdx = Math.floor(i / 4);
      const byteIdx = i % 4;
      keyWords[wordIdx] |= key[i] << (byteIdx * 8);
    }

    const L = keyWords;
    const N = Math.max(this.#t, L.length);

    let i = 0,
      j = 0;
    for (let k = 0; k < 3 * N; k++) {
      this.#S[i] = (this.#S[i] + L[j] + RC5.leftRotate(this.#S[i], 3)) >>> 0;
      i = (i + 1) % this.#t;
      L[j] = (L[j] + this.#S[i] + RC5.leftRotate(L[j], (j + 1) % 32)) >>> 0;
      j = (j + 1) % L.length;
    }
  }

  #bytesToWords(data) {
    const words = new Uint32Array(data.length / 4);
    for (let i = 0; i < words.length; i++) {
      words[i] =
        data[i * 4] |
        (data[i * 4 + 1] << 8) |
        (data[i * 4 + 2] << 16) |
        (data[i * 4 + 3] << 24);
    }
    return words;
  }

  #wordsToBytes(words) {
    const data = new Uint8Array(words.length * 4);
    for (let i = 0; i < words.length; i++) {
      data[i * 4] = words[i] & 0xff;
      data[i * 4 + 1] = (words[i] >> 8) & 0xff;
      data[i * 4 + 2] = (words[i] >> 16) & 0xff;
      data[i * 4 + 3] = (words[i] >> 24) & 0xff;
    }
    return data;
  }

  encryptBlock(block) {
    const words = this.#bytesToWords(block);
    let A = words[0];
    let B = words[1];

    A = (A + this.#S[0]) >>> 0;
    B = (B + this.#S[1]) >>> 0;

    for (let i = 1; i <= this.#r; i++) {
      A = (RC5.leftRotate(A ^ B, B & 0x1f) + this.#S[2 * i]) >>> 0;
      B = (RC5.leftRotate(B ^ A, A & 0x1f) + this.#S[2 * i + 1]) >>> 0;
    }

    return this.#wordsToBytes(new Uint32Array([A, B]));
  }

  decryptBlock(block) {
    const words = this.#bytesToWords(block);
    let A = words[0];
    let B = words[1];

    for (let i = this.#r; i >= 1; i--) {
      B = (RC5.rightRotate((B - this.#S[2 * i + 1]) >>> 0, A & 0x1f) ^ A) >>> 0;
      A = (RC5.rightRotate((A - this.#S[2 * i]) >>> 0, B & 0x1f) ^ B) >>> 0;
    }

    B = (B - this.#S[1]) >>> 0;
    A = (A - this.#S[0]) >>> 0;

    return this.#wordsToBytes(new Uint32Array([A, B]));
  }

  encryptECB(block) {
    return this.encryptBlock(block);
  }

  decryptECB(block) {
    return this.decryptBlock(block);
  }

  encryptCBC(plaintext, iv) {
    const result = new Uint8Array(plaintext.length);
    const prevBlock = new Uint8Array(iv);

    for (let i = 0; i < plaintext.length; i += this.#bb) {
      const block = plaintext.subarray(i, i + this.#bb);

      const xored = new Uint8Array(this.#bb);
      for (let j = 0; j < this.#bb; j++) {
        xored[j] = block[j] ^ prevBlock[j];
      }
      const encrypted = this.encryptBlock(xored);
      result.set(encrypted, i);
      prevBlock.set(encrypted);
    }

    return result;
  }

  decryptCBC(ciphertext, iv) {
    const result = new Uint8Array(ciphertext.length);
    const prevBlock = new Uint8Array(iv);

    for (let i = 0; i < ciphertext.length; i += this.#bb) {
      const block = ciphertext.subarray(i, i + this.#bb);
      const decrypted = this.decryptBlock(block);
      const xored = new Uint8Array(this.#bb);
      for (let j = 0; j < this.#bb; j++) {
        xored[j] = decrypted[j] ^ prevBlock[j];
      }
      result.set(xored, i);
      prevBlock.set(block);
    }

    return result;
  }

  getBlockSize() {
    return this.#bb;
  }
}

function deriveKey(passphrase) {
  const md5Instance = new MD5();
  const h1 = md5Instance.hashString(passphrase);

  const md5Instance2 = new MD5();
  const h2 = md5Instance2.hashString(h1);

  const key = Buffer.alloc(32);
  for (let i = 0; i < 32; i++) {
    const h1ByteIdx = i % 16;
    const h1Byte = Number.parseInt(h1.substr(h1ByteIdx * 2, 2), 16);
    const h2ByteIdx = i % 16;
    const h2Byte = Number.parseInt(h2.substr(h2ByteIdx * 2, 2), 16);
    if (i < 16) {
      key[i] = h2Byte;
    } else {
      key[i] = h1Byte;
    }
  }

  return key;
}

function generateIV(rng) {
  return new Promise((resolve) => {
    rng.generate(4).then((values) => {
      const iv = Buffer.alloc(8);
      for (let i = 0; i < 4; i++) {
        const v = values[i];
        iv[i * 2] = v & 0xff;
        iv[i * 2 + 1] = (v >> 8) & 0x1f;
      }
      resolve(iv);
    });
  });
}

function pad(data) {
  const blockSize = 8;
  const padLen = blockSize - (data.length % blockSize);
  const padded = Buffer.alloc(data.length + padLen);
  padded.set(data, 0);
  for (let i = 0; i < padLen; i++) {
    padded[data.length + i] = padLen;
  }
  return padded;
}

function unpad(data) {
  if (data.length === 0) return data;
  const padLen = data[data.length - 1];
  if (padLen < 1 || padLen > 8) return data;
  return data.subarray(0, data.length - padLen);
}

async function encryptBuffer(buffer, passphrase) {
  const rc5 = new RC5(32, 8, 32);
  const rng = new RNG();

  const key = deriveKey(passphrase);
  rc5.setKey(key);

  const iv = await generateIV(rng);
  const encryptedIV = rc5.encryptECB(iv);

  const padded = pad(buffer);
  const encrypted = rc5.encryptCBC(padded, iv);

  return Buffer.concat([encryptedIV, encrypted]);
}

async function decryptBuffer(buffer, passphrase) {
  const rc5 = new RC5(32, 8, 32);

  const key = deriveKey(passphrase);
  rc5.setKey(key);

  if (buffer.length < 8) {
    throw new Error("Invalid encrypted file");
  }

  const encryptedIV = buffer.subarray(0, 8);
  const ciphertext = buffer.subarray(8);

  const iv = rc5.decryptECB(encryptedIV);
  const decrypted = rc5.decryptCBC(ciphertext, iv);

  return Buffer.from(unpad(decrypted));
}

module.exports = {
  RC5,
  encryptBuffer,
  decryptBuffer,
  deriveKey,
  pad,
  unpad,
  generateIV,
};
