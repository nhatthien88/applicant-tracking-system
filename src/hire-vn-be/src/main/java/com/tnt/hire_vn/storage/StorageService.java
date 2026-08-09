package com.tnt.hire_vn.storage;

import java.io.InputStream;

public interface StorageService {
    String upload(
            String objectKey,
            InputStream inputStream,
            long contentLength,
            String contentType
    );
    void delete(String objectKey);
}
