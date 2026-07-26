    package com.tnt.hire_vn.user.entity;

    import com.tnt.hire_vn.common.entity.BaseEntity;
    import jakarta.persistence.*;
    import lombok.*;

    @Entity
    @Table(name = "user_profiles")
    @Getter
    @Setter
    @Builder
    @NoArgsConstructor(access = AccessLevel.PROTECTED)
    @AllArgsConstructor(access = AccessLevel.PRIVATE)
    public class UserProfile extends BaseEntity {
        @OneToOne(fetch = FetchType.LAZY, optional = false)
        @JoinColumn(name = "user_id", nullable = false, unique = true)
        private User user;

        @Column(name = "full_name")
        private String fullName;

        @Column(name = "phone_number")
        private String phoneNumber;

        private String location;

        @Column(name = "personal_link")
        private String personalLink;
    }
