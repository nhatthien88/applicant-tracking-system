package com.tnt.hire_vn.resume.dto.response;

import java.io.InputStream;

/**
 * Original resume content opened from object storage.
 *
 * <p>The caller owns and must close {@link #content()} after it has streamed the file to the
 * client.
 */
public record ResumeFileDownload(InputStream content, String fileName, long fileSize) {}
