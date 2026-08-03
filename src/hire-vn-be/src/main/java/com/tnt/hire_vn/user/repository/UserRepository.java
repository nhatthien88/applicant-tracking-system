package com.tnt.hire_vn.user.repository;

import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail (String email);

    boolean existsByEmail(String email);

    boolean existsByRole (UserRole role);

    Page<User> findByRole(UserRole role, Pageable pageable);
}
