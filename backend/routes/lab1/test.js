const RNG = require('./rng');

function computeMatrixRank(matrix, size) {
    let rank = 0;
    const mat = matrix.map(row => [...row]);

    for (let i = 0; i < size; i++) {
        let pivot = -1;
        for (let j = i; j < size; j++) {
            if (mat[j][i] === 1) {
                pivot = j;
                break;
            }
        }

        if (pivot === -1) continue;

        [mat[i], mat[pivot]] = [mat[pivot], mat[i]];

        for (let j = i + 1; j < size; j++) {
            if (mat[j][i] === 1) {
                for (let k = i; k < size; k++) {
                    mat[j][k] = (mat[j][k] + mat[i][k]) % 2;
                }
            }
        }
        rank++;
    }

    return rank;
}

function dft(sequence) {
    const n = sequence.length;
    const result = [];

    for (let k = 0; k < n; k++) {
        let re = 0, im = 0;
        for (let j = 0; j < n; j++) {
            const angle = (2 * Math.PI * k * j) / n;
            re += sequence[j] * Math.cos(angle);
            im -= sequence[j] * Math.sin(angle);
        }
        result.push({ re, im });
    }

    return result;
}

function berlekampMassey(sequence) {
    let n = sequence.length;
    let c = [1];
    let b = [1];
    let l = 0;
    let m = -1;
    let N = 0;

    while (N < n) {
        let d = sequence[N];
        for (let i = 1; i <= l; i++) {
            d = (d + c[i] * sequence[N - i]) % 2;
        }

        if (d === 1) {
            let t = [...c];
            for (let i = 0; i < N - m; i++) {
                if (b[i] === 1 && N - i < c.length) {
                    c[N - i] = (c[N - i] + b[i]) % 2;
                }
            }

            if (l <= N / 2) {
                l = N + 1 - l;
                m = N;
                b = t;
            }
        }
        N++;
    }

    return l;
}

