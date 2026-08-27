package com.tnt.hire_vn.application.dto.response;

public record CandidateInfoResponse(
        Long id, String fullName, String email, String phoneNumber, String location) {}
