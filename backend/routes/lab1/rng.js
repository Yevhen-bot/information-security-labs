const fs = require('fs').promises;
const path = require('path');

class RNG {
    #m = 2 ** 14 - 1;
    #a = 6 ** 5;
    #c = 5;
    #x0 = 32;

    async #save(results, filename = 'results.txt') {
        try {
            await fs.writeFile(path.join(__dirname, filename), results.join(' ') + '\n', { flag: 'a', encoding: 'utf8' });
            console.log(`Successfully saved ${results.length} numbers to ${filename}`);
        } catch (err) {
            console.error('File system error:', err);
        }
    }

    #print(results) {
        console.log(`Generating new random number sequence of length:${results.length}`);
        console.log(results.join(' '));
    }

    async generate(amount) {
        const results = [];
        let x = this.#x0;

        for (let i = 0; i < amount; i++) {
            x = (x * this.#a + this.#c) % this.#m;
            results.push(x);
        }

        this.#print(results)
        await this.#save(results)

        this.#x0 = x;
        return results;
    }

    gcd(a, b) {
        return b == 0 ? a : this.gcd(b, a % b);
    }

    testPI(sequence) {
        let coprimeCount = 0;

        for (let i = 0; i < sequence.length; i += 2) {
            if (i == sequence.length - 1) break;
            const a = sequence[i];
            const b = sequence[i + 1];
            if (this.gcd(a, b) === 1) {
                coprimeCount++;
            }
        }

        const P = coprimeCount / (sequence.length / 2);
        const pi = Math.sqrt(6 / P);

        return pi;
    }
}

module.exports = RNG;