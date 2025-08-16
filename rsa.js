// RSA Implementation with proper BigInteger operations
class RSA {
  constructor() {
    this.publicKey = null;
    this.privateKey = null;
    this.p = null;
    this.q = null;
  }

  // Generate large prime using Miller-Rabin primality test
  static millerRabin(n, k = 10) {
    if (n === 2n || n === 3n) return true;
    if (n < 2n || n % 2n === 0n) return false;

    // Write n-1 as 2^r * d
    let r = 0n;
    let d = n - 1n;
    while (d % 2n === 0n) {
      d /= 2n;
      r++;
    }

    // Witness loop
    for (let i = 0; i < k; i++) {
      const a = this.randomBigInt(2n, n - 2n);
      let x = this.modPow(a, d, n);

      if (x === 1n || x === n - 1n) continue;

      let composite = true;
      for (let j = 0n; j < r - 1n; j++) {
        x = this.modPow(x, 2n, n);
        if (x === n - 1n) {
          composite = false;
          break;
        }
      }

      if (composite) return false;
    }
    return true;
  }

  // Generate random BigInt in range [min, max]
  static randomBigInt(min, max) {
    const range = max - min + 1n;
    const bitLength = range.toString(2).length;
    let random;

    do {
      random = 0n;
      for (let i = 0; i < bitLength; i++) {
        random = (random << 1n) | BigInt(Math.floor(Math.random() * 2));
      }
    } while (random >= range);

    return min + random;
  }

  // Generate random prime with specified bit length
  static generatePrime(bitLength) {
    const min = 1n << BigInt(bitLength - 1);
    const max = (1n << BigInt(bitLength)) - 1n;

    let candidate;
    do {
      candidate = this.randomBigInt(min, max);
      if (candidate % 2n === 0n) candidate++;
    } while (!this.millerRabin(candidate));

    return candidate;
  }

  // Modular exponentiation: (base^exponent) mod modulus
  static modPow(base, exponent, modulus) {
    let result = 1n;
    base = base % modulus;

    while (exponent > 0n) {
      if (exponent % 2n === 1n) {
        result = (result * base) % modulus;
      }
      exponent = exponent >> 1n;
      base = (base * base) % modulus;
    }

    return result;
  }

  // Extended Euclidean Algorithm
  static extendedGCD(a, b) {
    if (a === 0n) return [b, 0n, 1n];

    const [gcd, x1, y1] = this.extendedGCD(b % a, a);
    const x = y1 - (b / a) * x1;
    const y = x1;

    return [gcd, x, y];
  }

  // Modular multiplicative inverse
  static modInverse(a, m) {
    const [gcd, x, y] = this.extendedGCD(a, m);
    if (gcd !== 1n) throw new Error("Modular inverse does not exist");
    return ((x % m) + m) % m;
  }

  // Generate RSA key pair with specified bit length
  generateKeyPair(bitLength = 256) {
    console.log(`Generating RSA key pair with ${bitLength * 2}-bit modulus...`);

    try {
      // Generate two large primes p and q
      this.p = RSA.generatePrime(bitLength);
      this.q = RSA.generatePrime(bitLength);

      // Ensure p ≠ q
      while (this.p === this.q) {
        this.q = RSA.generatePrime(bitLength);
      }

      console.log("Generated primes p and q");

      // Calculate n = p * q
      const n = this.p * this.q;

      // Calculate φ(n) = (p-1) * (q-1)
      const phi = (this.p - 1n) * (this.q - 1n);

      // Choose e (commonly 65537)
      const e = 65537n;

      // Calculate d = e^(-1) mod φ(n)
      const d = RSA.modInverse(e, phi);

      this.publicKey = { n, e };
      this.privateKey = { n, d };

      console.log("RSA key pair generated successfully");
      return { publicKey: this.publicKey, privateKey: this.privateKey };
    } catch (error) {
      console.error("Error generating RSA keys:", error);
      throw error;
    }
  }

  // Encrypt message using RSA: C = M^e mod n
  encrypt(message, publicKey) {
    if (!publicKey) throw new Error("Public key is required for encryption");

    try {
      // Convert message to BigInt
      const messageBytes = new TextEncoder().encode(message);
      const messageInt = BigInt(
        "0x" +
          Array.from(messageBytes)
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("")
      );

      if (messageInt >= publicKey.n) {
        throw new Error("Message too large for key size");
      }

      // Encrypt: C = M^e mod n
      const ciphertext = RSA.modPow(messageInt, publicKey.e, publicKey.n);
      return ciphertext.toString(16);
    } catch (error) {
      console.error("Encryption error:", error);
      throw error;
    }
  }

  // Decrypt message using RSA: M = C^d mod n
  decrypt(ciphertext, privateKey) {
    if (!privateKey) throw new Error("Private key is required for decryption");

    try {
      const ciphertextInt = BigInt("0x" + ciphertext);

      // Decrypt: M = C^d mod n
      const decryptedInt = RSA.modPow(
        ciphertextInt,
        privateKey.d,
        privateKey.n
      );

      // Convert back to string
      const hex = decryptedInt.toString(16);
      const paddedHex = hex.length % 2 ? "0" + hex : hex;
      const bytes = new Uint8Array(
        paddedHex.match(/.{2}/g).map((byte) => Number.parseInt(byte, 16))
      );

      return new TextDecoder().decode(bytes);
    } catch (error) {
      console.error("Decryption error:", error);
      throw error;
    }
  }

  // Serialize public key for TCP transmission
  serializePublicKey() {
    if (!this.publicKey) throw new Error("No public key to serialize");

    return JSON.stringify({
      n: this.publicKey.n.toString(16),
      e: this.publicKey.e.toString(16),
    });
  }

  // Encrypt a byte array using RSA public key
  encryptBytes(bytes, publicKey) {
    // Convert bytes to BigInt
    const m = BigInt(
      "0x" +
        Array.from(bytes)
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("")
    );
    const c = this.constructor.modPow(m, publicKey.e, publicKey.n);
    // Convert BigInt back to bytes
    let hex = c.toString(16);
    if (hex.length % 2) hex = "0" + hex;
    const encryptedBytes = [];
    for (let i = 0; i < hex.length; i += 2) {
      encryptedBytes.push(parseInt(hex.slice(i, i + 2), 16));
    }
    return new Uint8Array(encryptedBytes);
  }

  // Decrypt a byte array using RSA private key
  decryptBytes(bytes, privateKey) {
    // Convert bytes to BigInt
    const c = BigInt(
      "0x" +
        Array.from(bytes)
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("")
    );
    const m = this.constructor.modPow(c, privateKey.d, privateKey.n);
    // Convert BigInt back to bytes
    let hex = m.toString(16);
    if (hex.length % 2) hex = "0" + hex;
    const decryptedBytes = [];
    for (let i = 0; i < hex.length; i += 2) {
      decryptedBytes.push(parseInt(hex.slice(i, i + 2), 16));
    }
    return new Uint8Array(decryptedBytes);
  }

  // Deserialize public key from TCP transmission
  static deserializePublicKey(serializedKey) {
    try {
      const keyData = JSON.parse(serializedKey);
      return {
        n: BigInt("0x" + keyData.n),
        e: BigInt("0x" + keyData.e),
      };
    } catch (error) {
      console.error("Error deserializing public key:", error);
      throw error;
    }
  }
}

// Make RSA available globally
if (typeof window !== "undefined") {
  window.RSA = RSA;
  console.log("RSA class loaded");
} else {
  // For Node.js environments
  module.exports = RSA;
}
