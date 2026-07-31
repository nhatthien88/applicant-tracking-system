package com.tnt.hire_vn.user.repository;

import com.tnt.hire_vn.user.entity.UserProfile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {

    List<UserProfile> findByUserIdIn(Collection<Long> userIds);
}
