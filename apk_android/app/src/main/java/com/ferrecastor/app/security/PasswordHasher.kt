package com.ferrecastor.app.security

import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64

object PasswordHasher {
    private val random = SecureRandom()

    fun createSaltedHash(password: String): String {
        val salt = ByteArray(16)
        random.nextBytes(salt)
        val saltB64 = Base64.getEncoder().encodeToString(salt)
        val digest = sha256("$saltB64:$password")
        return "$saltB64:$digest"
    }

    fun verify(password: String, storedHash: String): Boolean {
        val parts = storedHash.split(":")
        if (parts.size != 2) return false
        val saltB64 = parts[0]
        val expectedDigest = parts[1]
        val actualDigest = sha256("$saltB64:$password")
        return MessageDigest.isEqual(
            expectedDigest.toByteArray(Charsets.UTF_8),
            actualDigest.toByteArray(Charsets.UTF_8)
        )
    }

    private fun sha256(input: String): String {
        val bytes = MessageDigest.getInstance("SHA-256")
            .digest(input.toByteArray(Charsets.UTF_8))
        return bytes.joinToString("") { "%02x".format(it) }
    }
}
