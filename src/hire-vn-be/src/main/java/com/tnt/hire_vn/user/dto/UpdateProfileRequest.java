package com.tnt.hire_vn.user.dto;

import jakarta.validation.constraints.Size;

public record UpdateProfileRequest (

        @Size(max = 255, message = "name must not exceed 255 characters")
        String fullName,

        @Size(max = 255, message = "phone number must not exceed 255 characters")
        String phoneNumber,

        @Size(max = 255, message = "location must not exceed 255 characters")
        String location,

        @Size(max = 255, message = "personal link must not exceed 255 characters")
        String personalLink
){
}
