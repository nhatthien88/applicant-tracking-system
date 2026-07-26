package com.tnt.hire_vn.user.repository;

import com.tnt.hire_vn.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail (String email);

    boolean existsByEmail(String email);
}
