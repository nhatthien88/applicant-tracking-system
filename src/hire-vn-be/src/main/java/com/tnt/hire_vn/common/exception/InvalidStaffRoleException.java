package com.tnt.hire_vn.common.exception;

import com.tnt.hire_vn.user.enums.UserRole;

public class InvalidStaffRoleException extends RuntimeException{
    public InvalidStaffRoleException(UserRole role) {
        super("Role '" + role + "' is not allowed. Admin can only create HR or INTERVIEWER accounts");
    }
}
