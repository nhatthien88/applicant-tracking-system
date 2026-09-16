package com.tnt.hire_vn.resume.service;

/** Identifies a permanent failure while turning PDF content into usable text. */
public class ResumeTextExtractionException extends RuntimeException {
    public ResumeTextExtractionException(String message) {
        super(message);
    }
}
