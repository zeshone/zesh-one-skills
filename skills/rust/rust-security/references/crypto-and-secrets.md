# Cryptography and secrets in Rust

Read when a change hashes passwords, issues tokens, encrypts data, configures TLS or handles secret values.
Reuse the project's reviewed library and algorithm. Changing either, or rotating a live key, needs explicit user approval.

## Choose by purpose

| Need | Default | Common mistake |
|---|---|---|
| Password storage | Argon2id through `argon2`, stored as a PHC string | A fast hash, or hashing on an async worker: use a bounded blocking pool |
| Session or API token | At least 128 random bits from the operating system generator; store only a hash | A seeded or small generator, or a UUID used as a secret |
| Message authentication | HMAC with the library's `verify` function | `==` on bytes; compare in constant time |
| Encryption | An AEAD such as AES-GCM or ChaCha20-Poly1305 | Encryption without authentication, or plaintext used before verification |
| TLS | `rustls` or the platform stack already in use, with verification on | A custom verifier that always accepts |

Never implement a primitive, padding or key derivation by hand.

## Nonces and keys

- Never reuse a nonce with the same key. Random 96-bit nonces suit a limited number of messages per key; choose an extended-nonce variant when many processes encrypt with one key.
- Bind context such as tenant, record and purpose as associated data, so that a ciphertext cannot be moved to another record.
- Store a key identifier beside each ciphertext or token. Without it, rotation needs downtime or trial decryption.
- Plan rotation as: add the new key for reading, write with it, re-encrypt, then retire the old one. Test reading data written with the previous key.
- Load keys from the secret store, never from source, defaults or build-time `env!`, which embeds the value in the binary.

## Lifetime of a secret

Trace every copy: configuration struct, request body, async task capture, error value, log field, cache and serialized output.

- Wrap at the point of entry and expose at the point of use. Do not convert back to `String`.
- `zeroize` clears the buffer it owns. It does not reach earlier copies left by moves, a growing `String`, swap or a core dump.
- Test redaction: format the containing struct with `{:?}`, trigger the failure, cancellation and timeout paths, and assert that a synthetic secret does not appear in logs or errors.

## Report

State the algorithm and library version, where the key lives, the rotation procedure and what was not verified. Do not call a design secure because it uses a known crate.

## Resources

- [argon2](https://docs.rs/argon2) · [chacha20poly1305](https://docs.rs/chacha20poly1305) · [subtle](https://docs.rs/subtle) · [zeroize](https://docs.rs/zeroize) · [secrecy](https://docs.rs/secrecy) · [rustls](https://docs.rs/rustls) · [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
