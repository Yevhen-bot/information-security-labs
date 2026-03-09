// copies file from ../backend/routes/lab2/md5.js
// here because vite doesn`t work with ES modules

class MD5 {
  static T = (function () {
    const t = new Uint32Array(64);
    for (let i = 0; i < 64; i++) {
      t[i] = Math.floor(Math.pow(2, 32) * Math.abs(Math.sin(i + 1))) >>> 0;
    }
    return t;
  })();

  static S = [
    [7, 12, 17, 22],
    [5, 9, 14, 20],
    [4, 11, 16, 23],
    [6, 10, 15, 21],
  ];

  constructor() {
    this.init();
  }

  static F(x, y, z) {
    return (x & y) | (~x & z);
  }

  static G(x, y, z) {
    return (x & z) | (y & ~z);
  }

  static H(x, y, z) {
    return x ^ y ^ z;
  }

  static I(x, y, z) {
    return y ^ (x | ~z);
  }

  static leftRotate(value, shift) {
    return ((value << shift) | (value >>> (32 - shift))) >>> 0;
  }

  init() {
    this.A = 0x67452301;
    this.B = 0xefcdab89;
    this.C = 0x98badcfe;
    this.D = 0x10325476;

    this.buffer = new Uint8Array(64);
    this.bufferLength = 0;
    this.totalLength = 0;
  }

  processBlock(data, offset = 0) {
    let a = this.A;
    let b = this.B;
    let c = this.C;
    let d = this.D;

    const x = new Uint32Array(16);
    for (let i = 0; i < 16; i++) {
      x[i] =
        data[offset + i * 4] |
        (data[offset + i * 4 + 1] << 8) |
        (data[offset + i * 4 + 2] << 16) |
        (data[offset + i * 4 + 3] << 24);
    }

    for (let round = 0; round < 4; round++) {
      for (let i = 0; i < 16; i++) {
        let func, idx;
        if (round === 0) {
          func = MD5.F;
          idx = i;
        } else if (round === 1) {
          func = MD5.G;
          idx = (5 * i + 1) % 16;
        } else if (round === 2) {
          func = MD5.H;
          idx = (3 * i + 5) % 16;
        } else {
          func = MD5.I;
          idx = (7 * i) % 16;
        }

        const t = MD5.T[round * 16 + i];
        const temp = (a + func(b, c, d) + x[idx] + t) >>> 0;
        const shifted = MD5.leftRotate(temp, MD5.S[round][i % 4]);

        const tempA = d;
        const tempB = (b + shifted) >>> 0;

        d = c;
        c = b;
        b = tempB;
        a = tempA;
      }
    }

    this.A = (this.A + a) >>> 0;
    this.B = (this.B + b) >>> 0;
    this.C = (this.C + c) >>> 0;
    this.D = (this.D + d) >>> 0;
  }

  update(data) {
    let offset = 0;
    let length = data.length;
    this.totalLength += length;

    if (this.bufferLength > 0) {
      const spaceLeft = 64 - this.bufferLength;
      const copyAmount = Math.min(length, spaceLeft);
      this.buffer.set(data.subarray(0, copyAmount), this.bufferLength);
      this.bufferLength += copyAmount;
      offset += copyAmount;
      length -= copyAmount;

      if (this.bufferLength === 64) {
        this.processBlock(this.buffer);
        this.bufferLength = 0;
      } else {
        return;
      }
    }

    while (length >= 64) {
      this.processBlock(data, offset);
      offset += 64;
      length -= 64;
    }

    if (length > 0) {
      this.buffer.set(data.subarray(offset, offset + length), 0);
      this.bufferLength = length;
    }
  }

  finalize() {
    const padded = new Uint8Array(64);
    padded.set(this.buffer.subarray(0, this.bufferLength));
    padded[this.bufferLength] = 0x80;

    if (this.bufferLength >= 56) {
      this.processBlock(padded);
      padded.fill(0);
    }

    const bitLenLow = (this.totalLength % 0x20000000) * 8;
    const bitLenHigh = Math.floor(this.totalLength / 0x20000000);

    padded[56] = bitLenLow & 0xff;
    padded[57] = (bitLenLow >>> 8) & 0xff;
    padded[58] = (bitLenLow >>> 16) & 0xff;
    padded[59] = (bitLenLow >>> 24) & 0xff;

    padded[60] = bitLenHigh & 0xff;
    padded[61] = (bitLenHigh >>> 8) & 0xff;
    padded[62] = (bitLenHigh >>> 16) & 0xff;
    padded[63] = (bitLenHigh >>> 24) & 0xff;

    this.processBlock(padded);

    return this.toHex();
  }

  hashString(input) {
    this.init();
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    this.update(data);
    return this.finalize();
  }

  toHex() {
    const toHexByte = (n) => {
      const hex = n.toString(16);
      return hex.length === 1 ? "0" + hex : hex;
    };

    let result = "";
    result += toHexByte(this.A & 0xff);
    result += toHexByte((this.A >> 8) & 0xff);
    result += toHexByte((this.A >> 16) & 0xff);
    result += toHexByte((this.A >> 24) & 0xff);

    result += toHexByte(this.B & 0xff);
    result += toHexByte((this.B >> 8) & 0xff);
    result += toHexByte((this.B >> 16) & 0xff);
    result += toHexByte((this.B >> 24) & 0xff);

    result += toHexByte(this.C & 0xff);
    result += toHexByte((this.C >> 8) & 0xff);
    result += toHexByte((this.C >> 16) & 0xff);
    result += toHexByte((this.C >> 24) & 0xff);

    result += toHexByte(this.D & 0xff);
    result += toHexByte((this.D >> 8) & 0xff);
    result += toHexByte((this.D >> 16) & 0xff);
    result += toHexByte((this.D >> 24) & 0xff);

    return result;
  }
}

export default MD5;
