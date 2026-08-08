package com.tnt.hire_vn.storage.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

import java.net.URI;

@Configuration
//@RequiredArgsConstructor
public class S3StorageConfig {
//    private final StorageProperties storageProperties;

    @Bean
    public S3Client s3Client(StorageProperties storageProperties){
        AwsBasicCredentials credentials = AwsBasicCredentials.create(
                storageProperties.accessKey(),
                storageProperties.secretKey()
        );
        return S3Client.builder()
                .region(Region.of(storageProperties.region()))
                .endpointOverride(URI.create(storageProperties.endpoint()))
                .credentialsProvider(StaticCredentialsProvider.create(credentials))
                .forcePathStyle(true)
                .build();
    }
}
