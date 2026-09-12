package com.tnt.hire_vn.security.jwt;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private final JwtProperties jwtProperties;
    private final SecretKey secretKey;
    private final Clock clock;

    public JwtService(JwtProperties jwtProperties, Clock clock) {
        this.jwtProperties = jwtProperties;
        this.clock = clock;

        byte[] keyBytes = Decoders.BASE64.decode(jwtProperties.secret());

        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
    }

    /**
     * Generates a signed JWT access token for an authenticated user.
     *
     * @param userDetails authenticated user details used as the token subject
     * @return signed JWT access token
     */
    public String generateAccessToken(UserDetails userDetails) {
        Instant issuedAt = clock.instant();

        Instant expiresAt = issuedAt.plusMillis(jwtProperties.tokenExpiration());

        return Jwts.builder()
                .subject(userDetails.getUsername())
                .issuedAt(Date.from(issuedAt))
                .expiration(Date.from(expiresAt))
                .signWith(secretKey)
                .compact();
    }

    /**
     * Extracts the username subject from a JWT access token.
     *
     * @param token JWT access token
     * @return username stored in the token subject
     */
    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    /**
     * Checks whether a JWT access token belongs to the user and is still usable.
     *
     * @param token JWT access token
     * @param userDetails user details to compare with the token subject
     * @return true when the token subject matches the user, the token is not expired, and the user
     *     is enabled
     */
    public boolean isTokenValid(String token, UserDetails userDetails) {
        String username = extractUsername(token);

        return username.equals(userDetails.getUsername())
                && !isTokenExpired(token)
                && userDetails.isEnabled();
    }

    private boolean isTokenExpired(String token) {
        Date expiration = extractAllClaims(token).getExpiration();

        return expiration.before(Date.from(clock.instant()));
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .clock(() -> Date.from(clock.instant()))
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }
}
