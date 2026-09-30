package com.tnt.hire_vn.user.service;

import com.tnt.hire_vn.common.exception.BadRequestException;
import com.tnt.hire_vn.common.exception.ResourceNotFoundException;
import com.tnt.hire_vn.user.dto.ProfileResponse;
import com.tnt.hire_vn.user.dto.UpdateProfileRequest;
import com.tnt.hire_vn.user.entity.UserProfile;
import com.tnt.hire_vn.user.repository.UserProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProfileService {
    private final UserProfileRepository userProfileRepository;

    /**
     * Returns the profile of the current user.
     *
     * @param userId current user id
     * @return profile response
     * @throws ResourceNotFoundException when the profile does not exist
     */
    @Transactional(readOnly = true)
    public ProfileResponse getProfile(Long userId) {
        UserProfile profile = getProfileByUserId(userId);
        return toProfileResponse(profile);
    }

    /**
     * Updates editable profile fields for the current user.
     *
     * @param userId current user id
     * @param request profile update data
     * @return updated profile response
     * @throws ResourceNotFoundException when the profile does not exist
     * @throws BadRequestException when full name is blank
     */
    @Transactional
    public ProfileResponse updateProfile(Long userId, UpdateProfileRequest request) {
        UserProfile profile = getProfileByUserId(userId);

        if (request.hasFullName()) {
            if (request.fullName() != null && request.fullName().isBlank()) {
                throw new BadRequestException("Full name must not be blank");
            }
            profile.setFullName(normalizeNullableText(request.fullName()));
        }
        if (request.hasPhoneNumber()) {
            profile.setPhoneNumber(normalizeNullableText(request.phoneNumber()));
        }
        if (request.hasLocation()) {
            profile.setLocation(normalizeNullableText(request.location()));
        }
        if (request.hasPersonalLink()) {
            profile.setPersonalLink(normalizeNullableText(request.personalLink()));
        }
        return toProfileResponse(profile);
    }

    private UserProfile getProfileByUserId(Long userId) {
        return userProfileRepository
                .findByUser_Id(userId)
                .orElseThrow(() -> new ResourceNotFoundException("profile", userId));
    }

    private ProfileResponse toProfileResponse(UserProfile profile) {
        return new ProfileResponse(
                profile.getUser().getId(),
                profile.getUser().getEmail(),
                profile.getFullName(),
                profile.getPhoneNumber(),
                profile.getLocation(),
                profile.getPersonalLink());
    }

    private String normalizeNullableText(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
