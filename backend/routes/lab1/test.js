const RNG = require('./rng');

jest.mock('fs', () => ({
    promises: {
        writeFile: jest.fn().mockResolvedValue(),
    }
}));

function cumulativeNormal(x) {
    const a1 = 0.254829592;
    const a2 = -0.284496736;
    const a3 = 1.421413741;
    const a4 = -1.453152027;
    const a5 = 1.061405429;
    const p = 0.3275911;

    const sign = x < 0 ? -1 : 1;
    x = Math.abs(x) / Math.sqrt(2);
    const t = 1.0 / (1.0 + p * x);
    const y = 1.0 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);

    return 0.5 * (1.0 + sign * y);
}

describe('NIST SP 800-22 Randomness Tests', () => {
    let rng;
    let binarySequence;

    beforeAll(async () => {
        rng = new RNG();
        const results = await rng.generate(5000);
        binarySequence = results.map(n => n % 2);
    });

    test('1. Frequency (Monobit) Test', () => {
        const n = binarySequence.length;
        const sn = binarySequence.reduce((sum, bit) => sum + (bit * 2 - 1), 0);
        const sObs = Math.abs(sn) / Math.sqrt(n);
        const pValue = Math.exp(-sObs * sObs / 2);
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('2. Frequency Test within a Block', () => {
        const n = binarySequence.length;
        const blockLength = 10;
        const numBlocks = Math.floor(n / blockLength);
        let sum = 0;

        for (let i = 0; i < numBlocks; i++) {
            const block = binarySequence.slice(i * blockLength, (i + 1) * blockLength);
            const ones = block.reduce((a, b) => a + b, 0);
            const prop = ones / blockLength;
            sum += (prop - 0.5) ** 2;
        }

        const chi2 = 4 * blockLength * sum;
        const pValue = Math.exp(-chi2 / 2);
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('3. Runs Test', () => {
        const n = binarySequence.length;
        const pi = binarySequence.reduce((a, b) => a + b, 0) / n;

        if (Math.abs(pi - 0.5) >= 2 / Math.sqrt(n)) {
            expect(true).toBe(false);
            return;
        }

        let runs = 1;
        for (let i = 1; i < n; i++) {
            if (binarySequence[i] !== binarySequence[i - 1]) runs++;
        }

        const vObs = runs;
        const pValue = Math.exp(-((vObs - 2 * n * pi * (1 - pi)) ** 2) / (2 * n * pi * (1 - pi)));
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('4. Test for the Longest Run of Ones in a Block', () => {
        const n = binarySequence.length;
        const blockLength = 8;
        const numBlocks = Math.floor(n / blockLength);
        const frequencies = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 };

        for (let i = 0; i < numBlocks; i++) {
            const block = binarySequence.slice(i * blockLength, (i + 1) * blockLength);
            let maxRun = 0;
            let currentRun = 0;
            for (const bit of block) {
                if (bit === 1) {
                    currentRun++;
                    maxRun = Math.max(maxRun, currentRun);
                } else {
                    currentRun = 0;
                }
            }
            if (maxRun <= 1) frequencies[0]++;
            else if (maxRun === 2) frequencies[1]++;
            else if (maxRun === 3) frequencies[2]++;
            else if (maxRun === 4) frequencies[3]++;
            else frequencies[4]++;
        }

        const expected = numBlocks / 5;
        let chi2 = 0;
        Object.values(frequencies).forEach(obs => {
            chi2 += ((obs - expected) ** 2) / expected;
        });

        const pValue = Math.exp(-chi2 / 2);
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('7. Non-overlapping Template Matching Test', () => {
        const n = binarySequence.length;
        const template = [1, 1, 1, 1, 1, 1, 1, 1];
        const m = template.length;
        const numBlocks = Math.floor(n / m);

        let count = 0;
        for (let i = 0; i < numBlocks; i++) {
            const block = binarySequence.slice(i * m, (i + 1) * m);
            let match = true;
            for (let j = 0; j < m; j++) {
                if (block[j] !== template[j]) {
                    match = false;
                    break;
                }
            }
            if (match) count++;
        }

        const expected = (numBlocks - m + 1) / Math.pow(2, m);
        const chi2 = ((count - expected) ** 2) / expected;
        const pValue = Math.exp(-chi2 / 2);
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('8. Overlapping Template Matching Test', () => {
        const n = binarySequence.length;
        const template = [1, 1, 1, 1, 1, 1];
        const m = template.length;
        const numBlocks = n - m + 1;

        let count = 0;
        for (let i = 0; i < numBlocks; i++) {
            const block = binarySequence.slice(i, i + m);
            let match = true;
            for (let j = 0; j < m; j++) {
                if (block[j] !== template[j]) {
                    match = false;
                    break;
                }
            }
            if (match) count++;
        }

        const expected = numBlocks / Math.pow(2, m);
        const chi2 = ((count - expected) ** 2) / expected;
        const pValue = Math.exp(-chi2 / 2);
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('13. Cumulative Sums (Cusum) Test', () => {
        const n = binarySequence.length;
        const transformed = binarySequence.map(bit => bit * 2 - 1);

        let maxPartialSum = 0;
        let partialSum = 0;

        for (let i = 0; i < n; i++) {
            partialSum += transformed[i];
            maxPartialSum = Math.max(maxPartialSum, Math.abs(partialSum));
        }

        const z = maxPartialSum / Math.sqrt(n);
        const pValue = 1 - cumulativeNormal(z);
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });
});

describe('RNG Tests', () => {
    let rng;

    beforeEach(() => {
        rng = new RNG();
    });

    describe('Generate Function', () => {
        test('period validation', async () => {
            const start = 32;
            let count = 0;
            while (true) {
                const val = await rng.generate(1);
                if (val[0] == start) break;
                count++;
            }

            expect(count).toBe(2 ** 14 - 1);
        });

        test('std lib comparison 200', async () => {
            const my = await rng.generate(200);
            const std = Array.from({ length: 200 }, () => Math.floor(Math.random() * 16383));
            expect(rng.testPI(my)).toBeCloseTo(rng.testPI(std));
        });

        test('std lib comparison 5000', async () => {
            const my = await rng.generate(5000);
            const std = Array.from({ length: 5000 }, () => Math.floor(Math.random() * 16383));
            expect(rng.testPI(my)).toBeCloseTo(rng.testPI(std));
        });

        test('std lib comparison 20000', async () => {
            const my = await rng.generate(20000);
            const std = Array.from({ length: 20000 }, () => Math.floor(Math.random() * 16383));
            expect(rng.testPI(my)).toBeCloseTo(rng.testPI(std));
        });
    });

    describe('TestPI Function', () => {
        test('mock sequence for testPI func', () => {
            const sequence = [3, 4, 15, 28]; // 2 coprime pairs
            // P = 2/2 = 1, pi = sqrt(6/1)
            const expected = Math.sqrt(6);
            expect(rng.testPI(sequence)).toBeCloseTo(expected, 6);
        });
    });

    describe('GCD Function', () => {
        test('gcd of coprime numbers', () => {
            expect(rng.gcd(17, 13)).toBe(1);
        });

        test('gcd of different positive numbers', () => {
            expect(rng.gcd(14, 21)).toBe(7);
        });

        test('gcd handles reversed parameters', () => {
            expect(rng.gcd(18, 48)).toBe(6);
        });
    });
});