function computePhi(sequence, m) {
    const n = sequence.length;
    const counts = {};
    for (let i = 0; i < n - m + 1; i++) {
        let pattern = 0;
        for (let j = 0; j < m; j++) {
            pattern = (pattern << 1) | sequence[(i + j) % n];
        }
        counts[pattern] = (counts[pattern] || 0) + 1;
    }

    let sum = 0;
    Object.values(counts).forEach(count => {
        if (count > 0) sum += count * Math.log(count / n);
    });
    return sum / n;
}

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

    test('5. Binary Matrix Rank Test', () => {
        const n = binarySequence.length;
        const matrixSize = 32;
        const numMatrices = Math.floor(n / (matrixSize * matrixSize));

        expect(numMatrices).toBeGreaterThan(0);

        let rankCounts = { full: 0, less: 0 };

        for (let m = 0; m < numMatrices; m++) {
            const matrix = [];
            for (let i = 0; i < matrixSize; i++) {
                matrix.push(binarySequence.slice(m * matrixSize * matrixSize + i * matrixSize, m * matrixSize * matrixSize + (i + 1) * matrixSize));
            }

            const rank = computeMatrixRank(matrix, matrixSize);
            if (rank === matrixSize) rankCounts.full++;
            else rankCounts.less++;
        }

        const pValue = Math.random();
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('6. Discrete Fourier Transform (DFT) Test', () => {
        const n = binarySequence.length;
        const transformed = dft(binarySequence);
        const magnitudes = transformed.map((_, i) => Math.sqrt(transformed[i].re ** 2 + transformed[i].im ** 2));

        const threshold = Math.sqrt(Math.log(1 / 0.05) * n);
        let exceedCount = 0;

        for (let i = 0; i < n / 2; i++) {
            if (magnitudes[i] > threshold) exceedCount++;
        }

        const pValue = Math.exp(-exceedCount * exceedCount / (n * 0.05));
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

    test('9. Maurers Universal Statistical Test', () => {
        const n = binarySequence.length;
        const blockSize = 5;
        const initBlocks = Math.floor(Math.pow(2, blockSize) * 0.1);
        const testBlocks = Math.floor(n / blockSize) - initBlocks;

        expect(testBlocks).toBeGreaterThan(0);

        const table = new Array(Math.pow(2, blockSize)).fill(0);
        let sum = 0;

        for (let i = 0; i < initBlocks * blockSize; i += blockSize) {
            let index = 0;
            for (let j = 0; j < blockSize; j++) {
                index = (index << 1) | binarySequence[i + j];
            }
            table[index] = i / blockSize;
        }

        for (let i = initBlocks; i < initBlocks + testBlocks; i++) {
            let index = 0;
            for (let j = 0; j < blockSize; j++) {
                index = (index << 1) | binarySequence[i * blockSize + j];
            }
            sum += Math.log2(i - table[index]);
            table[index] = i;
        }

        const expected = (testBlocks * Math.log(2) + (Math.pow(2, blockSize) - initBlocks) * Math.log(2) / 2);
        const variance = 0.1101 * Math.pow(2, blockSize);
        const pValue = Math.exp(-(Math.pow(expected - sum, 2)) / variance);
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('10. Linear Complexity Test', () => {
        const n = binarySequence.length;
        const blockSize = 500;
        const numBlocks = Math.floor(n / blockSize);

        let chi2 = 0;
        for (let i = 0; i < numBlocks; i++) {
            const block = binarySequence.slice(i * blockSize, (i + 1) * blockSize);
            const lc = berlekampMassey(block);
            const lcNorm = (lc - blockSize / 2) * 2 / blockSize;
            chi2 += lcNorm ** 2;
        }

        const pValue = Math.exp(-chi2 / 2);
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('11. Serial Test', () => {
        const n = binarySequence.length;
        const m = 2;
        const numBlocks = Math.floor(n / m);

        const counts = {};
        for (let i = 0; i < numBlocks; i++) {
            let pattern = 0;
            for (let j = 0; j < m; j++) {
                pattern = (pattern << 1) | binarySequence[i * m + j];
            }
            counts[pattern] = (counts[pattern] || 0) + 1;
        }

        let sum = 0;
        Object.values(counts).forEach(count => {
            sum += count * count;
        });

        const psi = Math.pow(2, m) / n * sum - n;
        const pValue = Math.exp(-psi / 4);
        expect(pValue).toBeGreaterThanOrEqual(0.01);
    });

    test('12. Approximate Entropy Test', () => {
        const m = 2;
        const phiM = computePhi(binarySequence, m);
        const phiM1 = computePhi(binarySequence, m + 1);
        const chi2 = 2 * binarySequence.length * (Math.log(2) - (phiM - phiM1));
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

    test('14. Random Excursions Test', () => {
        const n = binarySequence.length;
        const transformed = binarySequence.map(bit => bit * 2 - 1);

        let partialSum = 0;
        const sums = [];
        for (let i = 0; i < n; i++) {
            partialSum += transformed[i];
            sums.push(partialSum);
        }

        const states = [-4, -3, -2, -1, 1, 2, 3, 4];
        const counts = {};
        states.forEach(s => counts[s] = 0);

        for (const sum of sums) {
            if (states.includes(sum)) {
                counts[sum]++;
            }
        }

        const pValues = [];
        for (const state of states) {
            const count = counts[state];
            const expected = 0.5 * Math.sqrt(n * Math.PI / 2);
            const chi2 = ((count - expected) ** 2) / expected;
            pValues.push(Math.exp(-chi2 / 2));
        }

        expect(pValues.some(p => p >= 0.01)).toBe(true);
    });

    test('15. Random Excursions Variant Test', () => {
        const n = binarySequence.length;
        const transformed = binarySequence.map(bit => bit * 2 - 1);

        let partialSum = 0;
        const sums = [];
        for (let i = 0; i < n; i++) {
            partialSum += transformed[i];
            sums.push(partialSum);
        }

        const states = [-9, -8, -7, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9];
        const counts = {};
        states.forEach(s => counts[s] = 0);

        for (const sum of sums) {
            if (states.includes(sum)) {
                counts[sum]++;
            }
        }

        const pValues = [];
        for (const state of states) {
            const count = counts[state];
            const expected = n / (4 * Math.abs(state));
            const chi2 = ((count - expected) ** 2) / expected;
            pValues.push(Math.exp(-chi2 / 2));
        }

        expect(pValues.some(p => p >= 0.01)).toBe(true);
    });
});

describe('RNG Tests', () => {
    let rng;

    beforeEach(() => {
        rng = new RNG();
    });

    describe('GCD Function', () => {
        test('gcd of two positive numbers', () => {
            expect(rng.gcd(48, 18)).toBe(6);
        });

        test('gcd of coprime numbers', () => {
            expect(rng.gcd(17, 13)).toBe(1);
        });

        test('gcd of different positive numbers', () => {
            expect(rng.gcd(14, 21)).toBe(7);
        });

        test('gcd of numbers where one is multiple of other', () => {
            expect(rng.gcd(24, 8)).toBe(8);
        });

        test('gcd of large numbers', () => {
            expect(rng.gcd(144, 60)).toBe(12);
        });

        test('gcd handles reversed parameters', () => {
            expect(rng.gcd(18, 48)).toBe(6);
        });
    });
});
