package com.tnt.hire_vn.storage;

import com.tnt.hire_vn.storage.config.StorageProperties;
import java.io.InputStream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

@Service
@RequiredArgsConstructor
public class S3StorageService implements StorageService {
    private final S3Client s3Client;
    private final StorageProperties storageProperties;

    @Override
    public String upload(
            String objectKey, InputStream inputStream, long contentLength, String contentType) {
        PutObjectRequest request =
                PutObjectRequest.builder()
                        .bucket(storageProperties.bucket())
                        .key(objectKey)
                        .contentType(contentType)
                        .contentLength(contentLength)
                        .build();

        s3Client.putObject(request, RequestBody.fromInputStream(inputStream, contentLength));

        return objectKey;
    }

    @Override
    public void delete(String objectKey) {
        DeleteObjectRequest request =
                DeleteObjectRequest.builder()
                        .bucket(storageProperties.bucket())
                        .key(objectKey)
                        .build();
        s3Client.deleteObject(request);
    }
}
