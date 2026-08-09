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

    @Transactional(readOnly = true)
    public ProfileResponse getProfile(Long userId) {
        UserProfile profile = getProfileByUserId(userId);
        return toProfileResponse(profile);
    }

    @Transactional
    public ProfileResponse updateProfile(Long userId, UpdateProfileRequest request) {
        UserProfile profile = getProfileByUserId(userId);

        if (request.fullName() != null) {
            if (request.fullName().isBlank()) {
                throw new BadRequestException("Full name must not be blank");
            }
            profile.setFullName(normalizeNullableText(request.fullName()));
        }
        profile.setPhoneNumber(normalizeNullableText(request.phoneNumber()));
        profile.setLocation(normalizeNullableText(request.location()));
        profile.setPersonalLink(normalizeNullableText(request.personalLink()));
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
