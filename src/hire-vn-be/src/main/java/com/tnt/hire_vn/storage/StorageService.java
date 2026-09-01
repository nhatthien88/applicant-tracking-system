package com.tnt.hire_vn.storage;

import java.io.InputStream;

public interface StorageService {
    /**
     * Uploads an object to storage.
     *
     * @param objectKey storage object key
     * @param inputStream object content stream
     * @param contentLength object content length in bytes
     * @param contentType object MIME type
     * @return stored object key
     */
    String upload(
            String objectKey, InputStream inputStream, long contentLength, String contentType);

    /**
     * Deletes an object from storage.
     *
     * @param objectKey storage object key to delete
     */
    void delete(String objectKey);

    /**
     * Opens an object stream from storage.
     *
     * @param objectKey storage object key
     * @return open object content stream; caller must close it
     */
    InputStream download(String objectKey);
}
