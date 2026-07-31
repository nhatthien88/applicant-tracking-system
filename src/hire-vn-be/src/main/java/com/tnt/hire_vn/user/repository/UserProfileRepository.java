package com.tnt.hire_vn.user.repository;

import com.tnt.hire_vn.user.entity.UserProfile;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {
}
