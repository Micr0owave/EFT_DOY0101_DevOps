package cl.duoc.p360.kafkaadmin.config;

import java.util.Collection;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtDecoders;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

/**
 * JwtDecoder tolerante: igual que el resto de servicios, acepta issuer v1.0/v2.0
 * y aud api://<clientId> o el clientId plano.
 */
@Configuration
@Profile("!local")
public class JwtDecoderConfig {

    @Value("${p360.azure.tenant-id}")
    private String tenantId;
    @Value("${p360.azure.api-client-id}")
    private String apiClientId;

    @Bean
    JwtDecoder jwtDecoder() {
        NimbusJwtDecoder dec = (NimbusJwtDecoder) JwtDecoders.fromIssuerLocation(
                "https://login.microsoftonline.com/" + tenantId + "/v2.0");
        OAuth2TokenValidator<Jwt> issuer = JwtValidators.createDefaultWithIssuer(
                "https://login.microsoftonline.com/" + tenantId + "/v2.0");
        OAuth2TokenValidator<Jwt> v1 = JwtValidators.createDefaultWithIssuer(
                "https://sts.windows.net/" + tenantId + "/");
        OAuth2TokenValidator<Jwt> aud = jwt -> {
            Collection<String> a = jwt.getAudience();
            if (a.contains(apiClientId) || a.contains("api://" + apiClientId))
                return OAuth2TokenValidatorResult.success();
            return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "aud invalida", null));
        };
        dec.setJwtValidator(new DelegatingOAuth2TokenValidator<>(jwt ->
                issuer.validate(jwt).hasErrors() ? v1.validate(jwt) : OAuth2TokenValidatorResult.success(), aud));
        return dec;
    }

}
