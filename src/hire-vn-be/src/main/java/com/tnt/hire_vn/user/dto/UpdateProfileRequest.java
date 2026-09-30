package com.tnt.hire_vn.user.dto;

import com.fasterxml.jackson.annotation.JsonSetter;
import jakarta.validation.constraints.Size;

/**
 * Presence-aware request for a profile PATCH.
 *
 * <p>Each setter is called by Jackson for both a JSON value and an explicit JSON null, while an
 * omitted field leaves its corresponding {@code *Provided} flag false.
 */
public class UpdateProfileRequest {
    @Size(max = 255, message = "name must not exceed 255 characters")
    private String fullName;

    @Size(max = 255, message = "phone number must not exceed 255 characters")
    private String phoneNumber;

    @Size(max = 255, message = "location must not exceed 255 characters")
    private String location;

    @Size(max = 255, message = "personal link must not exceed 255 characters")
    private String personalLink;

    private boolean fullNameProvided;
    private boolean phoneNumberProvided;
    private boolean locationProvided;
    private boolean personalLinkProvided;

    public String fullName() {
        return fullName;
    }

    public String phoneNumber() {
        return phoneNumber;
    }

    public String location() {
        return location;
    }

    public String personalLink() {
        return personalLink;
    }

    public boolean hasFullName() {
        return fullNameProvided;
    }

    public boolean hasPhoneNumber() {
        return phoneNumberProvided;
    }

    public boolean hasLocation() {
        return locationProvided;
    }

    public boolean hasPersonalLink() {
        return personalLinkProvided;
    }

    @JsonSetter("fullName")
    public void setFullName(String fullName) {
        this.fullName = fullName;
        fullNameProvided = true;
    }

    @JsonSetter("phoneNumber")
    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
        phoneNumberProvided = true;
    }

    @JsonSetter("location")
    public void setLocation(String location) {
        this.location = location;
        locationProvided = true;
    }

    @JsonSetter("personalLink")
    public void setPersonalLink(String personalLink) {
        this.personalLink = personalLink;
        personalLinkProvided = true;
    }
}
