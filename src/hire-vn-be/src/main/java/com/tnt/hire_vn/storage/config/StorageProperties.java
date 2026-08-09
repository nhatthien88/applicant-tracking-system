package com.tnt.hire_vn.storage.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "storage")
public record StorageProperties(
        String bucket,
        String region,
        String endpoint,
        String accessKey,
        String secretKey
) {
}
