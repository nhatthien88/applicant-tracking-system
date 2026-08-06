package com.tnt.hire_vn.user.repository;

import com.tnt.hire_vn.user.entity.UserProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {

    List<UserProfile> findByUserIdIn(Collection<Long> userIds);

    Optional<UserProfile> findByUser_Id(Long userId);
}
